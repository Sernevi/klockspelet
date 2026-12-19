import { h } from './dom.js';
import { createClock } from './clock.js';
import { createMinutesToggle } from './minutesToggle.js';
import { morningTime, afternoonTime, timeToWords } from './timeWords.js';

export function startPlayMode(container) {
  const clockHolder = h('div', { class: 'clock-holder' });
  const clock = createClock(clockHolder, { hour: 3, minute: 15 });
  const morning = h('dd', { class: 'play-morning' });
  const afternoon = h('dd', { class: 'play-afternoon' });
  const words = h('dd', { class: 'play-words' });

  function showTime({ hour, minute }) {
    morning.textContent = morningTime(hour, minute);
    afternoon.textContent = afternoonTime(hour, minute);
    words.textContent = timeToWords(hour, minute);
  }

  clock.setLinked(true);
  clock.enableDrag(showTime);
  showTime(clock.getTime());

  container.replaceChildren(
    h('section', { class: 'exercise exercise-play' },
      h('div', { class: 'exercise-body' },
        h('div', { class: 'clock-row' }, clockHolder, h('div', { class: 'clock-tools' }, createMinutesToggle(clock))),
        h('div', { class: 'exercise-main' },
          h('p', { class: 'sub' }, 'Dra i visarna och se hur tiden ändras. Visarna följer varandra.'),
          h('dl', { class: 'play-times' },
            h('div', {}, h('dt', {}, 'Före lunch'), morning),
            h('div', {}, h('dt', {}, 'Efter lunch'), afternoon),
            h('div', {}, h('dt', {}, 'Med ord'), words))))),
  );

  return { destroy: () => { clock.destroy(); container.replaceChildren(); } };
}
