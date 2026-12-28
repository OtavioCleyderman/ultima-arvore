// Regras do jogo, sem DOM nem Three.js, para poderem ser testadas no Node.

export const SECONDS_PER_YEAR = 1.5;
export const THREAT_SECONDS = 5;

export const ACTIONS = {
  raizes: { label: 'Aprofundar raízes', icon: '🌱', cooldown: 6 },
  sementes: { label: 'Soltar sementes', icon: '🌰', cooldown: 9 },
  passaros: { label: 'Chamar pássaros', icon: '🐦', cooldown: 14 },
};

const clamp = (v) => Math.max(0, Math.min(100, v));
const between = (rng, a, b) => a + rng() * (b - a);

export function pickWeighted(weights, rng) {
  const entries = Object.entries(weights);
  let roll = rng() * entries.reduce((sum, [, w]) => sum + w, 0);
  for (const [key, w] of entries) {
    roll -= w;
    if (roll < 0) return key;
  }
  return entries.at(-1)[0];
}

export function createGame(place, rng = Math.random) {
  return {
    place,
    rng,
    time: 0,
    health: 100,
    water: 80,
    seeds: 0,
    repelled: 0,
    // O ataque de número `fatalAt` não pode ser vencido: o fim sempre chega.
    fatalAt: 3 + Math.floor(rng() * 4),
    threat: null,
    nextThreatIn: between(rng, 9, 13),
    heatIn: between(rng, 14, 22),
    heatLeft: 0,
    cooldowns: { raizes: 0, sementes: 0, passaros: 0 },
    cause: null,
  };
}

export const age = (game) => Math.floor(game.time / SECONDS_PER_YEAR);

export function act(game, id) {
  if (game.cause || !(id in ACTIONS) || game.cooldowns[id] > 0) return false;
  if (id === 'raizes') game.water = clamp(game.water + 30);
  if (id === 'sementes') {
    if (game.water < 10) return false;
    game.water = clamp(game.water - 10);
    game.seeds += 1 + Math.floor(game.rng() * 3);
  }
  if (id === 'passaros') game.health = clamp(game.health + 20);
  game.cooldowns[id] = ACTIONS[id].cooldown;
  return true;
}

export function resist(game) {
  const t = game.threat;
  if (game.cause || !t) return;
  t.taps += 1;
  if (!t.unstoppable && t.taps >= t.needed) {
    game.repelled += 1;
    game.health = clamp(game.health - between(game.rng, 8, 18));
    game.threat = null;
    game.nextThreatIn = between(game.rng, 8, 14);
    if (game.health <= 0) game.cause = t.type;
  }
}

export function step(game, dt) {
  if (game.cause) return;
  game.time += dt;
  for (const id in game.cooldowns) game.cooldowns[id] = Math.max(0, game.cooldowns[id] - dt);

  if (game.heatLeft > 0) {
    game.heatLeft = Math.max(0, game.heatLeft - dt);
  } else {
    game.heatIn -= dt;
    if (game.heatIn <= 0) {
      game.heatLeft = between(game.rng, 6, 10);
      game.heatIn = between(game.rng, 14, 24);
    }
  }

  const loss = game.place.drought * (game.heatLeft > 0 ? 2.5 : 1);
  game.water = clamp(game.water - loss * dt);
  if (game.water <= 0) game.health = clamp(game.health - 8 * dt);
  else if (game.water > 50) game.health = clamp(game.health + 1 * dt);
  if (game.health <= 0) {
    game.cause = 'seca';
    return;
  }

  if (game.threat) {
    game.threat.left -= dt;
    if (game.threat.left <= 0) game.cause = game.threat.type;
    return;
  }
  game.nextThreatIn -= dt;
  if (game.nextThreatIn <= 0) {
    const number = game.repelled + 1;
    game.threat = {
      type: pickWeighted(game.place.threats, game.rng),
      left: THREAT_SECONDS,
      taps: 0,
      needed: 6 + 4 * game.repelled,
      unstoppable: number >= game.fatalAt,
    };
  }
}
