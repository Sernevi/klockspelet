import { loadState } from './storage.js';
import { createClock, FACES } from './clock.js';
import { timeToWords, digital12 } from './timeWords.js';

const state = loadState();

// Temporary demo until the exercise modes exist.
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('stat-stars').textContent = `⭐ ${state.stars}`;
  const app = document.getElementById('app');
  app.replaceChildren();

  const holder = document.createElement('div');
  const label = document.createElement('p');
  label.style.textAlign = 'center';
  const faces = document.createElement('select');
  for (const name of Object.keys(FACES)) faces.add(new Option(name, name));
  app.append(holder, label, faces);

  const clock = createClock(holder, { hour: 3, minute: 15 });
  const show = ({ hour, minute }) => {
    label.textContent = `${timeToWords(hour, minute)} (${digital12(hour, minute)})`;
  };
  clock.enableDrag(show);
  show(clock.getTime());
  faces.addEventListener('change', () => clock.setFace(faces.value));
});
