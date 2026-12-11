// A IA não tem relógio. Sem isto ela erra "que dia é hoje" e "quanto falta para sexta".
const { FUSO, CIDADE } = require('../config/settings');

function agoraPorExtenso(data = new Date(), fuso = FUSO) {
  const dia = new Intl.DateTimeFormat('pt-BR', {
    timeZone: fuso,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(data);
  const hora = new Intl.DateTimeFormat('pt-BR', {
    timeZone: fuso,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(data);
  return `Agora é ${dia}, ${hora} (horário de ${CIDADE}).`;
}

module.exports = { agoraPorExtenso };
