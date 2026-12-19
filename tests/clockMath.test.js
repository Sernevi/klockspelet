import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  minuteAngle, hourAngle, pointerAngle, angleDelta, hourHandMatches, demoDuration, hour24Label,
} from '../js/clockMath.js';

test('24h numbers beside the 12h numbers', () => {
  assert.equal(hour24Label(0), 24);
  assert.equal(hour24Label(1), 13);
  assert.equal(hour24Label(3), 15);
  assert.equal(hour24Label(11), 23);
});

test('demonstration runs at a steady speed with a minimum length', () => {
  assert.equal(demoDuration(0), 0);
  assert.equal(demoDuration(5), 1200);
  assert.equal(demoDuration(30), 2400);
  assert.equal(demoDuration(45), 3600);
  assert.equal(demoDuration(59) / 59, demoDuration(45) / 45);
});

test('hand angles', () => {
  assert.equal(minuteAngle(15), 90);
  assert.equal(hourAngle(3, 0), 90);
  assert.equal(hourAngle(15, 30), 105);
  assert.equal(hourAngle(12, 0), 0);
});

test('pointer angle is clockwise from 12', () => {
  assert.equal(pointerAngle(0, -1), 0);
  assert.equal(pointerAngle(1, 0), 90);
  assert.equal(pointerAngle(0, 1), 180);
  assert.equal(pointerAngle(-1, 0), 270);
});

test('angle changes preserve direction across 12', () => {
  assert.equal(angleDelta(359, 1), 2);
  assert.equal(angleDelta(1, 359), -2);
});

test('hour hand accepts positions within 15 minutes, including across 12', () => {
  assert.equal(hourHandMatches(135, 2, 30), true);
  assert.equal(hourHandMatches(165, 2, 30), true);
  assert.equal(hourHandMatches(134, 2, 30), false);
  assert.equal(hourHandMatches(166, 2, 30), false);
  assert.equal(hourHandMatches(0, 11, 55), true);
  assert.equal(hourHandMatches(705, 0, 0), true);
  assert.equal(hourHandMatches(704, 0, 0), false);
});
