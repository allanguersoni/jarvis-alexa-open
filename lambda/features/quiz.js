// Quiz de perguntas e respostas com pontuação. Perguntas fixas (ver dados/quiz.js): rápido e sem custo.
const { TEMAS, PERGUNTAS } = require('./dados/quiz');
const { norm, sortear, usados } = require('./util');

const RODADAS = 5;
const LETRAS = ['A', 'B', 'C'];

function acharTema(texto) {
  const t = ` ${norm(texto)} `;
  return Object.keys(TEMAS).find(id => TEMAS[id].palavras.some(p => t.includes(` ${p} `))) || null;
}

function sortearPergunta(sessao, quiz) {
  const candidatas = PERGUNTAS.map((q, i) => ({ q, i }))
    .filter(({ q }) => (!quiz.tema || q.t === quiz.tema) && (!quiz.facil || q.n === 1));
  const jaUsadas = usados(sessao, 'quiz');
  let livres = candidatas.filter(({ i }) => !jaUsadas.includes(i));
  if (!livres.length) { jaUsadas.length = 0; livres = candidatas; }
  const escolhida = livres[Math.floor(Math.random() * livres.length)];
  jaUsadas.push(escolhida.i);
  return escolhida.i;
}

function enunciar(quiz) {
  const q = PERGUNTAS[quiz.atual];
  const opcoes = q.o.map((texto, i) => `${LETRAS[i]}, ${texto}`).join('. ');
  return `Pergunta ${quiz.n} de ${RODADAS}. ${q.p} ${opcoes}.`;
}

function iniciar(sessao, textoTema = '', facil = false) {
  const tema = acharTema(textoTema);
  const quiz = { ativo: true, tema, facil: facil || /\b(crianca|facil|infantil)\b/.test(norm(textoTema)), n: 1, acertos: 0 };
  quiz.atual = sortearPergunta(sessao, quiz);
  sessao.quiz = quiz;
  sessao.modo = undefined;
  const nomeTema = tema ? ` de ${TEMAS[tema].nome}` : '';
  return `Vamos jogar! Quiz${nomeTema}, ${RODADAS} perguntas. Responda com A, B ou C. ${enunciar(quiz)}`;
}

// Descobre qual opção a pessoa escolheu: letra ("b", "letra b") ou o texto da opção ("a baleia azul").
function escolha(texto, pergunta) {
  const t = norm(texto).replace(/^(a resposta e |acho que e |eu acho que e |e |letra |opcao |alternativa |a letra |a opcao |a alternativa )+/, '').trim();
  const letras = { a: 0, b: 1, be: 1, c: 2, ce: 2, se: 2 };
  if (t in letras) return letras[t];
  // Várias opções podem ter começo igual ("mil novecentos e cinquenta" / "... e cinquenta e oito"): vence a mais longa que cabe.
  let porTexto = -1;
  let melhor = 0;
  pergunta.o.forEach((o, i) => {
    const on = norm(o).replace(/^(o|a|os|as) /, '');
    const casa = on && (t === on || t.includes(on) || (on.includes(t) && t.length >= 4));
    if (casa && on.length > melhor) { melhor = on.length; porTexto = i; }
  });
  return porTexto >= 0 ? porTexto : null;
}

function placar(sessao) {
  const q = sessao.quiz;
  if (!q || !q.ativo) return null;
  return `Você tem ${q.acertos} ${q.acertos === 1 ? 'ponto' : 'pontos'} depois de ${q.n - 1} ${q.n - 1 === 1 ? 'pergunta' : 'perguntas'}.`;
}

function proxima(sessao, prefixo) {
  const quiz = sessao.quiz;
  if (quiz.n >= RODADAS) {
    const total = quiz.acertos;
    sessao.quiz = undefined;
    const nota = total === RODADAS ? 'Perfeito, você gabaritou!' : total >= 3 ? 'Mandou bem!' : 'Foi bom, vamos de novo para melhorar?';
    return `${prefixo} Fim do quiz! Você fez ${total} de ${RODADAS} pontos. ${nota} Quer jogar de novo?`;
  }
  quiz.n += 1;
  quiz.atual = sortearPergunta(sessao, quiz);
  return `${prefixo} ${enunciar(quiz)}`;
}

// Resposta de uma pessoa. Devolve null se não há quiz em andamento.
function responder(sessao, texto) {
  const quiz = sessao.quiz;
  if (!quiz || !quiz.ativo) return null;
  const pergunta = PERGUNTAS[quiz.atual];
  const i = escolha(texto, pergunta);
  if (i === null) return 'Não entendi a opção. Diga A, B ou C. Para repetir a pergunta, diga "repete".';
  const certa = pergunta.c;
  if (i === certa) {
    quiz.acertos += 1;
    return proxima(sessao, 'Acertou!');
  }
  return proxima(sessao, `Não foi dessa vez. A certa era a ${LETRAS[certa]}, ${pergunta.o[certa]}.`);
}

function pular(sessao) {
  const quiz = sessao.quiz;
  if (!quiz || !quiz.ativo) return null;
  const pergunta = PERGUNTAS[quiz.atual];
  return proxima(sessao, `Tudo bem. A certa era a ${LETRAS[pergunta.c]}, ${pergunta.o[pergunta.c]}.`);
}

function repetir(sessao) {
  const quiz = sessao.quiz;
  return quiz && quiz.ativo ? enunciar(quiz) : null;
}

function sair(sessao) {
  const quiz = sessao.quiz;
  if (!quiz || !quiz.ativo) return null;
  sessao.quiz = undefined;
  return `Quiz encerrado. Você fez ${quiz.acertos} ${quiz.acertos === 1 ? 'ponto' : 'pontos'}. Quando quiser jogar de novo, é só pedir.`;
}

module.exports = { iniciar, responder, pular, repetir, sair, placar, acharTema, escolha, RODADAS };
