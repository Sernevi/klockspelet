export const MASCOT_PARTS = 10;

export const BADGES = [
  { id: 'first', icon: '🌟', name: 'Första rätt', description: 'Svara rätt för första gången.', test: (s) => s.solved >= 1 },
  { id: 'ten', icon: '🎯', name: 'Tio rätt', description: 'Svara rätt på 10 uppgifter.', test: (s) => s.solved >= 10 },
  { id: 'fifty', icon: '🏆', name: 'Femtio rätt', description: 'Svara rätt på 50 uppgifter.', test: (s) => s.solved >= 50 },
  { id: 'unicorn', icon: '🦄', name: 'Enhörningen', description: 'Fyll hela enhörningen med 10 rätt i rad.', test: (s) => s.bestStreak >= MASCOT_PARTS },
  { id: 'rainbow', icon: '🌈', name: 'Regnbågsserie', description: 'Svara rätt 20 gånger i rad.', test: (s) => s.bestStreak >= 20 },
  { id: 'quarters', icon: '⏰', name: 'Kvartsmästare', description: 'Nå nivå 3: Kvartar.', test: (s) => s.maxLevel >= 2 },
  { id: 'fives', icon: '🕒', name: 'Femminutaren', description: 'Nå nivå 4: Fem minuter.', test: (s) => s.maxLevel >= 3 },
  { id: 'minutes', icon: '🔍', name: 'Minutjägare', description: 'Nå nivå 6: Alla minuter.', test: (s) => s.maxLevel >= 5 },
  { id: 'roman', icon: '🏛️', name: 'Romare', description: 'Nå nivå 7: Romerska siffror.', test: (s) => s.maxLevel >= 6 },
  { id: 'master', icon: '👑', name: 'Klockmästare', description: 'Nå sista nivån.', test: (s) => s.maxLevel >= 7 },
  { id: 'setter', icon: '🕹️', name: 'Visarvridaren', description: 'Ställ klockan rätt 10 gånger.', test: (s) => s.solvedReverse >= 10 },
  { id: 'stars', icon: '✨', name: 'Stjärnsamlare', description: 'Samla 50 stjärnor.', test: (s) => s.stars >= 50 },
  { id: 'cats5', icon: '🐱', name: 'Kattkännare', description: 'Träffa 5 olika kattraser.', test: (s) => s.breedsSeen.length >= 5 },
  { id: 'cats15', icon: '😻', name: 'Kattexpert', description: 'Träffa 15 olika kattraser.', test: (s) => s.breedsSeen.length >= 15 },
  { id: 'minecraft5', icon: '⛏️', name: 'Upptäckare', description: 'Läs 5 olika Minecraft-fakta.', test: (s) => s.minecraftFactsSeen.length >= 5 },
  { id: 'minecraft15', icon: '💎', name: 'Minecraft-expert', description: 'Läs 15 olika Minecraft-fakta.', test: (s) => s.minecraftFactsSeen.length >= 15 },
];

function withBadges(state) {
  const newBadges = BADGES.filter((b) => !state.badges.includes(b.id) && b.test(state));
  return { state: { ...state, badges: [...state.badges, ...newBadges.map((b) => b.id)] }, newBadges };
}

/**
 * Points: 10 + 2 per level + streak bonus (max 10) for a first-try answer, 5 for an answer
 * that needed a retry. Stars: 1 per first-try answer, +3 for a full mascot, +3 for a new level.
 */
export function applyReward(state, { outcome, mode, exerciseLevel, level, streak, change }) {
  const next = {
    ...state,
    level,
    maxLevel: Math.max(state.maxLevel, level),
    bestStreak: Math.max(state.bestStreak, streak),
  };
  let points = 0;
  let stars = 0;

  if (outcome === 'correct') {
    points = 10 + 2 * exerciseLevel + Math.min(streak, MASCOT_PARTS);
    stars = 1 + (streak === MASCOT_PARTS ? 3 : 0);
  } else if (outcome === 'assisted') {
    points = 5;
  }
  if (change === 'up') stars += 3;

  if (outcome !== 'wrong') {
    next.solved += 1;
    if (mode === 'reverse') next.solvedReverse += 1;
  }
  next.points += points;
  next.stars += stars;

  return { ...withBadges(next), gained: { points, stars } };
}

export function recordBreed(state, breedId) {
  if (state.breedsSeen.includes(breedId)) return { state, newBadges: [] };
  return withBadges({ ...state, breedsSeen: [...state.breedsSeen, breedId] });
}

export function recordMinecraftFact(state, fact) {
  if (state.minecraftFactsSeen.includes(fact)) return { state, newBadges: [] };
  return withBadges({ ...state, minecraftFactsSeen: [...state.minecraftFactsSeen, fact] });
}
