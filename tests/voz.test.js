const fs = require('fs');
const path = require('path');
const voz = require('../lambda/features/voz');
const diversao = require('../lambda/features/diversao');
const quiz = require('../lambda/features/quiz');

describe('voz própria (áudios pré-gravados)', () => {
  const manifesto = JSON.parse(fs.readFileSync(path.join(__dirname, '../lambda/features/dados/vozes.json'), 'utf8'));
  beforeEach(() => { process.env.JARVIS_VOZ_CLONE = '1'; });
  afterEach(() => { delete process.env.JARVIS_VOZ_CLONE; });

  test('toda fala fixa tem áudio no manifesto', () => {
    const faltando = voz.segmentos().filter(s => !manifesto.clipes[voz.chave(s.texto)]);
    expect(faltando.map(s => s.texto)).toEqual([]);
  });

  test('piada vira <audio> e não sobra o texto', () => {
    const fala = diversao.piada({});
    const ssml = voz.trocar(fala);
    expect(ssml).toContain('<audio src="https://');
    expect(ssml.replace(/<audio[^>]*\/>/g, '').trim()).toBe('');
  });

  test('quiz inteiro (início, resposta certa e errada, fim) usa só áudio', () => {
    const sessao = {};
    let fala = quiz.iniciar(sessao);
    const saidas = [fala];
    for (let i = 0; i < 5; i++) {
      const certa = require('../lambda/features/dados/quiz').PERGUNTAS[sessao.quiz.atual].c;
      fala = quiz.responder(sessao, 'abc'[i % 2 ? certa : (certa + 1) % 3]);
      saidas.push(fala);
    }
    saidas.forEach(f => expect(voz.trocar(f).replace(/<audio[^>]*\/>/g, '').trim()).toBe(''));
  });

  test('charada: pergunta, acerto, erro e desistência', () => {
    const s = {};
    const p = diversao.charada(s);
    expect(voz.trocar(p).replace(/<audio[^>]*\/>/g, '').trim()).toBe('');
    expect(voz.trocar(diversao.chuteCharada(s, 'xyzabc')).replace(/<audio[^>]*\/>/g, '').trim()).toBe('');
    expect(voz.trocar(diversao.desistirCharada(s)).replace(/<audio[^>]*\/>/g, '').trim()).toBe('');
  });

  test('desligada ou texto desconhecido: devolve o texto como está', () => {
    expect(voz.trocar('Uma frase qualquer.')).toBe('Uma frase qualquer.');
    delete process.env.JARVIS_VOZ_CLONE;
    expect(voz.trocar('Quer outra?')).toBe('Quer outra?');
  });
});
