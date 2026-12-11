// Piada, charada, trava-língua e fato curioso: conteúdo fixo, responde na hora e sem repetir na sessão.
const { PIADAS, CHARADAS, TRAVA_LINGUAS, FATOS } = require('./dados/diversao');
const { norm, sortear, usados } = require('./util');

function piada(sessao) {
  return `${PIADAS[sortear(PIADAS.length, usados(sessao, 'piada'))]} Quer outra?`;
}

function travaLingua(sessao) {
  return `Tenta falar rápido: ${TRAVA_LINGUAS[sortear(TRAVA_LINGUAS.length, usados(sessao, 'trava'))]} Quer outro?`;
}

function fato(sessao) {
  return `${FATOS[sortear(FATOS.length, usados(sessao, 'fato'))]} Quer saber outro?`;
}

function charada(sessao) {
  const c = CHARADAS[sortear(CHARADAS.length, usados(sessao, 'charada'))];
  sessao.charada = { r: c.r, fala: c.fala };
  return `${c.p} Pode chutar, ou diga "desisto" para eu contar.`;
}

// Chute numa charada em andamento. Devolve null se não há charada.
function chuteCharada(sessao, texto) {
  if (!sessao.charada) return null;
  const t = ` ${norm(texto)} `;
  if (sessao.charada.r.some(r => t.includes(` ${r} `) || t.includes(r))) {
    const fala = sessao.charada.fala;
    sessao.charada = undefined;
    return `Acertou! Era ${fala}. Quer outra charada?`;
  }
  return 'Não é essa. Tenta de novo, ou diga "desisto".';
}

function desistirCharada(sessao) {
  if (!sessao.charada) return null;
  const fala = sessao.charada.fala;
  sessao.charada = undefined;
  return `A resposta era ${fala}. Quer outra charada?`;
}

module.exports = { piada, travaLingua, fato, charada, chuteCharada, desistirCharada };
