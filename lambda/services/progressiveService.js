// Progressive Response: a Alexa fala "Um momento" enquanto a IA pensa.
// É a "working phrase" do hermes-voice, do jeito que a Alexa permite.
// Só dispara se a resposta passar de AVISO_DEMORA_MS; perguntas rápidas não ouvem o aviso.
const logger = require('../utils/logger');

const FRASES = ['Um momento.', 'Deixa eu ver.', 'Só um instante.', 'Já te digo.'];

function enviar(handlerInput, frase) {
  const { requestEnvelope, serviceClientFactory } = handlerInput;
  if (!serviceClientFactory || !requestEnvelope.context || !requestEnvelope.context.System.apiAccessToken) {
    return Promise.resolve(false);
  }
  const client = serviceClientFactory.getDirectiveServiceClient();
  return client
    .enqueue({
      header: { requestId: requestEnvelope.request.requestId },
      directive: { type: 'VoicePlayer.Speak', speech: `<speak>${frase}</speak>` },
    })
    .then(() => true)
    .catch((err) => {
      logger.warn('Progressive response falhou', { erro: err.name || err.message });
      return false;
    });
}

// Agenda o aviso. Chame .cancelar() quando a resposta chegar e aguarde .terminou()
// antes de devolver a resposta final (a Lambda congela ao responder).
function agendarAviso(handlerInput, aposMs, frase) {
  let enviado = Promise.resolve(false);
  let disparou = false;
  const texto = frase || FRASES[Math.floor(Math.random() * FRASES.length)];
  const timer = setTimeout(() => {
    disparou = true;
    enviado = enviar(handlerInput, texto);
  }, aposMs);
  return {
    cancelar() {
      clearTimeout(timer);
    },
    disparou: () => disparou,
    terminou: () => enviado,
  };
}

module.exports = { enviar, agendarAviso, FRASES };
