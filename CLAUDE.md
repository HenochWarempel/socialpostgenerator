# CLAUDE.md – kennis en uitgangspunten

## Doel
Social-afbeeldingengenerator voor diverse kleine ondernemingen (klanten van Warempel). Per klant een eigen huisstijl, voorwaarden en elementen; per klant meerdere afbeeldingstypen (aanbieding, quote, evenementaankondiging, productpost, carrousel, ...). Eindgebruikers zijn niet-technisch: invullen/plakken, controleren, downloaden.

## Uitgangspunten (overgenomen uit het vacature-project)
- Pure statische webapp (`public/`), geen backend nodig; `server.js` is alleen een lokale dev-server. Alles werkt lokaal in de browser; privacy: tekst verlaat de browser alleen bij de optionele AI-stap.
- Export via `html-to-image` (PNG) en `jsPDF` (PDF); de poster is één DOM-element met vaste pixelmaat en wordt geschaald voor weergave.
- Publicatie: GitHub Pages via Actions bij push naar `main`.
- Gratis tekstherkenning zonder AI (`parser.js`: kopjes en gegevens in PL/NL/EN); AI is optioneel (`ai.js`, eigen OpenAI-key van de gebruiker, model gpt-4o-mini, terugval op de parser bij fout, privacywaarschuwing tonen). Contactgegevens komen nooit uit de tekst maar uit de klantconfig.
- App-interface en postertekst hebben aparte talen (`i18n.js`); posterlabels per taal staan in `PRESETS`.

## Ontwerp- en layoutlessen (belangrijk, hard geleerd)
- Leesbaarheid op een telefoon is leidend: minimale lettergrootte ~22 px (1:1), 24 px (4:5), 20 px (liggend) in lijstitems. Maximaal 4 punten per blok (5 bij portret, 3 bij liggend).
- `solve()` in `app.js` laat automatisch de langste/minst belangrijke punten wegvallen (nooit onder 2 per blok), probeert meerdere layoutvarianten (`lay-a`, `lay-c`) en kiest degene die de meeste punten toont. Laatste redmiddel: `clamp` (max 2 regels per punt). Dit mechanisme is herbruikbaar voor elk type met lijsten.
- Alle maten op de poster lopen via `calc(Npx*var(--s))` zodat een formaat/variant alleen `--s`, `--b`, `--k` hoeft te wijzigen.
- Titel: nooit midden in een woord afbreken; liever verkleinen (`titleSize`, `--tk`). Nederlandse samenstellingen logisch afbreken met zachte koppeltekens (`hyphen.js`: Magazijn-medewerker); Pools laat de browser afbreken (`:lang(pl)`).
- Header: kerngegevens als witte pillen rechtsonder in de blauwe header, buiten de witte uitsnede met logo; de header groeit mee (`--hh`) als de pillen meer ruimte nodig hebben.
- Formaten: 1:1 1080x1080, 4:5 1080x1350, liggend 1200x628 (andere layout: grid met paneel links, vlak rechts). Voeg per type formaten toe zoals story 1080x1920.
- Voor layoutwijzigingen: altijd testen met extreem lange en extreem korte inhoud.
- Lettertypes lokaal per klant in `public/clients/<klant>/fonts` (geen externe requests, anders mist export het font).

## Bekende valkuilen
- Bestandskiezer: een eigen klik-handler op de dropzone blokkeerde de `<input type=file>`; knop niet laten afhandelen door de dropzone-click.
- `.p-facts`/`.p-fact` hebben eerdere CSS-regels die later in `poster.css` bewust worden overschreven; bij refactor de laatste waarde als waarheid nemen.
- Flex-items in `.L-left/.L-right` mogen niet krimpen (`flex-shrink:0`), anders wordt overloop niet gemeten.
- localStorage-sleutels beginnen met de klant-`id` (zie Klantconfig).
- AI-stap is alleen met nagebootst antwoord getest, nog niet met een echte key.

## Klantconfig (gedaan, stap 1)
- Alles klantspecifiek staat in `public/clients/<klant>/`: `brand.json`, `assets/` (logo, vormen), `fonts/`. Klant kiezen met `?klant=<naam>` (zonder parameter: `DEFAULT_CLIENT` in `brand.js`).
- `brand.json`: `id` (ook localStorage-prefix: `<id>-poster-v1`, `-lang`, `-ai`), `name`, `colors` (`primary`, `tint`, `text`), `fonts.body` (patroon + gewichten + subsets), `logo`, `shapes` (blob/wave/union met afmetingen), `contact`, `formats`, `exampleUrl`, `types.<type>.presets` (vaste teksten per posterTaal).
- `brand.js` laadt de config, injecteert `@font-face`, zet de app-kleuren en levert `BRAND.posterVars` (`--primary --tint --ink --font --check-w --check-a`); `app.js` zet die inline op `#poster` (inline, anders neemt de export ze niet mee).
- CSS-variabelen op de poster heten `--primary`, `--tint`, `--ink`, `--font` (niet meer `--blue`).
- In i18n-teksten staat `{klant}` voor de klantnaam (vervangen in `t()`).
- Beperkingen: de vormbestanden (`wave.svg`, `union.svg`, `blob.svg`) bevatten hun eigen kleuren: per klant eigen bestanden aanleveren. Lichte tinten in `app.css` (bijv. `#e4f2f7`) zijn nog Jenson-blauw. Layout/velden zijn nog vacature-specifiek (stap 2).
- Regressietest: poster van `main` en van deze versie als PNG vergelijken in alle drie formaten (moet byte-identiek zijn).

## Bestandsoverzicht (huidige staat)
- `public/index.html`, `app.css`: de app-UI.
- `public/app.js`: state, formulier, renderen van de poster, solve/fit, checks, export.
- `public/poster.css`: posterlayout (vacature); kleuren/font via variabelen uit de klantconfig.
- `public/brand.js`: laadt klantconfig en thema. `public/clients/<klant>/`: alles klantspecifiek.
- `public/parser.js`, `ai.js`, `hyphen.js`, `i18n.js`: herkenning, AI, woordafbreking, teksten.
- `public/vendor/`: libs.

## Roadmap (nog te doen)
1. ~~Klantconfig~~ (gedaan, zie boven). Nog open: voorwaarden/vaste teksten per type buiten `presets`, `brand.md` per klant, beschikbare types per klant.
2. **Afbeeldingstypen als sjablonen:** elk type (aanbieding, quote, evenement, product, carrousel) heeft een veldenlijst, een render-functie en layout-CSS; app-formulier wordt uit de veldenlijst gegenereerd in plaats van vaste vacaturevelden. Vacature blijft als type voor Jenson.
3. **Carrousel:** meerdere slides per afbeelding, export als reeks PNG's (zip) of meerdere PDF-pagina's.
4. ~~Jenson als eerste klant migreren~~ (gedaan met stap 1); daarna eerste nieuwe klant.
5. Optioneel: eenvoudige beheerpagina voor klanten, per klant afgeschermde link.
