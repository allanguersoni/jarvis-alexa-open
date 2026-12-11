// Decide duas coisas a partir da pergunta:
// - tier: "rapido" (perguntas simples) ou "inteligente" (raciocínio, técnico, pessoal)
// - usarContextoPessoal: se o prompt leva o perfil pessoal (perfil.json, opcional)
// Os nomes dos modelos de cada tier ficam em config/settings.js.

const cotacao = require('./cotacaoService');

const PADROES = {
  trivial: [
    /^(oi|olá|ola|ei|hey|tudo bem|como vai|bom dia|boa tarde|boa noite)[\s!?.]*$/i,
    /^(sim|não|nao|ok|certo|entendi|obrigad[oa])[\s!?.]*$/i,
  ],
  pessoal: [
    'meu filho', 'minha filha', 'criança', 'crianca',
    'esposa', 'marido', 'família', 'familia',
    'estou me sentindo', 'estou ansioso', 'me sinto',
    'propósito', 'proposito',
    'independência financeira', 'independencia financeira',
    'meu trabalho', 'minha carreira', 'meu projeto',
  ],
  tecnico: [
    'código', 'codigo', 'programar', 'bug', 'debug', 'javascript',
    'python', 'nodejs', 'php', 'sql', 'kubernetes', 'docker',
    'lambda', 'aws', 'api', 'arquitetura', 'deploy',
    'dynamodb', 'mysql', 'redis', 'terraform',
  ],
  raciocinio: [
    'por que', 'porque', 'analisa', 'analise', 'compara', 'diferença entre', 'diferenca entre',
    'estratégia', 'estrategia', 'plano', 'vale a pena', 'investimento',
    'cripto*', 'empreend*', 'saas', 'monetizar', 'devo',
  ],
  criativo: [
    'escreve', 'escreva', 'cria', 'crie', 'criar', 'inventa',
    'mensagem para', 'texto para', 'slogan', 'nome para',
    'brainstorm', 'ideia', 'poema', 'história', 'historia',
  ],
};

// Termo com * no fim casa com o começo de palavra (empreend* → empreendedorismo);
// sem *, só palavra inteira ("api" não casa com "capital", "cria" não casa com "criança").
function casaTermo(texto, termo) {
  const prefixo = termo.endsWith('*');
  const t = (prefixo ? termo.slice(0, -1) : termo).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(^|[^\\p{L}])${t}${prefixo ? '' : '(?=[^\\p{L}]|$)'}`, 'u');
  return re.test(texto);
}

const SEM_CONTEXTO_PESSOAL = new Set(['trivial', 'factual', 'criativo']);
const TIER = {
  trivial: 'rapido',
  factual: 'rapido',
  criativo: 'rapido',
  raciocinio: 'inteligente',
  tecnico: 'inteligente',
  pessoal: 'inteligente',
};

function classificarQuery(query = '') {
  const q = query.toLowerCase().trim();
  if (!q) return 'trivial';
  if (PADROES.trivial.some(r => r.test(q))) return 'trivial';

  const pontos = { pessoal: 0, tecnico: 0, raciocinio: 0, criativo: 0 };
  Object.keys(pontos).forEach((cat) => {
    PADROES[cat].forEach((termo) => {
      if (casaTermo(q, termo)) pontos[cat] += 1;
    });
  });
  const [vencedor, pts] = Object.entries(pontos).sort((a, b) => b[1] - a[1])[0];
  return pts > 0 ? vencedor : 'factual';
}

function selecionarRota(query = '', mensagensNaSessao = 0) {
  // Pergunta de preço já vem com o valor pronto da cotação: o modelo rápido basta.
  const categoria = cotacao.detectar(query) ? 'factual' : classificarQuery(query);
  let tier = TIER[categoria];
  // Pergunta longa ou conversa que já engrenou: vale o modelo mais esperto.
  const palavras = query.trim().split(/\s+/).filter(Boolean).length;
  if (palavras > 25 || mensagensNaSessao >= 8) tier = 'inteligente';
  return {
    categoria,
    tier,
    usarContextoPessoal: !SEM_CONTEXTO_PESSOAL.has(categoria),
  };
}

module.exports = { selecionarRota, classificarQuery, casaTermo };
