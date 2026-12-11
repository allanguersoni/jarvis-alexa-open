jest.mock('axios');
const axios = require('axios');
const secrets = require('../lambda/utils/secrets');
const { buscar } = require('../lambda/services/searchService');

beforeEach(() => {
  axios.post.mockReset();
  secrets._limparCache();
  process.env.TAVILY_API_KEY = 't-key';
  axios.post.mockResolvedValue({ data: { answer: 'x', results: [] } });
});
afterAll(() => { delete process.env.TAVILY_API_KEY; });

test('cotação do dólar não fica presa a sites de cripto', async () => {
  await buscar('a cotação do dólar hoje');
  expect(axios.post.mock.calls[0][1].include_domains).toBeUndefined();
});

test('bitcoin usa os sites de cripto', async () => {
  await buscar('o valor do bitcoin hoje');
  expect(axios.post.mock.calls[0][1].include_domains).toContain('coingecko.com');
});

test('sem chave Tavily não chama a rede', async () => {
  delete process.env.TAVILY_API_KEY; secrets._limparCache();
  expect(await buscar('qualquer coisa')).toBeNull();
  expect(axios.post).not.toHaveBeenCalled();
});
