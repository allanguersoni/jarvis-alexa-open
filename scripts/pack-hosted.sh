#!/usr/bin/env bash
# Gera dist/jarvis-lambda.zip para o botão "Import Code" da skill Alexa-hosted.
# O zip precisa ter a pasta lambda/ na raiz; a Amazon instala as dependências no deploy.
set -euo pipefail
cd "$(dirname "$0")/.."
command -v zip >/dev/null || { echo "Instale o zip: sudo apt install zip"; exit 1; }
mkdir -p dist
rm -f dist/jarvis-lambda.zip
if [ ! -f lambda/config/secrets.json ]; then
  echo "AVISO: lambda/config/secrets.json não existe. Copie lambda/config/secrets.example.json e coloque suas chaves."
fi
zip -rq dist/jarvis-lambda.zip lambda -x "lambda/node_modules/*" "lambda/package-lock.json"
echo "Pronto: dist/jarvis-lambda.zip ($(unzip -l dist/jarvis-lambda.zip | tail -1 | awk '{print $2}') arquivos)"
