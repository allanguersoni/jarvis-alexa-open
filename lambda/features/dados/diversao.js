// Conteúdo fixo: responde na hora, sem gastar IA nem internet.
const PIADAS = [
  'Por que o livro de matemática ficou triste? Porque tinha muitos problemas.',
  'O que o tomate foi fazer no banco? Tirar extrato.',
  'Qual é o animal mais antigo? A zebra, porque ainda é em preto e branco.',
  'O que a vaca disse para o boi? Te amuuu.',
  'Por que o computador foi ao médico? Porque estava com vírus.',
  'O que o oceano disse para a praia? Nada, só deu uma onda.',
  'Por que o esqueleto não foi à festa? Porque não tinha corpo para ir.',
  'O que uma impressora disse para a outra? Essa folha é sua ou é impressão minha?',
  'Por que o jacaré tirou o jacarezinho da escola? Porque ele réptil de ano.',
  'O que o zero disse para o oito? Que cinto bonito!',
  'Por que o espantalho ganhou um prêmio? Porque se destacou no campo.',
  'O que o pato disse para a pata? Vem quá!',
];

// resposta: lista de palavras que aceitamos como certas.
const CHARADAS = [
  { p: 'O que é, o que é: quanto mais se tira, maior fica?', r: ['buraco'], fala: 'o buraco' },
  { p: 'O que é, o que é: tem dentes mas não morde?', r: ['pente'], fala: 'o pente' },
  { p: 'O que é, o que é: cai em pé e corre deitado?', r: ['chuva'], fala: 'a chuva' },
  { p: 'O que é, o que é: anda sem ter pernas e chora sem ter olhos?', r: ['nuvem'], fala: 'a nuvem' },
  { p: 'O que é, o que é: tem cabeça e tem dentes, mas não é bicho nem gente?', r: ['alho'], fala: 'o alho' },
  { p: 'O que é, o que é: quanto mais seca, mais molhada fica?', r: ['toalha'], fala: 'a toalha' },
  { p: 'O que é, o que é: tem asas mas não é pássaro, tem rodas mas não é carro?', r: ['aviao'], fala: 'o avião' },
  { p: 'O que é, o que é: está sempre na sua frente, mas você nunca consegue ver?', r: ['futuro'], fala: 'o futuro' },
  { p: 'O que é, o que é: pertence a você, mas os outros usam mais do que você?', r: ['nome'], fala: 'o seu nome' },
  { p: 'O que é, o que é: tem coroa mas não é rei, tem raiz mas não é planta?', r: ['dente'], fala: 'o dente' },
];

const TRAVA_LINGUAS = [
  'O rato roeu a roupa do rei de Roma.',
  'Três pratos de trigo para três tigres tristes.',
  'O sabiá não sabia que o sábio sabia que o sabiá não sabia assobiar.',
  'A aranha arranha a rã. A rã arranha a aranha. Nem a aranha arranha a rã, nem a rã arranha a aranha.',
  'Num ninho de mafagafos há sete mafagafinhos. Quem os desmafagafizar, bom desmafagafizador será.',
  'O peito do pé de Pedro é preto. Quem disser que o peito do pé de Pedro é preto, tem o peito do pé mais preto que o peito do pé de Pedro.',
  'Pedro Paulo Pereira Pinto, pequeno pintor português, pintava portas e paredes por preços pequenos.',
  'Fala, Fabrício, o fabricante de fumo fabricou fumo fino ou fumo forte?',
];

const FATOS = [
  'Os polvos têm três corações e sangue azul.',
  'O mel nunca estraga: já acharam potes de mel com milhares de anos que ainda estavam bons para comer.',
  'Em Vênus, um dia dura mais que um ano. O planeta gira tão devagar que demora mais para dar uma volta em torno de si do que em torno do Sol.',
  'As girafas têm sete ossos no pescoço, o mesmo número que nós.',
  'Os flamingos nascem cinzentos e ficam rosados por causa dos pigmentos do que comem.',
  'A Torre Eiffel chega a crescer uns quinze centímetros no verão, porque o ferro se dilata com o calor.',
  'Uma nuvem comum pode pesar mais de quinhentas toneladas.',
  'Os tubarões existem há mais tempo que as árvores.',
  'O Brasil é o único país da América do Sul que tem o português como língua oficial.',
  'Um raio é mais quente que a superfície do Sol.',
  'O coração do camarão fica na cabeça.',
];

module.exports = { PIADAS, CHARADAS, TRAVA_LINGUAS, FATOS };
