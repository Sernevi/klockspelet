// Small synthesized sound effects (no audio files). Browsers only allow audio after a user
// gesture, which is always the case here because sounds follow clicks and key presses.

const PLING = [[1318.5, 0, 0.45], [1975.5, 0.08, 0.6]];
const FANFARE = [[1046.5, 0, 0.35], [1318.5, 0.09, 0.35], [1568, 0.18, 0.35], [2093, 0.27, 0.8]];

// Each note is a fundamental plus a quieter octave above it, which gives a bell-like tone.
const PARTIALS = [[1, 0.2], [2, 0.05]];

export function createSounds({ AudioContextClass = globalThis.AudioContext ?? globalThis.webkitAudioContext } = {}) {
  let context = null;
  let muted = false;

  function audio() {
    if (!AudioContextClass) return null;
    context ??= new AudioContextClass();
    if (context.state === 'suspended') context.resume?.();
    return context;
  }

  function note(ctx, frequency, delay, duration) {
    const start = ctx.currentTime + delay;
    for (const [multiple, volume] of PARTIALS) {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency * multiple;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.05);
    }
  }

  function play(notes) {
    if (muted) return;
    try {
      const ctx = audio();
      if (ctx) notes.forEach(([frequency, delay, duration]) => note(ctx, frequency, delay, duration));
    } catch {
      // Sound is a bonus; never let it break the game.
    }
  }

  return {
    setMuted: (value) => { muted = value; },
    isMuted: () => muted,
    pling: () => play(PLING),
    fanfare: () => play(FANFARE),
  };
}

export const sounds = createSounds();
