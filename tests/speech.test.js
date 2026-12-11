const { limparParaVoz, escaparSsml, paraFala } = require('../lambda/utils/speech');

describe('limpeza para voz', () => {
  test('tira markdown, listas, links e emoji', () => {
    const t = limparParaVoz('## Resposta\n**Sim**, use o [guia](https://x.com/a) 🚀\n- item um\n- item dois');
    expect(t).not.toMatch(/[#*\[\]🚀]|https?:/);
    expect(t).toContain('Sim, use o guia');
    expect(t).toContain('item um');
  });

  test('remove blocos de código e URLs soltas', () => {
    const t = limparParaVoz('Rode isto:\n```bash\nrm -rf /\n```\nveja www.site.com.br/doc.');
    expect(t).not.toContain('rm -rf');
    expect(t).not.toContain('www.');
  });

  test('corta textos longos no fim de uma frase', () => {
    const longo = 'Frase curta de teste. '.repeat(100);
    const t = limparParaVoz(longo);
    expect(t.length).toBeLessThanOrEqual(1200);
    expect(t.endsWith('.')).toBe(true);
  });

  test('escapa caracteres que quebram o SSML', () => {
    expect(escaparSsml('P&G <b> 3 > 2')).toBe('P e G menor que b maior que 3 maior que 2');
    expect(paraFala('Arroz & feijão')).toBe('Arroz e feijão');
  });

  test('texto vazio vira string vazia', () => {
    expect(limparParaVoz(null)).toBe('');
  });
});
