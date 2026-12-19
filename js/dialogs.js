import { h } from './dom.js';
import { BADGES } from './rewards.js';
import { UPDATES } from './updates.js';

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

const CONFETTI = {
  i: ['🎉', '✨', '💖', '⭐', '🌈', '🎀', '🦄'],
  n: ['🔥', '✨', '⭐', '🐉', '🧡'],
};

// A shower of emoji that falls down over the reward dialog.
function confetti(version) {
  return h('div', { class: 'confetti', 'aria-hidden': 'true' }, Array.from({ length: 18 }, (_, i) => {
    const piece = h('span', {}, CONFETTI[version][i % CONFETTI[version].length]);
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

function badgeForVersion(badge, version) {
  if (version !== 'n') return badge;
  if (badge.id === 'unicorn') {
    return { ...badge, icon: '🐉', name: 'Draken', description: 'Fyll hela draken med 10 rätt i rad.' };
  }
  if (badge.id === 'rainbow') return { ...badge, icon: '🔥', name: 'Eldserie' };
  return badge;
}

function badgeVisibleInVersion(badge, version) {
  if (badge.id.startsWith('cats')) return version === 'i';
  if (badge.id.startsWith('minecraft')) return version === 'n';
  return true;
}

export function createDialogs() {
  const catDialog = makeDialog('cat-dialog');
  const badgeDialog = makeDialog('badge-dialog');
  const updatesDialog = makeDialog('updates-dialog');
  updatesDialog.setAttribute('aria-labelledby', 'updates-title');

  function showReward({ version, cat, trivia, gained, badges, mascotComplete, onNext }) {
    const next = h('button', {
      type: 'button', class: 'primary',
      onClick: () => { catDialog.close(); onNext(); },
    }, 'Nästa');
    const reward = [`+${gained.points} poäng`, gained.stars > 0 ? `+${gained.stars} ⭐` : null].filter(Boolean).join('  ·  ');

    catDialog.replaceChildren(
      confetti(version),
      mascotComplete ? title(version === 'n' ? 'Hela draken!' : 'Hela enhörningen!', version === 'n' ? '🐉🔥' : '🦄🌈') : title('Bra jobbat!', '🎉'),
      version === 'n'
        ? h('div', { class: 'dragon-reward-art', role: 'img', 'aria-label': 'En drake' }, '🐉')
        : h('figure', { class: 'cat-figure' }, art(cat)),
      ...(version === 'i' ? [h('p', { class: 'cat-name' }, cat.kind === 'photo' ? `Kattras: ${cat.name}` : 'En glad katt!')] : []),
      h('p', { class: 'cat-trivia' }, h('strong', {}, version === 'n' ? 'Minecraft-fakta: ' : 'Kattfakta: '), version === 'n' ? trivia : cat.trivia),
      h('p', { class: 'reward' }, reward),
      ...badges.filter((badge) => badgeVisibleInVersion(badge, version)).map((badge) => {
        const b = badgeForVersion(badge, version);
        return h('p', { class: 'new-badge' }, `${b.icon} Ny badge: ${b.name}`);
      }),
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
      h('ul', { class: 'badge-grid' }, BADGES.filter((badge) => badgeVisibleInVersion(badge, state.version)).map((badge) => badgeForVersion(badge, state.version)).map((b) => h('li', { class: earned.has(b.id) ? 'badge earned' : 'badge locked' },
        h('span', { class: 'badge-icon', 'aria-hidden': 'true' }, earned.has(b.id) ? b.icon : '🔒'),
        h('span', { class: 'badge-name' }, b.name),
        h('span', { class: 'badge-desc' }, b.description),
        h('span', { class: 'sr-only' }, earned.has(b.id) ? ' (klar)' : ' (låst)')))),
      h('div', { class: 'actions' }, close),
    );
    if (!badgeDialog.open) badgeDialog.showModal();
    close.focus();
  }

  function showUpdates() {
    const close = h('button', { type: 'button', class: 'primary', onClick: () => updatesDialog.close() }, 'Stäng');
    const formatDate = new Intl.DateTimeFormat('sv-SE', {
      dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Stockholm',
    });
    updatesDialog.replaceChildren(
      h('h2', { id: 'updates-title' }, h('span', { class: 'grad' }, 'Nyheter'), ' 📋'),
      h('ol', { class: 'updates-list' }, UPDATES.map(({ timestamp, text }) =>
        h('li', {},
          h('time', { datetime: timestamp }, formatDate.format(new Date(timestamp))),
          h('p', {}, text)))),
      h('div', { class: 'actions' }, close),
    );
    if (!updatesDialog.open) updatesDialog.showModal();
    close.focus();
  }

  return { showReward, showBadges, showUpdates };
}
