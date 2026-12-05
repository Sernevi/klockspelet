const NUMBERS = [
  'noll', 'en', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio',
  'elva', 'tolv', 'tretton', 'fjorton', 'femton', 'sexton', 'sjutton', 'arton', 'nitton',
  'tjugo', 'tjugoen', 'tjugotvå', 'tjugotre', 'tjugofyra', 'tjugofem', 'tjugosex',
  'tjugosju', 'tjugoåtta', 'tjugonio',
];

const HOURS = ['tolv', 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva'];

const hourWord = (hour24) => HOURS[((hour24 % 12) + 12) % 12];
const nextHour = (hour24) => (hour24 + 1) % 24;
const minutes = (n) => (n === 1 ? 'en minut' : `${NUMBERS[n]} minuter`);
const pad = (n) => String(n).padStart(2, '0');

function validate(hour, minute) {
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) throw new RangeError(`Invalid hour: ${hour}`);
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) throw new RangeError(`Invalid minute: ${minute}`);
}

// Canonical Swedish wording. Hour is 0-23 (only hour % 12 affects the words).
export function timeToWords(hour, minute) {
  validate(hour, minute);
  const h = hourWord(hour);
  const next = hourWord(nextHour(hour));

  switch (minute) {
    case 0: return `klockan ${h}`;
    case 15: return `kvart över ${h}`;
    case 30: return `halv ${next}`;
    case 45: return `kvart i ${next}`;
    case 5: case 10: case 20: return `${NUMBERS[minute]} över ${h}`;
    case 25: return `fem i halv ${next}`;
    case 35: return `fem över halv ${next}`;
    case 40: case 50: case 55: return `${NUMBERS[60 - minute]} i ${next}`;
  }

  if (minute <= 24) return `${minutes(minute)} över ${h}`;
  if (minute < 30) return `${minutes(30 - minute)} i halv ${next}`;
  if (minute < 35) return `${minutes(minute - 30)} över halv ${next}`;
  return `${minutes(60 - minute)} i ${next}`;
}

export const digital12 = (hour, minute) => {
  validate(hour, minute);
  return `${pad(hour % 12 || 12)}:${pad(minute)}`;
};

export const digital24 = (hour, minute) => {
  validate(hour, minute);
  return `${pad(hour)}:${pad(minute)}`;
};

function normalizeWords(text) {
  return String(text)
    .toLowerCase()
    .replace(/[.,!?]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^klockan är /, 'klockan ');
}

// "tre" is accepted for "klockan tre"; everything else must match the canonical form.
export function checkWords(input, hour, minute) {
  const expected = timeToWords(hour, minute);
  const given = normalizeWords(input);
  if (given === expected) return true;
  return minute === 0 && given === expected.replace(/^klockan /, '');
}

// Accepts "3:15", "03.15" and also "315" / "1515" (handy on phone number pads).
export function parseDigital(text) {
  const match = /^\s*(?:(\d{1,2})\s*[:.]\s*(\d{2})|(\d{1,2})(\d{2}))\s*$/.exec(String(text));
  if (!match) return null;
  const [hour, minute] = [Number(match[1] ?? match[3]), Number(match[2] ?? match[4])];
  return hour <= 23 && minute <= 59 ? { hour, minute } : null;
}

export function checkDigital12(input, hour, minute) {
  const parsed = parseDigital(input);
  return !!parsed && parsed.minute === minute && parsed.hour <= 12 && (parsed.hour % 12) === (hour % 12);
}

export function checkDigital24(input, hour, minute) {
  const parsed = parseDigital(input);
  return !!parsed && parsed.hour === hour && parsed.minute === minute;
}
