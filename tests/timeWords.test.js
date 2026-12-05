import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  timeToWords, digital24, morningTime, afternoonTime, checkWords, checkMorning, checkAfternoon, parseDigital,
} from '../js/timeWords.js';

test('canonical 5-minute steps', () => {
  const expected = {
    0: 'klockan tre', 5: 'fem över tre', 10: 'tio över tre', 15: 'kvart över tre',
    20: 'tjugo över tre', 25: 'fem i halv fyra', 30: 'halv fyra', 35: 'fem över halv fyra',
    40: 'tjugo i fyra', 45: 'kvart i fyra', 50: 'tio i fyra', 55: 'fem i fyra',
  };
  for (const [m, words] of Object.entries(expected)) {
    assert.equal(timeToWords(15, Number(m)), words);
  }
});

test('odd minutes', () => {
  assert.equal(timeToWords(7, 1), 'en minut över sju');
  assert.equal(timeToWords(7, 7), 'sju minuter över sju');
  assert.equal(timeToWords(7, 24), 'tjugofyra minuter över sju');
  assert.equal(timeToWords(7, 26), 'fyra minuter i halv åtta');
  assert.equal(timeToWords(7, 29), 'en minut i halv åtta');
  assert.equal(timeToWords(7, 31), 'en minut över halv åtta');
  assert.equal(timeToWords(7, 34), 'fyra minuter över halv åtta');
  assert.equal(timeToWords(7, 41), 'nitton minuter i åtta');
  assert.equal(timeToWords(7, 59), 'en minut i åtta');
});

test('hour wrap-around', () => {
  assert.equal(timeToWords(0, 0), 'klockan tolv');
  assert.equal(timeToWords(12, 30), 'halv ett');
  assert.equal(timeToWords(23, 45), 'kvart i tolv');
  assert.equal(timeToWords(11, 50), 'tio i tolv');
});

test('every minute of every hour yields distinct non-empty words within an hour', () => {
  for (let h = 0; h < 24; h++) {
    const seen = new Set();
    for (let m = 0; m < 60; m++) {
      const words = timeToWords(h, m);
      assert.ok(words && !words.includes('undefined'), `${h}:${m} -> ${words}`);
      seen.add(words);
    }
    assert.equal(seen.size, 60);
  }
});

test('digital formats', () => {
  assert.equal(digital24(15, 15), '15:15');
  assert.equal(digital24(0, 5), '00:05');
});

test('morning and afternoon time of the same clock', () => {
  assert.deepEqual([morningTime(4, 0), afternoonTime(4, 0)], ['04:00', '16:00']);
  assert.deepEqual([morningTime(16, 0), afternoonTime(16, 0)], ['04:00', '16:00']);
  assert.deepEqual([morningTime(15, 15), afternoonTime(3, 15)], ['03:15', '15:15']);
  // twelve o'clock is 00:xx before lunch and 12:xx after
  assert.deepEqual([morningTime(12, 30), afternoonTime(0, 30)], ['00:30', '12:30']);
  assert.deepEqual([morningTime(11, 59), afternoonTime(11, 59)], ['11:59', '23:59']);
});

test('word checking is forgiving about case, spacing and "klockan"', () => {
  assert.ok(checkWords('  Kvart  över TRE ', 15, 15));
  assert.ok(checkWords('tre', 3, 0));
  assert.ok(checkWords('klockan är tre', 3, 0));
  assert.ok(!checkWords('kvart över fyra', 15, 15));
  assert.ok(!checkWords('tre', 3, 5));
});

test('digital checking', () => {
  assert.deepEqual(parseDigital('3:15'), { hour: 3, minute: 15 });
  assert.equal(parseDigital('25:00'), null);
  assert.equal(parseDigital('abc'), null);
  assert.deepEqual(parseDigital('315'), { hour: 3, minute: 15 });
  assert.deepEqual(parseDigital('1515'), { hour: 15, minute: 15 });
  assert.equal(parseDigital('1575'), null);
  assert.equal(parseDigital('15'), null);
  assert.ok(checkMorning('4:00', 16, 0));
  assert.ok(checkMorning('0400', 4, 0));
  assert.ok(checkMorning('04.00', 4, 0));
  assert.ok(checkAfternoon('16:00', 4, 0));
  assert.ok(checkAfternoon('1600', 16, 0));
  // the two boxes are not interchangeable, and the wrong half of the day is not accepted
  assert.ok(!checkMorning('16:00', 4, 0));
  assert.ok(!checkAfternoon('04:00', 4, 0));
  assert.ok(!checkAfternoon('4:00', 4, 0));
  assert.ok(!checkMorning('04:05', 4, 0));
  // twelve o'clock
  assert.ok(checkMorning('00:00', 12, 0));
  assert.ok(!checkMorning('12:00', 12, 0));
  assert.ok(checkAfternoon('12:00', 12, 0));
  assert.ok(!checkAfternoon('00:00', 12, 0));
});
