const Alexa = require('ask-sdk-core');

const SAUDACOES = [
  'Jarvis aqui. O que você quer saber?',
  'Pode falar, estou ouvindo.',
  'Jarvis ativo. Como posso ajudar?',
];

const LaunchHandler = {
  canHandle(handlerInput) {
    return Alexa.getRequestType(handlerInput.requestEnvelope) === 'LaunchRequest';
  },
  handle(handlerInput) {
    const saudacao = SAUDACOES[Math.floor(Math.random() * SAUDACOES.length)];
    return handlerInput.responseBuilder
      .speak(saudacao)
      .reprompt('Estou ouvindo.')
      .withShouldEndSession(false)
      .getResponse();
  },
};

module.exports = LaunchHandler;
