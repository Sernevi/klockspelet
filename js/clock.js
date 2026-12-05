import {
  hourAngle, minuteAngle, pointerAngle, angleToMinute, dragMinute, dragHour, pickHand,
} from './clockMath.js';

const NS = 'http://www.w3.org/2000/svg';
const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

// Face variants, from easiest to hardest.
export const FACES = {
  'numbers-ticks': { numbers: 'arabic', ticks: true },
  numbers: { numbers: 'arabic', ticks: false },
  roman: { numbers: 'roman', ticks: true },
  'roman-plain': { numbers: 'roman', ticks: false },
};

function el(name, attrs = {}, parent) {
  const node = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  parent?.appendChild(node);
  return node;
}

const polar = (angle, radius) => {
  const rad = (angle * Math.PI) / 180;
  return [100 + radius * Math.sin(rad), 100 - radius * Math.cos(rad)];
};

/**
 * Creates an SVG analogue clock inside `container`.
 * Returns { setTime, getTime, setFace, enableDrag, disableDrag, destroy }.
 */
export function createClock(container, { face = 'numbers-ticks', hour = 12, minute = 0 } = {}) {
  const svg = el('svg', {
    viewBox: '0 0 200 200', class: 'clock', role: 'img', tabindex: '-1',
  });
  el('circle', { cx: 100, cy: 100, r: 96, class: 'clock-face' }, svg);
  const faceLayer = el('g', {}, svg);
  const hourHand = el('line', { x1: 100, y1: 100, x2: 100, y2: 55, class: 'hand hand-hour' }, svg);
  const minuteHand = el('line', { x1: 100, y1: 100, x2: 100, y2: 28, class: 'hand hand-minute' }, svg);
  el('circle', { cx: 100, cy: 100, r: 5, class: 'clock-pin' }, svg);
  container.appendChild(svg);

  let time = { hour: hour % 12, minute };
  let dragging = null;
  let onChange = null;
  let step = 1;

  function drawFace(name) {
    const { numbers, ticks } = FACES[name] ?? FACES['numbers-ticks'];
    faceLayer.replaceChildren();
    if (ticks) {
      for (let i = 0; i < 60; i++) {
        const major = i % 5 === 0;
        const [x1, y1] = polar(i * 6, major ? 84 : 89);
        const [x2, y2] = polar(i * 6, 93);
        el('line', { x1, y1, x2, y2, class: major ? 'tick tick-major' : 'tick' }, faceLayer);
      }
    }
    for (let i = 0; i < 12; i++) {
      const [x, y] = polar(i * 30, ticks ? 72 : 80);
      const text = el('text', {
        x, y, class: numbers === 'roman' ? 'num num-roman' : 'num',
        'text-anchor': 'middle', 'dominant-baseline': 'central',
      }, faceLayer);
      text.textContent = numbers === 'roman' ? ROMAN[i] : String(i === 0 ? 12 : i);
    }
  }

  function render() {
    hourHand.style.transform = `rotate(${hourAngle(time.hour, time.minute)}deg)`;
    minuteHand.style.transform = `rotate(${minuteAngle(time.minute)}deg)`;
    const h = time.hour || 12;
    const help = svg.classList.contains('draggable')
      ? '. Dra i visarna, eller använd piltangenterna för minuter och PageUp och PageDown för timmar.'
      : '';
    svg.setAttribute('aria-label', `Analog klocka, ${h} timmar och ${time.minute} minuter${help}`);
  }

  function setTime(h, m) {
    time = { hour: ((h % 12) + 12) % 12, minute: m };
    render();
  }

  function applyPointer(event, { carry = true } = {}) {
    const rect = svg.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const angle = pointerAngle(dx, dy);
    if (dragging === 'minute') {
      const minute = angleToMinute(angle, step);
      time = carry ? dragMinute(time, minute) : { hour: time.hour, minute };
    } else {
      time = dragHour(time, angle);
    }
    render();
    onChange?.(getTime());
  }

  function onPointerDown(event) {
    const rect = svg.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    dragging = pickHand(Math.hypot(dx, dy) / (rect.width / 2));
    svg.setPointerCapture(event.pointerId);
    svg.classList.add(`dragging-${dragging}`);
    // A first tap may land anywhere on the ring, so it must not be read as passing 12.
    applyPointer(event, { carry: false });
  }

  function onPointerMove(event) {
    if (dragging) applyPointer(event);
  }

  function endDrag(event) {
    if (!dragging) return;
    svg.classList.remove(`dragging-${dragging}`);
    dragging = null;
    if (svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
  }

  function onKeyDown(event) {
    const moves = {
      ArrowRight: () => dragMinute(time, (time.minute + step) % 60),
      ArrowUp: () => dragMinute(time, (time.minute + step) % 60),
      ArrowLeft: () => dragMinute(time, (time.minute - step + 60) % 60),
      ArrowDown: () => dragMinute(time, (time.minute - step + 60) % 60),
      PageUp: () => ({ hour: (time.hour + 1) % 12, minute: time.minute }),
      PageDown: () => ({ hour: (time.hour + 11) % 12, minute: time.minute }),
    };
    if (!moves[event.key]) return;
    event.preventDefault();
    time = moves[event.key]();
    render();
    onChange?.(getTime());
  }

  const listeners = [
    ['pointerdown', onPointerDown], ['pointermove', onPointerMove],
    ['pointerup', endDrag], ['pointercancel', endDrag], ['keydown', onKeyDown],
  ];

  function enableDrag(callback, { snap = 1 } = {}) {
    onChange = callback;
    step = snap;
    svg.classList.add('draggable');
    svg.setAttribute('role', 'group');
    svg.setAttribute('tabindex', '0');
    for (const [type, fn] of listeners) svg.addEventListener(type, fn);
    render();
  }

  function disableDrag() {
    onChange = null;
    dragging = null;
    svg.classList.remove('draggable');
    svg.setAttribute('role', 'img');
    svg.setAttribute('tabindex', '-1');
    for (const [type, fn] of listeners) svg.removeEventListener(type, fn);
    render();
  }

  // Hour is 0-11; the 12h display cannot tell AM from PM.
  const getTime = () => ({ ...time });

  drawFace(face);
  render();

  return {
    setTime,
    getTime,
    setFace: drawFace,
    enableDrag,
    disableDrag,
    destroy: () => { disableDrag(); svg.remove(); },
  };
}
