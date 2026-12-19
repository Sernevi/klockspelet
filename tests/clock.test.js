import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClock } from '../js/clock.js';
import { startPlayMode } from '../js/playMode.js';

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

  set className(value) { value.split(' ').forEach((item) => this.classes.add(item)); }
  append(...children) { this.children.push(...children); }
  appendChild(child) { this.children.push(child); }
  replaceChildren(...children) { this.children = children; }
  addEventListener(type, listener) { this.listeners.set(type, listener); }
  removeEventListener(type) { this.listeners.delete(type); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 224, height: 224 }; }
  setPointerCapture(id) { this.pointerId = id; }
  hasPointerCapture(id) { return this.pointerId === id; }
  releasePointerCapture() { this.pointerId = null; }
  remove() {}
  dispatch(type, target, clientX, clientY) {
    const event = {
      target, clientX, clientY, button: 0, pointerId: 1, cancelable: true, defaultPrevented: false,
      preventDefault() { this.defaultPrevented = true; },
    };
    this.listeners.get(type)?.(event);
    return event;
  }
}

function findByClass(root, name) {
  if (root.classList?.contains(name)) return root;
  for (const child of root.children ?? []) {
    const found = findByClass(child, name);
    if (found) return found;
  }
  return null;
}

function withClock(run) {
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
    run({ clock, svg, face, hour, minute });
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
}

function drag(svg, hand, start, end, radius = 30) {
  const point = (angle) => {
    const radians = angle * Math.PI / 180;
    return [112 + radius * Math.sin(radians), 112 - radius * Math.cos(radians)];
  };
  svg.dispatch('pointerdown', hand, ...point(start));
  const steps = Math.ceil(Math.abs(end - start) / 10);
  for (let i = 1; i <= steps; i++) svg.dispatch('pointermove', svg, ...point(start + (end - start) * i / steps));
  svg.dispatch('pointerup', svg, ...point(end));
}

test('only touching a hand moves the clock, even when both hands overlap', () => {
  withClock(({ clock, svg, face, hour, minute }) => {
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
  });
});

test('touching a hand prevents scrolling until dragging ends, while the face remains scrollable', () => {
  withClock(({ clock, svg, face, hour, minute }) => {
    assert.equal(svg.dispatch('touchstart', face, 50, 112).defaultPrevented, false);
    assert.equal(svg.dispatch('touchstart', hour, 112, 87).defaultPrevented, true);
    assert.equal(svg.dispatch('touchstart', minute, 112, 44).defaultPrevented, true);

    svg.dispatch('pointerdown', hour, 112, 87);
    assert.equal(svg.dispatch('touchmove', face, 50, 112).defaultPrevented, true);
    svg.dispatch('pointerup', svg, 137, 112);
    assert.equal(svg.dispatch('touchmove', face, 50, 112).defaultPrevented, false);

    clock.disableDrag();
    assert.equal(svg.dispatch('touchstart', hour, 112, 87).defaultPrevented, false);
  });
});

test('hands move independently and linking aligns the hour hand to the minute hand', () => {
  withClock(({ clock, svg, hour, minute }) => {
    clock.setTime(2, 0);
    drag(svg, hour, 60, 75);
    assert.equal(clock.getHourPosition(), 150);
    assert.equal(clock.getTime().minute, 0);

    drag(svg, minute, 0, 90, 68);
    assert.equal(clock.getHourPosition(), 150);
    assert.equal(clock.getTime().minute, 15);

    clock.setLinked(true);
    assert.equal(clock.getHourPosition(), 135);
    assert.equal(clock.getTime().minute, 15);
    drag(svg, hour, 67.5, 90);
    assert.equal(clock.getHourPosition(), 180);
    assert.equal(clock.getTime().minute, 0);

    drag(svg, minute, 0, -90, 68);
    assert.equal(clock.getHourPosition(), 165);
    assert.equal(clock.getTime().minute, 45);
  });
});

test('linked hands follow multiple turns in both directions across 12', () => {
  withClock(({ clock, svg, hour, minute }) => {
    clock.setTime(11, 45);
    clock.setLinked(true);
    drag(svg, hour, 352.5, 382.5);
    assert.equal(clock.getHourPosition(), 45);
    assert.equal(clock.getTime().minute, 45);
    drag(svg, hour, 22.5, -37.5);
    assert.equal(clock.getHourPosition(), 645);
    assert.equal(clock.getTime().minute, 45);
    drag(svg, minute, 270, 990, 68);
    assert.equal(clock.getHourPosition(), 45);
    assert.equal(clock.getTime().minute, 45);
  });
});

test('linked hands move in one-minute steps while dragging, then snap to the level', () => {
  withClock(({ clock, svg, hour }) => {
    clock.setLinked(true);
    svg.dispatch('pointerdown', hour, 112, 82);
    const radians = 3 * Math.PI / 180;
    svg.dispatch('pointermove', svg, 112 + 30 * Math.sin(radians), 112 - 30 * Math.cos(radians));
    assert.equal(clock.getHourPosition(), 6);
    assert.equal(clock.getTime().minute, 6);
    svg.dispatch('pointerup', svg, 112, 82);
    assert.equal(clock.getHourPosition(), 0);
    assert.equal(clock.getTime().minute, 0);
  });
});

test('free play updates both digital times and Swedish words as the clock crosses 12', () => {
  const previousDocument = globalThis.document;
  globalThis.document = { createElementNS: () => new Element(), createElement: () => new Element() };
  try {
    const container = new Element();
    const play = startPlayMode(container);
    const svg = findByClass(container, 'clock');
    const hour = findByClass(svg, 'hand-hit-hour');
    const minute = findByClass(svg, 'hand-hit-minute');
    const values = () => ['play-morning', 'play-afternoon', 'play-words']
      .map((name) => findByClass(container, name).textContent);

    assert.deepEqual(values(), ['03:15', '15:15', 'kvart över tre']);
    drag(svg, hour, 97.5, -7.5);
    assert.deepEqual(values(), ['11:45', '23:45', 'kvart i tolv']);
    drag(svg, minute, 270, 360, 68);
    assert.deepEqual(values(), ['00:00', '12:00', 'klockan tolv']);

    play.destroy();
    assert.equal(container.children.length, 0);
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});
