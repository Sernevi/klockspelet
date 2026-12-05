import { h } from './dom.js';
import { createClock } from './clock.js';
import { LEVELS, dayPeriod, wordChoices } from './difficulty.js';
import {
  timeToWords, digital12, digital24, checkWords, checkDigital12, checkDigital24,
} from './timeWords.js';
import { readHint } from './hints.js';

// A field is one answer the player must give. All fields share the same small interface
// so the attempt/retry/reveal flow does not care whether it is a button group or a text box.
function choiceField({ key, label, answer, options, check }) {
  let selected = null;
  let locked = false;
  const buttons = options.map((text) => h('button', {
    type: 'button', class: 'option', 'aria-pressed': 'false',
    onClick: () => {
      if (locked) return;
      selected = text;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === buttons[options.indexOf(text)])));
    },
  }, text));
  const hint = h('p', { class: 'hint', role: 'status' });
  const root = h('fieldset', { class: 'field' }, h('legend', {}, label), h('div', { class: 'options' }, buttons), hint);
  const chosen = () => buttons[options.indexOf(selected)];

  return {
    key, root, answer, hint,
    get locked() { return locked; },
    isEmpty: () => selected === null,
    check: () => check(selected),
    focus: () => buttons[0].focus(),
    markOk() {
      locked = true;
      chosen().classList.add('ok');
      buttons.forEach((b) => { b.disabled = true; });
    },
    markBad(text) {
      chosen().classList.add('bad');
      chosen().disabled = true;
      chosen().setAttribute('aria-pressed', 'false');
      selected = null;
      hint.textContent = text;
    },
    reveal() {
      locked = true;
      buttons.forEach((b) => { b.disabled = true; });
      buttons[options.indexOf(answer)].classList.add('ok');
      hint.textContent = `Rätt svar: ${answer}`;
    },
  };
}

function textField({ key, label, answer, placeholder, check, inputmode }) {
  let locked = false;
  const input = h('input', {
    type: 'text', placeholder, inputmode, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', lang: 'sv',
  });
  const hint = h('p', { class: 'hint', role: 'status' });
  const root = h('div', { class: 'field' }, h('label', {}, h('span', { class: 'label-text' }, label), input), hint);

  return {
    key, root, answer, hint,
    get locked() { return locked; },
    isEmpty: () => input.value.trim() === '',
    check: () => check(input.value),
    focus: () => input.focus(),
    markOk() {
      locked = true;
      input.readOnly = true;
      input.classList.remove('bad');
      input.removeAttribute('aria-invalid');
      input.classList.add('ok');
    },
    markBad(text) {
      input.classList.add('bad');
      input.setAttribute('aria-invalid', 'true');
      hint.textContent = text;
      input.select();
    },
    reveal() {
      locked = true;
      input.readOnly = true;
      hint.textContent = `Rätt svar: ${answer}`;
    },
  };
}

export function startReadExercise(container, { level, time, onOutcome, onNext }) {
  const { hour, minute } = time;
  const config = LEVELS[level];
  const period = dayPeriod(hour);

  const clockHolder = h('div', { class: 'clock-holder' });
  const clock = createClock(clockHolder, { face: config.face, hour: hour % 12, minute });

  const wordsAnswer = timeToWords(hour, minute);
  const wordsField = config.input === 'choice'
    ? choiceField({
      key: 'words', label: 'Hur säger man tiden?', answer: wordsAnswer,
      options: wordChoices(hour, minute, level), check: (v) => v === wordsAnswer,
    })
    : textField({
      key: 'words', label: 'Skriv tiden med ord', answer: wordsAnswer,
      placeholder: 'till exempel kvart över tre', check: (v) => checkWords(v, hour, minute),
    });

  const fields = [
    wordsField,
    textField({
      key: 'digital12', label: 'Digital tid (12 timmar)', answer: digital12(hour, minute),
      placeholder: 'tt:mm', inputmode: 'numeric', check: (v) => checkDigital12(v, hour, minute),
    }),
    textField({
      key: 'digital24', label: 'Digital tid (24 timmar)', answer: digital24(hour, minute),
      placeholder: 'tt:mm', inputmode: 'numeric', check: (v) => checkDigital24(v, hour, minute),
    }),
  ];

  const feedback = h('p', { class: 'feedback', role: 'status' });
  const submit = h('button', { type: 'submit', class: 'primary' }, 'Svara');
  const actions = h('div', { class: 'actions' }, submit);
  const form = h('form', { novalidate: true, onSubmit: handleSubmit }, ...fields.map((f) => f.root), actions);

  container.replaceChildren(
    h('section', { class: 'exercise exercise-read' },
      h('p', { class: 'period' }, `${period.icon} Klockan är ${period.text}`),
      clockHolder, form, feedback),
  );

  let attempt = 0;
  let finished = false;

  function say(text, kind) {
    feedback.textContent = text;
    feedback.className = `feedback ${kind}`;
  }

  function finish(outcome) {
    finished = true;
    const next = h('button', { type: 'button', class: 'primary', onClick: onNext }, 'Nästa');
    actions.replaceChildren(next);
    next.focus();
    if (outcome === 'correct') say('Rätt! Bra jobbat!', 'ok');
    else if (outcome === 'assisted') say('Rätt på andra försöket!', 'ok');
    else say(`Det blev inte rätt den här gången. Rätt svar: ${wordsAnswer}, ${digital12(hour, minute)} och ${digital24(hour, minute)}.`, 'bad');
    onOutcome(outcome);
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (finished) return;
    const active = fields.filter((f) => !f.locked);
    const empty = active.find((f) => f.isEmpty());
    if (empty) {
      say('Fyll i alla rutor först.', 'info');
      empty.focus();
      return;
    }

    attempt += 1;
    const wrong = active.filter((f) => !f.check());
    active.filter((f) => !wrong.includes(f)).forEach((f) => f.markOk());

    if (wrong.length === 0) return finish(attempt === 1 ? 'correct' : 'assisted');
    if (attempt === 1) {
      wrong.forEach((f) => f.markBad(readHint(f.key, hour, minute)));
      say('Nästan! Läs tipsen och försök igen.', 'info');
      wrong[0].focus();
      return;
    }
    wrong.forEach((f) => f.reveal());
    finish('wrong');
  }

  // Skip autofocus on touch devices so the on-screen keyboard doesn't cover the clock.
  if (window.matchMedia('(pointer: fine)').matches) fields[0].focus();
  return { destroy: () => { clock.destroy(); container.replaceChildren(); } };
}
