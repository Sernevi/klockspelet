import { h } from './dom.js';
import { createClock } from './clock.js';
import { LEVELS, wordChoices } from './difficulty.js';
import {
  timeToWords, morningTime, afternoonTime, checkWords, checkMorning, checkAfternoon,
} from './timeWords.js';
import { readHint, demoCaption } from './hints.js';
import { sounds } from './sounds.js';
import { createMinutesToggle } from './minutesToggle.js';

// A field is one answer the player must give. All fields share the same small interface
// so the exercise does not care whether it is a button group or a text box. Nothing is
// checked until the player presses the field's Spara button (or Enter), so a stray click
// never counts as an answer. The field then calls onCheck() and the exercise asks it to check().
function saveButton(label, onClick) {
  return h('button', {
    type: 'button', class: 'save', disabled: true, 'aria-label': `Spara svaret: ${label}`, onClick,
  }, 'Spara');
}

function choiceField({ key, label, answer, options, check, onCheck }) {
  let selected = null;
  const save = saveButton(label, () => onCheck());
  const buttons = options.map((text, index) => h('button', {
    type: 'button', class: 'option', 'aria-pressed': 'false',
    onClick: () => {
      selected = text;
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
      save.disabled = false;
    },
  }, text));
  const hint = h('p', { class: 'hint', role: 'status' });
  const root = h('fieldset', { class: 'field' },
    h('legend', {}, label), h('div', { class: 'options' }, buttons), h('div', { class: 'save-row' }, save), hint);
  const chosen = () => buttons[options.indexOf(selected)];

  return {
    key, root, answer, hint,
    check: () => check(selected),
    focus: () => buttons.find((b) => !b.disabled)?.focus(),
    markOk() {
      chosen().classList.add('ok');
      buttons.forEach((b) => { b.disabled = true; });
      save.hidden = true;
    },
    markBad(text) {
      chosen().classList.add('bad');
      chosen().disabled = true;
      chosen().setAttribute('aria-pressed', 'false');
      selected = null;
      save.disabled = true;
      hint.textContent = text;
    },
    reveal() {
      buttons.forEach((b) => { b.disabled = true; });
      buttons[options.indexOf(answer)].classList.add('ok');
      save.hidden = true;
      hint.textContent = `Rätt svar: ${answer}`;
    },
  };
}

// The Spara button is only enabled when there is an answer that has not been checked yet, so
// the same wrong answer cannot be sent twice; change it first. Enter does the same as Spara.
function textField({ key, label, answer, placeholder, check, inputmode, onCheck, onAdvance }) {
  let locked = false;
  let lastChecked = '';
  const id = `field-${key}`;
  const save = saveButton(label, () => submitValue());
  const refresh = () => {
    save.disabled = locked || input.value.trim() === '' || input.value === lastChecked;
  };
  function submitValue() {
    if (save.disabled) return;
    lastChecked = input.value;
    onCheck();
    refresh();
    if (locked) onAdvance();
  }
  const input = h('input', {
    id,
    type: 'text',
    placeholder,
    inputmode,
    autocomplete: 'off',
    autocapitalize: 'none',
    spellcheck: 'false',
    lang: 'sv',
    onInput: refresh,
    onKeydown: (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      submitValue();
    },
  });
  const hint = h('p', { class: 'hint', role: 'status' });
  const root = h('div', { class: 'field' },
    h('label', { class: 'label-text', for: id }, label), h('div', { class: 'answer-row' }, input, save), hint);

  return {
    key, root, answer, hint,
    check: () => check(input.value),
    focus: () => input.focus(),
    markOk() {
      locked = true;
      input.readOnly = true;
      input.classList.remove('bad');
      input.removeAttribute('aria-invalid');
      input.classList.add('ok');
      save.hidden = true;
    },
    markBad(text) {
      input.classList.add('bad');
      input.setAttribute('aria-invalid', 'true');
      hint.textContent = text;
      if (document.activeElement === input) input.select();
    },
    reveal() {
      locked = true;
      input.readOnly = true;
      save.hidden = true;
      hint.textContent = `Rätt svar: ${answer}`;
    },
  };
}

export function startReadExercise(container, { level, time, onOutcome, onNext }) {
  const { hour, minute } = time;
  const config = LEVELS[level];

  const clockHolder = h('div', { class: 'clock-holder' });
  const clock = createClock(clockHolder, { face: config.face, hour: hour % 12, minute });

  const wordsAnswer = timeToWords(hour, minute);
  const fields = [];
  let finished = false;
  let destroyed = false;

  // Each field gets two attempts: a wrong first answer gives a hint, a wrong second reveals the answer.
  const addField = (factory, config) => {
    const field = factory({
      ...config,
      onCheck: () => evaluate(field),
      onAdvance: () => fields.slice(fields.indexOf(field) + 1).find((f) => !f.resolved)?.focus(),
    });
    Object.assign(field, { attempts: 0, resolved: false, result: null });
    fields.push(field);
  };

  if (config.input === 'choice') {
    addField(choiceField, {
      key: 'words', label: 'Hur säger man tiden?', answer: wordsAnswer,
      options: wordChoices(hour, minute, level), check: (v) => v === wordsAnswer,
    });
  } else {
    addField(textField, {
      key: 'words', label: 'Skriv tiden med ord', answer: wordsAnswer,
      placeholder: 'till exempel kvart över tre', check: (v) => checkWords(v, hour, minute),
    });
  }
  addField(textField, {
    key: 'morning', label: 'Före lunch', answer: morningTime(hour, minute),
    placeholder: 'tt:mm', inputmode: 'numeric', check: (v) => checkMorning(v, hour, minute),
  });
  addField(textField, {
    key: 'afternoon', label: 'Efter lunch', answer: afternoonTime(hour, minute),
    placeholder: 'tt:mm', inputmode: 'numeric', check: (v) => checkAfternoon(v, hour, minute),
  });

  const feedback = h('p', { class: 'feedback', role: 'status' });
  const actions = h('div', { class: 'actions' });
  const form = h('form', { novalidate: true, onSubmit: (event) => event.preventDefault() }, ...fields.map((f) => f.root), actions);
  const demoButton = h('button', {
    type: 'button', class: 'secondary demo-button', title: 'Visa hur visarna rör sig', onClick: playDemo,
  }, '▶ Animera');
  const demoText = h('p', { class: 'demo-caption', role: 'status' });

  // The clock and the answers sit side by side in landscape (see the stylesheet).
  container.replaceChildren(
    h('section', { class: 'exercise exercise-read' },
      h('div', { class: 'exercise-body' },
        h('div', { class: 'clock-row' }, clockHolder, h('div', { class: 'clock-tools' }, createMinutesToggle(clock), demoButton)),
        h('div', { class: 'exercise-main' },
          h('p', { class: 'sub' }, 'Klockan visar två tider på dygnet. Skriv tiden med ord och digitalt både före lunch och efter lunch, till exempel 07:30 och 19:30.'),
          h('p', { class: 'sub' }, 'Skriv eller välj ditt svar och tryck på Spara när du är säker. Enter fungerar också.'),
          demoText, form, feedback))),
  );

  async function playDemo() {
    demoButton.disabled = true;
    demoText.textContent = demoCaption(hour, minute);
    await clock.demonstrate(hour, minute);
    if (!destroyed) demoButton.disabled = false;
  }

  function say(text, kind) {
    feedback.textContent = text;
    feedback.className = `feedback ${kind}`;
  }

  function outcomeOf() {
    const results = fields.map((f) => f.result);
    if (results.includes('wrong')) return 'wrong';
    return results.includes('assisted') ? 'assisted' : 'correct';
  }

  function finish(outcome) {
    finished = true;
    const next = h('button', { type: 'button', class: 'primary', onClick: onNext }, 'Nästa');
    actions.replaceChildren(next);
    next.focus();
    if (outcome === 'correct') say('Rätt! Bra jobbat! 🎉🌟', 'ok');
    else if (outcome === 'assisted') say('Rätt, med lite hjälp. Bra jobbat! 👏', 'ok');
    else say(`Det blev inte rätt den här gången, men du lär dig! 💪 Rätt svar: ${wordsAnswer}, ${morningTime(hour, minute)} och ${afternoonTime(hour, minute)}.`, 'bad');
    onOutcome(outcome);
  }

  function evaluate(field) {
    if (finished || destroyed || field.resolved) return;
    field.attempts += 1;

    if (field.check()) {
      field.markOk();
      Object.assign(field, { resolved: true, result: field.attempts === 1 ? 'correct' : 'assisted' });
      say(field.attempts === 1 ? 'Rätt! ✅' : 'Rätt på andra försöket! 👍', 'ok');
    } else if (field.attempts === 1) {
      field.markBad(readHint(field.key, minute));
      say('Nästan! 🤔 Läs tipset och försök igen.', 'info');
    } else {
      field.reveal();
      Object.assign(field, { resolved: true, result: 'wrong' });
      say('Rätt svar visas under rutan. 💡', 'bad');
    }

    const allDone = fields.every((f) => f.resolved);
    const outcome = allDone ? outcomeOf() : null;
    // The whole-exercise fanfare (played by the game) replaces the pling for the last field.
    if (field.result && field.result !== 'wrong' && (outcome === null || outcome === 'wrong')) sounds.pling();
    if (allDone) finish(outcome);
  }

  // Skip autofocus on touch devices so the on-screen keyboard doesn't cover the clock.
  if (window.matchMedia('(pointer: fine)').matches) fields[0].focus();
  return { destroy: () => { destroyed = true; clock.destroy(); container.replaceChildren(); } };
}
