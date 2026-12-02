# Social post generator – <klantnaam>

Huisstijl van deze klant voor de social post generator. De generator zelf (motor, afbeeldingstypen) staat in
[socialpostgenerator](https://github.com/HenochWarempel/socialpostgenerator); deze repo bevat alleen wat bij de klant hoort.

## Inhoud
- `brand.json` – naam, kleuren, lettertype, logo, vormen, contactgegevens, beschikbare formaten en afbeeldingstypen met vaste teksten/voorwaarden per taal.
- `assets/` – logo en vormen (`blob.svg`, `wave.svg`, `union.svg`). Vormen kunnen worden herkleurd via `shapes.<naam>.recolor` in `brand.json`.
- `fonts/` – lettertypebestanden (woff2), zie `fonts.body` en optioneel `fonts.heading` in `brand.json`.
- Hoog of vierkant logo? Zet `logoBox` in `brand.json` (zie `CLAUDE.md` in de kernrepo).

## Aanpassen
Bewerk bestanden rechtstreeks in GitHub (potlood-icoon, of "Add file > Upload files" voor logo's en lettertypen) en commit naar `main`.
Daarna bouwt GitHub Actions de site automatisch opnieuw (tabblad Actions); na ongeveer een minuut staat de wijziging live.
Foutmeldingen over de config staan in het logboek van die run.

## Eenmalig instellen
Settings > Pages > Source: **GitHub Actions**.

## Beheerpagina
De huisstijl kun je ook met een formulier en live voorbeeld aanpassen op `<adres van de site>/beheer.html`:
kleuren, palet, lettertypen, logo, contactgegevens, afbeeldingstypen en vaste teksten. Opslaan kan als ZIP (zelf uploaden) of
rechtstreeks in GitHub met een persoonlijk toegangstoken (recht: Contents, schrijven).
