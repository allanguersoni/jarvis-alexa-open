// Lista de compras / tarefas por pessoa, salva no DynamoDB (registro "lista#<id>").
const memoria = require('../services/memoryService');
const { norm } = require('./util');
const { paraFala } = require('../utils/speech');

const MAX_ITENS = 50;

// Guarda o item como a pessoa falou (com acento, para a Alexa ler certo); compara sem acento.
function limparItem(t) {
  return String(t || '').toLowerCase()
    .replace(/(^|\s)(na|da|de|no|do|à|a|pra|para a|para)\s+(minha\s+)?(lista de compras|lista do mercado|lista)(?=\s|$)/gu, ' ')
    .replace(/(^|\s)(lista|por favor)(?=\s|$)/gu, ' ')
    .replace(/[^\p{L}\p{N} ,]+/gu, ' ')
    .replace(/\s+/g, ' ').trim();
}

function separar(texto) {
  return limparItem(texto).split(/\s*(?:,| e )\s*/).map(s => s.trim()).filter(s => s.length > 1);
}

const mesmo = (a, b) => norm(a) === norm(b);

function falar(itens) {
  if (itens.length === 1) return itens[0];
  return `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`;
}

async function adicionar(id, texto) {
  const novos = separar(texto);
  if (!novos.length) return 'Não entendi o que adicionar. Diga, por exemplo: adicione leite e pão na lista.';
  const itens = await memoria.lerLista(id);
  if (itens === null) return 'Não consegui acessar a sua lista agora. Tenta de novo daqui a pouco.';
  const jaTinha = novos.filter(n => itens.some(i => mesmo(i, n)));
  const entram = novos.filter(n => !itens.some(i => mesmo(i, n)));
  if (itens.length + entram.length > MAX_ITENS) return 'Sua lista está cheia. Esvazie um pouco antes de adicionar mais.';
  if (!entram.length) return `${paraFala(falar(jaTinha))} ${jaTinha.length === 1 ? 'já estava' : 'já estavam'} na lista.`;
  const ok = await memoria.salvarLista(id, [...itens, ...entram]);
  if (!ok) return 'Não consegui salvar na lista agora. Tenta de novo daqui a pouco.';
  const total = itens.length + entram.length;
  return `Adicionei ${paraFala(falar(entram))}. Agora são ${total} ${total === 1 ? 'item' : 'itens'} na lista.`;
}

async function remover(id, texto) {
  const alvos = separar(texto);
  if (!alvos.length) return 'Não entendi o que tirar. Diga, por exemplo: tire o leite da lista.';
  const itens = await memoria.lerLista(id);
  if (itens === null) return 'Não consegui acessar a sua lista agora. Tenta de novo daqui a pouco.';
  const tirados = [];
  const sobra = itens.filter((item) => {
    const ni = norm(item);
    const bate = alvos.some((a) => { const na = norm(a); return ni === na || ni.includes(na) || na.includes(ni); });
    if (bate) tirados.push(item);
    return !bate;
  });
  if (!tirados.length) return `Não achei ${paraFala(falar(alvos))} na lista.`;
  const ok = await memoria.salvarLista(id, sobra);
  if (!ok) return 'Não consegui salvar a lista agora. Tenta de novo daqui a pouco.';
  return `Tirei ${paraFala(falar(tirados))} da lista.${sobra.length ? '' : ' Agora ela está vazia.'}`;
}

async function ler(id) {
  const itens = await memoria.lerLista(id);
  if (itens === null) return 'Não consegui acessar a sua lista agora. Tenta de novo daqui a pouco.';
  if (!itens.length) return 'Sua lista está vazia. Diga "adicione leite na lista" para começar.';
  return `Sua lista tem ${itens.length} ${itens.length === 1 ? 'item' : 'itens'}: ${paraFala(falar(itens))}.`;
}

async function limpar(id) {
  const ok = await memoria.salvarLista(id, []);
  return ok ? 'Pronto, a lista está vazia.' : 'Não consegui limpar a lista agora. Tenta de novo daqui a pouco.';
}

module.exports = { adicionar, remover, ler, limpar, separar };
