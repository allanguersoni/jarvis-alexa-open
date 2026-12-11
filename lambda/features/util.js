// Ferramentas comuns dos recursos (lista, clima, quiz, diversão...).
const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

// Sorteia um índice que ainda não saiu nesta sessão; quando acabam, recomeça.
function sortear(tamanho, usadas = []) {
  let livres = [];
  for (let i = 0; i < tamanho; i += 1) if (!usadas.includes(i)) livres.push(i);
  if (!livres.length) { usadas.length = 0; livres = Array.from({ length: tamanho }, (_, i) => i); }
  const i = livres[Math.floor(Math.random() * livres.length)];
  usadas.push(i);
  return i;
}

function usados(sessao, chave) {
  sessao.usados = sessao.usados || {};
  sessao.usados[chave] = sessao.usados[chave] || [];
  return sessao.usados[chave];
}

module.exports = { norm, sortear, usados };
