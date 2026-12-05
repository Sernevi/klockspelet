import { h } from './dom.js';
import { LEVELS, PROMOTE_AFTER, applyOutcome, newProgress, pickTime } from './difficulty.js';
import { startReadExercise } from './readMode.js';
import { startReverseExercise } from './reverseMode.js';
import { saveState } from './storage.js';

// Later features (unicorn, cats, rewards) listen for 'outcome' events on this target.
export const events = new EventTarget();

const MODES = {
  read: { label: 'Läs klockan', start: startReadExercise },
  reverse: { label: 'Ställ klockan', start: startReverseExercise },
};

export function createGame(app, state) {
  let progress = newProgress(state.level);
  let mode = 'read';
  let prev = null;
  let current = null;

  const tabs = Object.entries(MODES).map(([key, { label }]) => h('button', {
    type: 'button', class: 'tab', onClick: () => { mode = key; next(); },
  }, label));
  const levelName = h('span', { class: 'level-name' });
  const dots = h('span', { class: 'level-dots', 'aria-hidden': 'true' });
  const notice = h('p', { class: 'notice', role: 'status' });
  const stage = h('div', { class: 'stage' });

  app.replaceChildren(
    h('nav', { class: 'tabs', 'aria-label': 'Välj övning' }, tabs),
    h('div', { class: 'levelbar' }, levelName, dots),
    notice, stage,
  );

  function renderStatus() {
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(Object.keys(MODES)[i] === mode)));
    levelName.textContent = `Nivå ${progress.level + 1}: ${LEVELS[progress.level].name}`;
    const filled = Math.min(progress.levelRun, PROMOTE_AFTER);
    dots.textContent = '●'.repeat(filled) + '○'.repeat(PROMOTE_AFTER - filled);
    document.getElementById('stat-streak').textContent = `🔥 ${progress.streak}`;
    document.getElementById('stat-stars').textContent = `⭐ ${state.stars}`;
  }

  function handleOutcome(outcome) {
    const result = applyOutcome(progress, outcome);
    progress = result.progress;
    state.level = progress.level;
    state.bestStreak = Math.max(state.bestStreak, progress.streak);
    saveState(state);

    if (result.change === 'up') notice.textContent = `🎉 Ny nivå! Nu övar vi: ${LEVELS[progress.level].name}`;
    if (result.change === 'down') notice.textContent = `Vi övar lite mer på: ${LEVELS[progress.level].name}`;
    renderStatus();

    events.dispatchEvent(new CustomEvent('outcome', {
      detail: { outcome, level: progress.level, streak: progress.streak, ...result },
    }));
  }

  function next() {
    current?.destroy();
    notice.textContent = '';
    prev = pickTime(progress.level, Math.random, prev);
    current = MODES[mode].start(stage, {
      level: progress.level, time: prev, onOutcome: handleOutcome, onNext: next,
    });
    renderStatus();
  }

  next();
}
