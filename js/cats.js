const API = 'https://api.thecatapi.com/v1/images/search?breed_ids=';

// Shown when no photo could be loaded (offline, slow connection or API trouble).
export const GENERIC_FACTS = [
  'Katter sover mellan 12 och 16 timmar varje dygn.',
  'Katter kan inte smaka sött.',
  'Kattens morrhår hjälper den att känna av vad som finns runt omkring, även i mörker.',
  'Katter spinner när de är nöjda, men ibland också för att lugna sig.',
  'En katt kan oftast landa på fötterna när den faller, tack vare sin smidiga rygg.',
  'Kattungar föds med stängda ögon och öppnar dem efter någon vecka.',
];

const defaultFetchJson = async (url, timeoutMs) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
};

const defaultLoadImage = (url) => new Promise((resolve) => {
  const image = new Image();
  image.referrerPolicy = 'no-referrer';
  image.onload = () => resolve(url);
  image.onerror = () => resolve(null);
  image.src = url;
});

export async function loadBreeds(url = 'data/cats.json') {
  try {
    const response = await fetch(url);
    return response.ok ? await response.json() : [];
  } catch {
    return [];
  }
}

/**
 * Picks a breed we have Swedish trivia for, then fetches a photo of that breed.
 * The next cat is prepared in the background so the reward appears without a wait.
 * next() always resolves: with a photo and breed trivia, or with a generic fallback.
 */
export function createCatService({
  breeds, fetchJson = defaultFetchJson, loadImage = defaultLoadImage, rng = Math.random, timeoutMs = 3000,
}) {
  let lastId = null;
  let pending = null;

  const pick = (list) => list[Math.floor(rng() * list.length)];

  async function fetchPhoto(breedId) {
    try {
      const result = await fetchJson(`${API}${breedId}`, timeoutMs);
      const url = result?.[0]?.url;
      return url ? await loadImage(url) : null;
    } catch {
      return null;
    }
  }

  function prepare() {
    if (breeds.length === 0) return null;
    const candidates = breeds.length > 1 ? breeds.filter((b) => b.id !== lastId) : breeds;
    const breed = pick(candidates);
    lastId = breed.id;
    return { breed, photo: fetchPhoto(breed.id) };
  }

  const prefetch = () => { pending ??= prepare(); };

  async function next() {
    const item = pending ?? prepare();
    pending = null;
    let url = null;
    if (item) {
      let timer;
      const timeout = new Promise((resolve) => { timer = setTimeout(() => resolve(null), timeoutMs); });
      url = await Promise.race([item.photo, timeout]);
      clearTimeout(timer);
    }
    prefetch();
    if (item && url) {
      return {
        kind: 'photo', url, id: item.breed.id, name: item.breed.name, trivia: item.breed.trivia,
      };
    }
    return { kind: 'fallback', trivia: pick(GENERIC_FACTS) };
  }

  return { next, prefetch };
}
