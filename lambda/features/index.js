// Recursos extras: lista, clima, quiz, historinha, personalidades, piada/charada/fato.
// Cada recurso responde por código (rápido, sem IA); só a historinha usa a IA.
const { responderPergunta, idDaMemoria, garantirIdentidade } = require('../core/conversation');
const persona = require('./persona');
const lista = require('./lista');
const clima = require('./clima');
const quiz = require('./quiz');
const voz = require('./voz');
const diversao = require('./diversao');
const { norm } = require('./util');

const REPROMPT = 'Pode continuar.';

// Roda uma função de recurso e monta a resposta da Alexa (com a personalidade ativa).
async function executar(handlerInput, fn) {
  const am = handlerInput.attributesManager;
  const sessao = am.getSessionAttributes();
  const id = idDaMemoria(handlerInput.requestEnvelope);
  garantirIdentidade(sessao, id);
  const r = await fn({ sessao, id });
  if (r && r.delegar) {
    am.setSessionAttributes(sessao);
    return responderPergunta(handlerInput, r.delegar.pergunta, r.delegar.opcoes || {});
  }
  const fala = (r && r.fala) || 'Não entendi. Pode repetir?';
  sessao.ultimaFala = fala;
  am.setSessionAttributes(sessao);
  return handlerInput.responseBuilder
    .speak(sessao.persona ? persona.envolver(fala, sessao.persona) : voz.trocar(fala))
    .reprompt((r && r.reprompt) || REPROMPT)
    .withShouldEndSession(false)
    .getResponse();
}

function comecarHistoria(sessao, tema) {
  const t = String(tema || '').trim();
  sessao.quiz = undefined;
  sessao.modo = { tipo: 'historia' };
  return {
    delegar: {
      pergunta: t ? `Conte uma história infantil curta sobre ${t}.` : 'Conte uma história infantil curta e divertida, com um personagem e uma aventura.',
    },
  };
}

function mudarPersona(sessao, texto) {
  const t = norm(texto);
  if (/\b(normal|voltar|volta|padrao)\b/.test(t) && !persona.achar(t)) {
    sessao.persona = undefined;
    return { fala: 'Pronto, voltei ao normal.' };
  }
  const id = persona.achar(t);
  if (!id) {
    return { fala: 'Posso falar como pirata, robô, mordomo, vovó mineira, narrador de futebol, professor ou para crianças. Qual você quer?' };
  }
  sessao.persona = id;
  return { fala: persona.PERSONAS[id].abertura };
}

// Atalhos de uma palavra só (AtalhoIntent): o id vem do tipo de slot do modelo de voz.
async function atalho(ctx, tipo) {
  const { sessao, id } = ctx;
  switch (tipo) {
    case 'piada': return { fala: diversao.piada(sessao) };
    case 'charada': return { fala: diversao.charada(sessao) };
    case 'trava_lingua': return { fala: diversao.travaLingua(sessao) };
    case 'fato': return { fala: diversao.fato(sessao) };
    case 'lista_ler': return { fala: await lista.ler(id) };
    case 'lista_limpar': return { fala: await lista.limpar(id) };
    case 'clima': return { fala: await clima.consultar('') };
    case 'quiz': return { fala: quiz.iniciar(sessao) };
    case 'quiz_facil': return { fala: quiz.iniciar(sessao, '', true) };
    case 'historia': return comecarHistoria(sessao, '');
    case 'normal': return mudarPersona(sessao, 'normal');
    case 'placar': return { fala: quiz.placar(sessao) || 'Não tem jogo em andamento. Diga "vamos jogar quiz".' };
    case 'proxima': return { fala: quiz.pular(sessao) || 'Não tem jogo em andamento.' };
    case 'sair': {
      const fim = quiz.sair(sessao);
      if (fim) return { fala: fim };
      if (sessao.modo) { sessao.modo = undefined; return { fala: 'Fim da história. Quando quiser outra, é só pedir.' }; }
      return { fala: 'Tudo bem. O que você quer fazer agora?' };
    }
    case 'desisto': return { fala: diversao.desistirCharada(sessao) || quiz.pular(sessao) || 'Não tem jogo em andamento.' };
    case 'repetir': return { fala: sessao.ultimaFala || 'Ainda não falei nada para repetir.' };
    case 'letra_a': case 'letra_b': case 'letra_c': {
      const letra = tipo.slice(-1);
      return { fala: quiz.responder(sessao, letra) || 'Não tem pergunta esperando resposta. Diga "vamos jogar quiz".' };
    }
    default: return { fala: 'Não entendi esse atalho. Pode repetir?' };
  }
}

// "a resposta é ...": vale para o quiz e para a charada.
function resposta(ctx, texto) {
  const { sessao } = ctx;
  const q = quiz.responder(sessao, texto);
  if (q) return { fala: q };
  const c = diversao.chuteCharada(sessao, texto);
  if (c) return { fala: c };
  return { delegar: { pergunta: texto } };
}

module.exports = { executar, atalho, resposta, mudarPersona, comecarHistoria, clima, lista, quiz };
