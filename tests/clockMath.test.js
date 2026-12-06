import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  minuteAngle, hourAngle, pointerAngle, angleToMinute, dragMinute, dragHour, pickHand, demoDuration, hour24Label,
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

test('angle to minute snaps and wraps', () => {
  assert.equal(angleToMinute(90), 15);
  assert.equal(angleToMinute(359), 0);
  assert.equal(angleToMinute(92, 5), 15);
  assert.equal(angleToMinute(357, 5), 0);
});

test('dragging the minute hand across 12 changes the hour', () => {
  assert.deepEqual(dragMinute({ hour: 3, minute: 55 }, 2), { hour: 4, minute: 2 });
  assert.deepEqual(dragMinute({ hour: 3, minute: 2 }, 58), { hour: 2, minute: 58 });
  assert.deepEqual(dragMinute({ hour: 0, minute: 2 }, 58), { hour: 11, minute: 58 });
  assert.deepEqual(dragMinute({ hour: 11, minute: 58 }, 3), { hour: 0, minute: 3 });
  assert.deepEqual(dragMinute({ hour: 3, minute: 10 }, 20), { hour: 3, minute: 20 });
});

test('dragging the hour hand keeps the minute', () => {
  assert.deepEqual(dragHour({ minute: 0 }, 90), { hour: 3, minute: 0 });
  assert.deepEqual(dragHour({ minute: 30 }, 105), { hour: 3, minute: 30 });
  assert.deepEqual(dragHour({ minute: 0 }, 359), { hour: 0, minute: 0 });
  assert.deepEqual(dragHour({ minute: 45 }, 5), { hour: 11, minute: 45 });
});

test('hand picking by radius', () => {
  assert.equal(pickHand(0.3), 'hour');
  assert.equal(pickHand(0.8), 'minute');
});
