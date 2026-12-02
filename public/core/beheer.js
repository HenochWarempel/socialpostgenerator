/* Beheerpagina: huisstijl van een klant aanpassen met een live voorbeeld.
   - Haalt de huidige brand.json van de site op en laat die bewerken (kleuren, palet, lettertypen, logo, contact, typen, teksten).
   - Het voorbeeld is de echte app in een iframe (?preview=1) die het concept uit localStorage ('spg-draft') toont.
   - Opslaan: ZIP downloaden om in de klantrepo te zetten, of rechtstreeks committen naar GitHub met een persoonlijk token
     (het token blijft alleen in dit tabblad en wordt niet opgeslagen). Daarna bouwt de Pages-workflow de site opnieuw. */
(async function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const TYPES = [['vacature', 'Vacature'], ['aanbieding', 'Aanbieding'], ['evenement', 'Evenement'], ['product', 'Product'], ['quote', 'Quote'],
    ['mededeling', 'Mededeling'], ['openingstijden', 'Openingstijden'], ['fotopost', 'Foto-post']];
  const LAYOUT_TYPES = ['aanbieding', 'product', 'evenement'];
  const FORMATS = [['square', 'Vierkant 1:1'], ['portrait', 'Portret 4:5'], ['landscape', 'Liggend 1200×628'], ['story', 'Story 9:16']];
  const DEFAULTS = {
    vacature: { labels: { tasks: 'Wat ga je doen?', profile: 'Wat vragen we?', offer: 'Wat bieden we?', tagline: 'Wij verbinden mensen met werkgevers', kicker: 'Wij zoeken', location: 'Locatie', hours: 'Uren', contract: 'Dienstverband', salary: 'Salaris', qr: 'Solliciteer' }, cta: 'Solliciteer nu!', ctaSub: 'Bel of mail ons – we reageren snel.' },
    aanbieding: { labels: { kicker: 'Aanbieding', was: 'Van', qr: 'Bekijk online' }, cta: 'Neem contact met ons op!', ctaSub: '', terms: 'Zolang de voorraad strekt. Niet te combineren met andere acties.' },
    evenement: { labels: { kicker: 'Evenement', qr: 'Aanmelden' }, cta: 'Meld je aan!', ctaSub: '', terms: '' },
    product: { labels: { kicker: 'Nieuw', qr: 'Bekijk online' }, cta: 'Bestel nu!', ctaSub: '', terms: '' },
    quote: { labels: { kicker: 'Klantervaring' }, foot: '' },
    mededeling: { labels: {} },
    openingstijden: { labels: {}, heading: 'Openingstijden deze week' },
    fotopost: { labels: {} },
  };
  const FONT_ROLES = [['body', 'Tekst'], ['heading', 'Koppen (optioneel)'], ['accent', 'Prijzen en oproepen (optioneel, bijv. een script)']];
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const get = (o, path) => path.split('.').reduce((x, k) => (x == null ? x : x[k]), o);
  const set = (o, path, v) => { const ks = path.split('.'); let x = o; for (const k of ks.slice(0, -1)) x = x[k] = x[k] || {}; x[ks[ks.length - 1]] = v; };
  const extOf = (n) => (n.split('.').pop() || '').toLowerCase();
  const readUrl = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });

  /* ---------- huidige huisstijl ophalen ---------- */
  let brand, base, files = {};
  const params = new URLSearchParams(location.search);
  async function loadSite() {
    let id = params.get('klant');
    if (!id) { try { id = (await (await fetch('clients/index.json', { cache: 'no-cache' })).json()).default; } catch {} }
    id = id || 'demo';
    base = `clients/${id}/`;
    const res = await fetch(base + 'brand.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`Klant "${id}" niet gevonden.`);
    brand = await res.json();
    brand.contact = brand.contact || {};
    brand.palette = brand.palette || [];
    files = {};
  }
  await loadSite();
  $('#bTitle').textContent = `Beheer huisstijl – ${brand.name}`;
  document.title = `Beheer ${brand.name}`;
  const assetUrl = (p) => files[p] || base + p;

  /* ---------- concept en voorbeeld ---------- */
  const frame = $('#frame');
  let timer;
  const frameSrc = () => `index.html?preview=1&postersonly=1&type=${encodeURIComponent($('#pType').value)}`;
  function saveDraft() {
    try { localStorage.setItem('spg-draft', JSON.stringify({ brand, files, savedAt: Date.now() })); return true; }
    catch { status('#saveStatus', 'err', 'Het concept is te groot voor het geheugen van de browser (te grote bestanden?). Het voorbeeld is niet bijgewerkt.'); return false; }
  }
  function reloadFrame() {
    if (!frame.getAttribute('src')) { frame.src = frameSrc(); return; }
    try { frame.contentWindow.location.reload(); } catch { frame.src = frameSrc(); }
  }
  function changed() { clearTimeout(timer); timer = setTimeout(() => { if (saveDraft()) reloadFrame(); }, 450); }
  function fillTypeSelect() {
    const sel = $('#pType'), cur = sel.value;
    const ids = Object.keys(brand.types || {});
    sel.innerHTML = ids.map((id) => `<option value="${id}">${esc((TYPES.find((t) => t[0] === id) || [id, id])[1])}</option>`).join('');
    if (ids.includes(cur)) sel.value = cur;
  }
  $('#pType').addEventListener('change', () => { frame.src = frameSrc(); });

  const status = (sel, type, msg) => { const el = $(sel); if (el) el.innerHTML = `<span class="${type}">${esc(msg)}</span>`; };
  const addStatus = (sel, type, msg) => { const el = $(sel); if (el) el.insertAdjacentHTML('beforeend', `<span class="${type}">${esc(msg)}</span>\n`); };

  /* ---------- formulier ---------- */
  const input = (label, path, o = {}) => {
    const v = get(brand, path);
    return `<label>${esc(label)}${o.small ? ` <small>${esc(o.small)}</small>` : ''}
      ${o.area ? `<textarea rows="${o.rows || 3}" data-p="${path}">${esc(v ?? '')}</textarea>`
        : `<input type="${o.type || 'text'}" data-p="${path}"${o.num ? ' data-num' : ''}${o.step ? ` step="${o.step}"` : ''} value="${esc(v ?? '')}">`}</label>`;
  };

  const sections = {
    klant: () => `${input('Naam van de klant', 'name')}${input('Voorbeeld-link voor het QR-veld', 'exampleUrl', { small: '(alleen een voorbeeld in het invulveld)' })}
      <p class="hint small">De technische naam (<code>${esc(brand.id)}</code>) en het adres van de site veranderen hier niet.</p>`,

    kleuren: () => `<div class="row3">${[['primary', 'Hoofdkleur'], ['tint', 'Lichte kleur'], ['text', 'Tekstkleur']].map(([k, l]) => input(l, 'colors.' + k, { type: 'color' })).join('')}</div>
      <h4>Palet <small>(achtergrondkleur per post, voor de kaart-opmaak)</small></h4>
      ${(brand.palette || []).map((p, i) => `<div class="palrow">
        <input type="color" data-p="palette.${i}.color" value="${esc(p.color)}" aria-label="Kleur ${esc(p.name)}">
        <input data-p="palette.${i}.name" value="${esc(p.name)}" aria-label="Naam van de kleur">
        <button class="btn ghost small" type="button" data-pal-del="${i}">Verwijder</button></div>`).join('')}
      <p><button class="btn ghost small" type="button" id="palAdd">Kleur toevoegen</button></p>`,

    lettertypen: () => FONT_ROLES.map(([role, label]) => {
      const f = (brand.fonts || {})[role];
      const toggle = role === 'body' ? '' : `<label class="check"><input type="checkbox" data-fonton="${role}"${f ? ' checked' : ''}> Eigen lettertype gebruiken</label>`;
      const body = f ? `<div class="row3">${input('Naam', `fonts.${role}.family`)}${role === 'body' ? '' : input('Grootte', `fonts.${role}.scale`, { num: true, step: '0.05', type: 'number' })}</div>
        <label>Nieuw lettertypebestand <small>(.woff2, .woff, .otf of .ttf; laat leeg om het huidige te houden)</small>
          <input type="file" data-fontfile="${role}" accept=".woff2,.woff,.otf,.ttf"></label>
        <p class="hint small">Nu: ${esc(f.dir)}/${esc(f.file)}${f.weightRange ? ' (één bestand voor alle gewichten)' : ''}</p>` : '';
      return `<h4>${esc(label)}</h4>${toggle}${body}`;
    }).join('') + '<p class="hint small">Controleer de licentie van een lettertype voordat je het publiceert: de bestanden komen openbaar op de site te staan.</p>',

    logo: () => {
      const lb = brand.logoBox;
      return `<div class="logo-prev"><img id="logoImg" src="${esc(assetUrl(brand.logo))}" alt="Huidig logo"><span class="hint small">${esc(brand.logo)}</span></div>
        <label>Nieuw logo <small>(png, svg, webp of jpg; liefst met transparante achtergrond)</small><input type="file" data-logo accept=".png,.svg,.webp,.jpg,.jpeg"></label>
        <label class="check" style="margin-top:12px"><input type="checkbox" id="logoBoxOn"${lb ? ' checked' : ''}> Eigen plek en maat in de uitsnede <small>(voor een hoog of vierkant logo)</small></label>
        ${lb ? `<div class="row4">${[['left', 'Links'], ['top', 'Boven'], ['width', 'Breed'], ['height', 'Hoog']].map(([k, l]) => input(l, 'logoBox.' + k, { num: true, type: 'number' })).join('')}</div>` : ''}
        <p class="hint small">In de kaart-opmaak staat het logo direct op het gekleurde vlak: een logo met witte rand werkt dan het best.</p>`;
    },

    contact: () => `<div class="grid2">${[['phone', 'Telefoon'], ['email', 'E-mail'], ['web', 'Website'], ['address', 'Adres']].map(([k, l]) => input(l, 'contact.' + k)).join('')}</div>
      <p class="hint small">Lege velden worden weggelaten op de posts.</p>`,

    opmaak: () => {
      const ids = Object.keys(brand.types || {});
      return `<h4>Formaten</h4>${FORMATS.map(([k, l]) => `<label class="check"><input type="checkbox" data-format="${k}"${(brand.formats || []).includes(k) ? ' checked' : ''}> ${esc(l)}</label>`).join('')}
        <h4>Afbeeldingstypen <small>(de ronde knop kiest het standaardtype)</small></h4>
        ${TYPES.map(([id, name]) => {
          const on = ids.includes(id);
          return `<div class="typerow"><input type="radio" name="deftype" data-deftype="${id}"${on && ids[0] === id ? ' checked' : ''}${on ? '' : ' disabled'}>
            <label class="check grow"><input type="checkbox" data-typeon="${id}"${on ? ' checked' : ''}> ${esc(name)}</label>
            ${on && LAYOUT_TYPES.includes(id) ? `<label>Opmaak <select data-p="types.${id}.layout"><option value="banner"${brand.types[id].layout !== 'kaart' ? ' selected' : ''}>Banner</option><option value="kaart"${brand.types[id].layout === 'kaart' ? ' selected' : ''}>Kaart</option></select></label>` : ''}</div>`;
        }).join('')}`;
    },

    teksten: () => Object.entries(brand.types || {}).map(([id, t]) => {
      const nl = (t.presets || {}).nl || {};
      const rows = Object.entries(nl).map(([k, v]) => (v && typeof v === 'object'
        ? Object.keys(v).map((lk) => input(`Label "${lk}"`, `types.${id}.presets.nl.${k}.${lk}`)).join('')
        : input(k === 'cta' ? 'Oproep' : k === 'ctaSub' ? 'Ondertitel oproep' : k === 'terms' ? 'Voorwaarden (kleine tekst)' : k === 'heading' ? 'Kop' : k === 'foot' ? 'Tekst onderaan' : k, `types.${id}.presets.nl.${k}`, { area: k === 'terms', rows: 2 }))).join('');
      return `<h4>${esc((TYPES.find((x) => x[0] === id) || [id, id])[1])}</h4>${rows || '<p class="hint small">Geen vaste teksten.</p>'}`;
    }).join(''),

    opslaan: () => {
      const m = location.hostname.match(/^(.+)\.github\.io$/), repo = m ? (location.pathname.split('/')[1] || `${m[1]}.github.io`) : '';
      return `<p class="hint small">Kies hoe de wijzigingen op de site komen. Na opslaan bouwt GitHub de site opnieuw; dat duurt ongeveer een minuut.</p>
        <h4>Optie 1: ZIP downloaden</h4>
        <p class="hint small">Pak het uit en zet de bestanden in de klantrepo (Add file &gt; Upload files).</p>
        <p><button class="btn" type="button" id="zipBtn">Download ZIP</button></p>
        <h4>Optie 2: rechtstreeks opslaan in GitHub</h4>
        <div class="grid2"><label>Eigenaar <input id="ghOwner" value="${esc(m ? m[1] : '')}"></label><label>Repo <input id="ghRepo" value="${esc(repo)}"></label></div>
        <div class="grid2"><label>Branch <input id="ghBranch" value="main"></label>
          <label>Token <small>(persoonlijk toegangstoken met recht op Contents, schrijven)</small><input id="ghToken" type="password" autocomplete="off" spellcheck="false"></label></div>
        <p><button class="btn primary" type="button" id="ghBtn">Opslaan in GitHub</button></p>
        <div class="status" id="saveStatus"></div>
        <h4>Geavanceerd</h4>
        <details><summary>brand.json bekijken of rechtstreeks bewerken</summary>
          <textarea class="json" id="jsonArea" spellcheck="false"></textarea>
          <p><button class="btn ghost small" type="button" id="jsonApply">Toepassen</button> <button class="btn ghost small" type="button" id="discard">Alle wijzigingen verwerpen</button></p>
          <div class="status" id="jsonStatus"></div></details>`;
    },
  };
  const TITLES = { klant: 'Klant', kleuren: 'Kleuren en palet', lettertypen: 'Lettertypen', logo: 'Logo', contact: 'Contactgegevens', opmaak: 'Formaten en afbeeldingstypen', teksten: 'Vaste teksten per type', opslaan: 'Opslaan' };
  const OPEN = new Set(['kleuren']);

  function renderAll() {
    $('#sections').innerHTML = Object.keys(sections).map((k) => `<details class="sec" data-sec="${k}"${OPEN.has(k) ? ' open' : ''}><summary>${TITLES[k]}</summary><div class="body"></div></details>`).join('');
    Object.keys(sections).forEach(renderSection);
    $$('#sections details').forEach((d) => d.addEventListener('toggle', () => (d.open ? OPEN.add(d.dataset.sec) : OPEN.delete(d.dataset.sec))));
    fillTypeSelect();
  }
  function renderSection(k) {
    const body = $(`details[data-sec="${k}"] .body`); if (!body) return;
    body.innerHTML = sections[k]();
    if (k === 'opslaan') $('#jsonArea').value = JSON.stringify(brand, null, 2);
  }
  const rerender = (...ks) => { ks.forEach(renderSection); fillTypeSelect(); changed(); };

  /* ---------- wijzigingen ---------- */
  const form = $('#sections');
  form.addEventListener('input', (e) => {
    const el = e.target; if (!el.dataset.p) return;
    const v = el.hasAttribute('data-num') ? (el.value === '' ? undefined : parseFloat(el.value)) : el.value;
    set(brand, el.dataset.p, v);
    if (el.dataset.p === 'name') $('#bTitle').textContent = `Beheer huisstijl – ${brand.name}`;
    changed();
  });
  form.addEventListener('change', async (e) => {
    const el = e.target;
    if (el.dataset.p && el.tagName === 'SELECT') { set(brand, el.dataset.p, el.value); if (el.value === 'banner') delete get(brand, el.dataset.p.replace(/\.layout$/, '')).layout; changed(); return; }
    if (el.dataset.format) { const f = new Set(brand.formats || []); el.checked ? f.add(el.dataset.format) : f.delete(el.dataset.format); brand.formats = FORMATS.map((x) => x[0]).filter((x) => f.has(x)); return changed(); }
    if (el.dataset.typeon) {
      const id = el.dataset.typeon;
      if (el.checked) brand.types[id] = { presets: { nl: clone(DEFAULTS[id]) } };
      else if (Object.keys(brand.types).length > 1) delete brand.types[id];
      return rerender('opmaak', 'teksten');
    }
    if (el.dataset.deftype) {
      const id = el.dataset.deftype, t = brand.types; const next = { [id]: t[id] };
      for (const k of Object.keys(t)) if (k !== id) next[k] = t[k];
      brand.types = next; return rerender('opmaak');
    }
    if (el.dataset.fonton) {
      const role = el.dataset.fonton; brand.fonts = brand.fonts || {};
      if (el.checked) brand.fonts[role] = { family: '', dir: 'fonts', file: '', weights: [400], weightRange: '100 900', subsets: ['latin', 'latin-ext'], scale: 1 };
      else delete brand.fonts[role];
      return rerender('lettertypen');
    }
    if (el.dataset.fontfile && el.files[0]) {
      const role = el.dataset.fontfile, file = el.files[0], ext = extOf(file.name);
      if (!['woff2', 'woff', 'otf', 'ttf'].includes(ext)) return status('#saveStatus', 'err', 'Gebruik een .woff2, .woff, .otf of .ttf bestand.');
      const name = `${role}.${ext}`, old = brand.fonts[role] || {};
      files[`fonts/${name}`] = await readUrl(file);
      brand.fonts[role] = { ...old, family: old.family || file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '), dir: 'fonts', file: name, weights: [400], weightRange: '100 900', subsets: ['latin', 'latin-ext'] };
      return rerender('lettertypen');
    }
    if (el.hasAttribute('data-logo') && el.files[0]) {
      const file = el.files[0], ext = extOf(file.name);
      if (!['png', 'svg', 'webp', 'jpg', 'jpeg'].includes(ext)) return status('#saveStatus', 'err', 'Gebruik een png, svg, webp of jpg bestand.');
      const path = `assets/logo.${ext}`;
      files[path] = await readUrl(file); brand.logo = path;
      return rerender('logo');
    }
    if (el.id === 'logoBoxOn') {
      if (el.checked) brand.logoBox = { left: 150, top: 6, width: 150, height: 164, align: 'center top' }; else delete brand.logoBox;
      return rerender('logo');
    }
  });
  form.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'palAdd') { brand.palette.push({ name: 'Nieuwe kleur', color: brand.colors.primary }); return rerender('kleuren'); }
    if (b.dataset.palDel != null) { brand.palette.splice(Number(b.dataset.palDel), 1); return rerender('kleuren'); }
    if (b.id === 'zipBtn') return downloadZip();
    if (b.id === 'ghBtn') return saveToGithub(b);
    if (b.id === 'jsonApply') {
      try { const nb = JSON.parse($('#jsonArea').value); if (!nb.id || !nb.colors || !nb.fonts) throw new Error('id, colors en fonts ontbreken'); brand = nb; brand.contact = brand.contact || {}; brand.palette = brand.palette || []; renderAll(); changed(); status('#jsonStatus', 'ok', 'Toegepast.'); }
      catch (err) { status('#jsonStatus', 'err', 'Ongeldige JSON: ' + err.message); }
      return;
    }
    if (b.id === 'discard') { try { localStorage.removeItem('spg-draft'); } catch {} await loadSite(); renderAll(); reloadFrame(); }
  });

  /* ---------- opslaan ---------- */
  const brandJson = () => JSON.stringify(brand, null, 2) + '\n';
  const toBytes = (dataUrl) => { const bin = atob(dataUrl.split(',')[1]); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; };
  const utf8b64 = (s) => { const b = new TextEncoder().encode(s); let bin = ''; b.forEach((x) => (bin += String.fromCharCode(x))); return btoa(bin); };

  function downloadZip() {
    const list = [{ name: 'brand.json', data: new TextEncoder().encode(brandJson()) }, ...Object.entries(files).map(([name, d]) => ({ name, data: toBytes(d) }))];
    const a = document.createElement('a'); a.href = URL.createObjectURL(Zip.build(list)); a.download = `${brand.id}-huisstijl.zip`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    status('#saveStatus', 'ok', `ZIP met ${list.length} bestand${list.length > 1 ? 'en' : ''} gedownload. Zet ze in de klantrepo (zelfde mapnamen).`);
  }

  async function saveToGithub(btn) {
    const owner = $('#ghOwner').value.trim(), repo = $('#ghRepo').value.trim(), branch = $('#ghBranch').value.trim() || 'main', token = $('#ghToken').value.trim();
    $('#saveStatus').innerHTML = '';
    if (!owner || !repo || !token) return status('#saveStatus', 'err', 'Vul eigenaar, repo en token in.');
    btn.disabled = true;
    const api = (path, init = {}) => fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${path}`, {
      ...init, headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(init.headers || {}) },
    });
    const list = [{ path: 'brand.json', content: utf8b64(brandJson()) }, ...Object.entries(files).map(([path, d]) => ({ path, content: d.split(',')[1] }))];
    let failed = false;
    try {
      for (const f of list) {
        const cur = await api(`contents/${f.path.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(branch)}`);
        if (cur.status === 401 || cur.status === 403) throw new Error('Geen toegang: controleer het token en of het schrijfrecht op de repo heeft.');
        const sha = cur.ok ? (await cur.json()).sha : undefined;
        const put = await api(`contents/${f.path.split('/').map(encodeURIComponent).join('/')}`, {
          method: 'PUT', body: JSON.stringify({ message: `Huisstijl bijgewerkt via de beheerpagina: ${f.path}`, content: f.content, branch, ...(sha ? { sha } : {}) }),
        });
        if (!put.ok) { failed = true; addStatus('#saveStatus', 'err', `${f.path}: mislukt (${put.status}) ${(await put.json().catch(() => ({}))).message || ''}`); }
        else addStatus('#saveStatus', 'ok', `${f.path}: opgeslagen`);
      }
      if (!failed) {
        addStatus('#saveStatus', 'ok', '\nKlaar. GitHub bouwt de site nu opnieuw (ongeveer een minuut, zie het tabblad Actions van de repo).');
        files = {}; try { localStorage.removeItem('spg-draft'); } catch {}
      }
    } catch (err) { addStatus('#saveStatus', 'err', err.message || String(err)); }
    finally { btn.disabled = false; }
  }

  /* ---------- start ---------- */
  renderAll();
  try {
    const d = JSON.parse(localStorage.getItem('spg-draft') || 'null');
    if (d && d.brand && d.brand.id === brand.id && JSON.stringify(d.brand) !== JSON.stringify(brand)) {
      const r = $('#resume');
      r.hidden = false;
      r.innerHTML = `Er staat nog een concept klaar van ${esc(new Date(d.savedAt || Date.now()).toLocaleString('nl-NL'))}. <button class="btn small" type="button" id="resumeBtn">Concept hervatten</button> <button class="btn ghost small" type="button" id="dropBtn">Verwerpen</button>`;
      $('#resumeBtn').onclick = () => { brand = d.brand; files = d.files || {}; r.hidden = true; renderAll(); saveDraft(); reloadFrame(); };
      $('#dropBtn').onclick = () => { r.hidden = true; try { localStorage.removeItem('spg-draft'); } catch {} saveDraft(); reloadFrame(); };
    }
  } catch {}
  if (saveDraft()) frame.src = frameSrc();
})();
