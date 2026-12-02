# Social post generator

Webapp waarmee kleine ondernemingen snel social-afbeeldingen (PNG/PDF) maken in hun eigen huisstijl.
Het geraamte is voor elke klant gelijk; huisstijl, voorwaarden en elementen verschillen per klant, en elke klant heeft meerdere soorten afbeeldingen (aanbieding, quote, evenement, productpost, carrousel, ...).

Status: dit is de kern. Elke klant heeft een eigen repo met alleen huisstijl (`brand.json`, logo, lettertypen); zie `client-template/` en `CLAUDE.md`. Hier draait alleen de neutrale `demo`-klant; afbeeldingstypen staan in `public/types/<type>/` (nu `vacature` en `aanbieding`, kies met `?type=<id>`); zie `CLAUDE.md` (kennis, ontwerpregels) en de roadmap daarin.

Een nieuwe klant aanmaken: kopieer `client-template/` naar een nieuwe repo en pas `brand.json` en `assets/` aan (zie de README daarin).
Publiceren: elke push naar `main` gaat via GitHub Pages live (map `public/`, `.github/workflows/pages.yml`). Eenmalig: Settings > Pages > Source: GitHub Actions.
