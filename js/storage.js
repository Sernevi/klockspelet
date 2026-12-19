const KEY = 'klockspelet:v1';
const SESSION_SOLVED_KEY = 'klockspelet:session-solved';

export const defaultState = () => ({
  level: 0,
  maxLevel: 0,
  stars: 0,
  points: 0,
  bestStreak: 0,
  solved: 0,
  solvedReverse: 0,
  breedsSeen: [],
  minecraftFactsSeen: [],
  badges: [],
  muted: false,
  version: 'i',
  difficultyMode: 'auto',
  linkedHands: false,
});

export function loadState(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(KEY);
    return { ...defaultState(), ...(raw ? JSON.parse(raw) : {}) };
  } catch {
    return defaultState();
  }
}

export function saveState(state, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    console.error('Could not save game progress:', error);
    return false;
  }
}

export function loadSessionSolved(storage = globalThis.sessionStorage) {
  const raw = storage.getItem(SESSION_SOLVED_KEY);
  if (raw === null) return 0;
  const count = Number(raw);
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(count)) {
    throw new Error('Invalid session challenge count');
  }
  return count;
}

export function saveSessionSolved(count, storage = globalThis.sessionStorage) {
  storage.setItem(SESSION_SOLVED_KEY, String(count));
}
