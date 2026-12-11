const Alexa = require('ask-sdk-core');
const memoria = require('../services/memoryService');
const { idDaMemoria } = require('../core/conversation');

// "esquece tudo", "apaga minha memória": apaga o histórico desta pessoa no DynamoDB.
const EsquecerHandler = {
  canHandle(handlerInput) {
    return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
      && Alexa.getIntentName(handlerInput.requestEnvelope) === 'EsquecerIntent';
  },
  async handle(handlerInput) {
    const sessao = handlerInput.attributesManager.getSessionAttributes();
    const id = sessao.memoriaId || idDaMemoria(handlerInput.requestEnvelope);
    const ok = await memoria.apagar(id);
    handlerInput.attributesManager.setSessionAttributes({ memoriaId: id, memoriaCarregada: true, anteriores: [], history: [] });
    return handlerInput.responseBuilder
      .speak(ok ? 'Pronto, esqueci nossas conversas. Começamos do zero.' : 'Limpei esta conversa, mas não consegui apagar a memória salva agora.')
      .reprompt('O que você quer saber?')
      .withShouldEndSession(false)
      .getResponse();
  },
};

module.exports = EsquecerHandler;
