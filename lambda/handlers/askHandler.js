const Alexa = require('ask-sdk-core');
const { responderPergunta } = require('../core/conversation');
const { detectarBusca } = require('../services/searchService');

// "Alexa, pergunte ao meu jarvis {query}" e as frases do AskIntent.
const AskHandler = {
  canHandle(handlerInput) {
    return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
      && Alexa.getIntentName(handlerInput.requestEnvelope) === 'AskIntent';
  },
  async handle(handlerInput) {
    const query = (Alexa.getSlotValue(handlerInput.requestEnvelope, 'query') || '').trim();
    if (!query) {
      return handlerInput.responseBuilder
        .speak('Pode falar sua pergunta.')
        .reprompt('Estou ouvindo.')
        .withShouldEndSession(false)
        .getResponse();
    }
    // "pergunta pesquisa preço do dólar" também vira busca.
    const termoBusca = detectarBusca(query);
    return responderPergunta(handlerInput, query, { termoBusca });
  },
};

module.exports = AskHandler;
