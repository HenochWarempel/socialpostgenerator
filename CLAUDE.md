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

## Klantconfig en hosting (stap 1 + klantrepo's)
- **Modelleer: één kern, één repo per klant.** Deze repo (kern) bevat motor, typen en een neutrale `demo`-klant (`public/clients/demo`). Elke klant heeft een eigen repo (bijv. `socialpost-jenson`) met alleen `brand.json`, `assets/`, `fonts/` en een workflow; die bouwt kern + klantmap en publiceert via GitHub Pages. Jenson staat dus NIET meer in deze repo.
- Nieuwe klant: `client-template/` kopiëren naar een nieuwe repo, `brand.json` + logo/vormen/lettertypen aanpassen, Settings > Pages > Source: GitHub Actions. De workflow draait `tools/build-client.sh` uit de kern; `tools/check-brand.js` controleert de config en geeft duidelijke fouten in het Actions-logboek.
- De build zet de klantmap in `clients/<id>/` en schrijft `clients/index.json` (`{"default":"<id>"}`); `core/brand.js` leest dat als er geen `?klant=` is. Lokaal/demo: `?klant=demo`.
- Kernversie per klant: `CORE_REF` in de klantworkflow (standaard `main`; zet op een tag voor een vaste versie). De workflow draait ook elke maandag zodat kernverbeteringen doorkomen.
- `brand.json`: `id` (ook localStorage-prefix: `<id>-poster-v1`, `-lang`, `-ai`), `name`, `colors` (`primary`, `tint`, `text`), `fonts.body` (patroon + gewichten + subsets), `logo`, `shapes` (blob/wave/union met afmetingen; optioneel `recolor`: `{"#B0DAE7":"tint"}` herkleurt de SVG naar de huisstijl), `contact`, `formats`, `exampleUrl`, `types.<type>.presets` (vaste teksten per posterTaal).
- **Lettertypes:** `fonts.body` (verplicht) en `fonts.heading` (optioneel: titels, prijzen, oproepen, datum, quote; de typen vacature gebruikt het nog niet). Per font: `family`, `dir`, `file` (patroon met `{subset}`/`{weight}`), `weights`, `subsets`. `weightRange: "100 900"` laat één bestand voor alle gewichten gelden (nodig bij een lettertype met alleen regular, anders maakt de browser nep-vet). `fonts.accent` (optioneel, zelfde opbouw, bijv. een scriptletter) wordt alleen voor prijzen (`.s-now`) en de oproep in de voet (`.s-cta-t`) gebruikt, dus voor heel korte teksten; `scale` geldt dan voor deze onderdelen. Heading-opties: `scale` (grootte, bijv. 1.25 voor een scriptletter), `lineHeight`, `padBottom` (ruimte onder de titel tegen afknippen van uithalen). Woff2-bestanden: `@fontsource/<naam>` via npm, of OTF/TTF omzetten met fontTools. Controleer de licentie van een lettertype voordat het in een openbare repo komt.
- **Logo:** standaard 227 px breed in de uitsnede linksboven (breed logo). Een hoog of vierkant logo: `logoBox` `{left, top, width, height, align}` in poster-px bij 1:1 (`object-fit: contain`); het logo mag licht buiten de witte uitsnede steken als het een witte rand heeft.
- **Contact:** `contact` kent `phone`, `email`, `web`, `address` (adres krijgt een locatie-pil in de voet van de nieuwe typen). Lege waarden worden weggelaten.
- **Talen:** standaard alleen Nederlands. Pools was bedoeld voor Jenson en doen we niet voor andere klanten (demo en template hebben alleen `nl`-presets). Heeft een klant voor een type meer dan één taal in `presets` (`nl`, `pl`), dan verschijnen de taalknop in de kop en de taalkeuze van de posterteksten; bij één taal zijn ze verborgen. De Pools teksten in `core/i18n.js` en `types/*/strings.js` blijven bestaan voor Jenson.
- `brand.js` laadt de config, injecteert `@font-face`, zet de app-kleuren en levert `BRAND.posterVars` (`--primary --tint --ink --font --check-w --check-a`) en `BRAND.shapeUrl(naam)`; `app.js` zet de variabelen inline op `#poster` (inline, anders neemt de export ze niet mee).
- CSS-variabelen op de poster heten `--primary`, `--tint`, `--ink`, `--font` (niet `--blue`). In i18n-teksten staat `{klant}` voor de klantnaam.
- Beperkingen: het logo is een los bestand per klant; `blob.svg` heeft een vaste grijze (`#D9D9D9`) en witte vulling. Lichte tinten in `core/app.css` (bijv. `#e4f2f7`) zijn nog Jenson-blauw.
- Regressietest: bouw de klant met `tools/build-client.sh <klantmap> <uit>`, serveer `<uit>` en vergelijk de poster als PNG in alle formaten met de vorige versie (moet byte-identiek zijn).

## Afbeeldingstypen (gedaan, stap 2)
- Een type = map `public/types/<id>/` met `type.js` (definitie, `Types.register`), `strings.js` (NL/PL-teksten, overschrijven de algemene teksten), `*.css` (layout) en eventueel scripts (`deps`). Het type moet ook als sleutel in `brand.json -> types` van de klantrepo staan, anders heeft de klant het niet (en daar staan de vaste teksten/voorwaarden per taal: `presets`).
- Type kiezen: `?type=<id>` (zonder: eerste type in `brand.json`); keuzelijst in de kop als een klant meer dan één type heeft. Wisselen herlaadt de pagina.
- `core/types.js` (register + laden), `core/app.js` (generiek: formulier bouwen uit `type.form`, `solve()` voor automatisch inkorten, controle, export). `type.js` levert o.a. `form`, `labelFields`, `formats/sizes`, `listKeys/minLi/liSelector/variants`, `empty/sample`, `renderPass(A,...)`, `checks(A, info)`, `file(state)`; zie de commentaarkop in `core/types.js`.
- Het formulier wordt gebouwd uit `form` (fieldsets met `items`: `{k,label,ph,kind:'textarea'|'photo',grid:[...]}`); teksten via i18n-sleutels uit `strings.js`. Vaste posterteksten (`labels`) en losse teksten zoals `cta`/`terms` komen uit `presets` en wisselen mee met de posterTaal (`setPosterLang`).
- `A` (app-API voor `type.js`): `$ $$ esc lines svg t BRAND poster presets state qrSvg fitLoop`. `fitLoop(el, over, afterSet)` zoekt de schaal `--f`.
- Typen: **vacature** (eigen css; importer: tekst/bestand/AI -> velden, alleen dit type heeft `importer`, de importkaart is anders verborgen), **aanbieding**, **evenement**, **product**, **quote** en de kaart-typen **mededeling**, **openingstijden**, **fotopost**. Formaten: vacature 1:1/4:5/liggend, de andere vier 1:1/4:5/story 9:16.
- **Gedeelde onderdelen** (alles behalve vacature): `core/poster-base.css` (poster-basis, formaten, logo-uitsnede, kop `.s-top`, `.s-body`/`.s-hero`, lijst met vinkjes `.s-list`, pil `.s-pill`, prijs en cirkel `.s-price/.s-deal`, voet `.s-foot`) en `core/kit.js` (`A.kit`: `setup, top, list, pill, deal, foot, fitBanner, commonChecks, hy, titleSize, logo`). Een type zet in `css`: `['../../core/poster-base.css', 'eigen.css']`. Quote heeft een eigen layout (`.q-*`) maar gebruikt de basis en `A.kit.logo()`. Vacature gebruikt dit bewust niet (zou de pixel-identieke poster riskeren).
- Typen aanbieding/evenement/product delen dezelfde bouwsteen-volgorde: kop, hero (foto of vlak met prijs/datum/cirkel), lijst, pil(len), voet. `listKeys:['points']`, `limits` per formaat, `liSelector:'.s-list li'` zodat de motor (`solve`) punten laat wegvallen.
- **Kaart-opmaak** (typen `mededeling`, `openingstijden`, `fotopost`): `core/poster-card.css` bovenop `poster-base.css`. Gekleurd vlak (`--bg`, per post gekozen), witte kaart met tekst, logo vrij in een hoek (`.c-logo`, `logoPos` rechts/links/geen; geen uitsnede/blob), optioneel foto onderaan (`.c-photo`). Bedoeld voor klanten wier bestaande posts zo zijn opgezet (Crème Passionnelle). `A.kit.cardSetup/logoImg/cardOver`; de kaart mag niet tot in logo of foto reiken (`cardOver` voor `fitLoop`).
- **Palet:** `brand.json -> palette: [{name, color}]` (zonder palet: de hoofdkleur). Het formulier toont per kaart-post een kleurkeuze. Algemeen formulierveld `kind:'choice'` (knoppen; `options:'palette'` of `[{v, label}]` met i18n-sleutels), waarde in `state[k]`; `PosterKit.look({align, divider})` geeft het standaardblok "Uiterlijk" (kleur, lettertype sans/serif, logo, optioneel uitlijning en scheidslijn). Lettertype "Serif" = `fonts.heading` van de klant.
- **Layout per klant:** `brand.json -> types.<type>.layout: "kaart"` zet aanbieding, product en evenement in de kaart-opmaak (zonder: `banner`, de oorspronkelijke opmaak met kleurband, logo-uitsnede en pillen). `A.layout` is dat per klant gekozen layout; `type.form` mag een functie `(A) => [...]` zijn (kaart voegt het blok Uiterlijk toe), `renderPass` kiest `renderCard` of de banner. Artikel-kaart: `A.kit.article({kicker,title,subtitle,photo,figure,list,meta,terms})`, `K.price`, `K.stamp`, `K.meta`, `K.contactBlock`, `K.fitArticle` (hoge formaten mogen tot 1,7x meegroeien; foto's blijven op vaste hoogte). Contact staat op het vlak onderaan, tegenover het logo, in een kleur die op het vlak leesbaar is (`onColor`).
- **Logo in de kaart-opmaak** staat direct op het gekleurde vlak: gebruik een logo met witte rand (sticker) of een logo dat op elk palet-kleur leesbaar is. `max-width` is begrensd zodat een breed logo niet te groot wordt (let op: `.poster img{max-width:none}` in de basis wint van `.c-logo` zonder `.poster`-voorvoegsel).
- **Tekst verplaatsen:** knop "Tekst verplaatsen" boven het voorbeeld. Elementen met `data-move="<naam>"` zijn sleepbaar; posities staan per formaat in `state.offsets["<formaat>|<naam>"]` en worden als CSS `translate` gezet (botst niet met eigen `transform`, en exporteert mee). Nieuwe blokken sleepbaar maken: `data-move` toevoegen aan het element. In de verplaatsmodus krijgen ze een omlijning (alleen in de pagina; de export zet de modus even uit).
- **Export:** `makePng` gebruikt de achtergrondkleur van de poster zelf (`getComputedStyle(poster).backgroundColor`), niet wit; anders verdwijnt het kleurvlak.
- Regressietest exporteren, niet screenshotten: `makePng()` per situatie vóór/na vergelijken (pixel-exact). Element-screenshots verschillen een pixel zodra de pagina iets verschuift.
- **Carrousel:** de staat is een deck met 1 tot 10 slides (`deck.slides`, `deck.active`); `state` is de actieve slide (`setState`). Opslag: één slide zoals vroeger (oude gegevens blijven werken), meer als `{slides, active}`. Slidebalk boven het voorbeeld (toevoegen = kopie van de actieve slide, verplaatsen, verwijderen); het formaat geldt voor alle slides, stijl en tekst per slide. Export: `Alle slides (ZIP)` (eigen minimale zip-schrijver `core/zip.js`, geen library) en `Alle slides (PDF)` (één pdf, een pagina per slide).
- Openingstijden-invoer: één regel per dag (`dag: tijd`), `*` vooraan = vet, lege regel = witruimte.
- CSS van het type wordt vóór `core/app.css` ingevoegd: de volgorde in de cascade moet gelijk blijven (`.card h2` in `app.css` wint bewust van `.p-sec h2`; verandert de koppen als je dit omdraait).
- Nieuw type toevoegen: map maken, `type.js`/`strings.js`/css schrijven, `types.<id>.presets` in `brand.json` van de klant. Testen met extreem lange en korte inhoud in alle formaten.
- Regressietest vacature: poster van de vorige `main` en van deze versie vergelijken als PNG in alle formaten (moet byte-identiek zijn).

## Bestandsoverzicht (huidige staat)
- `public/index.html`: app-UI (leeg geraamte; formulier, formaatknoppen en typekeuze worden door `core/app.js` gevuld).
- `public/core/`: `app.js` (motor), `types.js`, `brand.js` (klantconfig + thema), `i18n.js` (algemene teksten), `hyphen.js`, `app.css`.
- `public/types/<type>/`: alles per afbeeldingstype (zie boven). `vacature` heeft ook `parser.js`, `ai.js`.
- `public/clients/demo/`: neutrale voorbeeldklant. Echte klanten staan in eigen repo's (zie boven). `tools/`: bouw- en controlescripts. `client-template/`: startpunt voor een nieuwe klantrepo.
- `public/vendor/`: libs.

## Roadmap (nog te doen)
1. ~~Klantconfig~~ (gedaan, zie boven). Nog open: voorwaarden/vaste teksten per type buiten `presets`, `brand.md` per klant, beschikbare types per klant.
2. ~~Afbeeldingstypen als sjablonen~~ (gedaan: vacature, aanbieding, evenement, product, quote). Mogelijk later: ander type per klantwens; tekstblokken kunnen verslepen in het voorbeeld.
3. **Carrousel:** meerdere slides per afbeelding, export als reeks PNG's (zip) of meerdere PDF-pagina's.
4. ~~Jenson als eerste klant migreren~~ (gedaan met stap 1); daarna eerste nieuwe klant.
5. Optioneel: eenvoudige beheerpagina voor klanten, per klant afgeschermde link.
