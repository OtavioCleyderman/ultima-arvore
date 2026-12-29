import test from 'node:test';
import assert from 'node:assert/strict';
import { createStory, textFor, newTally, count, vitals, given, lostFields, MIN_DEATH, MAX_DEATH } from '../src/story.js';
import { SPECIES, CAUSES } from '../src/data.js';

function seeded(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

test('a árvore sempre morre, na hora e do jeito previstos para o local', () => {
  for (const species of SPECIES) {
    for (const place of species.places) {
      const seen = new Set();
      for (let i = 1; i <= 400; i++) {
        const story = createStory(species, place, seeded(i * 7919));
        assert.ok(story.deathAt >= MIN_DEATH && story.deathAt <= MAX_DEATH);
        assert.ok(story.cause in CAUSES && story.cause in place.causes);
        assert.ok(story.years >= species.years[0] && story.years <= species.years[1]);
        for (const e of story.events) {
          assert.ok(e.time < story.deathAt);
          assert.ok(textFor(e.kind), `sem legenda: ${e.kind}`);
        }
        seen.add(story.cause);
      }
      for (const cause of seen) {
        const { fact, source, url } = CAUSES[cause];
        assert.ok(fact && source && url.startsWith('https://'), `sem dado: ${cause}`);
      }
      for (const last of seen) assert.notEqual(createStory(species, place, seeded(42), last).cause, last);
      assert.equal(seen.size, Object.keys(place.causes).length, `${species.id}/${place.id}`);
    }
  }
});

test('o balanço do dia soma o que a árvore deu e as barras zeram na morte', () => {
  const tally = newTally();
  for (const kind of ['descanso', 'crianca', 'passaros', 'gralha', 'capivara', 'sujao']) count(tally, kind);
  assert.deepEqual(tally, { pessoas: 2, passaros: 7, bichos: 1, dano: 6 });
  assert.equal(given(tally), 'Hoje você deu sombra a 2 pessoas, abrigou 7 pássaros e recebeu 1 visita de bicho. Amanhã, não vai dar nada.');
  assert.match(given(newTally()), /ninguém/);
  assert.equal(vitals(0.5, tally.dano).saude, 94);
  assert.deepEqual(vitals(0.5, 0, 1), { saude: 0, agua: 0, calor: 100, chao: 51 });
  assert.equal(vitals(0.5, 0).chao, 33);
  assert.equal(lostFields(60), 3);
});
