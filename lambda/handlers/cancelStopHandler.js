const Alexa = require('ask-sdk-core');

// Cancelar = muda de assunto e continua ouvindo. Parar = encerra.
const CancelStopHandler = {
  canHandle(handlerInput) {
    const nome = Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
      && Alexa.getIntentName(handlerInput.requestEnvelope);
    return nome === 'AMAZON.CancelIntent' || nome === 'AMAZON.StopIntent';
  },
  handle(handlerInput) {
    const intent = Alexa.getIntentName(handlerInput.requestEnvelope);
    const sessao = handlerInput.attributesManager.getSessionAttributes();

    if (intent === 'AMAZON.CancelIntent' && (sessao.history || []).length > 0) {
      sessao.history = [];
      sessao.lastQuery = null;
      handlerInput.attributesManager.setSessionAttributes(sessao);
      return handlerInput.responseBuilder
        .speak('Tudo bem, mudamos de assunto. O que você quer saber?')
        .reprompt('Estou ouvindo.')
        .withShouldEndSession(false)
        .getResponse();
    }

    return handlerInput.responseBuilder
      .speak('Até logo!')
      .withShouldEndSession(true)
      .getResponse();
  },
};

module.exports = CancelStopHandler;
