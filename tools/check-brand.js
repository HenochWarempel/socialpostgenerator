// Controleert een klantmap (brand.json + bestanden) en geeft duidelijke meldingen. Gebruik: node tools/check-brand.js <klantmap> <public-map>
const fs = require('fs'), path = require('path');
const [dir, pub] = process.argv.slice(2);
const errs = [];
const err = (m) => errs.push(m);
let b;
try { b = JSON.parse(fs.readFileSync(path.join(dir, 'brand.json'), 'utf8')); } catch (e) { console.error('brand.json ontbreekt of is geen geldige JSON: ' + e.message); process.exit(1); }
const has = (p) => fs.existsSync(path.join(dir, p));
if (!/^[a-z0-9_-]+$/.test(b.id || '')) err('"id" moet bestaan en alleen kleine letters, cijfers, - of _ bevatten.');
if (!b.name) err('"name" ontbreekt.');
for (const k of ['primary', 'tint', 'text']) if (!/^#[0-9a-f]{6}$/i.test((b.colors || {})[k] || '')) err(`"colors.${k}" moet een kleur zijn zoals #0089B2.`);
if (!(b.fonts || {}).body) err('"fonts.body" ontbreekt.');
for (const [role, f] of Object.entries(b.fonts || {})) {
  if (!f || !f.family || !f.file || !Array.isArray(f.weights) || !Array.isArray(f.subsets)) { err(`"fonts.${role}" mist family, file, weights of subsets.`); continue; }
  for (const w of f.weightRange ? [f.weights[0]] : f.weights) for (const s of f.subsets) {
    const p = path.join(f.dir || '', f.file.replace('{subset}', s).replace('{weight}', w));
    if (!has(p)) err(`Lettertypebestand ontbreekt (fonts.${role}): ${p}`);
  }
}
if (b.logoBox) for (const k of ['left', 'top', 'width', 'height']) if (typeof b.logoBox[k] !== 'number') err(`"logoBox.${k}" moet een getal zijn.`);
if (!b.logo || !has(b.logo)) err(`Logo ontbreekt: ${b.logo}`);
for (const n of ['blob', 'wave', 'union']) { const s = (b.shapes || {})[n]; if (!s || !has(s.src)) err(`Vorm ontbreekt: shapes.${n}`); }
for (const [i, p] of (b.palette || []).entries()) if (!p || !p.name || !/^#[0-9a-f]{6}$/i.test(p.color || '')) err(`"palette[${i}]" moet { "name": "...", "color": "#RRGGBB" } zijn.`);
if (!Array.isArray(b.formats) || !b.formats.length) err('"formats" ontbreekt.');
const types = fs.readdirSync(path.join(pub, 'types'));
if (!b.types || !Object.keys(b.types).length) err('"types" ontbreekt: geef minstens één afbeeldingstype.');
for (const [t, v] of Object.entries(b.types || {})) {
  if (!types.includes(t)) err(`Onbekend afbeeldingstype "${t}" (bekend: ${types.join(', ')}).`);
  if (!v.presets || !v.presets.nl) err(`types.${t}.presets.nl ontbreekt.`);
}
if (errs.length) { console.error('Klantconfig niet in orde:\n - ' + errs.join('\n - ')); process.exit(1); }
console.log(`Klantconfig "${b.id}" in orde.`);
