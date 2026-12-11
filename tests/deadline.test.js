const { criarPrazo, comTimeout } = require('../lambda/utils/deadline');

test('fatia respeita teto e reserva', () => {
  let t = 1000;
  const prazo = criarPrazo(6500, () => t);
  expect(prazo.restante()).toBe(6500);
  expect(prazo.fatia(2500, 3500)).toBe(2500);
  t += 5000;
  expect(prazo.restante()).toBe(1500);
  expect(prazo.fatia(2500, 3500)).toBe(0);
  expect(prazo.fatia(Infinity, 500)).toBe(1000);
  t += 9999;
  expect(prazo.restante()).toBe(0);
});

test('comTimeout rejeita com código próprio', async () => {
  await expect(comTimeout(new Promise(() => {}), 20, 'teste')).rejects.toMatchObject({ code: 'JARVIS_TIMEOUT' });
  await expect(comTimeout(Promise.resolve(7), 50)).resolves.toBe(7);
});
