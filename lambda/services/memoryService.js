// Memória de longo prazo no DynamoDB.
// Uma linha por pessoa: chave "id" = personId (voz reconhecida) ou userId (conta Alexa).
// Funciona nos dois deploys:
// - Alexa-hosted: a própria Amazon cria a tabela e define DYNAMODB_PERSISTENCE_TABLE_NAME / _REGION.
// - Conta AWS própria (SAM): o template define MEMORY_TABLE.
// Nunca derruba a conversa: se o banco falhar ou demorar, segue sem memória.
const settings = require('../config/settings');
const logger = require('../utils/logger');
const { comTimeout } = require('../utils/deadline');

let docClient;
let comandos;

function nomeTabela() {
  return process.env.MEMORY_TABLE || process.env.DYNAMODB_PERSISTENCE_TABLE_NAME || null;
}

function cliente() {
  if (docClient) return docClient;
  // eslint-disable-next-line global-require
  const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
  // eslint-disable-next-line global-require
  const lib = require('@aws-sdk/lib-dynamodb');
  const region = process.env.DYNAMODB_PERSISTENCE_REGION || process.env.AWS_REGION || 'us-east-1';
  docClient = lib.DynamoDBDocumentClient.from(new DynamoDBClient({ region }), {
    marshallOptions: { removeUndefinedValues: true },
  });
  comandos = lib;
  return docClient;
}

function memoriaVazia(id) {
  return { id, historico: [], turnos: 0, atualizadoEm: null };
}

async function carregar(id, timeoutMs = 800) {
  const tabela = nomeTabela();
  if (!tabela || !id || timeoutMs < 100) return memoriaVazia(id);
  try {
    const db = cliente();
    const resp = await comTimeout(db.send(new comandos.GetCommand({ TableName: tabela, Key: { id } })), timeoutMs, 'DynamoDB get');
    const item = resp.Item;
    if (!item) return memoriaVazia(id);
    return {
      id,
      historico: Array.isArray(item.historico) ? item.historico : [],
      turnos: item.turnos || 0,
      atualizadoEm: item.atualizadoEm || null,
    };
  } catch (err) {
    logger.warn('Memória: falha ao carregar', { erro: err.code || err.name });
    return memoriaVazia(id);
  }
}

async function salvar(memoria, timeoutMs = 700) {
  const tabela = nomeTabela();
  if (!tabela || !memoria || !memoria.id || timeoutMs < 100) return false;
  const agora = Date.now();
  const item = {
    id: memoria.id,
    historico: (memoria.historico || []).slice(-settings.MEMORIA_MAX_MENSAGENS),
    turnos: memoria.turnos || 0,
    atualizadoEm: new Date(agora).toISOString(),
    ttl: Math.floor(agora / 1000) + settings.MEMORIA_DIAS * 24 * 3600,
  };
  try {
    const db = cliente();
    await comTimeout(db.send(new comandos.PutCommand({ TableName: tabela, Item: item })), timeoutMs, 'DynamoDB put');
    return true;
  } catch (err) {
    logger.warn('Memória: falha ao salvar', { erro: err.code || err.name });
    return false;
  }
}

// Contador diário de uso: registro PRÓPRIO (chave "uso#<id>#<dia>") e incremento atômico no banco.
// Fica separado da memória de propósito: "esquece tudo" apaga a conversa, mas não zera o teto do dia.
// Devolve o total do dia, ou null se o banco não estiver disponível (quem chama decide a reserva).
async function registrarUso(id, dia, timeoutMs = 500) {
  const tabela = nomeTabela();
  if (!tabela || !id || timeoutMs < 100) return null;
  try {
    const db = cliente();
    const resp = await comTimeout(db.send(new comandos.UpdateCommand({
      TableName: tabela,
      Key: { id: `uso#${id}#${dia}` },
      UpdateExpression: 'ADD n :um SET #t = if_not_exists(#t, :ttl)',
      ExpressionAttributeNames: { '#t': 'ttl' },
      ExpressionAttributeValues: { ':um': 1, ':ttl': Math.floor(Date.now() / 1000) + 2 * 24 * 3600 },
      ReturnValues: 'UPDATED_NEW',
    })), timeoutMs, 'DynamoDB uso');
    return (resp.Attributes && resp.Attributes.n) || null;
  } catch (err) {
    logger.warn('Memória: falha ao registrar uso', { erro: err.code || err.name });
    return null;
  }
}

// Lista de compras/tarefas: registro próprio "lista#<id>", sobrevive ao "esquece tudo".
// lerLista devolve null se o banco não responde (diferente de lista vazia).
async function lerLista(id, timeoutMs = 1200) {
  const tabela = nomeTabela();
  if (!tabela || !id) return null;
  try {
    const db = cliente();
    const resp = await comTimeout(db.send(new comandos.GetCommand({ TableName: tabela, Key: { id: `lista#${id}` } })), timeoutMs, 'DynamoDB lista');
    return resp.Item && Array.isArray(resp.Item.itens) ? resp.Item.itens : [];
  } catch (err) {
    logger.warn('Lista: falha ao ler', { erro: err.code || err.name });
    return null;
  }
}

async function salvarLista(id, itens, timeoutMs = 1200) {
  const tabela = nomeTabela();
  if (!tabela || !id) return false;
  try {
    const db = cliente();
    await comTimeout(db.send(new comandos.PutCommand({
      TableName: tabela,
      Item: { id: `lista#${id}`, itens, atualizadoEm: new Date().toISOString(), ttl: Math.floor(Date.now() / 1000) + 400 * 24 * 3600 },
    })), timeoutMs, 'DynamoDB lista');
    return true;
  } catch (err) {
    logger.warn('Lista: falha ao salvar', { erro: err.code || err.name });
    return false;
  }
}

async function apagar(id, timeoutMs = 1500) {
  const tabela = nomeTabela();
  if (!tabela || !id) return false;
  try {
    const db = cliente();
    await comTimeout(db.send(new comandos.DeleteCommand({ TableName: tabela, Key: { id } })), timeoutMs, 'DynamoDB delete');
    return true;
  } catch (err) {
    logger.warn('Memória: falha ao apagar', { erro: err.code || err.name });
    return false;
  }
}

function _usarCliente(fake, libFake) {
  docClient = fake;
  comandos = libFake;
}

module.exports = { carregar, salvar, apagar, registrarUso, lerLista, salvarLista, nomeTabela, _usarCliente };
