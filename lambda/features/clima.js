// Clima e previsão pela Open-Meteo (grátis, sem chave). Resposta montada por código: rápida e sem IA.
const axios = require('axios');
const settings = require('../config/settings');
const { cidadePerfil } = require('../config/userProfile');
const logger = require('../utils/logger');
const { paraFala } = require('../utils/speech');

const GEO = 'https://geocoding-api.open-meteo.com/v1/search';
const PREVISAO = 'https://api.open-meteo.com/v1/forecast';

// Códigos WMO → como se fala.
function condicao(codigo) {
  if (codigo === 0) return 'céu limpo';
  if (codigo === 1) return 'poucas nuvens';
  if (codigo === 2) return 'parcialmente nublado';
  if (codigo === 3) return 'nublado';
  if (codigo === 45 || codigo === 48) return 'neblina';
  if (codigo >= 51 && codigo <= 57) return 'garoa';
  if (codigo === 61 || codigo === 80) return 'chuva fraca';
  if (codigo === 63 || codigo === 81) return 'chuva moderada';
  if (codigo === 65 || codigo === 82 || codigo === 66 || codigo === 67) return 'chuva forte';
  if (codigo >= 71 && codigo <= 77) return 'neve';
  if (codigo === 85 || codigo === 86) return 'neve';
  if (codigo >= 95) return 'tempestade com raios';
  return 'tempo instável';
}

const inteiro = n => Math.round(n);

async function acharCidade(nome) {
  const pedir = async (extra) => {
    const { data } = await axios.get(GEO, { params: { name: nome, count: 8, language: 'pt', format: 'json', ...extra }, timeout: 1500 });
    return (data && data.results) || [];
  };
  let lista = await pedir({ countryCode: 'BR' });
  if (!lista.length) lista = await pedir({});
  // Há várias cidades com o mesmo nome (ex.: Santa Luzia): fica a mais populosa.
  lista.sort((a, b) => (b.population || 0) - (a.population || 0));
  return lista[0] || null;
}

function cidadePadrao() {
  return process.env.JARVIS_CITY || cidadePerfil || settings.CIDADE;
}

async function consultar(cidadePedida) {
  const nome = (cidadePedida || '').trim() || cidadePadrao();
  try {
    const local = await acharCidade(nome);
    if (!local) return `Não achei a cidade ${paraFala(nome)}. Pode repetir o nome?`;
    const { data } = await axios.get(PREVISAO, {
      params: {
        latitude: local.latitude, longitude: local.longitude, timezone: 'auto', forecast_days: 2,
        current: 'temperature_2m,apparent_temperature,weather_code',
        daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code',
      },
      timeout: 2000,
    });
    const c = data.current;
    const d = data.daily;
    const chuvaHoje = d.precipitation_probability_max[0];
    const chuvaAmanha = d.precipitation_probability_max[1];
    let fala = `Agora em ${paraFala(local.name)} faz ${inteiro(c.temperature_2m)} graus, com sensação de ${inteiro(c.apparent_temperature)}, e o tempo está com ${condicao(c.weather_code)}. `
      + `Hoje a máxima é de ${inteiro(d.temperature_2m_max[0])} graus e a mínima de ${inteiro(d.temperature_2m_min[0])}`;
    fala += chuvaHoje >= 30 ? `, com ${chuvaHoje} por cento de chance de chuva. ` : ', e a chance de chuva é baixa. ';
    fala += `Amanhã, ${condicao(d.weather_code[1])}, entre ${inteiro(d.temperature_2m_min[1])} e ${inteiro(d.temperature_2m_max[1])} graus`;
    fala += chuvaAmanha >= 30 ? `, com ${chuvaAmanha} por cento de chance de chuva.` : '.';
    return fala;
  } catch (err) {
    logger.warn('Clima falhou', { message: err.message });
    return 'Não consegui ver o clima agora. Tenta de novo daqui a pouco.';
  }
}

module.exports = { consultar, condicao, cidadePadrao };
