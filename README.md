# Klockspelet

Ett webbspel för att lära sig klockan på svenska (årskurs 1–3). Spelaren tittar på en analog klocka och skriver tiden med ord ("kvart över tre") och digitalt (03:15 och 15:15), eller ställer visarna på en given tid.

A Swedish-language web game for learning to tell the time (ages 7–9). Players read an analogue clock and write the time in words and in 12h/24h digital form, or set the hands to a given time.

## Spela / Play

Kör lokalt (ES-moduler kräver en webbserver, `file://` fungerar inte):

```sh
npm start        # http://localhost:8080
npm test         # enhetstester (Node 20+)
```

Ingen byggnad behövs: ren HTML, CSS och JavaScript.

## Hur det fungerar

- **Nivåer:** 8 nivåer, från hela timmar till alla minuter och romerska siffror. 5 rätt i rad första försöket ger högre nivå, 3 fel i rad ger lägre.
- **Svar:** Ord, 12-timmars och 24-timmars digital tid. För att 24-timmarssvaret ska gå att avgöra visas om klockan är på natten, förmiddagen, eftermiddagen eller kvällen.
- **Fel svar:** Ett tips och ett nytt försök, sedan visas rätt svar.
- **Belöningar:** Enhörningen får en del för varje rätt i rad och gnistrar bort när serien bryts. Rätt svar ger en katt med fakta, samt poäng, stjärnor och badges. Framsteg sparas i webbläsaren (localStorage).

## Kodöversikt

| Fil | Innehåll |
|---|---|
| `js/timeWords.js` | Svenska tidsuttryck och svarskontroll |
| `js/clock.js`, `js/clockMath.js` | SVG-klocka och dragbara visare |
| `js/difficulty.js`, `js/hints.js` | Nivåer, adaptiv svårighet, tips |
| `js/readMode.js`, `js/reverseMode.js` | De två övningstyperna |
| `js/unicorn.js`, `js/cats.js`, `js/dialogs.js`, `js/rewards.js` | Belöningar |
| `data/cats.json` | Kattraser med svensk fakta |

## Katter och integritet

Kattbilderna hämtas från [TheCatAPI](https://thecatapi.com) (`api.thecatapi.com`, `cdn2.thecatapi.com`), så de servrarna ser spelarens IP-adress. Inga personuppgifter skickas. Utan nätverk visas en tecknad katt. Spelets framsteg lämnar aldrig webbläsaren.

## Publicering

GitHub Actions kör testerna och publicerar sajten på GitHub Pages vid push till `main` (se `.github/workflows/pages.yml`).
