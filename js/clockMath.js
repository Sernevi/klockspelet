// Pure clock math, kept free of DOM so it can be unit tested.

export const minuteAngle = (minute) => minute * 6;
export const hourAngle = (hour, minute) => ((hour % 12) + minute / 60) * 30;

// Angle in degrees clockwise from 12 o'clock, 0 <= angle < 360.
export function pointerAngle(dx, dy) {
  const deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
  return (deg + 360) % 360;
}

export const wrap = (value, range) => ((value % range) + range) % range;

export function angleDelta(previous, current) {
  return wrap(current - previous + 180, 360) - 180;
}

export function hourHandMatches(position, hour, minute) {
  const target = (hour % 12) * 60 + minute;
  const distance = Math.abs(wrap(position - target + 360, 720) - 360);
  return distance <= 15;
}

// The hand demonstration runs at a steady speed, like a real watch sped up (80 ms per minute),
// but never shorter than 1.2 s so small steps are still easy to follow.
export const demoDuration = (minute) => (minute === 0 ? 0 : Math.max(1200, minute * 80));

// The 24h number shown beside each 12h number on the face: 1 -> 13 ... 11 -> 23 and 12 -> 24.
// `position` is the hour position on the dial, 0 for the top and 1-11 clockwise.
export const hour24Label = (position) => (position === 0 ? 24 : position + 12);
