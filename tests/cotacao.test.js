const axios = require('axios');
const cotacao = require('../lambda/services/cotacaoService');
const { detectarBusca } = require('../lambda/services/searchService');

it('detecta pergunta de preço de cripto e moeda', () => {
  expect(cotacao.detectar('qual o preço do bitcoin hoje').nome).toBe('Bitcoin');
  expect(cotacao.detectar('quanto está o dólar').nome).toBe('Dólar');
  expect(cotacao.detectar('quem criou o bitcoin')).toBeNull();
  expect(cotacao.detectar('qual a capital da frança')).toBeNull();
  expect(cotacao.detectar('está o dólar')).not.toBeNull();
});

it('preço dispara a busca sem precisar dizer "pesquise"', () => {
  expect(detectarBusca('qual o valor do bitcoin')).toBeTruthy();
  expect(detectarBusca('quem descobriu o brasil')).toBeNull();
});

it('consultar devolve contexto com valores e cai para null se a API falhar', async () => {
  const original = axios.get;
  axios.get = async () => ({ data: { BTCBRL: { bid: '266239', pctChange: '-2.8', high: '275605', low: '262700', create_date: '2026-12-11 12:37:08' } } });
  const ok = await cotacao.consultar('preço do bitcoin');
  expect(ok.encontrou).toBe(true);
  expect(ok.contexto).toMatch(/Bitcoin em BRL/);
  axios.get = async () => { throw new Error('fora do ar'); };
  expect(await cotacao.consultar('preço do bitcoin')).toBeNull();
  axios.get = original;
});

it('detecta sem acento e usa a fonte de reserva quando a principal falha', async () => {
  expect(cotacao.detectar('quanto esta o dolar').nome).toBe('Dólar');
  const original = axios.get;
  axios.get = async (url) => {
    if (url.includes('awesomeapi')) throw new Error('429');
    return { data: { data: { amount: '265854.38' } } };
  };
  const r = await cotacao.consultar('qual o preço do bitcoin');
  expect(r.fonte).toBe('Coinbase');
  expect(r.contexto).toMatch(/Bitcoin em USD/);
  axios.get = original;
});
