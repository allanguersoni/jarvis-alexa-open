// Chamada à IA com orçamento de tempo.
// Tenta os provedores que têm chave, na ordem de config/providers.js (ou JARVIS_PROVIDERS),
// enquanto sobrar tempo. Nunca lança erro: devolve { ok, texto, provedor, modelo, erro }.
const axios = require('axios');
const settings = require('../config/settings');
const { getSecret } = require('../utils/secrets');
const logger = require('../utils/logger');

const { PROVEDORES, ordem, modelosDe } = require('../config/providers');
const MIN_PARA_TENTAR_MS = 1500; // menos que isso não vale começar outra chamada

function classificarErro(err) {
  if (!err) return 'desconhecido';
  if (err.code === 'ECONNABORTED' || err.code === 'ERR_CANCELED' || /timeout/i.test(err.message || '')) return 'timeout';
  const status = err.response && err.response.status;
  if (status === 401 || status === 403) return 'auth';
  if (status === 402) return 'sem_credito';
  if (status === 429) return 'limite';
  if (status >= 500) return 'provedor';
  if (status === 400 || status === 404) return 'modelo';
  return 'rede';
}

function extrairTexto(data) {
  const escolha = data && data.choices && data.choices[0];
  const texto = escolha && escolha.message && escolha.message.content;
  return typeof texto === 'string' ? texto.trim() : '';
}

// Uma chamada a qualquer provedor da lista (config/providers.js).
async function chamar(id, messages, tier, timeoutMs, pular = 0) {
  const p = PROVEDORES[id];
  const chave = await getSecret(id);
  if (!chave) return { ok: false, erro: 'sem_chave', provedor: id };

  const todos = modelosDe(id, tier);
  const modelos = todos.slice(pular).length ? todos.slice(pular) : todos;
  let corpo = { model: modelos[0], messages, max_tokens: settings.MAX_TOKENS_RESPOSTA, temperature: 0.6 };
  if (p.extra) corpo = p.extra(corpo, modelos);
  const inicio = Date.now();
  try {
    const resp = await axios.post(p.url, corpo, {
      headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json', ...(p.cabecalhos || {}) },
      timeout: timeoutMs,
    });
    const texto = extrairTexto(resp.data);
    const uso = resp.data.usage || {};
    logger.info(`${p.nome} OK`, { modelo: resp.data.model, latenciaMs: Date.now() - inicio, tokensEntrada: uso.prompt_tokens || 0, tokensSaida: uso.completion_tokens || 0 });
    if (!texto) return { ok: false, erro: 'vazio', provedor: id };
    return { ok: true, texto, provedor: id, modelo: resp.data.model };
  } catch (err) {
    const erro = classificarErro(err);
    logger.error(`${p.nome} falhou`, { erro, status: err.response && err.response.status, latenciaMs: Date.now() - inicio });
    return { ok: false, erro, provedor: id };
  }
}

// prazo: objeto de utils/deadline. reservaMs: tempo que precisa sobrar depois (salvar memória, responder).
async function responder(messages, { tier = 'rapido', prazo, reservaMs = 400 } = {}) {
  const tentativas = [];
  for (const id of ordem()) {
    const tempo = prazo.fatia(Infinity, reservaMs);
    if (tempo < MIN_PARA_TENTAR_MS) break;
    let r = await chamar(id, messages, tier, tempo);
    // Resposta vazia = o modelo gastou os tokens "pensando". Tenta o próximo modelo da lista do mesmo provedor.
    if (!r.ok && r.erro === 'vazio' && modelosDe(id, tier).length > 1) {
      const t2 = prazo.fatia(Infinity, reservaMs);
      if (t2 >= MIN_PARA_TENTAR_MS) r = await chamar(id, messages, tier, t2, 1);
    }
    if (r.ok) return r;
    tentativas.push(r);
  }

  // Escolhe o erro mais útil para explicar ao usuário.
  const reais = tentativas.filter(t => t.erro !== 'sem_chave');
  const erro = reais.length ? reais[0].erro : (tentativas.length ? 'sem_chave' : 'timeout');
  return { ok: false, erro, tentativas };
}

const MENSAGENS_ERRO = {
  timeout: 'Demorei demais para pensar nessa. Pode perguntar de novo, talvez de um jeito mais curto?',
  auth: 'Minha chave de inteligência artificial foi recusada. Confira a configuração do Jarvis.',
  sem_chave: 'Ainda não configurei uma chave de inteligência artificial. Confira o arquivo de segredos do Jarvis.',
  sem_credito: 'Acabaram os créditos da inteligência artificial. Recarregue a conta e tente de novo.',
  limite: 'Estou no limite de uso agora. Tenta de novo em um minuto.',
  provedor: 'O serviço de inteligência artificial está instável agora. Tenta de novo daqui a pouco.',
  modelo: 'O modelo de inteligência artificial configurado não respondeu. Vale conferir os nomes dos modelos.',
  vazio: 'Não consegui formar uma resposta para isso. Pode perguntar de outro jeito?',
  rede: 'Não consegui falar com o serviço de inteligência artificial. Tenta de novo?',
  desconhecido: 'Algo deu errado aqui. Pode tentar de novo?',
};

function mensagemDeErro(erro) {
  return MENSAGENS_ERRO[erro] || MENSAGENS_ERRO.desconhecido;
}

module.exports = { responder, mensagemDeErro, classificarErro, _internals: { chamar } };
