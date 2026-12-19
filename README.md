# Klockspelet

Ett webbspel för att lära sig klockan på svenska (årskurs 1–3). Spelaren tittar på en analog klocka och skriver de två digitala tiderna den visar (03:15 och 15:15), eller ställer visarna på en given tid.

A Swedish-language web game for learning to tell the time (ages 7–9). Players read an analogue clock and write the two digital times it shows during a day (e.g. 04:00 and 16:00), or set the hands to a given time.

Välj **I-version** med enhörning och katter eller **N-version** med drake och Minecraft-fakta i toppmenyn. Versionerna delar poäng och framsteg.

## Spela / Play

Kör lokalt (ES-moduler kräver en webbserver, `file://` fungerar inte):

```sh
npm start        # http://localhost:8080
npm test         # enhetstester (Node 20+)
```

Ingen byggnad behövs: ren HTML, CSS och JavaScript.

## Hur det fungerar

- **Nivåer:** Välj en av 8 fasta nivåer, från hela timmar till alla minuter och romerska siffror, eller välj automatisk nivå. Automatiskt ger 5 rätt i rad på första försöket högre nivå och 3 fel i rad lägre. Att välja en annan nivå startar en ny uppgift utan att nollställa poäng, serie eller räknare. Valet sparas och gäller båda versionerna.
- **Svar:** Digital tid både "före lunch" (00:00–11:59, t.ex. 04:00) och "efter lunch" (12:00–23:59, t.ex. 16:00), eftersom en analog klocka visar båda. Varje ruta har en egen **Spara**-knapp (Enter fungerar också): ingenting rättas förrän man trycker på den, så ett felklick någon annanstans räknas aldrig som ett svar.
- **Liggande surfplatta:** I liggande läge (t.ex. iPad) står klockan till vänster och svarsrutorna till höger, så att båda syns samtidigt utan att scrolla. Klockan är "klistrad" och anpassas efter den synliga höjden, också när tangentbordet är uppe. Stående läge är som förut.
- **Fel svar:** Ett tips och ett nytt försök per ruta, sedan visas rätt svar.
- **Räknare:** Klarade uppgifter i båda övningarna räknas, även när svaret behövde ett andra försök. Räknaren visar både denna omgång och totalt. Omgången sparas i den aktuella webbläsarfliken även vid omladdning och kan nollställas utan att påverka totalen eller andra framsteg. Totalen använder spelets tidigare sparade antal rätt svar.
- **Klockans tavla:** Bredvid varje 12-timmarssiffra står motsvarande 24-timmarssiffra (13–24) för att göra det lättare att översätta mellan förmiddag och eftermiddag. Knappen "Visa minuter" visar minutsiffrorna 1–59 runt klockan (dolda från start, och dolda igen för varje ny uppgift).
- **Pekskärm:** Det går att scrolla genom att dra på urtavlan. I övningen "Ställ klockan" drar man i visarna för att ändra tiden; deras träffytor är större än de synliga visarna och scrollning spärras tills man lyfter fingret.
- **Ställ klockan:** Timvisaren kan placeras mellan siffrorna och godkänns inom 15 minuter från rätt läge. Minutvisaren måste stå exakt rätt. Med "Koppla ihop visarna" följer visarna varandra; när kopplingen slås på anpassas timvisaren till minutvisaren. Valet sparas i webbläsaren.
- **Ställ fritt:** Flytta de sammankopplade visarna fritt och se tiden före och efter lunch samt med svenska ord. Läget har inga uppgifter och påverkar inte poäng eller räknare.
- **Animera:** Knappen bredvid klockan spelar upp hur klockan gick fram till tiden, som en vanlig klocka i snabbspolning: visarna startar på hel timme (minutvisaren på 12), minutvisaren går med jämn fart till rätt minut och timvisaren följer med i takt och stannar mellan två siffror (t.ex. nästan vid 3 klockan 2:45).
- **Ljud:** Ett "pling" för varje rätt ruta och en liten fanfar när hela uppgiften är rätt. Ljuden skapas i webbläsaren (Web Audio) och kan stängas av med högtalarknappen.
- **Nyheter:** Knappen 📋 i toppmenyn visar spelets uppdateringar med datum och tid i svensk tid.
- **Versioner:** Byt när som helst mellan I-versionens enhörning och kattfakta och N-versionens drake och Minecraft-fakta. Uppgift, serie, poäng, stjärnor, nivå, badges och räknare är gemensamma. Katt- och Minecraft-faktabadges visas i respektive version. Vald version sparas i webbläsaren.
- **Belöningar:** Enhörningen och regnbågen eller draken fylls på för varje uppgift som klaras på första försöket i rad. De gnistrar bort när serien bryts; ett rätt svar på andra försöket behåller serien utan att öka den. Rätt svar ger fakta, poäng, stjärnor och badges. Framsteg sparas i webbläsaren (localStorage).

## Kodöversikt

| Fil | Innehåll |
|---|---|
| `js/timeWords.js` | Svenska tidsuttryck och svarskontroll |
| `js/clock.js`, `js/clockMath.js`, `js/minutesToggle.js` | SVG-klocka, dragbara visare och minutknappen |
| `js/difficulty.js`, `js/hints.js` | Nivåer, adaptiv svårighet, tips |
| `js/readMode.js`, `js/reverseMode.js`, `js/playMode.js` | Övningarna och Ställ fritt |
| `js/unicorn.js`, `js/dragon.js`, `js/mascot.js` | Versionernas figurer och serier |
| `js/cats.js`, `js/minecraft.js`, `js/dialogs.js`, `js/rewards.js`, `js/sounds.js` | Fakta, belöningar och ljud |
| `data/cats.json` | Kattraser med svensk fakta |

## Utseende

Pastellfärger, regnbågsklocka med färgglada siffror, godisknappar, konfetti när man svarar rätt och en enhörning under en regnbåge. Typsnittet [Fredoka](https://github.com/hafontia/Fredoka-One) ligger med i `css/fonts/` (SIL Open Font License, se `css/fonts/OFL.txt`), så inget hämtas från Google vid körning.

## Katter och integritet

I I-versionen hämtas kattbilder från [TheCatAPI](https://thecatapi.com) (`api.thecatapi.com`, `cdn2.thecatapi.com`), så de servrarna ser spelarens IP-adress. Utan nätverk visas en tecknad katt. N-versionens Minecraft-fakta finns lokalt och kräver ingen extern tjänst. Spelets framsteg lämnar aldrig webbläsaren.

## Licens / License

Projektets eget material är tillgängligt under [CC0 1.0 Universal](LICENSE). Det medföljande typsnittet Fredoka omfattas separat av [SIL Open Font License 1.1](css/fonts/OFL.txt). Bilder från TheCatAPI och varumärket Minecraft omfattas inte av projektets CC0-licens.

The project's own material is available under [CC0 1.0 Universal](LICENSE). The bundled Fredoka font is separately licensed under the [SIL Open Font License 1.1](css/fonts/OFL.txt). Images from TheCatAPI and the Minecraft trademark are not covered by the project's CC0 dedication.

## Publicering

GitHub Actions kör testerna och publicerar sajten på GitHub Pages vid push till `main` (se `.github/workflows/pages.yml`). `scripts/build-site.sh <version>` bygger `_site/` och lägger `?v=<version>` på alla filreferenser, så att webbläsarens cache (cirka 10 minuter på GitHub Pages) aldrig blandar nya och gamla filer efter en publicering.

Lägg till nya uppdateringar på svenska överst i `js/updates.js` och ange datum och tid för pushen som ISO 8601 med tidszon, till exempel `2026-12-19T18:41:00+01:00`. Tiderna visas i svensk tid.
