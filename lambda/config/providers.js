// Provedores de IA. Todos falam o mesmo formato (OpenAI "chat/completions"), então
// adicionar um novo é só acrescentar uma linha aqui e uma chave em secrets.json.
//
// Ordem de tentativa: a lista JARVIS_PROVIDERS (ex.: "groq,openrouter"); se não existir,
// a ordem abaixo. Só entram os provedores que têm chave. Se um falhar, o próximo é tentado
// enquanto sobrar tempo no orçamento.
//
// Os modelos padrão são sugestões baratas e rápidas. Troque com a variável de ambiente
// indicada em "modeloEnv", e confira os nomes atuais no site de cada provedor.
const PROVEDORES = {
  openrouter: {
    nome: 'OpenRouter',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    modeloEnv: 'JARVIS_MODEL_OPENROUTER', // aceita uma lista separada por vírgula (fallback interno)
    modelos: { rapido: ['google/gemini-3.1-flash-lite', 'deepseek/deepseek-v4.1-flash', 'openrouter/free'], inteligente: ['deepseek/deepseek-v4.1-flash', 'google/gemini-3.1-flash-lite', 'openrouter/free'] },
    extra: (corpo, modelos) => ({ ...corpo, model: modelos[0], models: modelos, reasoning: { effort: 'minimal', exclude: true }, provider: { sort: 'latency' } }),
    cabecalhos: { 'HTTP-Referer': 'https://github.com/allanguersoni/jarvis-alexa-open', 'X-Title': 'Jarvis Alexa Skill' },
    site: 'https://openrouter.ai/keys',
  },
  deepseek: {
    nome: 'DeepSeek',
    url: 'https://api.deepseek.com/chat/completions',
    modeloEnv: 'JARVIS_DEEPSEEK_MODEL',
    modelos: { rapido: ['deepseek-flash'], inteligente: ['deepseek-flash'] },
    extra: (corpo, modelos) => ({ ...corpo, model: modelos[0], thinking: { type: 'disabled' } }), // "pensando" é lento demais para voz
    site: 'https://platform.deepseek.com/api_keys',
  },
  groq: {
    nome: 'Groq',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    modeloEnv: 'JARVIS_MODEL_GROQ',
    modelos: { rapido: ['llama-3.3-70b-versatile'], inteligente: ['llama-3.3-70b-versatile'] },
    site: 'https://console.groq.com/keys',
  },
  gemini: {
    nome: 'Google Gemini',
    url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    modeloEnv: 'JARVIS_MODEL_GEMINI',
    modelos: { rapido: ['gemini-2.0-flash'], inteligente: ['gemini-2.0-flash'] },
    site: 'https://aistudio.google.com/apikey',
  },
  openai: {
    nome: 'OpenAI',
    url: 'https://api.openai.com/v1/chat/completions',
    modeloEnv: 'JARVIS_MODEL_OPENAI',
    modelos: { rapido: ['gpt-4o-mini'], inteligente: ['gpt-4o-mini'] },
    extra: (corpo, modelos) => ({ ...corpo, model: modelos[0], max_completion_tokens: corpo.max_tokens, max_tokens: undefined }),
    site: 'https://platform.openai.com/api-keys',
  },
  anthropic: {
    nome: 'Anthropic (Claude)',
    url: 'https://api.anthropic.com/v1/chat/completions', // camada de compatibilidade OpenAI
    modeloEnv: 'JARVIS_MODEL_ANTHROPIC',
    modelos: { rapido: ['claude-haiku-5-5'], inteligente: ['claude-sonnet-5-5'] },
    site: 'https://console.anthropic.com/settings/keys',
  },
  mistral: {
    nome: 'Mistral',
    url: 'https://api.mistral.ai/v1/chat/completions',
    modeloEnv: 'JARVIS_MODEL_MISTRAL',
    modelos: { rapido: ['mistral-small-latest'], inteligente: ['mistral-small-latest'] },
    site: 'https://console.mistral.ai/api-keys',
  },
};

const ORDEM_PADRAO = ['openrouter', 'deepseek', 'groq', 'gemini', 'openai', 'anthropic', 'mistral'];

function ordem() {
  const env = process.env.JARVIS_PROVIDERS;
  const lista = env ? env.split(',').map(s => s.trim().toLowerCase()).filter(s => PROVEDORES[s]) : ORDEM_PADRAO;
  return lista.length ? lista : ORDEM_PADRAO;
}

function modelosDe(id, tier) {
  const p = PROVEDORES[id];
  const env = process.env[p.modeloEnv];
  if (env) return env.split(',').map(s => s.trim()).filter(Boolean);
  return p.modelos[tier] || p.modelos.rapido;
}

module.exports = { PROVEDORES, ordem, modelosDe };
