// Perguntas do quiz. nivel 1 = fácil (serve para criança), 2 = mais difícil.
// correta: índice da opção certa (0 = A, 1 = B, 2 = C).
const TEMAS = {
  animais: { nome: 'animais', palavras: ['animal', 'animais', 'bicho', 'bichos', 'natureza'] },
  geografia: { nome: 'geografia', palavras: ['geografia', 'pais', 'paises', 'mundo', 'capitais'] },
  ciencia: { nome: 'ciência', palavras: ['ciencia', 'ciencias', 'espaco', 'planetas', 'corpo'] },
  brasil: { nome: 'Brasil e esportes', palavras: ['brasil', 'futebol', 'esporte', 'esportes', 'copa'] },
  cinema: { nome: 'cinema e desenhos', palavras: ['cinema', 'filme', 'filmes', 'desenho', 'desenhos', 'disney', 'serie'] },
  historia: { nome: 'história', palavras: ['historia', 'passado', 'antigo'] },
};

const PERGUNTAS = [
  // animais
  { t: 'animais', n: 1, p: 'Qual é o maior animal do planeta?', o: ['O elefante', 'A baleia-azul', 'A girafa'], c: 1 },
  { t: 'animais', n: 1, p: 'Qual animal é conhecido como o rei da selva?', o: ['O leão', 'O tigre', 'O urso'], c: 0 },
  { t: 'animais', n: 1, p: 'Quantas patas tem uma aranha?', o: ['Seis', 'Oito', 'Dez'], c: 1 },
  { t: 'animais', n: 1, p: 'Qual ave não voa e vive em lugares gelados?', o: ['O tucano', 'O pinguim', 'A arara'], c: 1 },
  { t: 'animais', n: 2, p: 'Qual é o único mamífero capaz de voar de verdade?', o: ['O morcego', 'O esquilo-voador', 'O pinguim'], c: 0 },
  { t: 'animais', n: 2, p: 'Qual é o animal terrestre mais rápido?', o: ['O leão', 'O guepardo', 'O cavalo'], c: 1 },
  { t: 'animais', n: 2, p: 'Quantos corações tem um polvo?', o: ['Um', 'Dois', 'Três'], c: 2 },
  // geografia
  { t: 'geografia', n: 1, p: 'Qual é a capital do Brasil?', o: ['Rio de Janeiro', 'Brasília', 'Salvador'], c: 1 },
  { t: 'geografia', n: 1, p: 'Qual é o maior oceano do mundo?', o: ['Atlântico', 'Pacífico', 'Índico'], c: 1 },
  { t: 'geografia', n: 1, p: 'Em que continente fica o Egito?', o: ['Ásia', 'África', 'Europa'], c: 1 },
  { t: 'geografia', n: 1, p: 'Qual é o maior rio do Brasil em volume de água?', o: ['São Francisco', 'Amazonas', 'Paraná'], c: 1 },
  { t: 'geografia', n: 2, p: 'Qual país tem a maior população do mundo?', o: ['China', 'Índia', 'Estados Unidos'], c: 1 },
  { t: 'geografia', n: 2, p: 'Qual é a capital da Austrália?', o: ['Sydney', 'Camberra', 'Melbourne'], c: 1 },
  // ciência
  { t: 'ciencia', n: 1, p: 'Qual planeta é conhecido como planeta vermelho?', o: ['Vênus', 'Marte', 'Júpiter'], c: 1 },
  { t: 'ciencia', n: 1, p: 'Qual gás precisamos respirar para viver?', o: ['Oxigênio', 'Hélio', 'Nitrogênio'], c: 0 },
  { t: 'ciencia', n: 1, p: 'Quantos planetas tem o Sistema Solar?', o: ['Sete', 'Oito', 'Nove'], c: 1 },
  { t: 'ciencia', n: 1, p: 'A quantos graus Celsius a água ferve ao nível do mar?', o: ['Noventa', 'Cem', 'Cento e vinte'], c: 1 },
  { t: 'ciencia', n: 2, p: 'Qual é o símbolo químico do ouro?', o: ['Prata, A g', 'Ouro, A u', 'Ferro, F e'], c: 1 },
  { t: 'ciencia', n: 2, p: 'Qual é o osso mais longo do corpo humano?', o: ['O fêmur', 'O úmero', 'A tíbia'], c: 0 },
  // Brasil e esportes
  { t: 'brasil', n: 1, p: 'Quantas Copas do Mundo o Brasil ganhou?', o: ['Quatro', 'Cinco', 'Seis'], c: 1 },
  { t: 'brasil', n: 1, p: 'Quem é conhecido como o Rei do Futebol?', o: ['Garrincha', 'Pelé', 'Zico'], c: 1 },
  { t: 'brasil', n: 1, p: 'Quem chegou ao Brasil em mil e quinhentos, segundo a história oficial?', o: ['Pedro Álvares Cabral', 'Cristóvão Colombo', 'Fernão de Magalhães'], c: 0 },
  { t: 'brasil', n: 2, p: 'Em que ano o Brasil ganhou sua primeira Copa do Mundo?', o: ['Mil novecentos e cinquenta', 'Mil novecentos e cinquenta e oito', 'Mil novecentos e setenta'], c: 1 },
  { t: 'brasil', n: 2, p: 'Qual estado brasileiro tem a maior população?', o: ['Minas Gerais', 'São Paulo', 'Rio de Janeiro'], c: 1 },
  { t: 'brasil', n: 2, p: 'Em que ano foi proclamada a República no Brasil?', o: ['Mil oitocentos e vinte e dois', 'Mil oitocentos e oitenta e nove', 'Mil novecentos e sessenta e quatro'], c: 1 },
  // cinema e desenhos
  { t: 'cinema', n: 1, p: 'Qual é o nome do leãozinho do filme O Rei Leão?', o: ['Mufasa', 'Simba', 'Scar'], c: 1 },
  { t: 'cinema', n: 1, p: 'Como se chama o boneco de neve do filme Frozen?', o: ['Olaf', 'Sven', 'Kristoff'], c: 0 },
  { t: 'cinema', n: 1, p: 'Qual peixinho se perde no filme Procurando Nemo?', o: ['Dory', 'Nemo', 'Marlin'], c: 1 },
  { t: 'cinema', n: 1, p: 'Em qual escola o Harry Potter estuda?', o: ['Hogwarts', 'Beauxbatons', 'Durmstrang'], c: 0 },
  { t: 'cinema', n: 2, p: 'Qual é o verdadeiro nome do Homem de Ferro?', o: ['Bruce Banner', 'Tony Stark', 'Steve Rogers'], c: 1 },
  { t: 'cinema', n: 2, p: 'Qual filme da Pixar tem um rato que cozinha?', o: ['Ratatouille', 'Up, Altas Aventuras', 'Valente'], c: 0 },
  // história
  { t: 'historia', n: 1, p: 'Qual povo construiu as pirâmides do Egito?', o: ['Os romanos', 'Os egípcios', 'Os gregos'], c: 1 },
  { t: 'historia', n: 1, p: 'Quem pintou a Mona Lisa?', o: ['Michelangelo', 'Leonardo da Vinci', 'Picasso'], c: 1 },
  { t: 'historia', n: 1, p: 'Que povo construiu o Coliseu?', o: ['Os gregos', 'Os romanos', 'Os egípcios'], c: 1 },
  { t: 'historia', n: 2, p: 'Em que ano o ser humano pisou na Lua pela primeira vez?', o: ['Mil novecentos e cinquenta e nove', 'Mil novecentos e sessenta e nove', 'Mil novecentos e setenta e nove'], c: 1 },
  { t: 'historia', n: 2, p: 'Quem foi o primeiro presidente do Brasil?', o: ['Deodoro da Fonseca', 'Getúlio Vargas', 'Juscelino Kubitschek'], c: 0 },
  { t: 'historia', n: 2, p: 'Em que ano começou a Segunda Guerra Mundial?', o: ['Mil novecentos e quatorze', 'Mil novecentos e trinta e nove', 'Mil novecentos e quarenta e cinco'], c: 1 },
];

module.exports = { TEMAS, PERGUNTAS };
