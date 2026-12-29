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
      { id: 'calcada', name: 'Calçada de uma cidade', desc: 'Concreto por todo lado e pouco espaço para as raízes.', decor: 'cidade', animals: ['cachorro'], ground: 0x8d8d8d, sky: 0xbfd7e6, causes: { motosserra: 10, obra: 4, veneno: 3, fogo: 2, seca: 1 } },
      { id: 'mata', name: 'Mata Atlântica', desc: 'Sombra, chuva e vizinhas. Mas a floresta encolhe.', decor: 'floresta', animals: ['capivara', 'macaco', 'anta'], ground: 0x3f7a3a, sky: 0x9fd4e8, causes: { correntao: 8, fogo: 6, motosserra: 4, obra: 2 } },
      { id: 'pasto', name: 'Sozinho no meio do pasto', desc: 'Muito sol, nenhum vizinho.', decor: 'pasto', animals: ['boi', 'seriema'], ground: 0xa8a04a, sky: 0xf2d9a0, causes: { correntao: 8, fogo: 8, motosserra: 2, veneno: 1, seca: 1 } },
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
      { id: 'serra', name: 'Serra Gaúcha', desc: 'Frio, neblina e turismo crescendo.', decor: 'floresta', animals: ['gralha', 'cachorro'], ground: 0x4d7c46, sky: 0xc9d6dd, causes: { motosserra: 7, obra: 6, correntao: 4, fogo: 2, veneno: 1 } },
      { id: 'planalto', name: 'Planalto do Paraná', desc: 'Lavoura avançando por todos os lados.', decor: 'pasto', animals: ['boi', 'seriema'], ground: 0x7d8f3c, sky: 0xbcd9ee, causes: { correntao: 8, fogo: 5, motosserra: 4, veneno: 2, seca: 1 } },
      { id: 'mantiqueira', name: 'Serra da Mantiqueira', desc: 'Altitude, ar fresco e inverno seco.', decor: 'floresta', animals: ['gralha', 'anta'], ground: 0x6a8a4a, sky: 0xaecbeb, causes: { fogo: 9, correntao: 6, obra: 3, motosserra: 2, seca: 1 } },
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
      { id: 'vereda', name: 'Vereda no Cerrado', desc: 'Um oásis cercado de capim seco.', decor: 'cerrado', animals: ['tamandua', 'seriema'], ground: 0xb59a4c, sky: 0xf0cf96, causes: { correntao: 9, fogo: 9, obra: 1, seca: 1 } },
      { id: 'varzea', name: 'Várzea amazônica', desc: 'Água de sobra, por enquanto.', decor: 'floresta', animals: ['capivara', 'macaco'], ground: 0x2f6b4f, sky: 0x9ccbd6, causes: { correntao: 6, fogo: 6, garimpo: 5, motosserra: 3 } },
      { id: 'praca', name: 'Praça de uma capital', desc: 'Plantado para enfeitar, longe de qualquer vereda.', decor: 'cidade', animals: ['cachorro'], ground: 0x9a948a, sky: 0xc4d4df, causes: { motosserra: 8, obra: 6, veneno: 3, fogo: 2, seca: 1 } },
    ],
  },
];

// Cada morte tem uma legenda seca, uma mensagem própria e um dado real com fonte.
export const CAUSES = {
  correntao: {
    title: 'Virou pasto.',
    message: 'Dois tratores e uma corrente. Em segundos foram a árvore, os ninhos e a sombra. Plantar e colher é preciso. O exagero, não.',
    fact: 'Abrir pasto e lavoura responde por mais de 97% da vegetação nativa perdida no Brasil em sete anos. E há cerca de 28 milhões de hectares de pasto degradado que poderiam produzir sem derrubar mais nada.',
    source: 'MapBiomas',
    url: 'https://brasil.mapbiomas.org/desmatamento-no-brasil-fica-abaixo-de-1-milhao-de-hectares-em-2025/',
    extra: { source: 'Embrapa', url: 'https://agenciagov.ebc.com.br/noticias/202310/embrapa-e-banco-mundial-discutem-estrategias-para-o-uso-sustentavel-de-pastagens-em-degradacao' },
  },
  motosserra: {
    title: 'Derrubada.',
    message: 'Ela levou {anos} anos para ficar desse tamanho. A motosserra precisou de segundos.',
    cityMessage: 'Sujava a calçada, tapava a vista, as raízes incomodavam. {anos} anos de sombra acabaram em segundos.',
    fact: 'Só em 2025, o Brasil perdeu quase 1 milhão de hectares de vegetação nativa.',
    source: 'MapBiomas',
    url: 'https://brasil.mapbiomas.org/desmatamento-no-brasil-fica-abaixo-de-1-milhao-de-hectares-em-2025/',
  },
  fogo: {
    title: 'Queimada.',
    message: 'Uma bituca, um lixo, um descuido. {anos} anos viraram cinza, e cinza não faz sombra.',
    fact: 'Em 2025, o fogo causou 42% de toda a perda de cobertura de árvores do planeta.',
    source: 'WRI',
    url: 'https://www.wri.org/news/release-tropical-rainforest-loss-drops-36-2025-fires-threaten-global-progress',
  },
  obra: {
    title: 'Arrancada para uma obra.',
    message: 'Chamaram de progresso. Depois vão reclamar do calor no estacionamento que ficou no lugar.',
    fact: 'Em 2025, o desmatamento ligado ao crescimento das cidades aumentou 7% no Brasil.',
    source: 'MapBiomas',
    url: 'https://brasil.mapbiomas.org/desmatamento-no-brasil-fica-abaixo-de-1-milhao-de-hectares-em-2025/',
  },
  garimpo: {
    title: 'Engolida pelo garimpo.',
    message: 'Tiraram o ouro e deixaram lama e veneno. Nenhum ouro compra {anos} anos de volta.',
    fact: '99% do desmatamento ligado ao garimpo no Brasil está na Amazônia.',
    source: 'MapBiomas',
    url: 'https://brasil.mapbiomas.org/desmatamento-no-brasil-fica-abaixo-de-1-milhao-de-hectares-em-2025/',
  },
  veneno: {
    title: 'Envenenada.',
    message: 'Alguém achou que ela sujava a calçada, tapava a vista, atrapalhava. Matou em silêncio.',
    fact: 'Destruir ou maltratar plantas de ornamentação em rua ou em propriedade alheia é crime.',
    source: 'Lei 9.605/1998, art. 49',
    url: 'https://www.planalto.gov.br/ccivil_03/leis/l9605.htm',
  },
  seca: {
    title: 'Vencida pelo calor.',
    message: 'O céu esquentou, a chuva não veio. Quem aqueceu o mundo não foi ela.',
    fact: '2024 bateu o recorde de calor: cerca de 1,55 °C acima da era pré-industrial. Com o El Niño atual, a previsão é de um 2027 ainda mais quente.',
    source: 'Organização Meteorológica Mundial, El Niño',
    url: 'https://public.wmo.int/media/news/exceptional-el-nino-nears-its-peak-impacts-will-persist-2027',
    extra: { source: 'OMM, recorde de 2024', url: 'https://wmo.int/media/news/wmo-confirms-2024-warmest-year-record-about-155degc-above-pre-industrial-level' },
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
