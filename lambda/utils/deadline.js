// Orçamento de tempo de um pedido da Alexa.
// Cada etapa pergunta quanto tempo sobra antes de começar.

function criarPrazo(orcamentoMs, agora = Date.now) {
  const inicio = agora();
  const fim = inicio + orcamentoMs;
  return {
    inicio,
    fim,
    restante() {
      return Math.max(0, fim - agora());
    },
    decorrido() {
      return agora() - inicio;
    },
    // Tempo para uma etapa: no máximo `teto`, deixando `reserva` para o que vem depois.
    fatia(teto, reserva = 0) {
      return Math.max(0, Math.min(teto, fim - agora() - reserva));
    },
  };
}

// Rejeita se a promessa não terminar em `ms`.
function comTimeout(promessa, ms, rotulo = 'etapa') {
  let timer;
  const limite = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(`${rotulo} passou de ${ms} ms`);
      err.code = 'JARVIS_TIMEOUT';
      reject(err);
    }, ms);
  });
  return Promise.race([promessa, limite]).finally(() => clearTimeout(timer));
}

module.exports = { criarPrazo, comTimeout };
