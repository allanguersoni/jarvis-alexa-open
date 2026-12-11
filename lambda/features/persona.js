// Personalidades: mudam o jeito de a IA escrever (instrução) e o jeito de a Alexa falar (SSML).
// Só usamos <prosody> (ritmo e tom), que a Alexa aceita em qualquer voz. A troca de voz
// (<voice name="...">) é opcional: JARVIS_VOZES=1 liga, e só vale se a sua Alexa aceitar o nome.
const PERSONAS = {
  pirata: {
    nome: 'pirata',
    instrucao: 'ESTILO: fale como um pirata brincalhão (arr, camarada, tesouro, alto-mar), sem exagerar e sem ofender ninguém.',
    prosody: 'rate="90%" pitch="low"',
    voz: 'Ricardo',
    abertura: 'Arr! Agora eu falo como um pirata, camarada!',
  },
  robo: {
    nome: 'robô',
    instrucao: 'ESTILO: fale como um robô antigo: frases curtas e mecânicas, diga "bip bop" de vez em quando e chame a pessoa de "humano".',
    prosody: 'rate="85%" pitch="x-low"',
    abertura: 'Bip bop. Modo robô ativado, humano.',
  },
  jarvis: {
    nome: 'J.A.R.V.I.S.',
    instrucao: 'ESTILO: fale como o J.A.R.V.I.S., o assistente de inteligência artificial dos filmes do Homem de Ferro: calmo, elegante, preciso e com humor seco e sutil. Trate a pessoa por "senhor" (ou "senhora"). Dê a resposta como um relatório rápido e, quando fizer sentido, termine com uma observação irônica curta. Nunca diga que é uma imitação.',
    prosody: 'rate="92%" pitch="low"',
    voz: 'Ricardo',
    abertura: 'Todos os sistemas operacionais. <lang xml:lang="en-GB">At your service, sir.</lang> Modo J.A.R.V.I.S. ativado.',
  },
  crianca: {
    nome: 'para crianças',
    instrucao: 'ESTILO: explique para crianças pequenas, com palavras simples, frases curtas, carinho e exemplos com bichinhos e brinquedos.',
    prosody: 'rate="92%" pitch="high"',
    abertura: 'Combinado! Agora eu explico do jeitinho das crianças.',
  },
  narrador: {
    nome: 'narrador de futebol',
    instrucao: 'ESTILO: fale como um narrador de futebol empolgado, com emoção, gritos de gol e comparações com jogadas.',
    prosody: 'rate="112%" pitch="high"',
    abertura: 'E atenção, torcida! Começa a transmissão com o Jarvis!',
  },
  professor: {
    nome: 'professor',
    instrucao: 'ESTILO: fale como um professor paciente: explique passo a passo, com um exemplo do dia a dia.',
    prosody: 'rate="95%"',
    abertura: 'Muito bem, vamos aprender. Modo professor ligado.',
  },
  vovo: {
    nome: 'vovó mineira',
    instrucao: 'ESTILO: fale como uma vovó mineira carinhosa: "uai", "meu bem", "trem bão", sem exagerar.',
    prosody: 'rate="92%"',
    voz: 'Vitória',
    abertura: 'Uai, meu bem, agora a vovó é que vai responder!',
  },
};

// Palavras que a pessoa pode dizer para cada personalidade (sem acento).
const SINONIMOS = {
  pirata: ['pirata'],
  robo: ['robo', 'robot'],
  jarvis: ['mordomo', 'jarvis', 'j a r v i s', 'homem de ferro', 'majordomo'],
  crianca: ['crianca', 'criancas', 'crianca pequena', 'infantil'],
  narrador: ['narrador', 'locutor', 'futebol'],
  professor: ['professor', 'professora', 'mestre'],
  vovo: ['vovo', 'vo', 'avo', 'mineira', 'mineiro'],
};

function achar(textoNormalizado) {
  const palavras = ` ${textoNormalizado} `;
  return Object.keys(SINONIMOS).find(id => SINONIMOS[id].some(s => palavras.includes(` ${s} `))) || null;
}

const vozesLigadas = () => process.env.JARVIS_VOZES === '1';

// Envolve a fala em SSML da personalidade. Sem personalidade, devolve o texto como está.
function envolver(fala, id) {
  const p = PERSONAS[id];
  if (!p || !fala) return fala;
  let ssml = `<prosody ${p.prosody}>${fala}</prosody>`;
  if (p.voz && vozesLigadas()) ssml = `<voice name="${p.voz}">${ssml}</voice>`;
  return ssml;
}

function instrucao(id) {
  return PERSONAS[id] ? PERSONAS[id].instrucao : '';
}

module.exports = { PERSONAS, achar, envolver, instrucao };
