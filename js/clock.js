import {
  hourAngle, minuteAngle, pointerAngle, angleToMinute, dragMinute, dragHour, demoDuration, hour24Label,
} from './clockMath.js';

const NS = 'http://www.w3.org/2000/svg';
const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

// How long the demonstration rests on hour:00 before the hands start to move.
const DEMO_HOLD_MS = 600;

// The dial is 200 units wide and centred on (100, 100). The margin around it holds the
// minute numbers when they are shown, so revealing them never changes the dial's size.
const VIEW_MARGIN = 12;
const VIEW_SIZE = 200 + 2 * VIEW_MARGIN;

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
 * Returns { setTime, getTime, setFace, setMinuteLabels, enableDrag, disableDrag, demonstrate, destroy }.
 */
export function createClock(container, { face = 'numbers-ticks', hour = 12, minute = 0 } = {}) {
  const svg = el('svg', {
    viewBox: `${-VIEW_MARGIN} ${-VIEW_MARGIN} ${VIEW_SIZE} ${VIEW_SIZE}`, class: 'clock', role: 'img', tabindex: '-1',
  });
  el('circle', { cx: 100, cy: 100, r: 96, class: 'clock-face' }, svg);
  const faceLayer = el('g', {}, svg);
  const minuteLayer = el('g', { class: 'minute-labels' }, svg); // hidden until setMinuteLabels(true)
  const hourHand = el('line', { x1: 100, y1: 100, x2: 100, y2: 55, class: 'hand hand-hour' }, svg);
  const minuteHand = el('line', { x1: 100, y1: 100, x2: 100, y2: 28, class: 'hand hand-minute' }, svg);
  el('circle', { cx: 100, cy: 100, r: 5, class: 'clock-pin' }, svg);
  const hourHit = el('line', { x1: 100, y1: 90, x2: 100, y2: 58, class: 'hand-hit hand-hit-hour', 'data-hand': 'hour' }, svg);
  const minuteHit = el('line', { x1: 100, y1: 42, x2: 100, y2: 25, class: 'hand-hit hand-hit-minute', 'data-hand': 'minute' }, svg);
  container.appendChild(svg);

  let time = { hour: hour % 12, minute };
  let dragging = null;
  let onChange = null;
  let step = 1;

  // Minutes 1-59 around the outside of the dial; the multiples of five stand out.
  for (let i = 1; i < 60; i++) {
    const [x, y] = polar(i * 6, 106);
    const label = el('text', {
      x, y, class: i % 5 === 0 ? 'min-label min-label-five' : 'min-label',
      'text-anchor': 'middle', 'dominant-baseline': 'central',
    }, minuteLayer);
    label.textContent = String(i);
  }

  function setMinuteLabels(visible) {
    svg.classList.toggle('show-minutes', visible);
  }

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
        x, y, class: numbers === 'roman' ? 'num num-roman' : 'num', 'data-pos': i,
        'text-anchor': 'middle', 'dominant-baseline': 'central',
      }, faceLayer);
      text.style.setProperty('--hue', (i * 30 + 330) % 360); // a rainbow around the dial, pink at the top
      text.textContent = numbers === 'roman' ? ROMAN[i] : String(i === 0 ? 12 : i);

      // The matching 24h number (13-24) just inside, to help translate between 12h and 24h.
      // Roman numerals are wider, so their 24h ring sits a little further in.
      const inner = numbers === 'roman' ? (ticks ? 50 : 56) : (ticks ? 54 : 61);
      const [x24, y24] = polar(i * 30, inner);
      const text24 = el('text', {
        x: x24, y: y24, class: 'num24', 'text-anchor': 'middle', 'dominant-baseline': 'central',
      }, faceLayer);
      text24.textContent = String(hour24Label(i));
    }
  }

  function render() {
    hourHand.style.transform = hourHit.style.transform = `rotate(${hourAngle(time.hour, time.minute)}deg)`;
    minuteHand.style.transform = minuteHit.style.transform = `rotate(${minuteAngle(time.minute)}deg)`;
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
    if (dragging || event.button !== 0 || !event.target.classList.contains('hand-hit')) return;
    dragging = event.target.dataset.hand;
    svg.setPointerCapture(event.pointerId);
    svg.classList.add(`dragging-${dragging}`);
    // The initial touch must not be read as passing 12.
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

  let demo = null; // the running demonstration: { frame, resolve }

  function highlightHours(...positions) {
    faceLayer.querySelectorAll('.num.hl').forEach((n) => n.classList.remove('hl'));
    positions.forEach((p) => faceLayer.querySelector(`[data-pos="${p}"]`)?.classList.add('hl'));
  }

  function cancelDemonstration() {
    if (!demo) return;
    const { frame, resolve } = demo;
    demo = null;
    cancelAnimationFrame(frame);
    svg.classList.remove('demoing');
    render();
    resolve(false);
  }

  /**
   * Plays how the clock reached this time, like watching a real watch sped up: both hands start
   * at hour:00 and a simulated minute count runs from 0 to `minuteToShow` at a steady speed. The
   * minute hand turns with it and the hour hand follows 1/12 as fast, so they always stay in sync.
   * For a clock that already shows this time: the hands end exactly where they were.
   * Resolves true when it played to the end, false if it was cancelled.
   */
  function demonstrate(hourToShow, minuteToShow) {
    cancelDemonstration();
    highlightHours();
    const h = ((hourToShow % 12) + 12) % 12;
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : demoDuration(minuteToShow);

    const draw = (minutes) => {
      hourHand.style.transform = `rotate(${hourAngle(h, minutes)}deg)`;
      minuteHand.style.transform = `rotate(${minuteAngle(minutes)}deg)`;
    };

    return new Promise((resolve) => {
      const finish = () => {
        demo = null;
        render();
        svg.classList.remove('demoing');
        highlightHours(h, ...(minuteToShow > 0 ? [(h + 1) % 12] : []));
        resolve(true);
      };
      if (duration === 0) {
        finish();
        return;
      }

      svg.classList.add('demoing'); // switches off the hands' CSS transition so they follow every frame
      draw(0);
      demo = { frame: 0, resolve };
      const start = performance.now() + DEMO_HOLD_MS;
      const step = (now) => {
        const progress = Math.min(Math.max((now - start) / duration, 0), 1);
        draw(minuteToShow * progress);
        if (progress < 1) demo.frame = requestAnimationFrame(step);
        else finish();
      };
      demo.frame = requestAnimationFrame(step);
    });
  }

  drawFace(face);
  render();

  return {
    setTime,
    getTime,
    setFace: drawFace,
    setMinuteLabels,
    enableDrag,
    disableDrag,
    demonstrate,
    destroy: () => { cancelDemonstration(); disableDrag(); svg.remove(); },
  };
}
