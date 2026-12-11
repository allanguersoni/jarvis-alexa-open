const { selecionarRota, classificarQuery } = require('../lambda/services/routerService');

test.each([
  ['oi', 'trivial'],
  ['qual a capital da frança', 'factual'],
  ['como faço deploy no kubernetes', 'tecnico'],
  ['meu filho não dorme direito', 'pessoal'],
  ['escreve um poema de bom dia', 'criativo'],
  ['vale a pena investir em bitcoin', 'raciocinio'],
  ['minha criança está com sono', 'pessoal'],
])('"%s" é %s', (q, cat) => {
  expect(classificarQuery(q)).toBe(cat);
});

test('"api" não casa dentro de "capital"', () => {
  expect(classificarQuery('qual a capital do japão')).toBe('factual');
});

test('tier e contexto pessoal', () => {
  expect(selecionarRota('qual a capital da frança')).toMatchObject({ tier: 'rapido', usarContextoPessoal: false });
  expect(selecionarRota('estratégia para minha carreira')).toMatchObject({ tier: 'inteligente', usarContextoPessoal: true });
  expect(selecionarRota('qual a capital da frança', 8).tier).toBe('inteligente');
});

test('pergunta de preço usa o modelo rápido (a cotação já vem pronta)', () => {
  const { selecionarRota } = require('../lambda/services/routerService');
  expect(selecionarRota('qual o preço do bitcoin').tier).toBe('rapido');
});
