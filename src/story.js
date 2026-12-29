// Sorteia o "dia" da árvore: quem passa, quando e como ela morre.
// Sem DOM nem Three.js, para poder ser testado no Node.

// Visitantes humanos: ação que fazem e legenda que aparece.
export const PEOPLE = {
  caminhante: { action: 'passa', text: 'Alguém passa sem olhar para cima.' },
  descanso: { action: 'descansa', text: 'Alguém para um pouco na sua sombra.' },
  crianca: { action: 'descansa', text: 'Uma criança brinca em volta do seu tronco.' },
  sujao: { action: 'lixo', text: 'Jogaram lixo perto das suas raízes.' },
  fumante: { action: 'bituca', text: 'Uma bituca de cigarro foi parar no chão.' },
  empreiteiro: { action: 'analisa', text: 'Um homem de capacete mede o terreno e anota.' },
  garimpeiro: { action: 'passa', text: 'Garimpeiros passam carregando equipamento.' },
  lenhador: { action: 'analisa', text: 'Um homem com um machado olha o seu tronco.' },
};

const ANIMALS = {
  passaros: 'Passarinhos pousam nos seus galhos.',
  cachorro: 'Um cachorro fareja o seu tronco.',
  capivara: 'Capivaras passam sem pressa.',
  macaco: 'Um macaco passa por perto.',
  anta: 'Uma anta cruza o caminho.',
  boi: 'O gado procura capim.',
  seriema: 'Uma seriema canta ali perto.',
  tamandua: 'Um tamanduá atravessa devagar.',
  gralha: 'Uma gralha esconde um pinhão no chão.',
};

export const textFor = (kind) => PEOPLE[kind]?.text ?? ANIMALS[kind];

export const MIN_DEATH = 30;
export const MAX_DEATH = 60;

export function pickWeighted(weights, rng) {
  const entries = Object.entries(weights);
  let roll = rng() * entries.reduce((sum, [, w]) => sum + w, 0);
  for (const [key, w] of entries) {
    roll -= w;
    if (roll < 0) return key;
  }
  return entries.at(-1)[0];
}

// last: a morte anterior, que não se repete logo em seguida.
export function createStory(species, place, rng = Math.random, last) {
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const deathAt = MIN_DEATH + rng() * (MAX_DEATH - MIN_DEATH);
  const causes = Object.entries(place.causes).filter(([key]) => key !== last);
  const cause = pickWeighted(Object.fromEntries(causes), rng);
  const [min, max] = species.years;

  // Baralho de visitantes: todos aparecem antes de alguém repetir, para que
  // a presença de um deles não entregue a causa da morte.
  const cast = [...Object.keys(PEOPLE), 'passaros', 'passaros', ...place.animals];
  let deck = [];
  const events = [];
  for (let t = 1.5; t < deathAt - 1; t += 2.2 + rng() * 2) {
    if (!deck.length) deck = [...cast];
    const [kind] = deck.splice(Math.floor(rng() * deck.length), 1);
    events.push({ time: t, kind, from: pick([-1, 1]), lane: rng() });
  }

  return { events, deathAt, cause, years: Math.round(min + rng() * (max - min)) };
}
