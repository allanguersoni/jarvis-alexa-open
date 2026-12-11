// Limpa o texto da IA para ser falado pela Alexa.
// Ideia trazida do hermes-voice (cleanup.py): quem ouve não vê markdown, links nem emoji.

const CODE_FENCE = /```[\s\S]*?(```|$)/g;
const INLINE_CODE = /`([^`]*)`/g;
const MD_IMAGE = /!\[([^\]]*)\]\([^)]*\)/g;
const MD_LINK = /\[([^\]]+)\]\((?:[^()]|\([^)]*\))*\)/g;
const URL = /(?:https?:\/\/|www\.)[^\s<>()[\]]+[^\s<>()[\].,;:!?'"]/gi;
const HEADING = /^\s{0,3}#{1,6}\s*/gm;
const QUOTE = /^\s{0,3}>\s?/gm;
const BULLET = /^\s*(?:[-*+•]|\d+[.)])\s+/gm;
const TABLE_SEP = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/gm;
const HR = /^\s*([-*_])(\s*\1){2,}\s*$/gm;
const EMPHASIS = /(\*\*|__|\*|_|~~)(?=\S)([\s\S]+?)(?<=\S)\1/g;
const HTML_TAG = /<\/?[A-Za-z][^>]*>/g;
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu;

const LIMITE_FALA = 1200; // ~1 minuto de fala

function limparParaVoz(texto) {
  if (!texto) return '';
  let t = String(texto);
  t = t.replace(CODE_FENCE, ' ');
  t = t.replace(MD_IMAGE, '$1');
  t = t.replace(MD_LINK, '$1');
  t = t.replace(URL, '');
  t = t.replace(INLINE_CODE, '$1');
  t = t.replace(TABLE_SEP, '');
  t = t.replace(HR, '');
  t = t.replace(HEADING, '');
  t = t.replace(QUOTE, '');
  t = t.replace(BULLET, '');
  t = t.replace(/\|/g, ', ');
  // Ênfase pode estar aninhada (**_x_**): aplica duas vezes.
  t = t.replace(EMPHASIS, '$2').replace(EMPHASIS, '$2');
  t = t.replace(HTML_TAG, '');
  t = t.replace(EMOJI, '');
  // Quebras de linha viram pausas naturais.
  t = t.replace(/\s*\n+\s*/g, (m) => (m.includes('\n\n') ? '. ' : ' '));
  t = t.replace(/[ \t ]+/g, ' ');
  t = t.replace(/\s+([.,;:!?])/g, '$1');
  t = t.replace(/([.!?])\.+/g, '$1');
  t = t.trim();
  return cortarNaFrase(t, LIMITE_FALA);
}

function cortarNaFrase(texto, limite) {
  if (texto.length <= limite) return texto;
  const trecho = texto.slice(0, limite);
  const ultimoPonto = Math.max(trecho.lastIndexOf('. '), trecho.lastIndexOf('? '), trecho.lastIndexOf('! '));
  return ultimoPonto > limite * 0.5 ? trecho.slice(0, ultimoPonto + 1) : `${trecho.trim()}…`;
}

// A Alexa recebe SSML: &, < e > quebram a resposta ("houve um problema com a skill").
function escaparSsml(texto) {
  return String(texto)
    .replace(/&/g, ' e ')
    .replace(/</g, ' menor que ')
    .replace(/>/g, ' maior que ')
    .replace(/[ ]{2,}/g, ' ')
    .trim();
}

function paraFala(texto) {
  return escaparSsml(limparParaVoz(texto));
}

module.exports = { limparParaVoz, escaparSsml, paraFala };
