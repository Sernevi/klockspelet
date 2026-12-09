import { loadState } from './storage.js';
import { createGame } from './game.js';
import { createCatService, loadBreeds } from './cats.js';

const state = loadState();

// The visible height of the page, which on an iPad shrinks when the on-screen keyboard opens.
// The stylesheet uses it to size the clock so it stays fully in view next to the answer boxes.
function trackVisibleHeight() {
  const update = () => {
    const height = window.visualViewport?.height ?? window.innerHeight;
    document.documentElement.style.setProperty('--vvh', `${Math.round(height)}px`);
  };
  window.visualViewport?.addEventListener('resize', update);
  window.addEventListener('resize', update);
  update();
}

trackVisibleHeight();

document.addEventListener('DOMContentLoaded', async () => {
  const cats = createCatService({ breeds: await loadBreeds() });
  createGame(document.getElementById('app'), state, cats);
});
