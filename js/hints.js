const h12 = (hour) => hour % 12 || 12;
const nextH12 = (hour) => h12(hour + 1);
const lowerMark = (minute) => h12(Math.floor(minute / 5));

function minutesHint(minute) {
  if (minute === 0) return 'Den långa visaren pekar på 12, det är 00 minuter.';
  if (minute % 5 === 0) return `Den långa visaren pekar på ${minute / 5}: ${minute / 5} × 5 = ${minute} minuter.`;
  return `Den långa visaren är strax efter ${lowerMark(minute)}. Räkna streck från ${lowerMark(minute)}.`;
}

// Hints for the read-the-clock exercise. They point the way without giving the answer away.
export function readHint(field, minute) {
  if (field === 'words') {
    if (minute === 0) return 'Den långa visaren pekar på 12. Då är det en hel timme.';
    if (minute === 30) return 'Den långa visaren pekar på 6. Då är klockan halv, och man säger nästa timme.';
    if (minute <= 24) return 'Den långa visaren är på högra sidan. Då säger man "över".';
    if (minute < 30) return 'Strax före halv. Man säger "i halv" och nästa timme.';
    if (minute <= 35) return 'Strax efter halv. Man säger "över halv" och nästa timme.';
    return 'Den långa visaren är på vänstra sidan. Då säger man "i" och nästa timme.';
  }

  if (field === 'morning') {
    return `${minutesHint(minute)} Den korta visaren visar timmen. Före lunch skriver man timmen som på klockan, men klockan 12 är 00.`;
  }
  return `${minutesHint(minute)} Efter lunch lägger man till 12 på timmen: 3 blir 15. Klockan 12 på dagen skrivs 12.`;
}

// Explains the "Animera" demonstration: the hour hand travels along with the minute hand.
export function demoCaption(hour, minute) {
  if (minute === 0) return `Minutvisaren pekar rakt upp på 12 och timvisaren pekar rakt på ${h12(hour)}. Det är en hel timme.`;
  return `Minutvisaren har gått ${minute} minuter. Timvisaren har följt med och står mellan ${h12(hour)} och ${nextH12(hour)}. Timmen är ${h12(hour)} tills timvisaren når ${nextH12(hour)}.`;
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
