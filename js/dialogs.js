import { h } from './dom.js';
import { BADGES } from './rewards.js';

const FALLBACK_CAT = `
<svg class="cat-art" viewBox="0 0 120 110" role="img" aria-label="En glad tecknad katt">
  <path d="M22 44 L26 8 L50 28 Z M98 44 L94 8 L70 28 Z" fill="#ffb86b" stroke="#c9792b" stroke-width="3" stroke-linejoin="round"/>
  <path d="M30 34 L31 17 L42 28 Z M90 34 L89 17 L78 28 Z" fill="#ff9ad5"/>
  <ellipse cx="60" cy="62" rx="44" ry="40" fill="#ffb86b" stroke="#c9792b" stroke-width="3"/>
  <path d="M38 56 Q44 48 50 56 M70 56 Q76 48 82 56" fill="none" stroke="#2b2a4c" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M55 68 L65 68 L60 74 Z" fill="#ff7aa8"/>
  <path d="M60 74 Q54 84 46 78 M60 74 Q66 84 74 78" fill="none" stroke="#2b2a4c" stroke-width="3" stroke-linecap="round"/>
  <circle cx="34" cy="70" r="6" fill="#ff9ad5" opacity=".6"/><circle cx="86" cy="70" r="6" fill="#ff9ad5" opacity=".6"/>
  <path d="M14 66 L30 70 M14 76 L30 74 M106 66 L90 70 M106 76 L90 74" stroke="#c9792b" stroke-width="2" stroke-linecap="round"/>
</svg>`;

function makeDialog(className) {
  const dialog = h('dialog', { class: `dialog ${className}` });
  document.body.append(dialog);
  return dialog;
}

const CONFETTI = ['🎉', '✨', '💖', '⭐', '🌈', '🎀', '🦄'];

// A shower of emoji that falls down over the reward dialog.
function confetti() {
  return h('div', { class: 'confetti', 'aria-hidden': 'true' }, Array.from({ length: 18 }, (_, i) => {
    const piece = h('span', {}, CONFETTI[i % CONFETTI.length]);
    piece.style.left = `${Math.round(Math.random() * 92)}%`;
    piece.style.animationDelay = `${Math.round(Math.random() * 900)}ms`;
    piece.style.setProperty('--spin', `${Math.round(Math.random() * 480 - 240)}deg`);
    return piece;
  }));
}

const title = (text, emoji) => h('h2', {}, h('span', { class: 'grad' }, text), ` ${emoji}`);

function art(cat) {
  if (cat.kind === 'photo') {
    return h('img', {
      class: 'cat-photo', src: cat.url, alt: `Foto på en katt av rasen ${cat.name}`, referrerpolicy: 'no-referrer',
    });
  }
  const wrapper = h('div', { class: 'cat-art-wrap' });
  wrapper.innerHTML = FALLBACK_CAT;
  return wrapper;
}

export function createDialogs() {
  const catDialog = makeDialog('cat-dialog');
  const badgeDialog = makeDialog('badge-dialog');

  function showCatReward({ cat, gained, badges, unicornComplete, onNext }) {
    const next = h('button', {
      type: 'button', class: 'primary',
      onClick: () => { catDialog.close(); onNext(); },
    }, 'Nästa');
    const reward = [`+${gained.points} poäng`, gained.stars > 0 ? `+${gained.stars} ⭐` : null].filter(Boolean).join('  ·  ');

    catDialog.replaceChildren(
      confetti(),
      unicornComplete ? title('Hela enhörningen!', '🦄🌈') : title('Bra jobbat!', '🎉'),
      h('figure', { class: 'cat-figure' }, art(cat)),
      h('p', { class: 'cat-name' }, cat.kind === 'photo' ? `Kattras: ${cat.name}` : 'En glad katt!'),
      h('p', { class: 'cat-trivia' }, h('strong', {}, 'Kattfakta: '), cat.trivia),
      h('p', { class: 'reward' }, reward),
      ...badges.map((b) => h('p', { class: 'new-badge' }, `${b.icon} Ny badge: ${b.name}`)),
      h('div', { class: 'actions' }, next),
    );
    if (!catDialog.open) catDialog.showModal();
    next.focus();
  }

  function showBadges(state) {
    const earned = new Set(state.badges);
    const close = h('button', { type: 'button', class: 'primary', onClick: () => badgeDialog.close() }, 'Stäng');
    badgeDialog.replaceChildren(
      title('Mina badges', '🏅'),
      h('ul', { class: 'totals' },
        h('li', {}, `⭐ ${state.stars} stjärnor`),
        h('li', {}, `🏆 ${state.points} poäng`),
        h('li', {}, `🔥 Bästa serie: ${state.bestStreak}`),
        h('li', {}, `✅ ${state.solved} rätt svar`)),
      h('ul', { class: 'badge-grid' }, BADGES.map((b) => h('li', { class: earned.has(b.id) ? 'badge earned' : 'badge locked' },
        h('span', { class: 'badge-icon', 'aria-hidden': 'true' }, earned.has(b.id) ? b.icon : '🔒'),
        h('span', { class: 'badge-name' }, b.name),
        h('span', { class: 'badge-desc' }, b.description),
        h('span', { class: 'sr-only' }, earned.has(b.id) ? ' (klar)' : ' (låst)')))),
      h('div', { class: 'actions' }, close),
    );
    if (!badgeDialog.open) badgeDialog.showModal();
    close.focus();
  }

  return { showCatReward, showBadges };
}
