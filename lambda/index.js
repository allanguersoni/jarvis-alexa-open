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
const sessionEndHandler = require('./handlers/sessionEndHandler');
const errorHandler = require('./handlers/errorHandler');

const builder = Alexa.SkillBuilders.custom()
  .addRequestHandlers(
    launchHandler,
    askHandler,
    buscarHandler,
    continuarHandler,
    esquecerHandler,
    helpHandler,
    cancelStopHandler,
    fallbackHandler,
    sessionEndHandler,
  )
  .addErrorHandlers(errorHandler)
  // Necessário para a Progressive Response ("Um momento").
  .withApiClient(new Alexa.DefaultApiClient())
  .withCustomUserAgent('jarvis-alexa/2.0');

// No deploy SAM o ID da skill vem do template; só ela pode chamar esta Lambda.
if (process.env.ALEXA_SKILL_ID) builder.withSkillId(process.env.ALEXA_SKILL_ID);

exports.handler = builder.lambda();
