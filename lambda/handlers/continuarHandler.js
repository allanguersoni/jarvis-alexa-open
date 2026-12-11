const Alexa = require('ask-sdk-core');
const { responderPergunta } = require('../core/conversation');

// "continua", "sim", "fala mais", "quero saber mais sobre {resposta}".
const ContinuarHandler = {
  canHandle(handlerInput) {
    return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
      && Alexa.getIntentName(handlerInput.requestEnvelope) === 'ContinuarIntent';
  },
  async handle(handlerInput) {
    const resposta = (Alexa.getSlotValue(handlerInput.requestEnvelope, 'resposta') || '').trim();
    const sessao = handlerInput.attributesManager.getSessionAttributes();
    const temConversa = (sessao.history || []).length > 0;

    if (!resposta && !temConversa) {
      return handlerInput.responseBuilder
        .speak('Continuar o quê? Pode me fazer uma pergunta.')
        .reprompt('Estou ouvindo.')
        .withShouldEndSession(false)
        .getResponse();
    }
    const historia = sessao.modo && sessao.modo.tipo === 'historia';
    if (historia) {
      return responderPergunta(handlerInput, resposta ? `A criança sugeriu: ${resposta}. Continue a história a partir disso.` : 'Continue a história.');
    }
    // Frase longa não é um "tópico": a Alexa a encaixou aqui por engano, então trata como pergunta normal.
    const longa = resposta.split(/\s+/).filter(Boolean).length > 4;
    if (resposta && (longa || !temConversa)) return responderPergunta(handlerInput, resposta);
    const pergunta = resposta ? `Me conta mais sobre ${resposta}.` : 'Continue de onde parou, com o próximo ponto.';
    return responderPergunta(handlerInput, pergunta);
  },
};

module.exports = ContinuarHandler;
