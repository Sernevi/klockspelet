import { h } from './dom.js';

// A button that reveals or hides the minute numbers 1-59 around the clock. They start hidden.
export function createMinutesToggle(clock) {
  let shown = false;
  const button = h('button', {
    type: 'button',
    class: 'secondary',
    onClick: () => {
      shown = !shown;
      clock.setMinuteLabels(shown);
      button.textContent = shown ? 'Dölj minuter' : 'Visa minuter';
    },
  }, 'Visa minuter');
  return button;
}
