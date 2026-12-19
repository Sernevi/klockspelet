export function createMascot(container, { markup, partsCount, emoji, sparkles, updateProgress }) {
  container.classList.add('mascot-card');
  container.innerHTML = markup;

  const stage = container.querySelector('.mascot-stage');
  const svg = container.querySelector('svg');
  const parts = [...svg.querySelectorAll('.part')];
  const caption = container.querySelector('.mascot-caption');

  parts.forEach((part) => part.addEventListener('animationend', () => part.classList.remove('pop')));

  function setStreak(streak) {
    const shown = Math.min(streak, partsCount);
    updateProgress?.(svg, shown);
    parts.forEach((part, i) => {
      const on = i < shown;
      if (on && !part.classList.contains('on')) part.classList.add('pop');
      part.classList.toggle('on', on);
    });
    svg.classList.toggle('complete', streak >= partsCount);
    caption.textContent = streak >= partsCount ? `Serie: ${streak} ${emoji}` : `${shown} av ${partsCount} rätt i rad`;
  }

  function sparkleAway() {
    svg.classList.add('sparkling');
    for (let i = 0; i < 14; i++) {
      const sparkle = document.createElement('span');
      sparkle.className = 'sparkle';
      sparkle.textContent = sparkles[i % sparkles.length];
      sparkle.style.left = `${10 + Math.random() * 80}%`;
      sparkle.style.top = `${10 + Math.random() * 70}%`;
      sparkle.style.setProperty('--dx', `${Math.round((Math.random() - 0.5) * 120)}px`);
      sparkle.style.setProperty('--dy', `${Math.round(-20 - Math.random() * 70)}px`);
      sparkle.style.animationDelay = `${Math.round(Math.random() * 250)}ms`;
      stage.append(sparkle);
    }
    setStreak(0);
    setTimeout(() => {
      stage.querySelectorAll('.sparkle').forEach((s) => s.remove());
      svg.classList.remove('sparkling');
    }, 1500);
  }

  setStreak(0);
  return { setStreak, sparkleAway };
}
