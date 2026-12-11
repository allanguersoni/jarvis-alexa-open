// Jarvis v2 — entrada da Lambda (serve tanto para Alexa-hosted quanto para SAM).
const Alexa = require('ask-sdk-core');
const launchHandler = require('./handlers/launchHandler');
const askHandler = require('./handlers/askHandler');
const buscarHandler = require('./handlers/buscarHandler');
const continuarHandler = require('./handlers/continuarHandler');
const esquecerHandler = require('./handlers/esquecerHandler');
const helpHandler = require('./handlers/helpHandler');
const cancelStopHandler = require('./handlers/cancelStopHandler');
const fallbackHandler = require('./handlers/fallbackHandler');
const recursosHandlers = require('./handlers/recursosHandlers');
const sessionEndHandler = require('./handlers/sessionEndHandler');
const errorHandler = require('./handlers/errorHandler');

const logger = require('./utils/logger');

// Registra só o tipo de pedido (nunca o que a pessoa disse). Ajuda a ver se o pedido chegou e qual intenção a Alexa entendeu.
const LogDoPedido = {
  process(handlerInput) {
    const r = handlerInput.requestEnvelope.request;
    logger.info('Pedido', { tipo: r.type, intent: r.intent && r.intent.name, locale: r.locale, novaSessao: Boolean(handlerInput.requestEnvelope.session && handlerInput.requestEnvelope.session.new) });
  },
};

const builder = Alexa.SkillBuilders.custom()
  .addRequestHandlers(
    launchHandler,
    ...recursosHandlers,
    askHandler,
    buscarHandler,
    continuarHandler,
    esquecerHandler,
    helpHandler,
    cancelStopHandler,
    fallbackHandler,
    sessionEndHandler,
  )
  .addRequestInterceptors(LogDoPedido)
  .addErrorHandlers(errorHandler)
  // Necessário para a Progressive Response ("Um momento").
  .withApiClient(new Alexa.DefaultApiClient())
  .withCustomUserAgent('jarvis-alexa/2.1');

// No deploy SAM o ID da skill vem do template; só ela pode chamar esta Lambda.
if (process.env.ALEXA_SKILL_ID) builder.withSkillId(process.env.ALEXA_SKILL_ID);

// Handler assíncrono (o formato com callback não existe mais a partir do Node 24).
const skill = builder.create();
exports.handler = async (event, context) => skill.invoke(event, context);
