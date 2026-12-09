import { h } from './dom.js';
import { LEVELS, PROMOTE_AFTER, applyOutcome, newProgress, pickTime } from './difficulty.js';
import { startReadExercise } from './readMode.js';
import { startReverseExercise } from './reverseMode.js';
import { saveState } from './storage.js';
import { applyReward, recordBreed, UNICORN_PARTS } from './rewards.js';
import { createUnicorn } from './unicorn.js';
import { createDialogs } from './dialogs.js';
import { sounds } from './sounds.js';

const MODES = {
  read: { label: 'Läs klockan', start: startReadExercise },
  reverse: { label: 'Ställ klockan', start: startReverseExercise },
};

// Gives the unicorn time to show its new part before the cat appears.
const REWARD_DELAY_MS = 900;
const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

export function createGame(app, initialState, cats) {
  let state = initialState;
  let progress = newProgress(state.level);
  let mode = 'read';
  let prev = null;
  let current = null;
  let exerciseId = 0;

  const dialogs = createDialogs();
  const tabs = Object.entries(MODES).map(([key, { label }]) => h('button', {
    type: 'button', class: 'tab', onClick: () => { mode = key; next(); },
  }, label));
  const levelName = h('span', { class: 'level-name' });
  const dots = h('span', { class: 'level-dots', 'aria-hidden': 'true' });
  const notice = h('p', { class: 'notice', role: 'status' });
  const unicornHolder = h('div');
  const stage = h('div', { class: 'stage' });

  app.replaceChildren(
    h('nav', { class: 'tabs', 'aria-label': 'Välj övning' }, tabs),
    h('div', { class: 'levelbar' }, levelName, dots),
    unicornHolder, notice, stage,
  );
  const unicorn = createUnicorn(unicornHolder);
  document.getElementById('open-badges')?.addEventListener('click', () => dialogs.showBadges(state));

  const soundButton = document.getElementById('toggle-sound');
  function renderSound() {
    sounds.setMuted(state.muted);
    soundButton.textContent = state.muted ? '🔇' : '🔊';
    soundButton.setAttribute('aria-label', state.muted ? 'Slå på ljud' : 'Stäng av ljud');
    soundButton.title = soundButton.getAttribute('aria-label');
  }
  soundButton.addEventListener('click', () => {
    state = { ...state, muted: !state.muted };
    saveState(state);
    renderSound();
    sounds.pling();
  });
  renderSound();

  function renderStatus() {
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(Object.keys(MODES)[i] === mode)));
    levelName.textContent = `Nivå ${progress.level + 1}: ${LEVELS[progress.level].name}`;
    const filled = Math.min(progress.levelRun, PROMOTE_AFTER);
    dots.textContent = '★'.repeat(filled) + '☆'.repeat(PROMOTE_AFTER - filled);
    document.getElementById('stat-streak').textContent = `🔥 ${progress.streak}`;
    document.getElementById('stat-stars').textContent = `⭐ ${state.stars}`;
  }

  async function celebrate({ gained, newBadges }, unicornComplete) {
    const id = exerciseId;
    const [cat] = await Promise.all([cats.next(), sleep(REWARD_DELAY_MS)]);
    if (id !== exerciseId) return; // the player already moved on

    const badges = [...newBadges];
    if (cat.kind === 'photo') {
      const recorded = recordBreed(state, cat.id);
      state = recorded.state;
      badges.push(...recorded.newBadges);
      saveState(state);
      renderStatus();
    }
    dialogs.showCatReward({
      cat, gained, badges, unicornComplete, onNext: next,
    });
  }

  function handleOutcome(outcome) {
    const exerciseLevel = progress.level;
    const result = applyOutcome(progress, outcome);
    progress = result.progress;

    const reward = applyReward(state, {
      outcome, mode, exerciseLevel, level: progress.level, streak: progress.streak, change: result.change,
    });
    state = reward.state;
    saveState(state);

    if (result.change === 'up') notice.textContent = `🎉 Ny nivå! Nu övar vi: ${LEVELS[progress.level].name}`;
    if (result.change === 'down') notice.textContent = `💪 Vi övar lite mer på: ${LEVELS[progress.level].name}`;
    renderStatus();

    if (result.streakBroken) unicorn.sparkleAway();
    else unicorn.setStreak(progress.streak);

    if (outcome !== 'wrong') {
      sounds.fanfare();
      celebrate(reward, outcome === 'correct' && progress.streak === UNICORN_PARTS);
    }
  }

  function next() {
    exerciseId += 1;
    current?.destroy();
    notice.textContent = '';
    window.scrollTo({ top: 0 });
    prev = pickTime(progress.level, Math.random, prev);
    current = MODES[mode].start(stage, {
      level: progress.level, time: prev, onOutcome: handleOutcome, onNext: next,
    });
    renderStatus();
  }

  cats.prefetch();
  next();
}
