/* Laadt de klantconfig (clients/<klant>/brand.json) en maakt het thema.
   Klant kiezen: ?klant=<naam>; zonder parameter de klant uit clients/index.json ({"default":"<naam>"}),
   anders 'demo'. In een klant-deployment (zie client-template/) schrijft de build dat bestand.
   Alles wat klantspecifiek is staat in brand.json + de map van de klant; deze loader is algemeen. */
(function () {
  const RANGES = {
    latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212',
    'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20AB,U+20AD-20C0,U+2C60-2C7F,U+A720-A7FF',
  };

  function fail(msg) {
    document.addEventListener('DOMContentLoaded', () => {
      document.body.innerHTML = `<p style="font:16px system-ui;padding:32px">${msg}</p>`;
    });
  }

  async function load() {
    // Voorbeeldmodus (?preview=1): de beheerpagina schrijft een concept naar localStorage ('spg-draft'); de app toont dan dat
    // concept (huisstijl + nieuw geüploade bestanden als data-URL's) in plaats van de gepubliceerde klantconfig.
    const params = new URLSearchParams(location.search);
    let draft = null;
    if (params.get('preview') === '1') { try { draft = JSON.parse(localStorage.getItem('spg-draft') || 'null'); } catch {} }
    let brand, base, files = {};
    if (draft && draft.brand) {
      brand = JSON.parse(JSON.stringify(draft.brand)); files = draft.files || {};
      base = `clients/${brand.id}/`;
      brand.id = brand.id + '-preview';                     // eigen opslagsleutels: het voorbeeld vervuilt de echte gegevens niet
      document.addEventListener('DOMContentLoaded', () => document.body.classList.add('is-preview'));
    } else {
      let raw = params.get('klant');
      if (!raw) {
        try { raw = (await (await fetch('clients/index.json', { cache: 'no-cache' })).json()).default; } catch {}
      }
      raw = raw || 'demo';
      const id = /^[a-z0-9_-]+$/i.test(raw) ? raw.toLowerCase() : '';
      if (!id) throw new Error('Ongeldige klantnaam.');
      base = `clients/${id}/`;
      const res = await fetch(base + 'brand.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(`Klant "${id}" niet gevonden.`);
      brand = await res.json();
    }
    const asset = (p) => files[p] || base + p;
    brand.base = base;
    brand.url = asset;
    if (params.get('postersonly') === '1') document.addEventListener('DOMContentLoaded', () => document.body.classList.add('poster-only'));

    // vormen (SVG) kunnen worden herkleurd naar de huisstijl: shapes.<naam>.recolor = { "#B0DAE7": "tint" }
    const shapeSrc = {};
    await Promise.all(Object.entries(brand.shapes || {}).map(async ([name, sh]) => {
      if (!sh.recolor) { shapeSrc[name] = asset(sh.src); return; }
      let svg = await (await fetch(asset(sh.src))).text();
      for (const [from, token] of Object.entries(sh.recolor)) svg = svg.replace(new RegExp(from, 'gi'), brand.colors[token] || token);
      shapeSrc[name] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }));
    brand.shapeUrl = (name) => shapeSrc[name];

    // lettertypen: fonts.body (verplicht) en fonts.heading (optioneel, voor titels/prijzen; kan een scriptletter zijn).
    // weightRange ("100 900") laat één bestand voor alle gewichten gelden, zodat de browser geen nep-vet maakt.
    const font = brand.fonts.body, head = brand.fonts.heading, accent = brand.fonts.accent;
    // bestandsformaat van een lettertype volgens de extensie (woff2, woff, otf, ttf)
    const FMT = { woff2: ['woff2', 'font/woff2'], woff: ['woff', 'font/woff'], otf: ['opentype', 'font/otf'], ttf: ['truetype', 'font/ttf'] };
    const fmtOf = (path) => FMT[(path.split('.').pop() || '').toLowerCase()] || FMT.woff2;
    const faces = [];
    for (const f of [font, head, accent].filter(Boolean)) {
      for (const w of (f.weightRange ? [f.weights[0]] : f.weights)) for (const sub of f.subsets) {
        const path = f.dir + '/' + f.file.replace('{subset}', sub).replace('{weight}', w);
        faces.push({ family: f.family, w: f.weightRange || w, sub, path, file: asset(path) });
      }
    }

    // lettertypen voor de pagina
    const style = document.createElement('style');
    style.textContent = faces.map((f) => `@font-face{font-family:"${f.family}";font-weight:${f.w};font-display:block;src:url("${f.file}") format("${fmtOf(f.path)[0]}");unicode-range:${RANGES[f.sub]}}`).join('\n');
    document.head.appendChild(style);

    // lettertypen ingebed voor de export (html-to-image kan geen externe fonts meenemen)
    let fontCss;
    brand.embedFontCss = async () => {
      if (fontCss) return fontCss;
      const b64 = (buf) => { let s = ''; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };
      const parts = await Promise.all(faces.map(async (f) => {
        const buf = await (await fetch(f.file)).arrayBuffer();
        return `@font-face{font-family:"${f.family}";font-weight:${f.w};src:url(data:${fmtOf(f.path)[1]};base64,${b64(buf)}) format("${fmtOf(f.path)[0]}");unicode-range:${RANGES[f.sub]}}`;
      }));
      return (fontCss = parts.join('\n'));
    };

    // thema van de app zelf
    // palet voor de achtergrondkleur per post (typen met kaart-opmaak); zonder palet: de hoofdkleur
    brand.palette = (brand.palette && brand.palette.length) ? brand.palette : [{ name: 'Standaard', color: brand.colors.primary }];
    const c = brand.colors, fam = `"${font.family}",system-ui,sans-serif`;
    const root = document.documentElement.style;
    root.setProperty('--olive', c.text); root.setProperty('--green', c.primary); root.setProperty('--green-d', c.primary); root.setProperty('--ink', c.text);
    root.setProperty('--font', fam);

    // CSS-variabelen voor de poster (inline op het poster-element, zodat de export ze meeneemt)
    const check = (stroke) => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='${encodeURIComponent(stroke)}' stroke-width='3.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 12.5l4 4 8-9'/%3E%3C/svg%3E")`;
    const headFam = head ? `"${head.family}",${fam}` : fam;
    // accent: korte opvallende teksten (prijzen, oproep); valt terug op heading/body
    const accentFam = accent ? `"${accent.family}",${headFam}` : null;
    // logo met eigen plek/maat (brand.logoBox, in poster-px bij formaat 1:1); zonder logoBox geldt de standaardmaat uit de css
    const lb = brand.logoBox;
    brand.logoStyle = () => (lb ? `left:calc(${lb.left}px*var(--k));top:calc(${lb.top}px*var(--k));width:calc(${lb.width}px*var(--k));height:calc(${lb.height}px*var(--k));object-fit:contain;object-position:${lb.align || 'left center'}` : '');
    brand.posterVars = { '--primary': c.primary, '--tint': c.tint, '--ink': c.text, '--font': fam, '--font-head': headFam, ...(accent ? { '--font-accent': accentFam, '--as': String(accent.scale || 1) } : {}), ...(head ? { '--hs': String(head.scale || 1), '--hlh': String(head.lineHeight || 1.25), '--hpad': String(head.padBottom ?? 0.12) } : {}), '--check-w': check('#ffffff'), '--check-a': check(c.primary) };
    return brand;
  }

  window.BRAND_READY = load().catch((e) => { fail(e.message); throw e; });
})();
