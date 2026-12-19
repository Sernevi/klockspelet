const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const fives = range(12, (i) => i * 5);
const allMinutes = range(60, (i) => i);

// `snap` is the minute step of the draggable hand in the set-the-clock exercise.
export const LEVELS = [
  { name: 'Hela timmar', minutes: [0], face: 'numbers-ticks', snap: 15 },
  { name: 'Halvtimmar', minutes: [0, 30], face: 'numbers-ticks', snap: 15 },
  { name: 'Kvartar', minutes: [0, 15, 30, 45], face: 'numbers-ticks', snap: 15 },
  { name: 'Fem minuter', minutes: fives, face: 'numbers-ticks', snap: 5 },
  { name: 'Fem minuter utan streck', minutes: fives, face: 'numbers', snap: 5 },
  { name: 'Alla minuter', minutes: allMinutes, face: 'numbers-ticks', snap: 1 },
  { name: 'Romerska siffror', minutes: allMinutes, face: 'roman', snap: 1 },
  { name: 'Romerska siffror utan streck', minutes: allMinutes, face: 'roman-plain', snap: 1 },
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
export function applyOutcome(progress, outcome, automatic = true) {
  const previousStreak = progress.streak;
  let next = { ...progress };
  let change = null;

  if (outcome === 'correct') {
    next.streak += 1;
    if (automatic) next.levelRun += 1;
    next.wrongRun = 0;
    if (automatic && next.levelRun >= PROMOTE_AFTER && next.level < MAX_LEVEL) {
      next = { ...next, level: next.level + 1, levelRun: 0 };
      change = 'up';
    }
  } else if (outcome === 'wrong') {
    next.streak = 0;
    next.levelRun = 0;
    if (automatic) next.wrongRun += 1;
    if (automatic && next.wrongRun >= DEMOTE_AFTER && next.level > 0) {
      next = { ...next, level: next.level - 1, wrongRun: 0 };
      change = 'down';
    }
  }

  return { progress: next, change, previousStreak, streakBroken: outcome === 'wrong' && previousStreak > 0 };
}

// Hour is 0-23 so the set-the-clock prompt can show times like 16:00; the clock only shows 12h.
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
