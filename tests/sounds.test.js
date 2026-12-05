import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSounds } from '../js/sounds.js';

function fakeAudio() {
  const log = { contexts: 0, oscillators: 0, resumed: 0 };
  class FakeContext {
    constructor() { log.contexts += 1; this.currentTime = 0; this.state = 'suspended'; this.destination = {}; }
    resume() { log.resumed += 1; }
    createGain() {
      return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} };
    }
    createOscillator() {
      log.oscillators += 1;
      return { frequency: {}, connect() {}, start() {}, stop() {} };
    }
  }
  return { log, AudioContextClass: FakeContext };
}

test('plays sounds, resuming a suspended context', () => {
  const { log, AudioContextClass } = fakeAudio();
  const sounds = createSounds({ AudioContextClass });
  sounds.pling();
  assert.equal(log.contexts, 1);
  assert.equal(log.resumed, 1);
  const afterPling = log.oscillators;
  assert.ok(afterPling >= 2);
  sounds.fanfare();
  assert.equal(log.contexts, 1);
  assert.ok(log.oscillators > afterPling);
});

test('is silent and does not even create an audio context while muted', () => {
  const { log, AudioContextClass } = fakeAudio();
  const sounds = createSounds({ AudioContextClass });
  sounds.setMuted(true);
  sounds.pling();
  sounds.fanfare();
  assert.deepEqual(log, { contexts: 0, oscillators: 0, resumed: 0 });
  assert.equal(sounds.isMuted(), true);
  sounds.setMuted(false);
  sounds.pling();
  assert.ok(log.oscillators > 0);
});

test('never throws when audio is unavailable or fails', () => {
  assert.doesNotThrow(() => createSounds({ AudioContextClass: undefined }).pling());
  const Broken = class { constructor() { throw new Error('blocked'); } };
  assert.doesNotThrow(() => createSounds({ AudioContextClass: Broken }).fanfare());
});
