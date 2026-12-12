// Voz própria: troca falas fixas (piadas, charadas, quiz...) por áudios pré-gravados (<audio>).
// O que não tiver áudio continua na voz da Alexa. Os áudios são gerados por scripts/gerar-vozes.js.
const crypto = require('crypto');
const { PIADAS, CHARADAS, TRAVA_LINGUAS, FATOS } = require('./dados/diversao');
const { TEMAS, PERGUNTAS } = require('./dados/quiz');

const RODADAS = 5;
const LETRAS = ['A', 'B', 'C'];

let manifesto = { base: '', clipes: {} };
try { manifesto = require('./dados/vozes.json'); } catch (e) { /* sem áudios ainda */ }

const chave = texto => crypto.createHash('sha1').update(String(texto).trim()).digest('hex').slice(0, 12);

// Lista de falas fixas. `dir` é a direção de emoção usada só na geração do áudio (não muda a chave).
function segmentos() {
  const lista = [];
  const add = (texto, dir = '') => lista.push({ texto, dir });

  PIADAS.forEach(p => {
    const i = p.indexOf('? ');
    add(p, i > 0 ? `${p.slice(0, i + 1)} ... ${p.slice(i + 2)}` : p);
  });
  add('Quer outra?', '[animado] Quer outra?');

  CHARADAS.forEach(c => {
    add(c.p, `[curioso] ${c.p}`);
    add(`Era ${c.fala}.`, `[animado] Era ${c.fala}.`);
    add(`A resposta era ${c.fala}.`, `A resposta era ${c.fala}.`);
  });
  add('Pode chutar, ou diga "desisto" para eu contar.', 'Pode chutar, ou diga desisto para eu contar.');
  add('Não é essa. Tenta de novo, ou diga "desisto".', '[gentil] Não é essa. Tenta de novo, ou diga desisto.');
  add('Quer outra charada?', '[animado] Quer outra charada?');

  add('Tenta falar rápido:', '[animado] Tenta falar rápido:');
  TRAVA_LINGUAS.forEach(t => add(t, t));
  add('Quer outro?', '[animado] Quer outro?');

  FATOS.forEach(f => add(f, `[curioso] ${f}`));
  add('Quer saber outro?', '[animado] Quer saber outro?');

  for (let n = 1; n <= RODADAS; n++) add(`Pergunta ${n} de ${RODADAS}.`, `Pergunta ${n} de ${RODADAS}.`);
  const nomes = [''].concat(Object.keys(TEMAS).map(id => ` de ${TEMAS[id].nome}`));
  nomes.forEach(nome => {
    const t = `Vamos jogar! Quiz${nome}, ${RODADAS} perguntas. Responda com A, B ou C.`;
    add(t, `[animado] ${t}`);
  });
  PERGUNTAS.forEach(q => {
    add(`${q.p} ${q.o.map((o, i) => `${LETRAS[i]}, ${o}`).join('. ')}.`, `[animado] ${q.p} ${q.o.map((o, i) => `${LETRAS[i]}, ${o}`).join('. ')}.`);
    add(`A certa era a ${LETRAS[q.c]}, ${q.o[q.c]}.`, `A certa era a ${LETRAS[q.c]}, ${q.o[q.c]}.`);
  });
  add('Acertou!', '[comemorando] Acertou!');
  add('Não foi dessa vez.', '[gentil] Não foi dessa vez.');
  add('Tudo bem.', '[gentil] Tudo bem.');
  for (let n = 0; n <= RODADAS; n++) add(`Fim do quiz! Você fez ${n} de ${RODADAS} pontos.`, `[animado] Fim do quiz! Você fez ${n} de ${RODADAS} pontos.`);
  add('Perfeito, você gabaritou!', '[comemorando] Perfeito, você gabaritou!');
  add('Mandou bem!', '[comemorando] Mandou bem!');
  add('Foi bom, vamos de novo para melhorar?', '[animado] Foi bom, vamos de novo para melhorar?');
  add('Quer jogar de novo?', '[animado] Quer jogar de novo?');

  // sem repetidos (mesmo texto = mesmo áudio)
  const vistos = new Set();
  return lista.filter(s => (vistos.has(s.texto) ? false : vistos.add(s.texto)));
}

const ligada = () => process.env.JARVIS_VOZ_CLONE === '1' && !!manifesto.base && Object.keys(manifesto.clipes).length > 0;

// Troca as falas fixas conhecidas por <audio>. Textos mais longos primeiro, para não quebrar frases maiores.
function trocar(fala) {
  if (!ligada() || !fala) return fala;
  const ordem = Object.entries(manifesto.clipes).sort((a, b) => b[1].length - a[1].length);
  let saida = fala;
  for (const [id, texto] of ordem) {
    if (saida.includes(texto)) saida = saida.split(texto).join(`<audio src="${manifesto.base}${id}.mp3"/>`);
  }
  return saida;
}

module.exports = { segmentos, chave, trocar, ligada };
