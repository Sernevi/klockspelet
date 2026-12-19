import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { defaultState, loadState, saveState, loadSessionSolved, saveSessionSolved } from '../js/storage.js';

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test('session count survives reloads, resets, and is separate between tabs', () => {
  const firstTab = memoryStorage();
  const secondTab = memoryStorage();
  assert.equal(loadSessionSolved(firstTab), 0);
  saveSessionSolved(3, firstTab);
  assert.equal(loadSessionSolved(firstTab), 3);
  assert.equal(loadSessionSolved(secondTab), 0);
  saveSessionSolved(0, firstTab);
  assert.equal(loadSessionSolved(firstTab), 0);
});

test('session storage errors and invalid counts are surfaced', () => {
  const invalid = { getItem: () => 'not a count' };
  const unavailable = {
    getItem: () => { throw new Error('unavailable'); },
    setItem: () => { throw new Error('unavailable'); },
  };
  assert.throws(() => loadSessionSolved(invalid), /Invalid session challenge count/);
  assert.throws(() => loadSessionSolved(unavailable), /unavailable/);
  assert.throws(() => saveSessionSolved(1, unavailable), /unavailable/);
});

test('saving lifetime progress reports storage failures', () => {
  const storage = memoryStorage();
  const state = { ...defaultState(), solved: 5 };
  assert.equal(saveState(state, storage), true);
  assert.equal(loadState(storage).solved, 5);

  const errorLog = mock.method(console, 'error', () => {});
  try {
    assert.equal(saveState(state, { setItem: () => { throw new Error('unavailable'); } }), false);
    assert.equal(errorLog.mock.callCount(), 1);
  } finally {
    errorLog.mock.restore();
  }
});

test('older progress defaults to I-version and switching versions preserves the score', () => {
  const storage = memoryStorage();
  storage.setItem('klockspelet:v1', JSON.stringify({ stars: 17, points: 240, solved: 11 }));
  const old = loadState(storage);
  assert.equal(old.version, 'i');
  assert.equal(saveState({ ...old, version: 'n' }, storage), true);
  const switched = loadState(storage);
  assert.equal(switched.version, 'n');
  assert.deepEqual([switched.stars, switched.points, switched.solved], [17, 240, 11]);
});

test('difficulty choice defaults to automatic and persists with existing progress', () => {
  const storage = memoryStorage();
  storage.setItem('klockspelet:v1', JSON.stringify({ level: 6, stars: 17, solved: 11 }));
  const old = loadState(storage);
  assert.equal(old.difficultyMode, 'auto');
  assert.equal(saveState({ ...old, level: 1, difficultyMode: 'manual' }, storage), true);
  const saved = loadState(storage);
  assert.equal(saved.difficultyMode, 'manual');
  assert.equal(saved.level, 1);
  assert.deepEqual([saved.stars, saved.solved], [17, 11]);
});

test('linked hands default to off and the choice persists with progress', () => {
  const storage = memoryStorage();
  storage.setItem('klockspelet:v1', JSON.stringify({ stars: 17, solved: 11 }));
  const old = loadState(storage);
  assert.equal(old.linkedHands, false);
  assert.equal(saveState({ ...old, linkedHands: true }, storage), true);
  const saved = loadState(storage);
  assert.equal(saved.linkedHands, true);
  assert.deepEqual([saved.stars, saved.solved], [17, 11]);
});
