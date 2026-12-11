// Configuração central do Jarvis v2.
// Tudo que muda com frequência (modelos, tempos, fuso) fica aqui ou em variável de ambiente.

function lista(envVar, padrao) {
  const valor = process.env[envVar];
  if (!valor) return padrao;
  return valor.split(',').map(s => s.trim()).filter(Boolean);
}

function numero(envVar, padrao) {
  const n = Number(process.env[envVar]);
  return Number.isFinite(n) && n > 0 ? n : padrao;
}

module.exports = {
  // A Alexa encerra a skill se a resposta passar de ~8 s.
  // O orçamento conta a partir da chegada do pedido na Lambda e deixa folga de rede.
  ORCAMENTO_MS: numero('JARVIS_BUDGET_MS', 6500),

  // Se a IA não responder até aqui, a Alexa diz "Um momento" (Progressive Response).
  AVISO_DEMORA_MS: numero('JARVIS_PROGRESSIVE_AFTER_MS', 1200),

  // Provedores e modelos de IA: veja config/providers.js.

  MAX_TOKENS_RESPOSTA: numero('JARVIS_MAX_TOKENS', 700),
  MAX_CARACTERES_POR_MENSAGEM: 700,

  // Memória
  MEMORIA_MAX_MENSAGENS: 12, // o que fica salvo no DynamoDB (6 trocas)
  MEMORIA_NO_PROMPT: 4, // quantas mensagens antigas entram no prompt
  SESSAO_NO_PROMPT: 6, // quantas mensagens da sessão atual entram no prompt
  MEMORIA_DIAS: 180, // depois disso o DynamoDB apaga sozinho (TTL)

  // Teto de perguntas por pessoa por dia (protege a sua conta de IA contra abuso ou laço infinito).
  LIMITE_DIARIO: numero('JARVIS_DAILY_LIMIT', 150),

  FUSO: process.env.JARVIS_TIMEZONE || 'America/Sao_Paulo',
  CIDADE: process.env.JARVIS_CITY || 'São Paulo',
};
