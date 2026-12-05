import { loadState } from './storage.js';
import { createGame } from './game.js';
import { createCatService, loadBreeds } from './cats.js';

const state = loadState();

document.addEventListener('DOMContentLoaded', async () => {
  const cats = createCatService({ breeds: await loadBreeds() });
  createGame(document.getElementById('app'), state, cats);
});
