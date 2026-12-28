// Conteúdo do jogo. Para adicionar uma árvore, basta incluir um item aqui
// (e um formato novo em scene.js, se nenhum dos existentes servir).
// years: faixa de idade sorteada. decor: cenário. animals: bichos do local.
// causes: peso de sorteio de cada tipo de morte.

export const SPECIES = [
  {
    id: 'ipe',
    name: 'Ipê-amarelo',
    latin: 'Handroanthus albus',
    shape: 'ipe',
    years: [40, 90],
    info: 'Perde as folhas no fim do inverno e se cobre de flores amarelas. Aparece na Mata Atlântica e no Sul e Sudeste do Brasil, e é muito plantado em cidades.',
    places: [
      { id: 'calcada', name: 'Calçada de uma cidade', desc: 'Concreto por todo lado e pouco espaço para as raízes.', decor: 'cidade', animals: ['cachorro'], ground: 0x8d8d8d, sky: 0xbfd7e6, causes: { motosserra: 4, obra: 3, veneno: 3, fogo: 1, seca: 2 } },
      { id: 'mata', name: 'Mata Atlântica', desc: 'Sombra, chuva e vizinhas. Mas a floresta encolhe.', decor: 'floresta', animals: ['capivara', 'macaco', 'anta'], ground: 0x3f7a3a, sky: 0x9fd4e8, causes: { motosserra: 4, garimpo: 3, fogo: 2, obra: 1 } },
      { id: 'pasto', name: 'Sozinho no meio do pasto', desc: 'Muito sol, nenhum vizinho.', decor: 'pasto', animals: ['boi', 'seriema'], ground: 0xa8a04a, sky: 0xf2d9a0, causes: { fogo: 4, motosserra: 2, veneno: 2, seca: 3 } },
    ],
  },
  {
    id: 'araucaria',
    name: 'Araucária',
    latin: 'Araucaria angustifolia',
    shape: 'araucaria',
    years: [120, 300],
    info: 'O pinheiro-do-paraná, dono do pinhão. Vive em regiões frias e altas do Sul e Sudeste, pode chegar a 50 m e é considerada criticamente em perigo pela IUCN.',
    places: [
      { id: 'serra', name: 'Serra Gaúcha', desc: 'Frio, neblina e turismo crescendo.', decor: 'floresta', animals: ['gralha', 'cachorro'], ground: 0x4d7c46, sky: 0xc9d6dd, causes: { motosserra: 4, obra: 4, fogo: 1, veneno: 1 } },
      { id: 'planalto', name: 'Planalto do Paraná', desc: 'Lavoura avançando por todos os lados.', decor: 'pasto', animals: ['boi', 'seriema'], ground: 0x7d8f3c, sky: 0xbcd9ee, causes: { motosserra: 4, veneno: 3, fogo: 2, seca: 1 } },
      { id: 'mantiqueira', name: 'Serra da Mantiqueira', desc: 'Altitude, ar fresco e inverno seco.', decor: 'floresta', animals: ['gralha', 'anta'], ground: 0x6a8a4a, sky: 0xaecbeb, causes: { fogo: 5, motosserra: 2, obra: 2, seca: 1 } },
    ],
  },
  {
    id: 'buriti',
    name: 'Buriti',
    latin: 'Mauritia flexuosa',
    shape: 'palmeira',
    years: [50, 100],
    info: 'Palmeira que gosta de pé molhado. Onde há buriti costuma haver água: veredas do Cerrado e áreas alagadas da Amazônia.',
    places: [
      { id: 'vereda', name: 'Vereda no Cerrado', desc: 'Um oásis cercado de capim seco.', decor: 'cerrado', animals: ['tamandua', 'seriema'], ground: 0xb59a4c, sky: 0xf0cf96, causes: { fogo: 5, seca: 3, garimpo: 2, obra: 1 } },
      { id: 'varzea', name: 'Várzea amazônica', desc: 'Água de sobra, por enquanto.', decor: 'floresta', animals: ['capivara', 'macaco'], ground: 0x2f6b4f, sky: 0x9ccbd6, causes: { garimpo: 5, motosserra: 3, fogo: 2 } },
      { id: 'praca', name: 'Praça de uma capital', desc: 'Plantado para enfeitar, longe de qualquer vereda.', decor: 'cidade', animals: ['cachorro'], ground: 0x9a948a, sky: 0xc4d4df, causes: { obra: 4, motosserra: 3, veneno: 2, seca: 2, fogo: 1 } },
    ],
  },
];

// Cada morte tem uma legenda seca e uma mensagem própria para o final.
export const CAUSES = {
  motosserra: {
    title: 'Derrubada.',
    message: 'Ela levou {anos} anos para ficar desse tamanho. A motosserra precisou de segundos.',
  },
  fogo: {
    title: 'Queimada.',
    message: 'Uma bituca, um lixo, um descuido. {anos} anos viraram cinza, e cinza não faz sombra.',
  },
  obra: {
    title: 'Arrancada para uma obra.',
    message: 'Chamaram de progresso. Depois vão reclamar do calor no estacionamento que ficou no lugar.',
  },
  garimpo: {
    title: 'Engolida pelo garimpo.',
    message: 'Tiraram o ouro e deixaram lama e veneno. Nenhum ouro compra {anos} anos de volta.',
  },
  veneno: {
    title: 'Envenenada.',
    message: 'Alguém achou que ela sujava a calçada, tapava a vista, atrapalhava. Matou em silêncio.',
  },
  seca: {
    title: 'Vencida pelo calor.',
    message: 'O céu esquentou, a chuva não veio. Quem aqueceu o mundo não foi ela.',
  },
};

export const CLOSINGS = [
  'O próximo calor recorde vai procurar uma sombra. Ela vai estar lá?',
  'Seus netos vão conhecer uma árvore dessas ou só a foto?',
  'Você passaria por ela sem olhar. Quase todo mundo passou.',
  'Muita gente viu. Ninguém fez nada. E você?',
  'Uma árvore não volta. Mas outra pode nascer, se alguém plantar.',
  'Sem árvore não há sombra, não há água, não há amanhã fresco.',
];
