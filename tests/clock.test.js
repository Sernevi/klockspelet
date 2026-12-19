import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClock } from '../js/clock.js';

class Element {
  constructor() {
    this.children = [];
    this.listeners = new Map();
    this.dataset = {};
    this.classes = new Set();
    this.classList = {
      add: (name) => this.classes.add(name),
      remove: (name) => this.classes.delete(name),
      contains: (name) => this.classes.has(name),
    };
    this.style = { setProperty() {} };
  }

  setAttribute(name, value) {
    if (name === 'class') value.split(' ').forEach((item) => this.classes.add(item));
    if (name === 'data-hand') this.dataset.hand = value;
  }

  appendChild(child) { this.children.push(child); }
  replaceChildren(...children) { this.children = children; }
  addEventListener(type, listener) { this.listeners.set(type, listener); }
  removeEventListener(type) { this.listeners.delete(type); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 224, height: 224 }; }
  setPointerCapture(id) { this.pointerId = id; }
  hasPointerCapture(id) { return this.pointerId === id; }
  releasePointerCapture() { this.pointerId = null; }
  dispatch(type, target, clientX, clientY) {
    this.listeners.get(type)?.({ target, clientX, clientY, button: 0, pointerId: 1 });
  }
}

test('only touching a hand moves the clock, even when both hands overlap', () => {
  const previousDocument = globalThis.document;
  globalThis.document = { createElementNS: () => new Element() };
  try {
    const container = new Element();
    const clock = createClock(container, { hour: 0, minute: 0 });
    const svg = container.children[0];
    const face = svg.children.find((child) => child.classList.contains('clock-face'));
    const hour = svg.children.find((child) => child.classList.contains('hand-hit-hour'));
    const minute = svg.children.find((child) => child.classList.contains('hand-hit-minute'));
    clock.enableDrag(() => {}, { snap: 15 });

    svg.dispatch('pointerdown', face, 50, 112);
    svg.dispatch('pointermove', face, 112, 50);
    assert.deepEqual(clock.getTime(), { hour: 0, minute: 0 });

    svg.dispatch('pointerdown', hour, 112, 87);
    svg.dispatch('pointermove', svg, 137, 112);
    svg.dispatch('pointerup', svg, 137, 112);
    assert.deepEqual(clock.getTime(), { hour: 3, minute: 0 });

    svg.dispatch('pointerdown', minute, 112, 44);
    svg.dispatch('pointermove', svg, 180, 112);
    svg.dispatch('pointerup', svg, 180, 112);
    assert.deepEqual(clock.getTime(), { hour: 3, minute: 15 });

    clock.disableDrag();
    svg.dispatch('pointerdown', minute, 112, 44);
    svg.dispatch('pointermove', svg, 112, 180);
    assert.deepEqual(clock.getTime(), { hour: 3, minute: 15 });
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});
