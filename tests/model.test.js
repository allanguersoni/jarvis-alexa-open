const fs = require('fs');
const path = require('path');

const modelo = JSON.parse(fs.readFileSync(path.join(__dirname, '../skill-package/interactionModels/custom/pt-BR.json'), 'utf8'));
const lm = modelo.interactionModel.languageModel;
const handlersDir = path.join(__dirname, '../lambda/handlers');
const codigoHandlers = fs.readdirSync(handlersDir).map(f => fs.readFileSync(path.join(handlersDir, f), 'utf8')).join('\n');

// Uma palavra só vale em modo de teste; para certificar/publicar a Amazon costuma exigir 2+ palavras.
test('nome de invocação válido (minúsculas, sem símbolos)', () => {
  expect(lm.invocationName).toMatch(/^[a-zà-ú]+( [a-zà-ú]+)*$/);
});

test('nenhuma frase repetida entre intents', () => {
  const todas = lm.intents.flatMap(i => i.samples.map(s => s.toLowerCase()));
  expect(new Set(todas).size).toBe(todas.length);
});

test('frases com slot usam um slot declarado e nenhuma frase é só o slot', () => {
  lm.intents.forEach((intent) => {
    const slots = new Set((intent.slots || []).map(s => s.name));
    intent.samples.forEach((s) => {
      (s.match(/\{(\w+)\}/g) || []).forEach(m => expect(slots.has(m.slice(1, -1))).toBe(true));
      if (!(intent.slots || []).some(x => x.type === 'TIPO_ATALHO')) expect(s.replace(/\{\w+\}/g, '').trim().length).toBeGreaterThan(0);
    });
  });
});

test('todo intent customizado tem handler', () => {
  lm.intents.filter(i => !i.name.startsWith('AMAZON.')).forEach((i) => {
    expect(codigoHandlers).toContain(`'${i.name}'`);
  });
});
