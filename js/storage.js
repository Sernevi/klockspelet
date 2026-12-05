const KEY = 'klockspelet:v1';

export const defaultState = () => ({
  level: 0,
  maxLevel: 0,
  stars: 0,
  points: 0,
  bestStreak: 0,
  solved: 0,
  solvedReverse: 0,
  breedsSeen: [],
  badges: [],
  muted: false,
});

export function loadState(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(KEY);
    return { ...defaultState(), ...(raw ? JSON.parse(raw) : {}) };
  } catch {
    return defaultState();
  }
}

export function saveState(state, storage = globalThis.localStorage) {
  try {
    storage?.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage may be unavailable (private mode); the game still works without saving.
  }
}
