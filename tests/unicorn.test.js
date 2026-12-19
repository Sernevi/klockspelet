import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createUnicorn } from '../js/unicorn.js';
import { createDragon } from '../js/dragon.js';
import { MASCOT_PARTS } from '../js/rewards.js';

function classList() {
  const classes = new Set();
  return {
    add: (name) => classes.add(name),
    remove: (name) => classes.delete(name),
    contains: (name) => classes.has(name),
    toggle: (name, enabled) => (enabled ? classes.add(name) : classes.delete(name)),
  };
}

function fakeMascot() {
  const parts = Array.from({ length: MASCOT_PARTS }, () => ({
    classList: classList(),
    addEventListener() {},
  }));
  const properties = new Map();
  const svg = {
    classList: classList(),
    style: { setProperty: (name, value) => properties.set(name, value) },
    querySelectorAll: () => parts,
  };
  const caption = {};
  const container = {
    classList: classList(),
    querySelector: (selector) => ({
      '.mascot-stage': {}, svg, '.mascot-caption': caption,
    })[selector],
  };
  return { container, svg, parts, properties, caption };
}

test('rainbow and unicorn advance together and reset with the streak', () => {
  const { container, svg, parts, properties, caption } = fakeMascot();
  const unicorn = createUnicorn(container);
  const check = (streak, offset, active) => {
    unicorn.setStreak(streak);
    assert.equal(properties.get('--rainbow-offset'), String(offset));
    assert.equal(parts.filter((part) => part.classList.contains('on')).length, active);
  };

  check(0, 100, 0);
  check(1, 90, 1);
  check(5, 50, 5);
  check(10, 0, 10);
  assert.equal(svg.classList.contains('complete'), true);
  check(12, 0, 10);
  assert.equal(caption.textContent, 'Serie: 12 🌈');
  check(0, 100, 0);
  assert.equal(svg.classList.contains('complete'), false);
  assert.equal(caption.textContent, '0 av 10 rätt i rad');
});

test('dragon fills and resets with the shared streak', () => {
  const { container, svg, parts, caption } = fakeMascot();
  const dragon = createDragon(container);
  dragon.setStreak(4);
  assert.equal(parts.filter((part) => part.classList.contains('on')).length, 4);
  dragon.setStreak(10);
  assert.equal(parts.filter((part) => part.classList.contains('on')).length, 10);
  assert.equal(svg.classList.contains('complete'), true);
  assert.equal(caption.textContent, 'Serie: 10 🔥');
  dragon.setStreak(0);
  assert.equal(parts.filter((part) => part.classList.contains('on')).length, 0);
  assert.equal(svg.classList.contains('complete'), false);
});
