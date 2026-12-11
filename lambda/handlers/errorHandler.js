const logger = require('../utils/logger');

// Qualquer exceção não tratada: fala algo útil em vez de "houve um problema com a skill".
const ErrorHandler = {
  canHandle() {
    return true;
  },
  handle(handlerInput, error) {
    logger.error('Erro não tratado', { mensagem: error && error.message, pilha: error && error.stack && error.stack.split('\n').slice(0, 3).join(' | ') });
    return handlerInput.responseBuilder
      .speak('Tive um problema aqui dentro. Pode tentar de novo?')
      .reprompt('Pode tentar de novo.')
      .withShouldEndSession(false)
      .getResponse();
  },
};

module.exports = ErrorHandler;
