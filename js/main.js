import { loadState } from './storage.js';
import { createGame } from './game.js';

const state = loadState();

document.addEventListener('DOMContentLoaded', () => {
  createGame(document.getElementById('app'), state);
});
