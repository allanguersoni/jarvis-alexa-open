const Alexa = require('ask-sdk-core');
const { responderPergunta } = require('../core/conversation');

// "pesquisa {query}", "busca {query}": pesquisa na web (Tavily) antes de responder.
const BuscarHandler = {
  canHandle(handlerInput) {
    return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
      && Alexa.getIntentName(handlerInput.requestEnvelope) === 'BuscarIntent';
  },
  async handle(handlerInput) {
    const query = (Alexa.getSlotValue(handlerInput.requestEnvelope, 'query') || '').trim();
    if (!query) {
      return handlerInput.responseBuilder
        .speak('O que você quer que eu pesquise?')
        .reprompt('Pode falar o que pesquisar.')
        .withShouldEndSession(false)
        .getResponse();
    }
    return responderPergunta(handlerInput, `Pesquise e me responda: ${query}`, { termoBusca: query });
  },
};

module.exports = BuscarHandler;
