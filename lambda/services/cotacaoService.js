// Cotações em tempo real (moedas e cripto) direto da AwesomeAPI: grátis, sem chave, ~100 ms.
// Para perguntas de preço isso é mais rápido e mais exato que uma busca na web.
const axios = require('axios');
const logger = require('../utils/logger');

const URL_BASE = 'https://economia.awesomeapi.com.br/json/last/';

// regex → pares consultados (o primeiro vira a resposta principal)
const ATIVOS = [
  { regex: /\b(bitcoin|btc)\b/i, nome: 'Bitcoin', sym: 'BTC', cripto: true, pares: ['BTC-BRL', 'BTC-USD'] },
  { regex: /\b(ethereum|ether|eth)\b/i, nome: 'Ethereum', sym: 'ETH', cripto: true, pares: ['ETH-BRL', 'ETH-USD'] },
  { regex: /\b(litecoin|ltc)\b/i, nome: 'Litecoin', sym: 'LTC', cripto: true, pares: ['LTC-BRL', 'LTC-USD'] },
  { regex: /\b(dogecoin|doge)\b/i, nome: 'Dogecoin', sym: 'DOGE', cripto: true, pares: ['DOGE-BRL', 'DOGE-USD'] },
  { regex: /\b(dolar|usd)\b/i, nome: 'Dólar', sym: 'USD', cripto: false, pares: ['USD-BRL'] },
  { regex: /\b(euro|eur)\b/i, nome: 'Euro', sym: 'EUR', cripto: false, pares: ['EUR-BRL'] },
  { regex: /\b(libra|gbp)\b/i, nome: 'Libra', sym: 'GBP', cripto: false, pares: ['GBP-BRL'] },
];

const PEDE_PRECO = /(\bpreco|\bvalor|\bcotacao|\ba quanto|\b(esta|ta|vale|custa|hoje)\b)/i;

const semAcento = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function detectar(texto) {
  const t = semAcento(texto);
  if (!PEDE_PRECO.test(t)) return null;
  return ATIVOS.find(a => a.regex.test(t)) || null;
}

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function moeda(valor, codigo) {
  const sim = codigo === 'BRL' ? 'R$' : codigo === 'USD' ? 'US$' : codigo;
  return `${sim} ${valor.toLocaleString('pt-BR', { maximumFractionDigits: valor >= 100 ? 0 : 2, minimumFractionDigits: valor >= 100 ? 0 : 2 })}`;
}

// Fontes de reserva (também sem chave): Coinbase para cripto e Frankfurter (Banco Central Europeu) para moedas.
async function reserva(ativo, texto, timeoutMs) {
  try {
    const linhas = [];
    if (ativo.cripto) {
      for (const moedaAlvo of ['BRL', 'USD']) {
        const { data } = await axios.get(`https://api.coinbase.com/v2/prices/${ativo.sym}-${moedaAlvo}/spot`, { timeout: timeoutMs });
        const v = num(data && data.data && data.data.amount);
        if (v !== null) linhas.push(`${ativo.nome} em ${moedaAlvo}: ${moeda(v, moedaAlvo)} (preço à vista agora)`);
      }
    } else {
      const { data } = await axios.get(`https://api.frankfurter.dev/v1/latest?base=${ativo.sym}&symbols=BRL`, { timeout: timeoutMs });
      const v = num(data && data.rates && data.rates.BRL);
      if (v !== null) linhas.push(`${ativo.nome} em BRL: ${moeda(v, 'BRL')} (cotação de referência de ${data.date})`);
    }
    if (!linhas.length) return null;
    logger.info('Cotação OK (reserva)', { ativo: ativo.nome });
    return { encontrou: true, termo: texto, tipo: 'cotacao', contexto: linhas.join('\n'), fonte: ativo.cripto ? 'Coinbase' : 'Frankfurter' };
  } catch (err) {
    logger.warn('Cotação de reserva falhou, usando busca na web', { message: err.message });
    return null;
  }
}

// Devolve { encontrou, contexto, ... } no mesmo formato do searchService, ou null se não for pergunta de preço.
async function consultar(texto, timeoutMs = 1500) {
  const ativo = detectar(texto);
  if (!ativo || timeoutMs < 300) return null;
  try {
    const { data } = await axios.get(URL_BASE + ativo.pares.join(','), { timeout: timeoutMs });
    const linhas = [];
    for (const par of ativo.pares) {
      const d = data[par.replace('-', '')];
      const lance = d && num(d.bid);
      if (lance === null || lance === undefined) continue;
      const variacao = num(d.pctChange);
      const alta = num(d.high);
      const baixa = num(d.low);
      let linha = `${ativo.nome} em ${par.split('-')[1]}: ${moeda(lance, par.split('-')[1])}`;
      if (variacao !== null) linha += `, variação de ${variacao.toLocaleString('pt-BR')}% nas últimas 24 horas`;
      if (alta !== null && baixa !== null) linha += `, máxima ${moeda(alta, par.split('-')[1])} e mínima ${moeda(baixa, par.split('-')[1])}`;
      linhas.push(linha + (d.create_date ? ` (atualizado em ${d.create_date}, horário de Brasília)` : ''));
    }
    if (!linhas.length) return null;
    logger.info('Cotação OK', { ativo: ativo.nome });
    return { encontrou: true, termo: texto, tipo: 'cotacao', contexto: linhas.join('\n'), fonte: 'AwesomeAPI' };
  } catch (err) {
    logger.warn('Cotação principal falhou, tentando reserva', { message: err.message });
    return reserva(ativo, texto, Math.min(1200, timeoutMs));
  }
}

module.exports = { consultar, detectar };
