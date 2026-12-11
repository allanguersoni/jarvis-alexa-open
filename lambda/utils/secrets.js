// Lê as chaves de API. Ordem de procura:
// 1. Variável de ambiente (OPENROUTER_API_KEY, DEEPSEEK_API_KEY, TAVILY_API_KEY)
// 2. Arquivo lambda/config/secrets.json (usado na skill Alexa-hosted; fora do GitHub)
// 3. SSM Parameter Store /jarvis/<nome>-api-key (só no deploy com conta AWS própria, USE_SSM=1)
// Devolve null quando a chave não existe: quem chama decide o que fazer.
const logger = require('./logger');

const ENV = {
  openrouter: 'OPENROUTER_API_KEY',
  deepseek: 'DEEPSEEK_API_KEY',
  groq: 'GROQ_API_KEY',
  gemini: 'GEMINI_API_KEY',
  openai: 'OPENAI_API_KEY',
  anthropic: 'ANTHROPIC_API_KEY',
  mistral: 'MISTRAL_API_KEY',
  tavily: 'TAVILY_API_KEY',
};

const cache = {};
let arquivo; // undefined = ainda não lido; null = não existe

function lerArquivo() {
  if (arquivo !== undefined) return arquivo;
  try {
    // eslint-disable-next-line global-require
    arquivo = require('../config/secrets.json');
  } catch (e) {
    arquivo = null;
  }
  return arquivo;
}

let ssmClient;
async function lerSsm(nome) {
  // Carregado só quando necessário: a skill Alexa-hosted não usa SSM.
  // eslint-disable-next-line global-require
  const { SSMClient, GetParameterCommand } = require('@aws-sdk/client-ssm');
  ssmClient = ssmClient || new SSMClient({ region: process.env.AWS_REGION || 'us-east-1' });
  const resp = await ssmClient.send(new GetParameterCommand({ Name: `/jarvis/${nome}-api-key`, WithDecryption: true }));
  return resp.Parameter && resp.Parameter.Value;
}

async function getSecret(nome) {
  if (cache[nome] !== undefined) return cache[nome];

  let valor = process.env[ENV[nome]] || null;

  if (!valor) {
    const arq = lerArquivo();
    valor = (arq && arq[ENV[nome]]) || null;
  }

  if (!valor && process.env.USE_SSM === '1') {
    try {
      valor = await lerSsm(nome);
    } catch (err) {
      logger.warn('Segredo não encontrado no SSM', { nome, erro: err.name });
      valor = null;
    }
  }

  cache[nome] = valor || null;
  return cache[nome];
}

function _limparCache() {
  Object.keys(cache).forEach((k) => delete cache[k]);
  arquivo = undefined;
}

module.exports = { getSecret, _limparCache };
