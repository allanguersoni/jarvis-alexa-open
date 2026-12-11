const memoria = require('../lambda/services/memoryService');

const lib = {
  GetCommand: function G(i) { this.tipo = 'get'; this.input = i; },
  PutCommand: function P(i) { this.tipo = 'put'; this.input = i; },
  DeleteCommand: function D(i) { this.tipo = 'del'; this.input = i; },
};

afterEach(() => { delete process.env.DYNAMODB_PERSISTENCE_TABLE_NAME; delete process.env.MEMORY_TABLE; });

test('sem tabela configurada, segue sem memória', async () => {
  const m = await memoria.carregar('id1');
  expect(m.historico).toEqual([]);
  expect(await memoria.salvar({ id: 'id1', historico: [] })).toBe(false);
});

test('usa a tabela da skill Alexa-hosted e grava TTL', async () => {
  process.env.DYNAMODB_PERSISTENCE_TABLE_NAME = 'tabela-hosted';
  const send = jest.fn(async (cmd) => (cmd.tipo === 'get' ? { Item: { id: 'id1', historico: [{ role: 'user', content: 'a' }], turnos: 2 } } : {}));
  memoria._usarCliente({ send }, lib);
  const m = await memoria.carregar('id1');
  expect(m.turnos).toBe(2);
  await memoria.salvar({ id: 'id1', historico: new Array(30).fill({ role: 'user', content: 'x' }), turnos: 3 });
  const put = send.mock.calls[1][0].input;
  expect(put.TableName).toBe('tabela-hosted');
  expect(put.Item.historico).toHaveLength(12);
  expect(put.Item.ttl).toBeGreaterThan(Date.now() / 1000);
});

test('DynamoDB lento não trava a conversa', async () => {
  process.env.MEMORY_TABLE = 'tabela-sam';
  memoria._usarCliente({ send: () => new Promise(() => {}) }, lib);
  const inicio = Date.now();
  const m = await memoria.carregar('id1', 150);
  expect(Date.now() - inicio).toBeLessThan(1000);
  expect(m.historico).toEqual([]);
});
