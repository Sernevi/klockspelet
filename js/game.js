import { h } from './dom.js';
import { LEVELS, PROMOTE_AFTER, applyOutcome, newProgress, pickTime } from './difficulty.js';
import { startReadExercise } from './readMode.js';
import { startReverseExercise } from './reverseMode.js';
import { loadSessionSolved, saveSessionSolved, saveState } from './storage.js';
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
  let sessionSolved = 0;
  let sessionStorageError = false;
  let stateStorageError = false;
  try {
    sessionSolved = loadSessionSolved();
  } catch (error) {
    console.error('Could not load the session challenge count:', error);
    sessionStorageError = true;
  }

  const dialogs = createDialogs();
  const tabs = Object.entries(MODES).map(([key, { label }]) => h('button', {
    type: 'button', class: 'tab', onClick: () => { mode = key; next(); },
  }, label));
  const levelName = h('span', { class: 'level-name' });
  const dots = h('span', { class: 'level-dots', 'aria-hidden': 'true' });
  const notice = h('p', { class: 'notice', role: 'status' });
  const counterText = h('span', { 'aria-live': 'polite' });
  const counterWarning = h('p', { class: 'counter-warning', role: 'status' });
  const resetCounter = h('button', {
    type: 'button', class: 'secondary counter-reset',
    onClick: () => { sessionSolved = 0; persistSessionSolved(); renderStatus(); },
  }, 'Nollställ denna omgång');
  const unicornHolder = h('div');
  const stage = h('div', { class: 'stage' });

  app.replaceChildren(
    h('div', { class: 'challenge-counter' }, counterText, resetCounter),
    counterWarning,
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
    stateStorageError = !saveState(state);
    renderSound();
    renderStatus();
    sounds.pling();
  });
  renderSound();

  function persistSessionSolved() {
    try {
      saveSessionSolved(sessionSolved);
      sessionStorageError = false;
    } catch (error) {
      console.error('Could not save the session challenge count:', error);
      sessionStorageError = true;
    }
  }

  function renderStatus() {
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(Object.keys(MODES)[i] === mode)));
    levelName.textContent = `Nivå ${progress.level + 1}: ${LEVELS[progress.level].name}`;
    const filled = Math.min(progress.levelRun, PROMOTE_AFTER);
    dots.textContent = '★'.repeat(filled) + '☆'.repeat(PROMOTE_AFTER - filled);
    document.getElementById('stat-streak').textContent = `🔥 ${progress.streak}`;
    document.getElementById('stat-stars').textContent = `⭐ ${state.stars}`;
    counterText.textContent = `Klarade uppgifter: ${sessionSolved} denna omgång · ${state.solved} totalt`;
    resetCounter.disabled = sessionSolved === 0;
    counterWarning.textContent = [
      sessionStorageError && 'Omgångens antal kunde inte sparas och kan försvinna om sidan laddas om.',
      stateStorageError && 'Totalt antal och andra framsteg kunde inte sparas.',
    ].filter(Boolean).join(' ');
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
      stateStorageError = !saveState(state);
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
    if (outcome !== 'wrong') {
      sessionSolved += 1;
      persistSessionSolved();
    }
    stateStorageError = !saveState(state);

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
