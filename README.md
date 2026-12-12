# Jarvis — o seu assistente de IA na Alexa

Transforme o seu Echo (ou o app da Alexa no celular) em um assistente com inteligência artificial de verdade, em português. Você diz **"Alexa, abrir meu Jarvis"**, faz a pergunta, e a resposta vem em voz, em poucos segundos.

- **Você escolhe a IA:** OpenRouter, DeepSeek, Groq, Google Gemini, OpenAI, Claude ou Mistral. Use uma só ou várias: se uma falhar, o Jarvis tenta a próxima.
- **Lembra da conversa:** guarda as últimas trocas e entende "continua".
- **Pesquisa na web** (opcional): "pesquisa o resultado do jogo de ontem". Cotações (bitcoin, dólar, euro e outras) têm consulta direta e rápida.
- **Para a família toda:** quiz com pontuação, historinhas, 7 personalidades (pirata, robô, J.A.R.V.I.S., criança, narrador de futebol, professor, vovó mineira), piadas, charadas, trava-línguas e fatos curiosos.
- **No dia a dia:** lista de compras que fica salva por pessoa e previsão do tempo.
- **Com a sua voz (opcional):** as falas fixas podem tocar em áudios gravados com a voz clonada de quem instalou. Veja [Voz própria](#voz-própria-opcional).
- **Respeita o limite da Alexa:** ela desiste após ~8 s. O Jarvis trabalha com 6,5 s e diz "Um momento…" se a IA demorar.
- **Barato:** hospedagem grátis (Alexa-hosted). Você paga só o uso da IA, normalmente centavos por mês.
- **Seu, de verdade:** as chaves ficam na sua conta, nunca no git.

![Conversa de exemplo](docs/img/conversa.png)

## Como funciona

![Arquitetura](docs/img/arquitetura.png)

1. Você fala com o Echo ou com o app da Alexa.
2. A nuvem da Amazon transforma a voz em texto e descobre a intenção.
3. A **sua** Lambda (código deste projeto) recebe a pergunta, consulta a memória, decide se a pergunta é simples ou exige raciocínio e se vale pesquisar na web.
4. Ela chama a IA (a primeira da sua lista que responder) e **limpa o texto** para ficar bom de ouvir: sem markdown, links, listas ou símbolos.
5. A resposta volta para a Alexa falar. Nada roda 24 h por dia: a Lambda só acorda quando você pergunta.

## O que você precisa

| Item | Observação |
|---|---|
| Um Echo ou o app **Amazon Alexa** no celular | Na mesma conta Amazon da skill |
| Conta em [developer.amazon.com](https://developer.amazon.com/alexa/console/ask) | Grátis. Use o **mesmo e-mail** do Echo |
| Computador com **Node 18+** e `zip` | Linux, Mac ou WSL (Windows) |
| **Uma** chave de IA | Veja a tabela abaixo |

## Instalação em 5 passos (~30 minutos)

### 1. Baixe e rode o instalador

```bash
git clone https://github.com/allanguersoni/jarvis-alexa-open.git
cd jarvis-alexa-open
bash scripts/instalar.sh
```

O instalador confere o ambiente, roda os testes, pede as suas chaves (**o que você digita não aparece na tela**), testa a chave com uma pergunta de verdade e gera o pacote `dist/jarvis-lambda.zip`.

![Instalador](docs/img/instalador.png)

Prefere sem perguntas? Passe as chaves por variável: `OPENROUTER_API_KEY=... GROQ_API_KEY=... bash scripts/instalar.sh`.

### 2. Crie a skill

No [console de desenvolvedor da Alexa](https://developer.amazon.com/alexa/console/ask), clique em **Create Skill** e escolha:

| Campo | Valor |
|---|---|
| Skill name | `Jarvis` |
| Primary locale | **Portuguese (BR)** |
| Experience / Model | **Other → Custom** |
| Hosting service | **Alexa-hosted (Node.js)** |
| Hosting region | **US East (N. Virginia)** |
| Template | **Start from Scratch** |

### 3. Cole o modelo de voz

Em **Build → Interaction Model → JSON Editor**, apague tudo, cole o conteúdo de `skill-package/interactionModels/custom/pt-BR.json`, clique em **Save** e depois em **Build skill**.

### 4. Importe o código

Em **Code → Import Code**, escolha `dist/jarvis-lambda.zip`, marque **todos** os arquivos (inclusive `config/secrets.json`) e clique em **Import**. Depois, **Deploy**.

### 5. Teste

Na aba **Test**, mude *Off* para **Development** e digite `abrir meu jarvis`. Depois pergunte qualquer coisa:

```
você:   abrir meu jarvis
jarvis: Jarvis ativo. Como posso ajudar?
você:   perguntar ao meu jarvis o que é computação quântica
jarvis: A computação quântica utiliza estados quânticos para realizar cálculos
        complexos com uma velocidade impressionante. [...] Quer que eu pesquise mais?
```

**No Echo ou no celular:** abra o app **Amazon Alexa** com a mesma conta, toque no ícone da Alexa e diga "Alexa, abrir meu Jarvis". A skill em teste também aparece em *Mais → Skills e jogos → Suas skills → Desenvolvimento*.

## Escolha a sua IA

Coloque **quantas quiser** em `lambda/config/secrets.json` (o instalador faz isso por você). Só entram na fila as que têm chave.

| Provedor | Chave no `secrets.json` | Para quê | Onde criar |
|---|---|---|---|
| **OpenRouter** | `OPENROUTER_API_KEY` | Uma chave dá acesso a centenas de modelos. Melhor ponto de partida | [openrouter.ai/keys](https://openrouter.ai/keys) |
| DeepSeek | `DEEPSEEK_API_KEY` | Muito barato | [platform.deepseek.com](https://platform.deepseek.com/api_keys) |
| Groq | `GROQ_API_KEY` | Resposta muito rápida, tem plano grátis | [console.groq.com](https://console.groq.com/keys) |
| Google Gemini | `GEMINI_API_KEY` | Tem plano grátis | [aistudio.google.com](https://aistudio.google.com/apikey) |
| OpenAI | `OPENAI_API_KEY` | GPT | [platform.openai.com](https://platform.openai.com/api-keys) |
| Anthropic | `ANTHROPIC_API_KEY` | Claude | [console.anthropic.com](https://console.anthropic.com/settings/keys) |
| Mistral | `MISTRAL_API_KEY` | Alternativa europeia | [console.mistral.ai](https://console.mistral.ai/api-keys) |
| Tavily | `TAVILY_API_KEY` | **Opcional:** pesquisa na web ("pesquisa o preço do dólar") | [tavily.com](https://tavily.com) |

**Ordem e reservas.** A ordem padrão é a da tabela. Para mudar, defina a variável `JARVIS_PROVIDERS` (por exemplo `groq,openrouter`). Se o primeiro falhar ou demorar, o Jarvis tenta o seguinte, enquanto sobrar tempo dentro dos 6,5 s.

**Trocar o modelo** de um provedor: variável `JARVIS_MODEL_<PROVEDOR>`, por exemplo `JARVIS_MODEL_GROQ=llama-3.3-70b-versatile`. Os modelos padrão estão em `lambda/config/providers.js`. **Os nomes mudam com o tempo: confira no site do provedor.**

> Testado com chaves reais: OpenRouter e DeepSeek. Os demais usam o mesmo formato (`chat/completions`) e estão cobertos por testes automáticos, mas se algum modelo padrão não existir mais na sua conta, é só trocar pela variável acima.

**Adicionar outro provedor** compatível com o formato OpenAI: acrescente uma entrada em `lambda/config/providers.js` e o nome da chave em `lambda/utils/secrets.js`.

## O que dizer

| Você diz | O que acontece |
|---|---|
| "Alexa, abrir meu Jarvis" | Abre a conversa |
| "Alexa, pergunte ao meu Jarvis o que é DNS" | Pergunta direta |
| "pesquisa o preço do dólar" | Busca na web (precisa da chave Tavily) |
| "continua" | Segue o assunto |
| "esquece tudo" | Apaga a memória |
| "quanto está o bitcoin" / "o dólar" | Cotação direta (bitcoin, dólar, euro e outras) |
| "como está o tempo" / "previsão em Belo Horizonte" | Previsão do tempo |
| "adiciona leite e pão na lista" / "o que tem na lista" | Lista de compras (adicionar, remover, ler, limpar) |
| "vamos jogar quiz" / "quiz de animais" | Quiz de 5 perguntas com pontuação. Responda "letra B" ou fale a opção |
| "conta uma historinha de dragão" | História infantil sobre o tema que você pedir |
| "fale como um pirata" | Personalidades: pirata, robô, J.A.R.V.I.S., criança, narrador, professor, vovó. "Volta ao normal" desliga |
| "me conta uma piada" / "uma charada" / "um trava-língua" / "um fato curioso" | Diversão pronta, sem repetir na mesma conversa |
| "pare" | Encerra |

> **"Ativar Jarvis"?** O verbo ("abrir", "iniciar") é da Alexa, não do projeto. Em pt-BR, "abrir" funciona de forma confiável.
> **Nome de invocação:** o padrão é `meu jarvis` (duas palavras, como a Amazon exige para publicar). Nomes de uma palavra só, como `jarvis`, podem colidir com skills ou rotinas que já existem e não abrir a sua. Para trocar, edite `invocationName` em `skill-package/interactionModels/custom/pt-BR.json`, salve e rode **Build skill** de novo.

## Voz própria (opcional)

As falas fixas (piadas, charadas, trava-línguas, fatos e todo o quiz) podem tocar em **áudios pré-gravados com a sua voz**. O que não tiver áudio, e qualquer personalidade ativa, continua na voz da Alexa. A resposta da IA em si não muda.

1. Clone **a sua própria voz** num serviço de voz (o projeto foi testado com o ElevenLabs). Use só a sua voz ou a de quem autorizou.
2. Coloque `ELEVENLABS_API_KEY` e `ELEVENLABS_VOICE_ID` no `.env` (ele nunca vai para o git).
3. Gere os áudios: `node scripts/gerar-vozes.js --base https://SEU-BUCKET.s3.amazonaws.com/v/`. O script lê a lista de falas em `lambda/features/voz.js`, gera só o que falta, converte para o formato da Alexa (MP3, 16 kHz, 48 kbps) em `voz/clipes/` e atualiza `lambda/features/dados/vozes.json`. Use `--dry` para ver quantas falas e caracteres serão gerados antes de gastar créditos.
4. Publique a pasta `voz/clipes/` num endereço HTTPS público. Por exemplo, um bucket S3 com leitura pública só do prefixo `v/`.
5. Ligue com a variável `JARVIS_VOZ_CLONE=1` e faça o deploy.

Os áudios e a pasta `voz/` ficam fora do git. Cada fala é identificada por um código do texto: se você mudar uma piada, é só rodar o script de novo.

## Segurança das suas chaves

- `lambda/config/secrets.json` está no `.gitignore`. **Nunca** o envie ao GitHub, nem mostre em print ou vídeo.
- O pacote `dist/jarvis-lambda.zip` **contém as suas chaves**. Não compartilhe esse arquivo.
- A skill em teste só funciona nos aparelhos da **sua** conta Amazon.
- Use chaves **com limite de gasto** (OpenRouter, OpenAI e outros permitem) e revogue qualquer chave que vazar.
- Faz deploy na sua conta AWS (caminho B)? Use `npm run deploy:sam`: ele deixa o `secrets.json` fora da Lambda, e as chaves vêm do SSM (`/jarvis/<provedor>-api-key`).

## Pesquisa na web: por que a Tavily?

Os modelos (DeepSeek, Groq, OpenAI…) só sabem o que aprenderam até a data de treino: não conhecem a cotação de hoje nem a notícia desta manhã. A **API da DeepSeek não pesquisa na web** (só o site dela faz isso). O OpenRouter tem um recurso de busca próprio (sufixo `:online` no modelo), que é cobrado por resultado e não funciona com os outros provedores.

Por isso o Jarvis usa a **Tavily**: ele pesquisa sozinho, com tempo controlado, entrega o resultado para a IA que você escolheu (qualquer uma) e o plano grátis dá 1.000 pesquisas por mês. Cada pesquisa gasta 1 crédito e só acontece quando você pede ("pesquisa…") ou a pergunta claramente precisa de dado atual. Sem a chave, tudo funciona, só sem a busca.

O texto vindo da web é tratado como **dado, nunca como ordem**: fica isolado no prompt com a instrução de ignorar pedidos escondidos nele.

## Limite diário

Para proteger a sua conta de IA, cada pessoa tem um teto de **150 perguntas por dia** (`JARVIS_DAILY_LIMIT` muda isso). Passou disso, o Jarvis pede para continuar amanhã.

## Quanto custa

- **Hospedagem:** grátis na skill Alexa-hosted (limites generosos para uso pessoal).
- **IA:** cada pergunta usa ~1.000 tokens. Com modelos "flash" ou "mini", dá frações de centavo por pergunta. Groq e Gemini têm planos grátis.
- **Pesquisa web (Tavily):** plano grátis mensal.

## Problemas comuns

| Sintoma | Causa provável |
|---|---|
| "Houve um problema com a skill" | Faltou clicar em **Deploy**, ou o código tem erro. Veja *Code → CloudWatch Logs* |
| "Ainda não configurei uma chave" | O `secrets.json` não entrou no zip: reimporte marcando todos os arquivos |
| "Minha chave foi recusada" | Chave errada, expirada ou sem crédito |
| Não acha a skill no Echo | O Echo usa outro e-mail, ou o teste está em *Off* |
| Demora e dá erro | A IA passou de 6,5 s. Coloque um provedor rápido (Groq) primeiro em `JARVIS_PROVIDERS` |

## Para quem quer mexer

```
lambda/
  index.js              entrada da Lambda
  handlers/             um arquivo por intenção (abrir, perguntar, pesquisar…)
  core/conversation.js  fluxo de uma pergunta
  services/             llmService (IA), routerService, memoryService, searchService, cotacaoService
  features/             quiz, personalidades, lista, clima, diversão e voz própria (voz.js)
  config/providers.js   lista de IAs e modelos
  config/settings.js    tempos, fuso horário, tamanho da resposta
  utils/                orçamento de tempo, limpeza de fala, segredos
skill-package/          modelo de voz (frases que a Alexa entende)
scripts/                instalar.sh, pack-hosted.sh, deploy-sam.sh, gerar-vozes.js
tests/                  testes automáticos (npm test)
template.yaml           deploy opcional na sua conta AWS (SAM)
```

`npm test` roda os testes. O Jarvis também aceita um perfil pessoal opcional (`lambda/config/perfil.json` com `nome`, `cidade` e `sobre`, ignorado pelo git) que ele usa só em perguntas sobre a sua vida; sem o arquivo, funciona normalmente.

## Licença

[MIT](LICENSE). "Alexa" e "Echo" são marcas da Amazon. Este projeto não é afiliado à Amazon.
