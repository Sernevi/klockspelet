import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { applyReward, recordBreed, recordMinecraftFact, BADGES, MASCOT_PARTS } from '../js/rewards.js';
import { createCatService, GENERIC_FACTS } from '../js/cats.js';
import { defaultState } from '../js/storage.js';

const reward = (state, over = {}) => applyReward(state, {
  outcome: 'correct', mode: 'read', exerciseLevel: 0, level: 0, streak: 1, change: null, ...over,
});

test('points and stars per outcome', () => {
  const first = reward(defaultState(), { exerciseLevel: 2, level: 2, streak: 3 });
  assert.deepEqual(first.gained, { points: 10 + 4 + 3, stars: 1 });

  const assisted = reward(defaultState(), { outcome: 'assisted', streak: 0 });
  assert.deepEqual(assisted.gained, { points: 5, stars: 0 });
  assert.equal(assisted.state.solved, 1);

  const wrong = reward(defaultState(), { outcome: 'wrong', streak: 0 });
  assert.deepEqual(wrong.gained, { points: 0, stars: 0 });
  assert.equal(wrong.state.solved, 0);
});

test('the total counts successful challenges in both modes, but not wrong answers', () => {
  let state = { ...defaultState(), solved: 7 };
  state = reward(state, { mode: 'read', outcome: 'correct' }).state;
  state = reward(state, { mode: 'reverse', outcome: 'assisted' }).state;
  state = reward(state, { mode: 'read', outcome: 'wrong' }).state;
  assert.equal(state.solved, 9);
  assert.equal(state.solvedReverse, 1);
});

test('streak bonus is capped and bonus stars for unicorn and level up', () => {
  const long = reward(defaultState(), { streak: 25, bestStreak: 25 });
  assert.equal(long.gained.points, 10 + MASCOT_PARTS);
  const unicorn = reward(defaultState(), { streak: MASCOT_PARTS, change: 'up', level: 1 });
  assert.equal(unicorn.gained.stars, 1 + 3 + 3);
});

test('badges are awarded once', () => {
  const first = reward(defaultState());
  assert.deepEqual(first.newBadges.map((b) => b.id), ['first']);
  const again = reward(first.state);
  assert.deepEqual(again.newBadges, []);
  assert.deepEqual(again.state.badges, ['first']);
});

test('unicorn, level and reverse badges', () => {
  const unicorn = reward(defaultState(), { streak: MASCOT_PARTS });
  assert.ok(unicorn.newBadges.some((b) => b.id === 'unicorn'));
  assert.equal(unicorn.state.bestStreak, MASCOT_PARTS);

  const level = reward(defaultState(), { level: 3, change: 'up' });
  assert.ok(['quarters', 'fives'].every((id) => level.state.badges.includes(id)));
  // dropping a level keeps the highest level reached
  assert.equal(reward(level.state, { level: 2, outcome: 'wrong', streak: 0 }).state.maxLevel, 3);

  let state = defaultState();
  for (let i = 0; i < 10; i++) state = reward(state, { mode: 'reverse' }).state;
  assert.equal(state.solvedReverse, 10);
  assert.ok(state.badges.includes('setter'));
});

test('breeds are recorded once and award cat badges', () => {
  let state = defaultState();
  for (const id of ['a', 'b', 'c', 'd']) state = recordBreed(state, id).state;
  assert.equal(recordBreed(state, 'a').state, state);
  const fifth = recordBreed(state, 'e');
  assert.deepEqual(fifth.newBadges.map((b) => b.id), ['cats5']);
});

test('Minecraft facts are recorded once and award their own badges', () => {
  let state = defaultState();
  for (const fact of ['a', 'b', 'c', 'd']) state = recordMinecraftFact(state, fact).state;
  assert.equal(recordMinecraftFact(state, 'a').state, state);
  const fifth = recordMinecraftFact(state, 'e');
  assert.deepEqual(fifth.newBadges.map((badge) => badge.id), ['minecraft5']);
  assert.deepEqual(fifth.state.breedsSeen, []);
  state = fifth.state;
  for (let i = 5; i < 14; i++) state = recordMinecraftFact(state, String(i)).state;
  const fifteenth = recordMinecraftFact(state, '14');
  assert.deepEqual(fifteenth.newBadges.map((badge) => badge.id), ['minecraft15']);
});
test('badge ids are unique', () => {
  assert.equal(new Set(BADGES.map((b) => b.id)).size, BADGES.length);
});

const breeds = [
  { id: 'a', name: 'A', trivia: 'fakta a' },
  { id: 'b', name: 'B', trivia: 'fakta b' },
];

test('cat service returns a photo with trivia for the same breed', async () => {
  const urls = [];
  const service = createCatService({
    breeds,
    fetchJson: async (url) => { urls.push(url); return [{ url: 'https://img/x.jpg' }]; },
    loadImage: async (url) => url,
  });
  const cat = await service.next();
  assert.equal(cat.kind, 'photo');
  assert.equal(cat.url, 'https://img/x.jpg');
  assert.match(urls[0], new RegExp(`breed_ids=${cat.id}$`));
  assert.equal(cat.trivia, breeds.find((b) => b.id === cat.id).trivia);
});

test('consecutive cats are different breeds', async () => {
  const service = createCatService({
    breeds, fetchJson: async () => [{ url: 'u' }], loadImage: async (u) => u,
  });
  service.prefetch();
  const ids = [];
  for (let i = 0; i < 6; i++) ids.push((await service.next()).id);
  ids.slice(1).forEach((id, i) => assert.notEqual(id, ids[i]));
});

test('cat service falls back on errors, slow responses and missing data', async () => {
  const failing = createCatService({ breeds, fetchJson: async () => { throw new Error('offline'); } });
  const slow = createCatService({ breeds, timeoutMs: 20, fetchJson: () => new Promise(() => {}) });
  const noImage = createCatService({ breeds, fetchJson: async () => [] });
  const noBreeds = createCatService({ breeds: [] });
  for (const service of [failing, slow, noImage, noBreeds]) {
    const cat = await service.next();
    assert.equal(cat.kind, 'fallback');
    assert.ok(GENERIC_FACTS.includes(cat.trivia));
  }
});

test('bundled trivia has unique ids and text for every breed', async () => {
  const data = JSON.parse(await readFile(new URL('../data/cats.json', import.meta.url), 'utf8'));
  assert.ok(data.length >= 15);
  assert.equal(new Set(data.map((b) => b.id)).size, data.length);
  for (const breed of data) assert.ok(breed.name && breed.trivia.length > 20, breed.id);
});
