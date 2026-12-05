import { UNICORN_PARTS } from './rewards.js';

const STROKE = 'stroke="#8a7bd6" stroke-width="2.5" stroke-linejoin="round"';
const leg = (x) => `<rect x="${x}" y="94" width="12" height="36" rx="6" fill="#fff" ${STROKE}/><rect x="${x}" y="124" width="12" height="9" rx="4" fill="#7c5cff"/>`;

// One entry per streak step; the unicorn is complete at UNICORN_PARTS.
const PARTS = [
  `<path d="M56 78 C28 62 8 80 12 108 C20 92 36 88 56 94 Z" fill="#b388ff"/><path d="M56 84 C38 76 24 88 26 102 C34 94 44 92 56 92 Z" fill="#ff9ad5"/>`,
  `${leg(64)}${leg(80)}`,
  `<ellipse cx="104" cy="84" rx="52" ry="27" fill="#fff" ${STROKE}/>`,
  `${leg(122)}${leg(138)}`,
  `<path d="M126 64 C134 48 140 38 146 28 L172 40 C166 54 160 70 154 86 Z" fill="#fff" ${STROKE}/>`,
  `<ellipse cx="168" cy="34" rx="22" ry="15" transform="rotate(18 168 34)" fill="#fff" ${STROKE}/><ellipse cx="186" cy="42" rx="11" ry="9" fill="#ffe9f2" ${STROKE}/>`,
  `<path d="M154 24 L152 8 L165 20 Z" fill="#fff" ${STROKE}/><path d="M155 21 L154 13 L160 19 Z" fill="#ff9ad5"/>`,
  `<circle cx="146" cy="26" r="7" fill="#ff9ad5"/><circle cx="138" cy="38" r="8" fill="#b388ff"/><circle cx="132" cy="52" r="8" fill="#7cc4ff"/><circle cx="128" cy="64" r="7" fill="#ff9ad5"/><circle cx="160" cy="17" r="5" fill="#b388ff"/>`,
  `<path d="M166 22 L174 -8 L178 24 Z" fill="#ffd24a" stroke="#e0a800" stroke-width="2" stroke-linejoin="round"/><path d="M169 14 L176 16 M171 7 L177 9" stroke="#e0a800" stroke-width="1.6"/>`,
  `<circle cx="172" cy="32" r="3.2" fill="#2b2a4c"/><circle cx="173" cy="31" r="1" fill="#fff"/><circle cx="178" cy="42" r="4" fill="#ff9ad5" opacity=".6"/><circle cx="192" cy="40" r="1.3" fill="#2b2a4c"/><path d="M183 48 Q188 52 193 47" fill="none" stroke="#2b2a4c" stroke-width="2" stroke-linecap="round"/>`,
];

if (PARTS.length !== UNICORN_PARTS) throw new Error('Unicorn parts must match UNICORN_PARTS');

const SPARKLES = 14;

/** A unicorn that gains one part per correct answer in a row and sparkles away when the streak ends. */
export function createUnicorn(container) {
  container.classList.add('unicorn-card');
  container.innerHTML = `
    <div class="unicorn-stage">
      <svg class="unicorn" viewBox="0 -12 210 150" role="img" aria-label="Enhörning">
        ${PARTS.map((markup, i) => `<g class="part" data-part="${i + 1}">${markup}</g>`).join('')}
      </svg>
    </div>
    <p class="unicorn-caption" role="status"></p>`;

  const stage = container.querySelector('.unicorn-stage');
  const svg = container.querySelector('svg');
  const parts = [...svg.querySelectorAll('.part')];
  const caption = container.querySelector('.unicorn-caption');

  parts.forEach((part) => part.addEventListener('animationend', () => part.classList.remove('pop')));

  function setStreak(streak) {
    const shown = Math.min(streak, UNICORN_PARTS);
    parts.forEach((part, i) => {
      const on = i < shown;
      if (on && !part.classList.contains('on')) part.classList.add('pop');
      part.classList.toggle('on', on);
    });
    svg.classList.toggle('complete', streak >= UNICORN_PARTS);
    caption.textContent = streak >= UNICORN_PARTS ? `Serie: ${streak} 🌈` : `${shown} av ${UNICORN_PARTS} rätt i rad`;
  }

  function sparkleAway() {
    svg.classList.add('sparkling');
    for (let i = 0; i < SPARKLES; i++) {
      const sparkle = document.createElement('span');
      sparkle.className = 'sparkle';
      sparkle.textContent = i % 3 === 0 ? '⭐' : '✨';
      sparkle.style.left = `${10 + Math.random() * 80}%`;
      sparkle.style.top = `${10 + Math.random() * 70}%`;
      sparkle.style.setProperty('--dx', `${Math.round((Math.random() - 0.5) * 120)}px`);
      sparkle.style.setProperty('--dy', `${Math.round(-20 - Math.random() * 70)}px`);
      sparkle.style.animationDelay = `${Math.round(Math.random() * 250)}ms`;
      stage.append(sparkle);
    }
    setStreak(0);
    setTimeout(() => {
      stage.querySelectorAll('.sparkle').forEach((s) => s.remove());
      svg.classList.remove('sparkling');
    }, 1500);
  }

  setStreak(0);
  return { setStreak, sparkleAway };
}
