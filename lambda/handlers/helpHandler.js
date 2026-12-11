const Alexa = require('ask-sdk-core');

const HelpHandler = {
  canHandle(handlerInput) {
    return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
      && Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.HelpIntent';
  },
  handle(handlerInput) {
    const fala = 'Eu sou o Jarvis, uma inteligência artificial falando pela Alexa. '
      + 'Você pode me perguntar qualquer coisa começando com "me explica" ou "o que é". '
      + 'Para coisas de hoje, diga "pesquisa" e o assunto, por exemplo: pesquisa o preço do dólar. '
      + 'Também sei o clima, guardo sua lista de compras, jogo quiz, conto historinhas, piadas e charadas, e falo como pirata, robô ou vovó. '
      + 'Eu lembro das nossas últimas conversas; para eu esquecer, diga "esquece tudo". '
      + 'O que você quer saber?';
    return handlerInput.responseBuilder
      .speak(fala)
      .reprompt('Pode me perguntar qualquer coisa.')
      .withShouldEndSession(false)
      .getResponse();
  },
};

module.exports = HelpHandler;
