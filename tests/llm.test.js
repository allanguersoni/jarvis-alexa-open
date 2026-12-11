jest.mock('axios');
const axios = require('axios');
const { criarPrazo } = require('../lambda/utils/deadline');
const secrets = require('../lambda/utils/secrets');
const llm = require('../lambda/services/llmService');

const msgs = [{ role: 'system', content: 's' }, { role: 'user', content: 'oi' }];
const ok = (texto, model = 'm') => ({ data: { model, choices: [{ message: { content: texto } }], usage: {} } });
const erroHttp = (status) => Object.assign(new Error(`HTTP ${status}`), { response: { status } });

// Isolamento: o teste nunca pode usar chaves reais que existam no ambiente de quem roda.
const CHAVES = ['OPENROUTER', 'DEEPSEEK', 'GROQ', 'GEMINI', 'OPENAI', 'ANTHROPIC', 'MISTRAL', 'TAVILY'].map(n => `${n}_API_KEY`);
const VARS = ['JARVIS_PROVIDERS', ...Object.keys(process.env).filter(k => /^JARVIS_(MODEL_|DEEPSEEK_MODEL)/.test(k))];

beforeEach(() => {
  CHAVES.concat(VARS).forEach(k => delete process.env[k]);
  axios.post.mockReset();
  secrets._limparCache();
  process.env.OPENROUTER_API_KEY = 'or-key';
  process.env.DEEPSEEK_API_KEY = 'ds-key';
});
afterAll(() => {
  delete process.env.OPENROUTER_API_KEY;
  delete process.env.DEEPSEEK_API_KEY;
});

test('OpenRouter recebe a lista de modelos e raciocínio mínimo, com timeout do orçamento', async () => {
  axios.post.mockResolvedValueOnce(ok('Paris.'));
  const prazo = criarPrazo(6500);
  const r = await llm.responder(msgs, { tier: 'rapido', prazo, reservaMs: 500 });
  expect(r).toMatchObject({ ok: true, texto: 'Paris.', provedor: 'openrouter' });
  const [url, body, cfg] = axios.post.mock.calls[0];
  expect(url).toContain('openrouter.ai');
  expect(Array.isArray(body.models)).toBe(true);
  expect(body.models.length).toBeGreaterThan(1);
  expect(body.reasoning).toEqual({ effort: 'minimal', exclude: true });
  expect(cfg.timeout).toBeLessThanOrEqual(6000);
  expect(cfg.headers.Authorization).toBe('Bearer or-key');
});

test('se o OpenRouter falhar, tenta DeepSeek direto com thinking desligado', async () => {
  axios.post.mockRejectedValueOnce(erroHttp(429)).mockResolvedValueOnce(ok('Resposta DS'));
  const r = await llm.responder(msgs, { prazo: criarPrazo(6500) });
  expect(r).toMatchObject({ ok: true, provedor: 'deepseek' });
  const [url, body] = axios.post.mock.calls[1];
  expect(url).toBe('https://api.deepseek.com/chat/completions');
  expect(body.thinking).toEqual({ type: 'disabled' });
  expect(body.model).toBe('deepseek-flash');
});

test('sem tempo sobrando não começa outra chamada', async () => {
  let t = 0;
  const prazo = criarPrazo(6500, () => t);
  axios.post.mockImplementationOnce(async () => { t = 5200; throw erroHttp(503); });
  const r = await llm.responder(msgs, { prazo, reservaMs: 500 });
  expect(axios.post).toHaveBeenCalledTimes(1);
  expect(r).toMatchObject({ ok: false, erro: 'provedor' });
});

test('sem nenhuma chave, explica que falta configurar', async () => {
  delete process.env.OPENROUTER_API_KEY;
  delete process.env.DEEPSEEK_API_KEY;
  const r = await llm.responder(msgs, { prazo: criarPrazo(6500) });
  expect(axios.post).not.toHaveBeenCalled();
  expect(r).toMatchObject({ ok: false, erro: 'sem_chave' });
  expect(llm.mensagemDeErro(r.erro)).toMatch(/chave/);
});

test('classifica erros', () => {
  expect(llm.classificarErro(Object.assign(new Error('timeout of 10ms exceeded'), { code: 'ECONNABORTED' }))).toBe('timeout');
  expect(llm.classificarErro(erroHttp(401))).toBe('auth');
  expect(llm.classificarErro(erroHttp(402))).toBe('sem_credito');
  expect(llm.classificarErro(erroHttp(404))).toBe('modelo');
});

describe('vários provedores', () => {
  const TODAS = ['GROQ_API_KEY', 'GEMINI_API_KEY', 'OPENAI_API_KEY', 'ANTHROPIC_API_KEY', 'MISTRAL_API_KEY'];
  afterEach(() => { TODAS.forEach(k => delete process.env[k]); delete process.env.JARVIS_PROVIDERS; });

  test('JARVIS_PROVIDERS define a ordem e só entram provedores com chave', async () => {
    process.env.GROQ_API_KEY = 'g-key';
    process.env.OPENAI_API_KEY = 'o-key';
    process.env.JARVIS_PROVIDERS = 'openai,mistral,groq';
    axios.post.mockRejectedValueOnce(erroHttp(503)).mockResolvedValueOnce(ok('Via Groq'));
    const r = await llm.responder(msgs, { prazo: criarPrazo(6500) });
    expect(r).toMatchObject({ ok: true, provedor: 'groq', texto: 'Via Groq' });
    expect(axios.post.mock.calls[0][0]).toContain('api.openai.com');
    expect(axios.post.mock.calls[0][1].max_completion_tokens).toBeGreaterThan(0);
    expect(axios.post.mock.calls[1][0]).toContain('api.groq.com');
    expect(axios.post).toHaveBeenCalledTimes(2); // mistral não tem chave: nem tenta a rede
  });

  test('o modelo pode ser trocado por variável de ambiente', async () => {
    process.env.GEMINI_API_KEY = 'gm-key';
    process.env.JARVIS_PROVIDERS = 'gemini';
    process.env.JARVIS_MODEL_GEMINI = 'gemini-meu-modelo';
    axios.post.mockResolvedValueOnce(ok('ok'));
    await llm.responder(msgs, { prazo: criarPrazo(6500) });
    expect(axios.post.mock.calls[0][1].model).toBe('gemini-meu-modelo');
    delete process.env.JARVIS_MODEL_GEMINI;
  });
});

test('resposta vazia do primeiro modelo: tenta o seguinte do mesmo provedor', async () => {
  axios.post
    .mockResolvedValueOnce({ data: { model: 'pensador', choices: [{ message: { content: '' } }], usage: {} } })
    .mockResolvedValueOnce(ok('Agora sim.'));
  const r = await llm.responder(msgs, { prazo: criarPrazo(6500) });
  expect(r).toMatchObject({ ok: true, texto: 'Agora sim.', provedor: 'openrouter' });
  expect(axios.post.mock.calls[1][1].models).toEqual(axios.post.mock.calls[0][1].models.slice(1));
});
