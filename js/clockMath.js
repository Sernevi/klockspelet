// Pure clock math, kept free of DOM so it can be unit tested.

export const minuteAngle = (minute) => minute * 6;
export const hourAngle = (hour, minute) => ((hour % 12) + minute / 60) * 30;

// Angle in degrees clockwise from 12 o'clock, 0 <= angle < 360.
export function pointerAngle(dx, dy) {
  const deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
  return (deg + 360) % 360;
}

export function angleToMinute(angle, step = 1) {
  const minute = Math.round(angle / 6 / step) * step;
  return minute % 60;
}

// Moves the minute hand to a new minute and carries the hour over when it passes 12.
export function dragMinute({ hour, minute }, newMinute) {
  const diff = newMinute - minute;
  let h = hour;
  if (diff < -30) h = (hour + 1) % 12;
  else if (diff > 30) h = (hour + 11) % 12;
  return { hour: h, minute: newMinute };
}

// The hour hand also moves with the minutes, so subtract that part before snapping.
export function dragHour({ minute }, angle) {
  const hour = Math.round((angle - minute * 0.5) / 30);
  return { hour: ((hour % 12) + 12) % 12, minute };
}

// The hand demonstration runs at a steady speed, like a real watch sped up (80 ms per minute),
// but never shorter than 1.2 s so small steps are still easy to follow.
export const demoDuration = (minute) => (minute === 0 ? 0 : Math.max(1200, minute * 80));

// The 24h number shown beside each 12h number on the face: 1 -> 13 ... 11 -> 23 and 12 -> 24.
// `position` is the hour position on the dial, 0 for the top and 1-11 clockwise.
export const hour24Label = (position) => (position === 0 ? 24 : position + 12);

// Picks the hand to drag: the inner part of the face grabs the hour hand.
export const pickHand = (radiusFraction) => (radiusFraction < 0.55 ? 'hour' : 'minute');
