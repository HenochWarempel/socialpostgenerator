# Social post generator

Webapp waarmee kleine ondernemingen snel social-afbeeldingen (PNG/PDF) maken in hun eigen huisstijl.
Het geraamte is voor elke klant gelijk; huisstijl, voorwaarden en elementen verschillen per klant, en elke klant heeft meerdere soorten afbeeldingen (aanbieding, quote, evenement, productpost, carrousel, ...).

Status: klantspecifieke zaken staan in `public/clients/<klant>/` (kies met `?klant=<naam>`, nu alleen `jenson`); afbeeldingstypen staan in `public/types/<type>/` (nu `vacature` en `aanbieding`, kies met `?type=<id>`); zie `CLAUDE.md` (kennis, ontwerpregels) en de roadmap daarin.

Lokaal draaien: `node server.js` en open http://localhost:5173 (of `start.bat` op Windows).
Publiceren: elke push naar `main` gaat via GitHub Pages live (map `public/`, `.github/workflows/pages.yml`). Eenmalig: Settings > Pages > Source: GitHub Actions.
