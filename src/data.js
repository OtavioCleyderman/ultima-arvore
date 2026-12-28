// Conteúdo do jogo. Para adicionar uma árvore, basta incluir um item aqui
// (e um formato novo em scene.js, se nenhum dos existentes servir).
// drought: água perdida por segundo. threats: peso de sorteio de cada ameaça.

export const SPECIES = [
  {
    id: 'ipe',
    name: 'Ipê-amarelo',
    latin: 'Handroanthus albus',
    shape: 'ipe',
    info: 'Perde as folhas no fim do inverno e se cobre de flores amarelas. Aparece na Mata Atlântica e no Sul e Sudeste do Brasil, e é muito plantado em cidades.',
    places: [
      { id: 'calcada', name: 'Calçada de uma cidade', desc: 'Concreto por todo lado e pouco espaço para as raízes.', drought: 3.2, ground: 0x8d8d8d, sky: 0xbfd7e6, threats: { motosserra: 5, obra: 4, fogo: 1 } },
      { id: 'mata', name: 'Mata Atlântica', desc: 'Sombra, chuva e vizinhas. Mas a floresta encolhe.', drought: 1.6, ground: 0x3f7a3a, sky: 0x9fd4e8, threats: { motosserra: 5, obra: 2, fogo: 2 } },
      { id: 'pasto', name: 'Sozinho no meio do pasto', desc: 'Muito sol, nenhum vizinho.', drought: 2.6, ground: 0xa8a04a, sky: 0xf2d9a0, threats: { motosserra: 3, obra: 1, fogo: 5 } },
    ],
  },
  {
    id: 'araucaria',
    name: 'Araucária',
    latin: 'Araucaria angustifolia',
    shape: 'araucaria',
    info: 'O pinheiro-do-paraná, dono do pinhão. Vive em regiões frias e altas do Sul e Sudeste, pode chegar a 50 m e é considerada criticamente em perigo pela IUCN.',
    places: [
      { id: 'serra', name: 'Serra Gaúcha', desc: 'Frio, neblina e turismo crescendo.', drought: 1.4, ground: 0x4d7c46, sky: 0xc9d6dd, threats: { motosserra: 4, obra: 4, fogo: 1 } },
      { id: 'planalto', name: 'Planalto do Paraná', desc: 'Lavoura avançando por todos os lados.', drought: 2.0, ground: 0x7d8f3c, sky: 0xbcd9ee, threats: { motosserra: 6, obra: 2, fogo: 2 } },
      { id: 'mantiqueira', name: 'Serra da Mantiqueira', desc: 'Altitude, ar fresco e inverno seco.', drought: 2.2, ground: 0x6a8a4a, sky: 0xaecbeb, threats: { motosserra: 3, obra: 2, fogo: 5 } },
    ],
  },
  {
    id: 'buriti',
    name: 'Buriti',
    latin: 'Mauritia flexuosa',
    shape: 'palmeira',
    info: 'Palmeira que gosta de pé molhado. Onde há buriti costuma haver água: veredas do Cerrado e áreas alagadas da Amazônia.',
    places: [
      { id: 'vereda', name: 'Vereda no Cerrado', desc: 'Um oásis cercado de capim seco.', drought: 2.0, ground: 0xb59a4c, sky: 0xf0cf96, threats: { motosserra: 2, obra: 2, fogo: 6 } },
      { id: 'varzea', name: 'Várzea amazônica', desc: 'Água de sobra, por enquanto.', drought: 1.0, ground: 0x2f6b4f, sky: 0x9ccbd6, threats: { motosserra: 5, obra: 2, fogo: 3 } },
      { id: 'praca', name: 'Praça de uma capital', desc: 'Plantado para enfeitar, longe de qualquer vereda.', drought: 3.4, ground: 0x9a948a, sky: 0xc4d4df, threats: { motosserra: 4, obra: 5, fogo: 1 } },
    ],
  },
];

export const THREATS = {
  motosserra: { icon: '🪚', warning: 'Alguém ligou uma motosserra!', cause: 'Derrubada a motosserra' },
  fogo: { icon: '🔥', warning: 'Fogo se aproximando!', cause: 'Consumida por um incêndio' },
  obra: { icon: '🚜', warning: 'Um trator chegou para uma obra!', cause: 'Arrancada para dar lugar a uma obra' },
  seca: { icon: '☀️', warning: '', cause: 'Vencida pela seca e pelo calor' },
};

export const MESSAGES = [
  'A sombra que falta hoje é a árvore que alguém derrubou ontem.',
  'Uma árvore leva décadas para crescer e minutos para cair.',
  'Cidade com árvore é cidade mais fresca. Sua rua tem alguma?',
  'Ninguém sente falta de uma árvore até o sol bater direto.',
  'O calor aperta. O ar-condicionado gela um quarto; a floresta ajuda a refrescar o mundo.',
  'Plantar é bom. Não derrubar é ainda mais urgente.',
  'Progresso que só sabe cortar esquece de onde vêm a água e o ar.',
  'Mais parques, mais quintais, mais calçadas verdes. Menos cimento.',
  'Você pode recomeçar o jogo. A floresta nem sempre pode.',
  'Quem planta uma árvore oferece sombra a quem ainda nem nasceu.',
];
