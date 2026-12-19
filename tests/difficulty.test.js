import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVELS, MAX_LEVEL, PROMOTE_AFTER, DEMOTE_AFTER, newProgress, applyOutcome, pickTime,
} from '../js/difficulty.js';
import { readHint, setHint, demoCaption } from '../js/hints.js';

function seeded(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const play = (progress, outcomes) => outcomes.reduce((p, o) => applyOutcome(p, o).progress, progress);

test('promotes after a run of first-try answers and resets the run', () => {
  let p = newProgress(0);
  for (let i = 0; i < PROMOTE_AFTER - 1; i++) p = applyOutcome(p, 'correct').progress;
  assert.equal(p.level, 0);
  const result = applyOutcome(p, 'correct');
  assert.equal(result.change, 'up');
  assert.equal(result.progress.level, 1);
  assert.equal(result.progress.levelRun, 0);
  assert.equal(result.progress.streak, PROMOTE_AFTER);
});

test('a wrong answer breaks the streak and the promotion run', () => {
  const p = play(newProgress(2), ['correct', 'correct', 'correct']);
  const result = applyOutcome(p, 'wrong');
  assert.equal(result.progress.streak, 0);
  assert.equal(result.progress.levelRun, 0);
  assert.equal(result.streakBroken, true);
  assert.equal(result.previousStreak, 3);
  assert.equal(applyOutcome(newProgress(2), 'wrong').streakBroken, false);
});

test('demotes after consecutive wrong answers but never below level 0', () => {
  let p = newProgress(3);
  for (let i = 0; i < DEMOTE_AFTER - 1; i++) p = applyOutcome(p, 'wrong').progress;
  assert.equal(p.level, 3);
  const result = applyOutcome(p, 'wrong');
  assert.equal(result.change, 'down');
  assert.equal(result.progress.level, 2);
  assert.equal(play(newProgress(0), ['wrong', 'wrong', 'wrong', 'wrong']).level, 0);
});

test('a correct answer resets the wrong run; assisted changes nothing', () => {
  const p = play(newProgress(3), ['wrong', 'wrong', 'correct', 'wrong', 'wrong']);
  assert.equal(p.level, 3);
  const before = play(newProgress(3), ['correct', 'correct', 'wrong']);
  assert.deepEqual(applyOutcome(before, 'assisted').progress, before);
});

test('never promotes past the last level', () => {
  const p = play(newProgress(MAX_LEVEL), Array(PROMOTE_AFTER * 2).fill('correct'));
  assert.equal(p.level, MAX_LEVEL);
});

test('a fixed level does not change after correct or wrong answers, while the streak still works', () => {
  let p = newProgress(3);
  for (let i = 0; i < PROMOTE_AFTER + 1; i++) p = applyOutcome(p, 'correct', false).progress;
  assert.equal(p.level, 3);
  assert.equal(p.streak, PROMOTE_AFTER + 1);
  assert.equal(p.levelRun, 0);

  const wrong = applyOutcome(p, 'wrong', false);
  assert.equal(wrong.streakBroken, true);
  p = wrong.progress;
  for (let i = 1; i < DEMOTE_AFTER + 1; i++) p = applyOutcome(p, 'wrong', false).progress;
  assert.equal(p.level, 3);
  assert.equal(p.streak, 0);
  assert.equal(p.wrongRun, 0);
});

test('picked times respect the level and avoid repeating the previous time', () => {
  const rng = seeded(1);
  let prev = null;
  for (let level = 0; level <= MAX_LEVEL; level++) {
    for (let i = 0; i < 200; i++) {
      const time = pickTime(level, rng, prev);
      assert.ok(LEVELS[level].minutes.includes(time.minute));
      assert.ok(time.hour >= 0 && time.hour <= 23);
      if (prev) assert.ok(prev.hour % 12 !== time.hour % 12 || prev.minute !== time.minute);
      prev = time;
    }
  }
});

test('hints exist for every minute and never contain undefined', () => {
  for (let m = 0; m < 60; m++) {
    for (const f of ['morning', 'afternoon']) assert.ok(!readHint(f, m).includes('undefined'));
    for (const f of ['minute', 'hour']) assert.ok(!setHint(f, 15, m).includes('undefined'));
  }
  assert.match(readHint('morning', 25), /5 × 5 = 25/);
  assert.match(readHint('afternoon', 25), /lägger man till 12/);
  assert.match(setHint('minute', 3, 0), /12/);
  assert.match(setHint('minute', 3, 7), /2 streck efter 1/);
});

test('demonstration caption explains the hour hand between two numbers', () => {
  assert.match(demoCaption(2, 30), /30 minuter/);
  assert.match(demoCaption(2, 30), /mellan 2 och 3/);
  assert.match(demoCaption(14, 30), /mellan 2 och 3/);
  assert.match(demoCaption(11, 45), /mellan 11 och 12/);
  assert.match(demoCaption(0, 10), /mellan 12 och 1/);
  assert.match(demoCaption(4, 0), /hel timme/);
  assert.ok(!demoCaption(4, 0).includes('mellan'));
});
