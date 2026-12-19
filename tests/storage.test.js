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
