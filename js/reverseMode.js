import { h } from './dom.js';
import { createClock } from './clock.js';
import { LEVELS } from './difficulty.js';
import { timeToWords, digital24 } from './timeWords.js';
import { setHint } from './hints.js';
import { createMinutesToggle } from './minutesToggle.js';
import { hourHandMatches } from './clockMath.js';

export function startReverseExercise(container, { level, time, onOutcome, onNext, linkedHands, onLinkChange }) {
  const { hour, minute } = time;
  const config = LEVELS[level];

  const prompt = Math.random() < 0.5
    ? `Ställ klockan på: ${timeToWords(hour, minute)}`
    : `Ställ klockan på: ${digital24(hour, minute)}`;

  const clockHolder = h('div', { class: 'clock-holder' });
  const clock = createClock(clockHolder, { face: config.face, hour: 0, minute: 0 });
  clock.enableDrag(() => {}, { snap: config.snap });
  clock.setLinked(linkedHands);
  const linkCheckbox = h('input', {
    type: 'checkbox', id: 'link-hands', checked: linkedHands,
    onChange: () => { clock.setLinked(linkCheckbox.checked); onLinkChange(linkCheckbox.checked); },
  });

  const feedback = h('p', { class: 'feedback', role: 'status' });
  const check = h('button', { type: 'button', class: 'primary', onClick: handleCheck }, 'Klar');
  const actions = h('div', { class: 'actions' }, check);

  container.replaceChildren(
    h('section', { class: 'exercise exercise-reverse' },
      h('p', { class: 'prompt' }, prompt),
      h('div', { class: 'exercise-body' },
        h('div', { class: 'clock-row' }, clockHolder, h('div', { class: 'clock-tools' }, createMinutesToggle(clock))),
        h('div', { class: 'exercise-main' },
          h('p', { class: 'sub' }, 'Dra i visarna för att ställa tiden. Den korta visaren är timmen och den långa är minuterna. Scrolla genom att dra på urtavlan.'),
          h('label', { class: 'link-hands', for: 'link-hands' }, linkCheckbox, 'Koppla ihop visarna'),
          actions, feedback))),
  );

  let attempt = 0;

  function say(text, kind) {
    feedback.textContent = text;
    feedback.className = `feedback ${kind}`;
  }

  function finish(outcome) {
    clock.disableDrag();
    linkCheckbox.disabled = true;
    const next = h('button', { type: 'button', class: 'primary', onClick: onNext }, 'Nästa');
    actions.replaceChildren(next);
    next.focus();
    onOutcome(outcome);
  }

  function handleCheck() {
    attempt += 1;
    const set = clock.getTime();
    const hourOk = hourHandMatches(clock.getHourPosition(), hour, minute);
    const minuteOk = set.minute === minute;

    if (hourOk && minuteOk) {
      say(attempt === 1 ? 'Rätt! Bra jobbat! 🎉🌟' : 'Rätt på andra försöket! 👍', 'ok');
      return finish(attempt === 1 ? 'correct' : 'assisted');
    }
    if (attempt === 1) {
      const hints = [];
      if (!minuteOk) hints.push(setHint('minute', hour, minute));
      if (!hourOk) hints.push(setHint('hour', hour, minute));
      say(`Nästan! 🤔 ${hints.join(' ')}`, 'info');
      return undefined;
    }
    clock.setTime(hour, minute);
    say(`Det blev inte rätt den här gången, men du lär dig! 💪 Så här ser ${timeToWords(hour, minute)} ut.`, 'bad');
    return finish('wrong');
  }

  return { destroy: () => { clock.destroy(); container.replaceChildren(); } };
}
