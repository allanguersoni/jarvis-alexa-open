jest.mock('../lambda/services/memoryService', () => ({
  carregar: jest.fn(async id => ({ id, historico: [], turnos: 0 })),
  salvar: jest.fn(async () => true),
  apagar: jest.fn(async () => true),
  registrarUso: jest.fn(async () => 1),
  lerLista: jest.fn(),
  salvarLista: jest.fn(async () => true),
}));
jest.mock('../lambda/services/llmService', () => ({
  responder: jest.fn(async () => ({ ok: true, texto: 'Era uma vez um dragão.', provedor: 'x' })),
  mensagemDeErro: () => 'erro',
}));
jest.mock('axios');

const axios = require('axios');
const memoria = require('../lambda/services/memoryService');
const llm = require('../lambda/services/llmService');
const { handler } = require('../lambda/index');
const { envelope } = require('./helpers');
const quiz = require('../lambda/features/quiz');
const lista = require('../lambda/features/lista');
const persona = require('../lambda/features/persona');
const diversao = require('../lambda/features/diversao');
const clima = require('../lambda/features/clima');
const { PERGUNTAS } = require('../lambda/features/dados/quiz');
const { CHARADAS } = require('../lambda/features/dados/diversao');

const fala = r => r.response.outputSpeech.ssml;

function atalho(id, session = {}) {
  const e = envelope({ intent: 'AtalhoIntent', slots: { atalho: 'x' }, session });
  e.request.intent.slots.atalho.resolutions = { resolutionsPerAuthority: [{ status: { code: 'ER_SUCCESS_MATCH' }, values: [{ value: { id } }] }] };
  return e;
}

beforeEach(() => { jest.clearAllMocks(); });

describe('banco de perguntas', () => {
  test('toda pergunta tem 3 opções e resposta válida', () => {
    PERGUNTAS.forEach((q) => {
      expect(q.o).toHaveLength(3);
      expect(q.c).toBeGreaterThanOrEqual(0);
      expect(q.c).toBeLessThan(3);
    });
  });
});

describe('quiz', () => {
  test('joga 5 rodadas, conta pontos e encerra', () => {
    const s = {};
    expect(quiz.iniciar(s, 'animais')).toMatch(/Pergunta 1 de 5/);
    let ultima = '';
    for (let i = 0; i < 5; i += 1) {
      const certa = ['a', 'b', 'c'][PERGUNTAS[s.quiz.atual].c];
      ultima = quiz.responder(s, `letra ${certa}`);
    }
    expect(ultima).toMatch(/Fim do quiz! Você fez 5 de 5/);
    expect(s.quiz).toBeUndefined();
  });

  test('erro mostra a certa; aceita o texto da opção; entende "bê"', () => {
    const s = {};
    quiz.iniciar(s);
    const q = PERGUNTAS[s.quiz.atual];
    const errada = ['a', 'b', 'c'].find((_, i) => i !== q.c);
    expect(quiz.responder(s, errada)).toMatch(/Não foi dessa vez/);
    const q2 = PERGUNTAS[s.quiz.atual];
    expect(quiz.responder(s, q2.o[q2.c])).toMatch(/Acertou/);
    expect(quiz.escolha('bê', q2)).toBe(1);
    expect(quiz.escolha('blablabla', q2)).toBeNull();
  });

  test('tema é reconhecido e não repete pergunta na sessão', () => {
    expect(quiz.acharTema('de animais')).toBe('animais');
    expect(quiz.acharTema('filmes e desenhos')).toBe('cinema');
    const s = {};
    quiz.iniciar(s, 'animais');
    expect(PERGUNTAS[s.quiz.atual].t).toBe('animais');
  });

  test('modo fácil só sorteia nível 1; sair encerra', () => {
    const s = {};
    quiz.iniciar(s, '', true);
    expect(PERGUNTAS[s.quiz.atual].n).toBe(1);
    expect(quiz.sair(s)).toMatch(/encerrado/);
    expect(quiz.responder(s, 'a')).toBeNull();
  });
});

describe('lista', () => {
  test('adiciona vários itens e ignora "na lista"', async () => {
    memoria.lerLista.mockResolvedValue(['leite']);
    const r = await lista.adicionar('u1', 'pão e ovos na lista');
    expect(memoria.salvarLista).toHaveBeenCalledWith('u1', ['leite', 'pão', 'ovos']);
    expect(r).toMatch(/Adicionei pão e ovos/);
  });

  test('não duplica (sem acento), concorda o plural e mantém o acento', async () => {
    memoria.lerLista.mockResolvedValue(['leite', 'pão']);
    expect(await lista.adicionar('u1', 'pao e leite')).toMatch(/já estavam na lista/);
    expect(memoria.salvarLista).not.toHaveBeenCalled();
    expect(await lista.adicionar('u1', 'pão')).toMatch(/já estava na lista/);
  });

  test('remove por parte do nome, lê e avisa quando falha o banco', async () => {
    memoria.lerLista.mockResolvedValue(['leite integral', 'pao']);
    expect(await lista.remover('u1', 'leite')).toMatch(/Tirei leite integral/);
    expect(memoria.salvarLista).toHaveBeenCalledWith('u1', ['pao']);
    expect(await lista.ler('u1')).toMatch(/2 itens/);
    memoria.lerLista.mockResolvedValue(null);
    expect(await lista.ler('u1')).toMatch(/Não consegui acessar/);
  });
});

describe('clima', () => {
  test('monta a resposta com temperatura e chuva', async () => {
    axios.get.mockImplementation(async (url) => {
      if (url.includes('geocoding')) return { data: { results: [{ name: 'Belo Horizonte', latitude: 1, longitude: 2, population: 10 }] } };
      return { data: { current: { temperature_2m: 23.6, apparent_temperature: 25.9, weather_code: 61 }, daily: { temperature_2m_max: [28, 27], temperature_2m_min: [19, 18], precipitation_probability_max: [70, 10], weather_code: [61, 1] } } };
    });
    const r = await clima.consultar('Belo Horizonte');
    expect(r).toMatch(/faz 24 graus/);
    expect(r).toMatch(/70 por cento de chance de chuva/);
    expect(r).toMatch(/chuva fraca/);
  });

  test('cidade inexistente e falha de rede têm resposta amigável', async () => {
    axios.get.mockResolvedValue({ data: { results: [] } });
    expect(await clima.consultar('Xxyyzz')).toMatch(/Não achei a cidade/);
    axios.get.mockRejectedValue(new Error('rede'));
    expect(await clima.consultar('Rio')).toMatch(/Não consegui ver o clima/);
  });
});

describe('diversão', () => {
  test('piada não repete até acabar; charada aceita o chute certo', () => {
    const s = {};
    const vistas = new Set();
    for (let i = 0; i < 6; i += 1) vistas.add(diversao.piada(s));
    expect(vistas.size).toBe(6);
    diversao.charada(s);
    expect(diversao.chuteCharada(s, 'sei lá')).toMatch(/Não é essa/);
    const certa = s.charada.r[0];
    expect(CHARADAS.some(c => c.r[0] === certa)).toBe(true);
    expect(diversao.chuteCharada(s, `é ${certa}`)).toMatch(/Acertou/);
    expect(s.charada).toBeUndefined();
  });
});

describe('personalidade', () => {
  test('envolve em prosody; voz só com JARVIS_VOZES=1', () => {
    expect(persona.achar('um pirata')).toBe('pirata');
    expect(persona.achar('o J.A.R.V.I.S. do homem de ferro'.toLowerCase().replace(/\./g, ' ').replace(/\s+/g, ' '))).toBe('jarvis');
    expect(persona.envolver('x', 'jarvis')).toContain('pitch="low"');
    expect(persona.envolver('oi', 'pirata')).toBe('<prosody rate="90%" pitch="low">oi</prosody>');
    expect(persona.envolver('oi', undefined)).toBe('oi');
    process.env.JARVIS_VOZES = '1';
    expect(persona.envolver('oi', 'pirata')).toContain('<voice name="Ricardo">');
    delete process.env.JARVIS_VOZES;
  });
});

describe('pela Lambda (intents do modelo de voz)', () => {
  test('atalho de piada responde sem chamar a IA', async () => {
    const r = await handler(atalho('piada'), {});
    expect(fala(r)).toMatch(/Quer outra\?/);
    expect(llm.responder).not.toHaveBeenCalled();
  });

  test('persona pirata muda a voz das respostas seguintes (SSML) e instrui a IA', async () => {
    const r1 = await handler(envelope({ intent: 'PersonaIntent', slots: { estilo: 'um pirata' } }), {});
    expect(fala(r1)).toMatch(/pirata/);
    const sessao = r1.sessionAttributes;
    expect(sessao.persona).toBe('pirata');
    const r2 = await handler(envelope({ intent: 'AskIntent', slots: { query: 'o que é dns' }, session: sessao }), {});
    expect(fala(r2)).toContain('<prosody rate="90%" pitch="low">');
    const msgs = llm.responder.mock.calls[0][0];
    expect(msgs[0].content).toMatch(/pirata/);
  });

  test('historinha ativa o modo e a IA recebe a instrução infantil; "e então" continua', async () => {
    const r1 = await handler(envelope({ intent: 'HistoriaIntent', slots: { tema: 'um dragão' } }), {});
    expect(r1.sessionAttributes.modo.tipo).toBe('historia');
    expect(llm.responder.mock.calls[0][0][0].content).toMatch(/MODO HISTÓRIA INFANTIL/);
    const r2 = await handler(envelope({ intent: 'ContinuarIntent', slots: { resposta: 'ele voa' }, session: r1.sessionAttributes }), {});
    const ultima = llm.responder.mock.calls[1][0].slice(-1)[0].content;
    expect(ultima).toMatch(/A criança sugeriu: ele voa/);
    expect(fala(r2)).toMatch(/dragão/);
  });

  test('quiz pela Lambda: inicia, responde com letra e guarda o estado na sessão', async () => {
    const r1 = await handler(envelope({ intent: 'QuizIntent', slots: { tema: 'animais' } }), {});
    expect(fala(r1)).toMatch(/Pergunta 1 de 5/);
    expect(r1.sessionAttributes.quiz.ativo).toBe(true);
    const r2 = await handler(atalho('letra_a', r1.sessionAttributes), {});
    expect(fala(r2)).toMatch(/Acertou|Não foi dessa vez/);
    expect(llm.responder).not.toHaveBeenCalled();
  });

  test('lista pela Lambda usa o id da pessoa', async () => {
    memoria.lerLista.mockResolvedValue([]);
    const r = await handler(envelope({ intent: 'ListaAdicionarIntent', slots: { item: 'leite' } }), {});
    expect(fala(r)).toMatch(/Adicionei leite/);
    expect(memoria.salvarLista).toHaveBeenCalledWith('amzn1.ask.account.USUARIO', ['leite']);
  });

  test('"repete" devolve a última fala', async () => {
    const r1 = await handler(atalho('fato'), {});
    const r2 = await handler(atalho('repetir', r1.sessionAttributes), {});
    expect(fala(r2)).toBe(fala(r1));
  });
});

describe('identidade em Echo compartilhada', () => {
  test('outra pessoa na mesma sessão não ouve a última fala, nem herda quiz e personalidade', async () => {
    const a = await handler(envelope({ intent: 'PersonaIntent', slots: { estilo: 'pirata' }, personId: 'amzn1.ask.person.A' }), {});
    const q = await handler(envelope({ intent: 'QuizIntent', slots: { tema: 'animais' }, personId: 'amzn1.ask.person.A', session: a.sessionAttributes }), {});
    expect(q.sessionAttributes.quiz.ativo).toBe(true);
    const b = await handler(envelope({ intent: 'AtalhoIntent', slots: { atalho: 'x' }, personId: 'amzn1.ask.person.B', session: q.sessionAttributes }), {});
    // atalho sem id reconhecido: resposta genérica, sem a fala da pessoa A
    expect(fala(b)).not.toMatch(/Pergunta 1 de 5/);
    expect(b.sessionAttributes.quiz).toBeUndefined();
    expect(b.sessionAttributes.persona).toBeUndefined();
    const rep = envelope({ intent: 'AtalhoIntent', slots: { atalho: 'x' }, personId: 'amzn1.ask.person.B', session: q.sessionAttributes });
    rep.request.intent.slots.atalho.resolutions = { resolutionsPerAuthority: [{ status: { code: 'ER_SUCCESS_MATCH' }, values: [{ value: { id: 'repetir' } }] }] };
    const r = await handler(rep, {});
    expect(fala(r)).toMatch(/Ainda não falei nada/);
  });
});
