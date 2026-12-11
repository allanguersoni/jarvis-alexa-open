#!/usr/bin/env bash
# Jarvis — instalador. Rode dentro da pasta do projeto:
#   bash scripts/instalar.sh
# Faz: instala dependências, roda os testes, guarda a sua chave em lambda/config/secrets.json
# (fora do git), testa a chave com uma pergunta de verdade e gera dist/jarvis-lambda.zip.
# Sem perguntas: OPENROUTER_API_KEY=... bash scripts/instalar.sh
set -euo pipefail
cd "$(dirname "$0")/.."

ok()   { printf '\033[32m✔ %s\033[0m\n' "$*"; }
info() { printf '\n\033[36m== %s\033[0m\n' "$*"; }
die()  { printf '\033[31m✘ %s\033[0m\n' "$*" >&2; exit 1; }

info "1/5 Conferindo o ambiente"
command -v node >/dev/null || die "Instale o Node.js 18 ou mais novo: https://nodejs.org"
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 18 ] || die "Node muito antigo ($(node -v)). Use 18 ou mais novo."
command -v zip >/dev/null || die "Instale o zip (Ubuntu/WSL: sudo apt install zip)"
ok "Node $(node -v) e zip encontrados"

info "2/5 Instalando dependências e rodando os testes"
if [ -f lambda/config/secrets.json ]; then mv lambda/config/secrets.json lambda/config/secrets.json.bak; VOLTAR=1; fi
npm install --no-audit --no-fund --loglevel=error
npm test --silent 2>&1 | grep -E '^Tests:' || die "Os testes falharam. Rode 'npm test' para ver o motivo."
[ -n "${VOLTAR:-}" ] && mv lambda/config/secrets.json.bak lambda/config/secrets.json
ok "Tudo pronto"

info "3/5 Suas chaves de IA"
# Provedores aceitos: variável de ambiente = nome no secrets.json. Basta UMA chave; quanto mais, mais reservas.
PROV=(OPENROUTER DEEPSEEK GROQ GEMINI OPENAI ANTHROPIC MISTRAL TAVILY)
DESC=("OpenRouter  (recomendado: vários modelos com uma chave) https://openrouter.ai/keys"
      "DeepSeek     https://platform.deepseek.com/api_keys"
      "Groq         (grátis e muito rápido) https://console.groq.com/keys"
      "Google Gemini (tem plano grátis) https://aistudio.google.com/apikey"
      "OpenAI       https://platform.openai.com/api-keys"
      "Anthropic    (Claude) https://console.anthropic.com/settings/keys"
      "Mistral      https://console.mistral.ai/api-keys"
      "Tavily       (opcional: pesquisa na web) https://tavily.com")
declare -A CH
TEM=0
for n in "${PROV[@]}"; do v="$(printenv "${n}_API_KEY" || true)"; [ -n "$v" ] && { CH[$n]="$v"; [ "$n" != TAVILY ] && TEM=1; }; done
if [ "$TEM" = 0 ] && [ -f lambda/config/secrets.json ]; then
  ok "Já existe lambda/config/secrets.json — mantendo as chaves de lá"
else
  if [ "$TEM" = 0 ]; then
    [ -t 0 ] || die "Sem terminal para perguntar. Rode: OPENROUTER_API_KEY=sua-chave bash scripts/instalar.sh"
    echo "Cole as chaves das IAs que você tiver. Enter pula. Basta uma; a ordem de uso é a da lista."
    echo "O que você digita não aparece na tela."
    for i in "${!PROV[@]}"; do
      n="${PROV[$i]}"
      read -r -s -p "  ${DESC[$i]}"$'\n'"  > " v; echo
      [ -n "$v" ] && { CH[$n]="$v"; [ "$n" != TAVILY ] && TEM=1; }
    done
  fi
  [ "$TEM" = 1 ] || die "Preciso de pelo menos uma chave de IA."
  for n in "${PROV[@]}"; do export "K_$n=${CH[$n]:-}"; done
  node -e '
    const fs=require("fs"), nomes=["OPENROUTER","DEEPSEEK","GROQ","GEMINI","OPENAI","ANTHROPIC","MISTRAL","TAVILY"];
    const o={}; nomes.forEach(n=>{o[n+"_API_KEY"]=process.env["K_"+n]||""});
    fs.writeFileSync("lambda/config/secrets.json", JSON.stringify(o,null,2)+"\n");'
  chmod 600 lambda/config/secrets.json
  ok "Chaves guardadas em lambda/config/secrets.json (esse arquivo nunca vai para o git)"
fi

info "4/5 Testando a chave de verdade"
( cd lambda && node -e '
const llm=require("./services/llmService"); const {criarPrazo}=require("./utils/deadline");
(async()=>{ const t=Date.now();
  const r=await llm.responder([{role:"system",content:"Responda em português, em uma frase curta."},{role:"user",content:"Diga oi."}],{prazo:criarPrazo(8000)});
  if(r.ok){ console.log("✔ A IA respondeu em "+(Date.now()-t)+" ms: "+String(r.texto||r.resposta||"").slice(0,120)); }
  else { console.log("✘ A IA falhou: "+llm.mensagemDeErro(r.erro)); process.exitCode=1; }
})();' ) || die "A chave não funcionou. Confira a chave e o crédito no site do provedor."

info "5/5 Gerando o pacote para a Amazon"
npm run -s pack:hosted
echo
ok "Pronto! Faltam só os passos no console da Amazon:"
echo "   1. Build → Interaction Model → JSON Editor: cole o conteúdo de"
echo "      $(pwd)/skill-package/interactionModels/custom/pt-BR.json"
echo "   2. Code → Import Code: escolha $(pwd)/dist/jarvis-lambda.zip, marque todos os arquivos, Import e Deploy"
echo "   3. Test → Development → digite: abrir jarvis"
echo "Atenção: o zip contém a sua chave. Não compartilhe esse arquivo."
