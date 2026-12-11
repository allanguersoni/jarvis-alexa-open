#!/usr/bin/env bash
# Deploy na sua conta AWS (Caminho B). Tira secrets.json e perfil.json do pacote:
# no Caminho B as chaves vêm do SSM (/jarvis/*), nunca de dentro da Lambda.
#   AWS_PROFILE=meu-perfil bash scripts/deploy-sam.sh
set -euo pipefail
cd "$(dirname "$0")/.."
GUARDA="$(mktemp -d)"
restaurar() { for f in secrets.json perfil.json; do [ -f "$GUARDA/$f" ] && mv "$GUARDA/$f" "lambda/config/$f"; done; rmdir "$GUARDA" 2>/dev/null || true; }
trap restaurar EXIT
for f in secrets.json perfil.json; do [ -f "lambda/config/$f" ] && mv "lambda/config/$f" "$GUARDA/$f"; done
rm -rf .aws-sam
sam build
if ls .aws-sam/build/*/config/secrets.json >/dev/null 2>&1; then echo "✘ secrets.json entrou no pacote. Abortando."; exit 1; fi
sam deploy "$@"
