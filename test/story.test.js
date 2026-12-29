import test from 'node:test';
import assert from 'node:assert/strict';
import { createStory, textFor, MIN_DEATH, MAX_DEATH } from '../src/story.js';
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
