import { timeToWords } from './timeWords.js';

const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const fives = range(12, (i) => i * 5);
const allMinutes = range(60, (i) => i);

// `snap` is the minute step of the draggable hand in the set-the-clock exercise.
export const LEVELS = [
  { name: 'Hela timmar', minutes: [0], face: 'numbers-ticks', input: 'choice', snap: 15 },
  { name: 'Halvtimmar', minutes: [0, 30], face: 'numbers-ticks', input: 'choice', snap: 15 },
  { name: 'Kvartar', minutes: [0, 15, 30, 45], face: 'numbers-ticks', input: 'choice', snap: 15 },
  { name: 'Fem minuter', minutes: fives, face: 'numbers-ticks', input: 'choice', snap: 5 },
  { name: 'Fem minuter utan streck', minutes: fives, face: 'numbers', input: 'typed', snap: 5 },
  { name: 'Alla minuter', minutes: allMinutes, face: 'numbers-ticks', input: 'typed', snap: 1 },
  { name: 'Romerska siffror', minutes: allMinutes, face: 'roman', input: 'typed', snap: 1 },
  { name: 'Romerska siffror utan streck', minutes: allMinutes, face: 'roman-plain', input: 'typed', snap: 1 },
];

export const MAX_LEVEL = LEVELS.length - 1;
export const PROMOTE_AFTER = 5;
export const DEMOTE_AFTER = 3;

export const newProgress = (level = 0) => ({
  level: Math.min(Math.max(level, 0), MAX_LEVEL),
  streak: 0,
  levelRun: 0,
  wrongRun: 0,
});

/**
 * outcome: 'correct' (right on the first try), 'assisted' (right on the retry)
 * or 'wrong' (answer had to be revealed). Assisted answers leave everything unchanged.
 */
export function applyOutcome(progress, outcome) {
  const previousStreak = progress.streak;
  let next = { ...progress };
  let change = null;

  if (outcome === 'correct') {
    next.streak += 1;
    next.levelRun += 1;
    next.wrongRun = 0;
    if (next.levelRun >= PROMOTE_AFTER && next.level < MAX_LEVEL) {
      next = { ...next, level: next.level + 1, levelRun: 0 };
      change = 'up';
    }
  } else if (outcome === 'wrong') {
    next.streak = 0;
    next.levelRun = 0;
    next.wrongRun += 1;
    if (next.wrongRun >= DEMOTE_AFTER && next.level > 0) {
      next = { ...next, level: next.level - 1, wrongRun: 0 };
      change = 'down';
    }
  }

  return { progress: next, change, previousStreak, streakBroken: outcome === 'wrong' && previousStreak > 0 };
}

// Hour is 0-23 so the 24h answer is well defined; the clock itself only shows 12h.
export function pickTime(level, rng = Math.random, prev = null) {
  const { minutes } = LEVELS[level];
  let candidate;
  for (let i = 0; i < 20; i++) {
    candidate = {
      hour: Math.floor(rng() * 24),
      minute: minutes[Math.floor(rng() * minutes.length)],
    };
    if (!prev || prev.hour % 12 !== candidate.hour % 12 || prev.minute !== candidate.minute) break;
  }
  return candidate;
}

export function dayPeriod(hour) {
  if (hour < 6) return { text: 'på natten', icon: '🌙' };
  if (hour < 12) return { text: 'på förmiddagen', icon: '🌅' };
  if (hour < 18) return { text: 'på eftermiddagen', icon: '☀️' };
  return { text: 'på kvällen', icon: '🌆' };
}

export function shuffle(items, rng = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Plausible wrong answers: other minutes on the same hour (including the mirrored
// minute, a classic mix-up) and the same minute on other hours.
export function wordChoices(hour, minute, level, count = 4, rng = Math.random) {
  const correct = timeToWords(hour, minute);
  const seen = new Set([correct]);
  const wrong = [];
  const add = (h, m) => {
    const words = timeToWords(((h % 24) + 24) % 24, m);
    if (!seen.has(words)) {
      seen.add(words);
      wrong.push(words);
    }
  };

  const otherMinutes = [...new Set([...LEVELS[level].minutes, (60 - minute) % 60])].filter((m) => m !== minute);
  const near = shuffle(otherMinutes, rng).map((m) => [hour, m]);
  const far = shuffle([1, -1, 2, -2, 3, -3, 4, 5, 6], rng).map((d) => [hour + d, minute]);
  for (const [h, m] of [...near.slice(0, 2), ...far, ...near.slice(2)]) {
    if (wrong.length >= count - 1) break;
    add(h, m);
  }
  return shuffle([correct, ...wrong], rng);
}
