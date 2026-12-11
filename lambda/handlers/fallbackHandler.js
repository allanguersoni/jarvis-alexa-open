const Alexa = require('ask-sdk-core');

// A Alexa não encaixou a frase em nenhum intent.
// Não chamamos a IA aqui: não sabemos o que a pessoa disse (o FallbackIntent não traz o texto).
const FallbackHandler = {
  canHandle(handlerInput) {
    return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
      && Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.FallbackIntent';
  },
  handle(handlerInput) {
    return handlerInput.responseBuilder
      .speak('Não peguei essa. Tente começar com "me explica", "o que é" ou "pesquisa".')
      .reprompt('Pode falar.')
      .withShouldEndSession(false)
      .getResponse();
  },
};

module.exports = FallbackHandler;
