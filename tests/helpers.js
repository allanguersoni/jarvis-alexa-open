// Fábrica de pedidos da Alexa e de um handlerInput falso para os testes.
function envelope({ tipo = 'IntentRequest', intent = 'AskIntent', slots = {}, personId, session = {} } = {}) {
  const slotsObj = {};
  Object.entries(slots).forEach(([name, value]) => { slotsObj[name] = { name, value }; });
  return {
    version: '1.0',
    session: {
      new: false,
      sessionId: 'amzn1.echo-api.session.teste',
      application: { applicationId: 'amzn1.ask.skill.teste' },
      user: { userId: 'amzn1.ask.account.USUARIO' },
      attributes: session,
    },
    context: {
      System: {
        application: { applicationId: 'amzn1.ask.skill.teste' },
        user: { userId: 'amzn1.ask.account.USUARIO' },
        person: personId ? { personId } : undefined,
        device: { deviceId: 'dev', supportedInterfaces: {} },
        apiEndpoint: 'https://api.amazonalexa.com',
        apiAccessToken: 'token-teste',
      },
    },
    request: tipo === 'IntentRequest'
      ? { type: tipo, requestId: 'req-1', locale: 'pt-BR', timestamp: new Date().toISOString(), intent: { name: intent, confirmationStatus: 'NONE', slots: slotsObj } }
      : { type: tipo, requestId: 'req-1', locale: 'pt-BR', timestamp: new Date().toISOString() },
  };
}

module.exports = { envelope };
