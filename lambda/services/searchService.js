const axios = require('axios');
const { getSecret } = require('../utils/secrets');
const logger = require('../utils/logger');
const cotacao = require('./cotacaoService');

const TAVILY_URL = 'https://api.tavily.com/search';
const TIMEOUT_PADRAO_MS = 3500; // o orçamento do pedido pode reduzir isso

// ── Gatilhos de busca explícita ────────────────────────────────
const GATILHOS_BUSCA = [
  'pesquisa ', 'pesquise ', 'busca ', 'busque ',
  'procura ', 'procure ', 'encontra ', 'encontre ',
  'pesquisar ', 'buscar ', 'procurar ',
];

// ── Categorias OSINT com dorks automáticos ─────────────────────
const DORKS = [
  {
    // Bitcoin / cripto específico
    regex: /\b(bitcoin|btc|ethereum|eth|satoshi|lightning|cripto)\b/i,
    dominio: ['coinmarketcap.com', 'coingecko.com', 'bitcoin.org', 'mempool.space'],
    tipo: 'cripto',
  },
  {
    // Preço / cotação / mercado
    regex: /\b(preço|cotação|cotacao|quanto custa|valor do|quanto está|quanto ta)\b/i,
    dominio: [], // câmbio, ações, produtos: sem restringir sites (só cripto usa lista própria)
    tipo: 'preco',
  },
  {
    // Notícias recentes
    regex: /\b(notícia|noticia|novidade|aconteceu|acontecimento|hoje|agora|recente)\b/i,
    dominio: ['g1.globo.com', 'bbc.com/portuguese', 'uol.com.br', 'folha.uol.com.br'],
    tipo: 'noticias',
  },
  {
    // Pessoa pública (biografia)
    regex: /\b(quem é|quem foi|me fala sobre)\b.{0,40}\b([A-Z][a-z]+ [A-Z][a-z]+)\b/i,
    dominio: ['wikipedia.org', 'g1.globo.com', 'bbc.com/portuguese'],
    tipo: 'pessoa',
  },
  {
    // Empresa / CNPJ
    regex: /\b(cnpj|empresa|razão social|razao social|de quem é o cnpj|dono da empresa)\b/i,
    dominio: ['cnpj.biz', 'receitaws.com.br', 'consulta.cnpj.net'],
    tipo: 'empresa',
    aviso: 'Dados de CNPJ são públicos na Receita Federal.',
  },
  {
    // Técnico / documentação
    regex: /\b(documentação|documentacao|docs|como configurar|como instalar|tutorial de)\b/i,
    dominio: ['docs.aws.amazon.com', 'github.com', 'stackoverflow.com', 'npmjs.com'],
    tipo: 'tecnico',
  },
];

// ── Detecta se a query é uma busca explícita ───────────────────
function detectarBusca(query) {
  const q = query.toLowerCase();
  const gatilho = GATILHOS_BUSCA.find(g => q.startsWith(g) || q.includes(g));
  // Pergunta de preço de moeda/cripto ("qual o preço do bitcoin") busca sozinha: a cotação é rápida e grátis.
  if (!gatilho) return cotacao.detectar(query) ? query.trim() : null;

  // Remove o gatilho da query para obter o termo de busca limpo
  const termo = query.replace(new RegExp(gatilho, 'i'), '').trim();
  return termo || null;
}

// ── Monta dork baseado na categoria detectada ──────────────────
function montarDork(termo) {
  for (const dork of DORKS) {
    if (dork.regex.test(termo)) {
      logger.info('Dork aplicado', { tipo: dork.tipo });
      return {
        query: termo,
        include_domains: dork.dominio,
        aviso: dork.aviso || null,
        tipo: dork.tipo,
      };
    }
  }
  // Sem dork específico — busca geral
  return { query: termo, include_domains: [], aviso: null, tipo: 'geral' };
}

// ── Executa a busca no Tavily ──────────────────────────────────
// termo: o que pesquisar. timeoutMs: quanto tempo a busca pode levar (vem do orçamento).
// Devolve null se não houver chave do Tavily (a IA responde sem busca).
async function buscar(termo, timeoutMs = TIMEOUT_PADRAO_MS) {
  if (!termo || timeoutMs < 500) return null;

  // Preço de moeda/cripto: fonte direta (rápida e exata); se falhar, segue para a busca na web.
  const direta = await cotacao.consultar(termo, Math.min(1500, timeoutMs));
  if (direta) return direta;

  const apiKey = await getSecret('tavily');
  if (!apiKey) return null;
  const dork = montarDork(termo);

  logger.info('Busca iniciada', { termoChars: termo.length, tipo: dork.tipo });

  try {
    const payload = {
      query: dork.query,
      search_depth: 'basic',     // 'basic' é mais rápido, 'advanced' é mais completo
      max_results: 3,             // 3 resultados é suficiente para voz
      include_answer: true,       // Tavily gera um resumo direto — ótimo para voz
      include_raw_content: false, // não precisa do HTML completo
    };

    // Aplica restrição de domínio se houver dork
    if (dork.include_domains.length > 0) {
      payload.include_domains = dork.include_domains;
    }

    const response = await axios.post(TAVILY_URL, payload, {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: timeoutMs,
    });

    const data = response.data;
    const answer = data.answer || null;
    const results = data.results || [];

    if (!answer && results.length === 0) {
      logger.warn('Busca sem resultados', { termoChars: termo.length });
      return { encontrou: false, termo };
    }

    // Monta contexto para o modelo sintetizar
    const contexto = answer
      ? answer
      : results.map(r => `${r.title}: ${r.content}`).join('\n\n');

    logger.info('Busca OK', {
      tipo: dork.tipo,
      temAnswer: !!answer,
      resultados: results.length,
    });

    return {
      encontrou: true,
      termo,
      tipo: dork.tipo,
      contexto: contexto.substring(0, 2000), // limita para não explodir tokens
      aviso: dork.aviso,
      fonte: results[0]?.url || null,
    };

  } catch (err) {
    logger.error('Busca falhou', { message: err.message, status: err.response?.status });
    return { encontrou: false, termo, erro: err.message };
  }
}

module.exports = { buscar, detectarBusca };
