import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step, resist, act, age } from '../src/game.js';
import { SPECIES, THREATS } from '../src/data.js';

// Gerador determinístico para os testes.
function seeded(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

// Joga da melhor forma possível até o fim.
function playPerfectly(game) {
  for (let i = 0; i < 100000 && !game.cause; i++) {
    step(game, 0.1);
    act(game, 'raizes');
    act(game, 'passaros');
    while (game.threat && !game.threat.unstoppable) resist(game);
  }
}

test('mesmo jogando perfeitamente a árvore sempre cai', () => {
  for (const s of SPECIES) {
    for (const place of s.places) {
      for (let seed = 1; seed <= 30; seed++) {
        const game = createGame(place, seeded(seed * 977));
        playPerfectly(game);
        assert.ok(game.cause in THREATS, `${s.id}/${place.id} semente ${seed}`);
        assert.ok(age(game) > 0);
      }
    }
  }
});

test('sem fazer nada, a primeira ameaça ou a seca derruba a árvore', () => {
  const game = createGame(SPECIES[0].places[0], seeded(5));
  for (let i = 0; i < 1000 && !game.cause; i++) step(game, 0.1);
  assert.ok(game.cause);
  assert.equal(game.repelled, 0);
});

test('ações respeitam o tempo de recarga e param depois da morte', () => {
  const game = createGame(SPECIES[0].places[0], seeded(3));
  assert.equal(act(game, 'raizes'), true);
  assert.equal(act(game, 'raizes'), false);
  game.cause = 'fogo';
  assert.equal(act(game, 'passaros'), false);
});

test('todo local só sorteia ameaças conhecidas', () => {
  for (const s of SPECIES) for (const p of s.places) for (const t in p.threats) assert.ok(t in THREATS);
});
