import {
  hourAngle, minuteAngle, pointerAngle, wrap, angleDelta, demoDuration, hour24Label,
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
 * Returns methods for setting and reading the clock, controlling dragging and playing a demonstration.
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
  const minuteHit = el('line', { x1: 100, y1: 58, x2: 100, y2: 20, class: 'hand-hit hand-hit-minute', 'data-hand': 'minute' }, svg);
  const hourHit = el('line', { x1: 100, y1: 90, x2: 100, y2: 58, class: 'hand-hit hand-hit-hour', 'data-hand': 'hour' }, svg);
  container.appendChild(svg);

  let hourPosition = wrap(hour, 12) * 60 + minute;
  let minutePosition = minute;
  let linked = false;
  let dragging = null;
  let lastAngle = 0;
  let dragPosition = 0;
  let dragStartMinute = 0;
  let dragStartHour = 0;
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
    hourHand.style.transform = hourHit.style.transform = `rotate(${hourPosition / 2}deg)`;
    minuteHand.style.transform = minuteHit.style.transform = `rotate(${minuteAngle(minutePosition)}deg)`;
    const h = Math.floor(hourPosition / 60) || 12;
    const label = svg.classList.contains('draggable')
      ? `Analog klocka. Timvisaren står ${hourPosition % 60} minuter efter ${h}, minutvisaren på ${minutePosition} minuter. Dra i visarna, eller använd piltangenterna för minutvisaren och PageUp och PageDown för timvisaren.`
      : `Analog klocka, ${h} timmar och ${minutePosition} minuter`;
    svg.setAttribute('aria-label', label);
  }

  function setTime(h, m) {
    hourPosition = wrap(h, 12) * 60 + m;
    minutePosition = m;
    render();
  }

  function pointerEventAngle(event) {
    const rect = svg.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    return pointerAngle(dx, dy);
  }

  function applyDragPosition(snap) {
    const snapped = Math.round(dragPosition / snap) * snap;
    if (dragging === 'minute') {
      minutePosition = wrap(snapped, 60);
      if (linked) hourPosition = wrap(dragStartHour + snapped - dragStartMinute, 720);
    } else {
      hourPosition = wrap(snapped, 720);
      if (linked) minutePosition = hourPosition % 60;
    }
    render();
    onChange?.(getTime());
  }

  function applyPointer(event) {
    const angle = pointerEventAngle(event);
    dragPosition += angleDelta(lastAngle, angle) / (dragging === 'minute' ? 6 : 0.5);
    lastAngle = angle;
    applyDragPosition(linked ? 1 : step);
  }

  function onPointerDown(event) {
    if (dragging || event.button !== 0 || !event.target.classList.contains('hand-hit')) return;
    dragging = event.target.dataset.hand;
    lastAngle = pointerEventAngle(event);
    dragPosition = dragging === 'minute' ? minutePosition : hourPosition;
    dragStartMinute = minutePosition;
    dragStartHour = hourPosition;
    svg.setPointerCapture(event.pointerId);
    svg.classList.add(`dragging-${dragging}`);
  }

  function onPointerMove(event) {
    if (dragging) applyPointer(event);
  }

  function endDrag(event) {
    if (!dragging) return;
    if (linked) applyDragPosition(step);
    svg.classList.remove(`dragging-${dragging}`);
    dragging = null;
    if (svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
  }

  function preventHandScroll(event) {
    if (event.cancelable && (dragging || event.target.classList.contains('hand-hit'))) {
      event.preventDefault();
    }
  }

  function onKeyDown(event) {
    const moves = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: step, PageDown: -step };
    const change = moves[event.key];
    if (change === undefined) return;
    event.preventDefault();
    if (event.key.startsWith('Arrow')) {
      minutePosition = wrap(minutePosition + change, 60);
      if (linked) hourPosition = wrap(hourPosition + change, 720);
    } else {
      hourPosition = wrap(hourPosition + change, 720);
      if (linked) minutePosition = hourPosition % 60;
    }
    render();
    onChange?.(getTime());
  }

  const listeners = [
    ['pointerdown', onPointerDown], ['pointermove', onPointerMove],
    ['pointerup', endDrag], ['pointercancel', endDrag], ['keydown', onKeyDown],
  ];
  const touchListeners = ['touchstart', 'touchmove'];

  function enableDrag(callback, { snap = 1 } = {}) {
    onChange = callback;
    step = snap;
    svg.classList.add('draggable');
    svg.setAttribute('role', 'group');
    svg.setAttribute('tabindex', '0');
    for (const [type, fn] of listeners) svg.addEventListener(type, fn);
    for (const type of touchListeners) svg.addEventListener(type, preventHandScroll, { passive: false });
    render();
  }

  function disableDrag() {
    onChange = null;
    dragging = null;
    svg.classList.remove('draggable');
    svg.setAttribute('role', 'img');
    svg.setAttribute('tabindex', '-1');
    for (const [type, fn] of listeners) svg.removeEventListener(type, fn);
    for (const type of touchListeners) svg.removeEventListener(type, preventHandScroll);
    render();
  }

  function setLinked(value) {
    linked = value;
    if (linked) hourPosition = Math.floor(hourPosition / 60) * 60 + minutePosition;
    render();
    onChange?.(getTime());
  }

  // Hour is 0-11; the 12h display cannot tell AM from PM.
  const getTime = () => ({ hour: Math.floor(hourPosition / 60), minute: minutePosition });
  const getHourPosition = () => hourPosition;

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
    getHourPosition,
    setLinked,
    setFace: drawFace,
    setMinuteLabels,
    enableDrag,
    disableDrag,
    demonstrate,
    destroy: () => { cancelDemonstration(); disableDrag(); svg.remove(); },
  };
}
