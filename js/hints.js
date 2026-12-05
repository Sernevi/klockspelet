import { dayPeriod } from './difficulty.js';

const h12 = (hour) => hour % 12 || 12;
const nextH12 = (hour) => h12(hour + 1);
const lowerMark = (minute) => h12(Math.floor(minute / 5));

// Hints for the read-the-clock exercise. They point the way without giving the answer away.
export function readHint(field, hour, minute) {
  if (field === 'words') {
    if (minute === 0) return 'Den långa visaren pekar på 12. Då är det en hel timme.';
    if (minute === 30) return 'Den långa visaren pekar på 6. Då är klockan halv, och man säger nästa timme.';
    if (minute <= 24) return 'Den långa visaren är på högra sidan. Då säger man "över".';
    if (minute < 30) return 'Strax före halv. Man säger "i halv" och nästa timme.';
    if (minute <= 35) return 'Strax efter halv. Man säger "över halv" och nästa timme.';
    return 'Den långa visaren är på vänstra sidan. Då säger man "i" och nästa timme.';
  }

  if (field === 'digital12') {
    let minutes;
    if (minute === 0) minutes = 'Den långa visaren pekar på 12, det är 00 minuter.';
    else if (minute % 5 === 0) minutes = `Den långa visaren pekar på ${minute / 5}: ${minute / 5} × 5 = ${minute} minuter.`;
    else minutes = `Den långa visaren är strax efter ${lowerMark(minute)}. Räkna streck från ${lowerMark(minute)}.`;
    return `${minutes} Den korta visaren visar timmen.`;
  }

  return hour < 12
    ? 'Före klockan 12 skriver man timmen som vanligt (midnatt är 00).'
    : `Klockan är ${dayPeriod(hour).text}. Efter klockan 12 lägger man till 12: 3 blir 15.`;
}

// Hints for the set-the-clock exercise.
export function setHint(field, hour, minute) {
  if (field === 'minute') {
    if (minute % 5 === 0) return `Den långa visaren ska peka på ${minute === 0 ? 12 : minute / 5}.`;
    return `Den långa visaren ska peka ${minute % 5} streck efter ${lowerMark(minute)}.`;
  }
  if (minute === 0) return `Den korta visaren ska peka på ${h12(hour)}.`;
  if (minute < 30) return `Den korta visaren ska peka strax efter ${h12(hour)}.`;
  return `Den korta visaren ska peka mellan ${h12(hour)} och ${nextH12(hour)}.`;
}
