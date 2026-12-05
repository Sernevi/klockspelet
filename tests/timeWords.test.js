import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  timeToWords, digital12, digital24, checkWords, checkDigital12, checkDigital24, parseDigital,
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
  assert.equal(digital12(15, 15), '03:15');
  assert.equal(digital24(15, 15), '15:15');
  assert.equal(digital12(0, 5), '12:05');
  assert.equal(digital24(0, 5), '00:05');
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
  assert.ok(checkDigital12('3:15', 15, 15));
  assert.ok(checkDigital12('03.15', 3, 15));
  assert.ok(!checkDigital12('15:15', 15, 15));
  assert.ok(checkDigital24('15:15', 15, 15));
  assert.ok(!checkDigital24('03:15', 15, 15));
});
