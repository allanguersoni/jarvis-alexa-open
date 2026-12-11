const Alexa = require('ask-sdk-core');
const recursos = require('../features');

function intent(nome, tratar) {
  return {
    canHandle(handlerInput) {
      return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
        && Alexa.getIntentName(handlerInput.requestEnvelope) === nome;
    },
    handle(handlerInput) {
      return recursos.executar(handlerInput, ctx => tratar(ctx, handlerInput.requestEnvelope));
    },
  };
}

const slot = (env, nome) => (Alexa.getSlotValue(env, nome) || '').trim();

// O slot "atalho" tem sinônimos: o que vale é o id do valor reconhecido (ex.: "piada", "letra_b").
function idDoAtalho(env) {
  const s = Alexa.getSlot(env, 'atalho');
  const auth = s && s.resolutions && s.resolutions.resolutionsPerAuthority && s.resolutions.resolutionsPerAuthority[0];
  const valor = auth && auth.status && auth.status.code === 'ER_SUCCESS_MATCH' && auth.values && auth.values[0];
  return valor ? valor.value.id : null;
}

module.exports = [
  intent('AtalhoIntent', (ctx, env) => recursos.atalho(ctx, idDoAtalho(env))),
  intent('ListaAdicionarIntent', async (ctx, env) => ({ fala: await recursos.lista.adicionar(ctx.id, slot(env, 'item')) })),
  intent('ListaRemoverIntent', async (ctx, env) => ({ fala: await recursos.lista.remover(ctx.id, slot(env, 'item')) })),
  intent('ClimaIntent', async (ctx, env) => ({ fala: await recursos.clima.consultar(slot(env, 'cidade')) })),
  intent('PersonaIntent', (ctx, env) => recursos.mudarPersona(ctx.sessao, slot(env, 'estilo'))),
  intent('HistoriaIntent', (ctx, env) => recursos.comecarHistoria(ctx.sessao, slot(env, 'tema'))),
  intent('QuizIntent', (ctx, env) => ({ fala: recursos.quiz.iniciar(ctx.sessao, slot(env, 'tema')) })),
  intent('RespostaIntent', (ctx, env) => recursos.resposta(ctx, slot(env, 'resposta'))),
];
