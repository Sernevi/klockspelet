import { h } from './dom.js';
import { LEVELS, PROMOTE_AFTER, applyOutcome, newProgress, pickTime } from './difficulty.js';
import { startReadExercise } from './readMode.js';
import { startReverseExercise } from './reverseMode.js';
import { startPlayMode } from './playMode.js';
import { loadSessionSolved, saveSessionSolved, saveState } from './storage.js';
import { applyReward, recordBreed, recordMinecraftFact, MASCOT_PARTS } from './rewards.js';
import { createUnicorn } from './unicorn.js';
import { createDragon } from './dragon.js';
import { createMinecraftFacts } from './minecraft.js';
import { createDialogs } from './dialogs.js';
import { sounds } from './sounds.js';

const MODES = {
  read: { label: 'Läs klockan', start: startReadExercise },
  reverse: { label: 'Ställ klockan', start: startReverseExercise },
  play: { label: 'Ställ fritt', start: startPlayMode },
};

// Gives the mascot time to show its new part before the reward appears.
const REWARD_DELAY_MS = 900;
const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

export function createGame(app, initialState, cats) {
  let state = {
    ...initialState,
    version: initialState.version === 'n' ? 'n' : 'i',
    difficultyMode: initialState.difficultyMode === 'manual' ? 'manual' : 'auto',
  };
  let progress = newProgress(state.level);
  let mode = 'read';
  let prev = null;
  let current = null;
  let exerciseId = 0;
  let celebrationId = 0;
  let pendingCelebration = null;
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
  const levelSelect = h('select', {
    id: 'difficulty-select',
    onChange: () => {
      const selected = levelSelect.value;
      const level = selected === 'auto' ? progress.level : LEVELS.findIndex((_, i) => String(i) === selected);
      if (level < 0) throw new Error(`Invalid difficulty level: ${selected}`);
      const levelChanged = level !== progress.level;
      progress = { ...progress, level, levelRun: 0, wrongRun: 0 };
      state = { ...state, level, difficultyMode: selected === 'auto' ? 'auto' : 'manual' };
      stateStorageError = !saveState(state);
      if (levelChanged) {
        next();
        levelSelect.focus();
        notice.textContent = 'En ny uppgift på vald nivå.';
      } else {
        renderStatus();
      }
    },
  },
  h('option', { value: 'auto' }, 'Automatisk nivå'),
  LEVELS.map((level, i) => h('option', { value: String(i) }, `Nivå ${i + 1}: ${level.name}`)));
  const notice = h('p', { class: 'notice', role: 'status' });
  const levelBar = h('div', { class: 'levelbar' },
    h('div', { class: 'difficulty-control' }, h('label', { for: 'difficulty-select' }, 'Svårighet:'), levelSelect),
    h('div', { class: 'level-status' }, levelName, dots));
  const counterText = h('span', { 'aria-live': 'polite' });
  const counterWarning = h('p', { class: 'counter-warning', role: 'status' });
  const resetCounter = h('button', {
    type: 'button', class: 'secondary counter-reset',
    onClick: () => { sessionSolved = 0; persistSessionSolved(); renderStatus(); },
  }, 'Nollställ denna omgång');
  const mascotHolder = h('div');
  const stage = h('div', { class: 'stage' });
  const nextMinecraftFact = createMinecraftFacts();
  const versionButtons = {
    i: document.getElementById('version-i'),
    n: document.getElementById('version-n'),
  };
  let mascot;

  app.replaceChildren(
    h('div', { class: 'challenge-counter' }, counterText, resetCounter),
    counterWarning,
    h('nav', { class: 'tabs', 'aria-label': 'Välj övning' }, tabs),
    levelBar,
    mascotHolder, notice, stage,
  );
  document.getElementById('open-badges')?.addEventListener('click', () => dialogs.showBadges(state));
  document.getElementById('open-updates')?.addEventListener('click', () => dialogs.showUpdates());

  function renderVersion() {
    document.body.dataset.version = state.version;
    document.getElementById('brand-icon').textContent = state.version === 'n' ? '🐉' : '🦄';
    document.getElementById('brand-decoration').textContent = state.version === 'n' ? '🔥' : '✨';
    Object.entries(versionButtons).forEach(([version, button]) => {
      button.setAttribute('aria-pressed', String(version === state.version));
    });
    mascot = state.version === 'n' ? createDragon(mascotHolder) : createUnicorn(mascotHolder);
    mascot.setStreak(progress.streak);
  }

  Object.entries(versionButtons).forEach(([version, button]) => {
    button.addEventListener('click', () => {
      if (version === state.version) return;
      state = { ...state, version };
      stateStorageError = !saveState(state);
      if (version === 'i') cats.prefetch();
      renderVersion();
      renderStatus();
      if (pendingCelebration) celebrate(pendingCelebration);
    });
  });
  renderVersion();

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
    levelBar.hidden = mode === 'play';
    levelName.textContent = `Nivå ${progress.level + 1}: ${LEVELS[progress.level].name}`;
    levelSelect.value = state.difficultyMode === 'auto' ? 'auto' : String(progress.level);
    dots.hidden = state.difficultyMode !== 'auto';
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

  async function celebrate(pending) {
    const id = ++celebrationId;
    const version = state.version;
    const [cat] = await Promise.all([
      version === 'i' ? cats.next() : Promise.resolve(null),
      sleep(REWARD_DELAY_MS),
    ]);
    if (id !== celebrationId || pending.exerciseId !== exerciseId) return;

    const badges = [...pending.reward.newBadges];
    const trivia = version === 'n' ? nextMinecraftFact() : null;
    if (cat?.kind === 'photo') {
      const recorded = recordBreed(state, cat.id);
      state = recorded.state;
      badges.push(...recorded.newBadges);
      stateStorageError = !saveState(state);
      renderStatus();
    } else if (trivia) {
      const recorded = recordMinecraftFact(state, trivia);
      state = recorded.state;
      badges.push(...recorded.newBadges);
      stateStorageError = !saveState(state);
      renderStatus();
    }
    pendingCelebration = null;
    dialogs.showReward({
      version, cat, trivia,
      gained: pending.reward.gained, badges, mascotComplete: pending.mascotComplete, onNext: next,
    });
  }

  function handleOutcome(outcome) {
    const exerciseLevel = progress.level;
    const result = applyOutcome(progress, outcome, state.difficultyMode === 'auto');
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

    if (result.streakBroken) mascot.sparkleAway();
    else mascot.setStreak(progress.streak);

    if (outcome !== 'wrong') {
      sounds.fanfare();
      pendingCelebration = {
        reward, exerciseId, mascotComplete: outcome === 'correct' && progress.streak === MASCOT_PARTS,
      };
      celebrate(pendingCelebration);
    }
  }

  function next() {
    exerciseId += 1;
    celebrationId += 1;
    pendingCelebration = null;
    current?.destroy();
    notice.textContent = '';
    window.scrollTo({ top: 0 });
    if (mode !== 'play') prev = pickTime(progress.level, Math.random, prev);
    current = MODES[mode].start(stage, {
      level: progress.level, time: prev, onOutcome: handleOutcome, onNext: next,
      linkedHands: state.linkedHands === true,
      onLinkChange: (linkedHands) => {
        state = { ...state, linkedHands };
        stateStorageError = !saveState(state);
        renderStatus();
      },
    });
    renderStatus();
  }

  if (state.version === 'i') cats.prefetch();
  next();
}
