#!/usr/bin/env node
// Gera os áudios das falas fixas com a voz clonada (ElevenLabs), converte para o formato da Alexa
// (MP3 16 kHz, 48 kbps, mono) e atualiza lambda/features/dados/vozes.json.
// Uso: node scripts/gerar-vozes.js [--dry] [--base https://bucket.s3.amazonaws.com/v/]
// Precisa de ELEVENLABS_API_KEY e ELEVENLABS_VOICE_ID no .env (nunca vão para o git). Os MP3 ficam em voz/clipes/.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { segmentos, chave } = require('../lambda/features/voz');

const RAIZ = path.join(__dirname, '..');
const PASTA = path.join(RAIZ, 'voz', 'clipes');
const MANIFESTO = path.join(RAIZ, 'lambda', 'features', 'dados', 'vozes.json');

function lerEnv() {
  const env = {};
  try {
    fs.readFileSync(path.join(RAIZ, '.env'), 'utf8').split('\n').forEach(l => {
      const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    });
  } catch (e) { /* sem .env */ }
  return { ...env, ...process.env };
}

const semTags = t => t.replace(/\[[^\]]+\]\s*/g, '').replace(/\s+/g, ' ').trim();
const dormir = ms => new Promise(r => setTimeout(r, ms));

async function sintetizar(env, texto) {
  for (let tentativa = 1; tentativa <= 5; tentativa++) {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${env.ELEVENLABS_VOICE_ID}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: texto, model_id: 'eleven_multilingual_v2', language_code: 'pt',
        voice_settings: { stability: 0.5, similarity_boost: 0.9, style: 0.15, speed: 0.95, use_speaker_boost: true },
      }),
    });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    if (r.status === 429 || r.status >= 500) { await dormir(2000 * tentativa); continue; }
    throw new Error(`ElevenLabs HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
  }
  throw new Error('ElevenLabs: muitas tentativas');
}

function converter(bruto, saida) {
  const tmp = `${saida}.bruto.mp3`;
  fs.writeFileSync(tmp, bruto);
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '16000', '-ac', '1', '-b:a', '48k', '-codec:a', 'libmp3lame', saida]);
  fs.unlinkSync(tmp);
  if (r.status !== 0) throw new Error(`ffmpeg falhou: ${String(r.stderr).slice(0, 200)}`);
}

async function main() {
  const dry = process.argv.includes('--dry');
  const i = process.argv.indexOf('--base');
  const env = lerEnv();
  const base = i > 0 ? process.argv[i + 1] : env.JARVIS_VOZ_BASE;
  const lista = segmentos();
  fs.mkdirSync(PASTA, { recursive: true });
  const faltam = lista.filter(s => !fs.existsSync(path.join(PASTA, `${chave(s.texto)}.mp3`)));
  const chars = faltam.reduce((a, s) => a + semTags(s.dir || s.texto).length, 0);
  console.log(`${lista.length} falas, ${faltam.length} para gerar (${chars} caracteres)`);
  if (dry) return;
  if (!env.ELEVENLABS_API_KEY || !env.ELEVENLABS_VOICE_ID) throw new Error('Faltam ELEVENLABS_API_KEY e ELEVENLABS_VOICE_ID no .env');
  let n = 0;
  const fila = faltam.slice();
  async function trabalhador() {
    while (fila.length) {
      const s = fila.shift();
      const arq = path.join(PASTA, `${chave(s.texto)}.mp3`);
      converter(await sintetizar(env, semTags(s.dir || s.texto)), arq);
      n += 1;
      if (n % 20 === 0) console.log(`  ${n}/${faltam.length}`);
    }
  }
  await Promise.all([trabalhador(), trabalhador()]);
  const clipes = {};
  lista.forEach(s => { if (fs.existsSync(path.join(PASTA, `${chave(s.texto)}.mp3`))) clipes[chave(s.texto)] = s.texto; });
  let antigo = {};
  try { antigo = JSON.parse(fs.readFileSync(MANIFESTO, 'utf8')); } catch (e) { /* novo */ }
  fs.writeFileSync(MANIFESTO, JSON.stringify({ base: base || antigo.base || '', clipes }, null, 1) + '\n');
  console.log(`pronto: ${Object.keys(clipes).length} áudios em ${PASTA}`);
}

main().catch(e => { console.error('ERRO:', e.message); process.exit(1); });
