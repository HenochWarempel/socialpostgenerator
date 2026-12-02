/* Algemene motor: klantthema, afbeeldingstype kiezen, formulier bouwen, layout oplossen, controle, export.
   Alles wat per afbeeldingstype verschilt staat in types/<type>/type.js (zie core/types.js). */
(async function () {
  const BRAND = await window.BRAND_READY;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lines = (s) => String(s || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);

  /* ---------- afbeeldingstype kiezen en laden ---------- */
  const typeIds = Object.keys(BRAND.types);
  await Promise.all(typeIds.map((id) => Types.load(id)));
  const params = new URLSearchParams(location.search);
  const typeId = typeIds.includes(params.get('type')) ? params.get('type') : typeIds[0];
  const TYPE = Types.registry[typeId];
  await Types.activate(TYPE);
  const PRESETS = BRAND.types[typeId].presets;
  // Pools (of een andere tweede taal) alleen als de klant daarvoor vaste teksten heeft; anders is de app Nederlandstalig zonder taalknop
  const MULTI_LANG = Object.keys(PRESETS).length > 1;
  const FORMATS = TYPE.formats.filter((f) => BRAND.formats.includes(f));
  const SIZE = TYPE.sizes;

  const ICONS = {
    location: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    hours: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    contract: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
    salary: '<path d="M17 6.5A6 6 0 0 0 7.5 9M17 17.5A6 6 0 0 1 7.5 15M5 10.5h8M5 13.5h8"/>',
    phone: '<path d="M6 3h3l2 5-2 1.5a11 11 0 0 0 5.5 5.5L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/>',
    email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  };
  const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;

  /* ---------- taal van de app ---------- */
  let lang = 'nl';
  try { lang = localStorage.getItem(BRAND.id + '-lang') || 'nl'; } catch {}
  if (!MULTI_LANG) lang = 'nl';
  const t = (k, ...a) => {
    const v = (I18N[lang] && I18N[lang][k]) ?? I18N.nl[k];
    const r = typeof v === 'function' ? v(...a) : v;
    return typeof r === 'string' ? r.replace(/\{klant\}/g, BRAND.name) : (r ?? '');
  };
  const typeTitle = () => TYPE.title[lang] || TYPE.title.nl;
  function applyLang() {
    document.documentElement.lang = lang;
    $$('[data-i18n]').forEach((el) => (el.textContent = t(el.dataset.i18n)));
    $$('[data-i18n-html]').forEach((el) => (el.innerHTML = t(el.dataset.i18nHtml)));
    $$('[data-i18n-ph]').forEach((el) => (el.placeholder = t(el.dataset.i18nPh)));
    $$('#langSeg button').forEach((b) => b.classList.toggle('on', b.dataset.lang === lang));
    $('#brandTitle').textContent = typeTitle();
    $$('#typeSel option').forEach((o) => (o.textContent = Types.registry[o.value].names[lang] || Types.registry[o.value].names.nl));
    if (typeof updateAiUi === 'function' && $('#aiKey')) updateAiUi();
    document.title = typeTitle() + ' – ' + BRAND.name;
  }

  /* ---------- state ---------- */
  const KEY = `${BRAND.id}-${TYPE.storage}-v1`;
  // algemene API voor het type (type.js krijgt dit als `A`)
  const poster = $('#poster');
  let state;
  const A = {
    $, $$, esc, lines, svg, t, BRAND, poster, presets: PRESETS,
    layout: (BRAND.types[typeId] && BRAND.types[typeId].layout) || 'banner',
    get state() { return state; },
    qrSvg(url) {
      try {
        const q = qrcode(0, 'M'); q.addData(url); q.make();
        return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }).replace(/fill="black"/g, `fill="${BRAND.colors.text}"`);
      } catch { return ''; }
    },
    // schaalfactor --f zoeken: verkleinen zolang het niet past, anders vergroten tot max. 1,22
    fitLoop(el, over, afterSet, max = 1.22) {
      const set = (f) => { el.style.setProperty('--f', f.toFixed(3)); if (afterSet) afterSet(); };
      let f = 1; set(f);
      if (over()) { while (over() && f > 0.5) { f -= 0.02; set(f); } }
      else { while (f < max) { set(f + 0.02); if (over()) { set(f); break; } f += 0.02; } }
      return f;
    },
  };
  A.kit = window.PosterKit(A);
  const LANGS = Object.keys(PRESETS);                          // talen waarin deze klant vaste posterteksten heeft
  const EMPTY = (pl) => TYPE.empty(A, LANGS.includes(pl) ? pl : LANGS.includes('nl') ? 'nl' : LANGS[0]);
  const SAMPLE = () => TYPE.sample(A);
  // Carrousel: een deck met 1 tot 10 slides; `state` is steeds de actieve slide. Eén slide wordt opgeslagen zoals vroeger
  // (zodat bestaande gegevens blijven werken), meerdere als { slides, active }.
  const normalize = (sv) => {
    const s = { ...EMPTY(), ...sv, labels: { ...EMPTY().labels, ...(sv.labels || {}) } };
    if (!FORMATS.includes(s.format)) s.format = FORMATS[0];
    if (!LANGS.includes(s.posterLang)) s.posterLang = EMPTY().posterLang;
    return s;
  };
  const MAX_SLIDES = 10;
  const deck = { slides: [], active: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && Array.isArray(saved.slides) && saved.slides.length) { deck.slides = saved.slides.slice(0, MAX_SLIDES).map(normalize); deck.active = Math.min(saved.active || 0, deck.slides.length - 1); }
    else deck.slides = [saved ? normalize(saved) : normalize(SAMPLE())];
  } catch { deck.slides = [normalize(SAMPLE())]; }
  state = deck.slides[deck.active];
  const setState = (s) => { state = s; deck.slides[deck.active] = s; };
  const save = () => {
    const pack = (strip) => { const f = (s) => (strip ? { ...s, photo: null } : s); return deck.slides.length === 1 ? f(deck.slides[0]) : { slides: deck.slides.map(f), active: deck.active }; };
    try { localStorage.setItem(KEY, JSON.stringify(pack(false))); } catch { try { localStorage.setItem(KEY, JSON.stringify(pack(true))); } catch {} }
  };

  /* ---------- opmaak van de pagina ---------- */
  for (const [k, v] of Object.entries(BRAND.posterVars)) poster.style.setProperty(k, v);
  $('#brandLogo').src = BRAND.url(BRAND.logo); $('#brandLogo').alt = BRAND.name;
  if (typeIds.length > 1) {
    const sel = $('#typeSel');
    sel.innerHTML = typeIds.map((id) => `<option value="${id}"${id === typeId ? ' selected' : ''}></option>`).join('');
    sel.parentElement.hidden = false;
    sel.addEventListener('change', () => { const p = new URLSearchParams(location.search); p.set('type', sel.value); location.search = p.toString(); });
  }
  $('#fmtSeg').innerHTML = FORMATS.map((f) => `<button data-fmt="${f}" type="button" data-i18n="fmt${f[0].toUpperCase() + f.slice(1)}"></button>`).join('');
  $('#importCard').hidden = !TYPE.importer;
  $('#langSeg').hidden = !MULTI_LANG;
  // taalkeuze van de posterteksten: alleen talen waarvoor de klant presets heeft; verborgen bij één taal
  const LANG_NAMES = { nl: 'Nederlands', pl: 'Polski' };
  $('#plSeg').innerHTML = LANGS.map((l) => `<button type="button" data-plang="${l}">${LANG_NAMES[l] || l}</button>`).join('');
  $('.postlang').hidden = LANGS.length < 2;

  // formulier uit de veldenlijst van het type
  function buildForm() {
    const field = (f) => {
      if (f.kind === 'photo') return `<div class="photo-row"><input type="file" id="photoFile" accept="image/*"><button class="btn ghost small" id="photoClear" type="button" data-i18n="photoClear"></button></div>`;
      if (f.kind === 'choice') {
        const opts = f.options === 'palette' ? BRAND.palette.map((p) => ({ v: p.color, name: p.name, color: p.color })) : f.options;
        return `<div class="choice" data-choice="${f.k}"><div class="choice-l" data-i18n-html="${f.label}"></div><div class="seg">${opts.map((o) =>
          `<button type="button" data-v="${esc(o.v)}"${o.color ? ` style="--sw:${esc(o.color)}" title="${esc(o.name)}"` : ''}>${o.color ? '<i></i>' : ''}${o.name ? esc(o.name) : `<span data-i18n="${o.label}"></span>`}</button>`).join('')}</div></div>`;
      }
      if (f.kind === 'textarea') return `<textarea data-k="${f.k}" rows="${f.rows || 4}"></textarea>`;
      const ph = f.phBrand ? BRAND[f.phBrand] : f.ph;
      return `<label><span data-i18n-html="${f.label}"></span> <input data-k="${f.k}" type="${f.input || 'text'}"${ph ? ` placeholder="${esc(ph)}"` : ''}></label>`;
    };
    const item = (it) => (it.grid ? `<div class="grid2">${it.grid.map(field).join('')}</div>` : field(it));
    const labels = TYPE.labelFields && TYPE.labelFields.length
      ? `<details class="advanced" open><summary data-i18n="${TYPE.labelsSummary}"></summary><div class="grid2">${TYPE.labelFields.map(([k, key]) => `<label><span data-i18n="${key}"></span> <input data-l="${k}" type="text"></label>`).join('')}</div></details>` : '';
    const FORM = typeof TYPE.form === 'function' ? TYPE.form(A) : TYPE.form;
    $('#formFields').innerHTML = FORM.map((fs) => `<fieldset><legend data-i18n-html="${fs.legend}"></legend>${fs.items.map(item).join('')}</fieldset>`).join('') + labels;
  }
  buildForm();

  /* ---------- poster: layout oplossen ---------- */
  const minItems = TYPE.minItems ?? 2;
  const minLi = () => TYPE.minLi[state.format];
  const liPx = () => { const li = TYPE.liSelector && $(TYPE.liSelector, poster); return li ? parseFloat(getComputedStyle(li).fontSize) : 99; };
  // Zoekt per layoutvariant hoeveel punten er bij een leesbare lettergrootte passen
  // en kiest de variant die de meeste punten toont (bij gelijkspel: de eerste).
  function solve(variant, clamp) {
    const keys = TYPE.listKeys || [];
    const cut = Object.fromEntries(keys.map((k) => [k, 0]));
    let info;
    for (let i = 0; i < 12; i++) {
      info = TYPE.renderPass(A, cut, variant, clamp);
      if (!keys.length || liPx() >= minLi()) break;
      let pick = null, most = -1;
      for (const k of keys) {
        if (info.shown[k] <= minItems) continue;                // nooit onder het minimum aantal punten per blok
        const chars = info.lists[k].slice(0, info.shown[k]).join('').length;
        if (chars > most) { most = chars; pick = k; }
      }
      if (!pick) break;
      cut[pick]++;
    }
    const total = keys.reduce((n, k) => n + info.shown[k], 0);
    return { variant, clamp, cut, total, px: keys.length ? liPx() : 99 };
  }
  function render() {
    const variants = TYPE.variants(state.format);
    let best = null;
    for (const v of variants) {
      const r = solve(v, false);
      if (!best || r.total > best.total || (r.total === best.total && r.px > best.px + 1)) best = r;
    }
    // laatste redmiddel: extreem lange punten maximaal 2 regels laten innemen
    if (best.px < minLi() - 0.5) {
      for (const v of variants) {
        const r = solve(v, true);
        if (r.px > best.px + 1 || (r.px >= minLi() - 0.5 && r.total > best.total)) best = r;
      }
    }
    const info = TYPE.renderPass(A, best.cut, best.variant, best.clamp);
    applyOffsets();
    layoutStage();
    runChecks(info);
  }

  /* ---------- voorbeeld schalen ---------- */
  function layoutStage() {
    const [pw, ph] = SIZE[state.format];
    const stage = $('#stage'), inner = $('#stageInner');
    const w = stage.clientWidth;
    const maxH = Math.max(320, window.innerHeight - 330);
    const sc = Math.min(w / pw, maxH / ph);
    inner.style.transform = `scale(${sc})`;
    inner.style.left = Math.max(0, (w - pw * sc) / 2) + 'px';
    stage.style.height = ph * sc + 'px';
  }
  addEventListener('resize', layoutStage);

  /* ---------- tekstblokken verplaatsen ----------
     Elementen met data-move="<naam>" kunnen in het voorbeeld worden versleept. De verschuiving staat per formaat in
     state.offsets["<formaat>|<naam>"] = {x, y} (poster-px) en wordt als CSS `translate` op het element gezet, zodat ze
     mee-exporteert en niet botst met een eigen `transform` van het element. */
  const offKey = (name) => `${state.format}|${name}`;
  function applyOffsets() {
    const off = state.offsets || {};
    $$('[data-move]', poster).forEach((el) => { const o = off[offKey(el.dataset.move)]; el.style.translate = o ? `${o.x}px ${o.y}px` : ''; });
    $('#btnMoveReset').hidden = !Object.keys(off).some((k) => k.startsWith(state.format + '|'));
  }
  let moving = false;
  function setMoving(on) {
    moving = on;
    $('#stage').classList.toggle('moving', on);
    $('#btnMove').classList.toggle('on', on);
    $('#btnMove').dataset.i18n = on ? 'moveDone' : 'move'; $('#btnMove').textContent = t(on ? 'moveDone' : 'move');
    $('#moveHint').hidden = !on;
  }
  let drag = null;
  poster.addEventListener('pointerdown', (e) => {
    if (!moving) return;
    const el = e.target.closest('[data-move]'); if (!el) return;
    e.preventDefault(); el.setPointerCapture(e.pointerId);
    const key = offKey(el.dataset.move), o = (state.offsets || {})[key] || { x: 0, y: 0 };
    drag = { el, key, sx: e.clientX, sy: e.clientY, ox: o.x, oy: o.y, sc: $('#stageInner').getBoundingClientRect().width / poster.offsetWidth || 1 };
  });
  poster.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const x = Math.round(drag.ox + (e.clientX - drag.sx) / drag.sc), y = Math.round(drag.oy + (e.clientY - drag.sy) / drag.sc);
    (state.offsets = state.offsets || {})[drag.key] = { x, y };
    drag.el.style.translate = `${x}px ${y}px`;
  });
  const endDrag = () => { if (!drag) return; drag = null; $('#btnMoveReset').hidden = false; save(); };
  poster.addEventListener('pointerup', endDrag); poster.addEventListener('pointercancel', endDrag);
  $('#btnMove').addEventListener('click', () => setMoving(!moving));
  $('#btnMoveReset').addEventListener('click', () => {
    for (const k of Object.keys(state.offsets || {})) if (k.startsWith(state.format + '|')) delete state.offsets[k];
    applyOffsets(); save();
  });

  /* ---------- controle ---------- */
  function runChecks(info) {
    const out = TYPE.checks(A, info);
    if (!out.some(([k]) => k === 'err' || k === 'warn')) out.push(['ok', t('cOk')]);
    $('#checks').innerHTML = out.map(([k, msg]) => `<li class="${k}">${msg}</li>`).join('');
  }

  /* ---------- formulier ---------- */
  function fillForm() {
    $$('[data-k]').forEach((el) => (el.value = state[el.dataset.k] ?? ''));
    $$('[data-l]').forEach((el) => (el.value = state.labels[el.dataset.l] ?? ''));
    $$('[data-choice]').forEach((c) => $$('button', c).forEach((b) => b.classList.toggle('on', b.dataset.v === state[c.dataset.choice])));
    $$('#fmtSeg button').forEach((b) => b.classList.toggle('on', b.dataset.fmt === state.format));
    $$('#plSeg button').forEach((b) => b.classList.toggle('on', b.dataset.plang === state.posterLang));
  }

  // Wissel de taal van de vaste posterteksten; eigen aanpassingen blijven staan.
  function setPosterLang(to) {
    const from = state.posterLang;
    if (from === to) return;
    for (const k of Object.keys(PRESETS[to].labels)) if (state.labels[k] === PRESETS[from].labels[k] || !state.labels[k]) state.labels[k] = PRESETS[to].labels[k];
    for (const k of Object.keys(PRESETS[to])) if (typeof PRESETS[to][k] === 'string' && (state[k] === PRESETS[from][k] || !state[k])) state[k] = PRESETS[to][k];
    state.posterLang = to;
  }
  function detectLang(ls) {
    const txt = ls.map((l) => l.t).join(' ');
    const pol = (txt.match(/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g) || []).length;
    if (pol / Math.max(txt.length, 1) > 0.008) return 'pl';
    const nl = (txt.toLowerCase().match(/\b(de|het|een|wij|je|jij|en|voor|met|bij|werkzaamheden|ervaring)\b/g) || []).length;
    return nl >= 4 ? 'nl' : null;
  }
  $$('#plSeg button').forEach((b) => b.addEventListener('click', () => { setPosterLang(b.dataset.plang); fillForm(); refresh(); }));
  let raf;
  const refresh = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { render(); save(); }); };
  $$('[data-k]').forEach((el) => el.addEventListener('input', () => { state[el.dataset.k] = el.value; refresh(); }));
  $$('[data-choice] button').forEach((b) => b.addEventListener('click', () => { state[b.closest('[data-choice]').dataset.choice] = b.dataset.v; fillForm(); refresh(); }));
  $$('[data-l]').forEach((el) => el.addEventListener('input', () => { state.labels[el.dataset.l] = el.value; refresh(); }));
  $$('#fmtSeg button').forEach((b) => b.addEventListener('click', () => { deck.slides.forEach((s) => (s.format = b.dataset.fmt)); fillForm(); refresh(); }));

  $('#btnSample').onclick = () => { const fmt = state.format; setState(SAMPLE()); state.format = FORMATS.includes(fmt) ? fmt : FORMATS[0]; fillForm(); refresh(); $('#parseNotice').hidden = true; };
  $('#btnReset').onclick = () => {
    if (!confirm(t('confirmReset'))) return;
    const fmt = state.format; deck.slides.length = 0; deck.active = 0; deck.slides.push(EMPTY(state.posterLang)); state = deck.slides[0]; state.format = fmt; fillForm(); refresh(); renderSlideBar(); $('#parseNotice').hidden = true;
  };

  /* ---------- foto ---------- */
  const photoFile = $('#photoFile');
  if (photoFile) {
    photoFile.addEventListener('change', async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const url = URL.createObjectURL(f);
        const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
        const max = 1400, k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        state.photo = c.toDataURL('image/jpeg', 0.88); URL.revokeObjectURL(url);
        refresh();
      } catch { showNotice('#exportMsg', 'err', t('imgErr')); }
    });
    $('#photoClear').onclick = () => { state.photo = null; photoFile.value = ''; refresh(); };
  }

  /* ---------- tekst importeren (alleen types met een `importer`) ---------- */
  function showNotice(sel, type, html) { const n = $(sel); n.className = 'notice ' + (type || ''); n.innerHTML = html; n.hidden = false; }
  const IMP = TYPE.importer;

  function applyParsed(fields, guess, via) {
    let switched = null;
    if (guess && guess !== state.posterLang) { setPosterLang(guess); switched = guess; }
    const found = [], missing = [];
    const label = t('fields');
    const reset = EMPTY();
    for (const k of IMP.keys) state[k] = reset[k];
    for (const [k, v] of Object.entries(fields)) { state[k] = v; }
    for (const k of IMP.reportKeys) (fields[k] ? found : missing).push(label[k]);
    fillForm(); refresh();
    const n = (k) => lines(fields[k]).length;
    const lk = IMP.listKeys;
    const counts = lk.some((k) => n(k)) ? t('counts', ...lk.map(n)) : '';
    const html = t('parsed', found.join(', '), counts, missing.join(', ')) + (switched ? '<br>' + t('langSwitched', t('plNames')[switched]) : '') + (via ? '<br>' + t('viaAi', esc(via)) : '');
    showNotice('#parseNotice', found.length >= 4 ? '' : 'warn', html);
  }

  /* ---------- AI (eigen OpenAI-key van de gebruiker, rechtstreeks naar OpenAI) ---------- */
  const AI_KEY = BRAND.id + '-ai';
  const AI = { key: '', model: 'gpt-4o-mini', on: false, remember: false };
  (function loadAi() {
    try {
      let raw = localStorage.getItem(AI_KEY);
      if (raw) AI.remember = true; else raw = sessionStorage.getItem(AI_KEY);
      if (raw) { const o = JSON.parse(raw); AI.key = o.key || ''; AI.model = o.model || AI.model; AI.on = !!o.on; }
    } catch {}
  })();
  function saveAi() {
    try {
      localStorage.removeItem(AI_KEY); sessionStorage.removeItem(AI_KEY);
      if (AI.key) (AI.remember ? localStorage : sessionStorage).setItem(AI_KEY, JSON.stringify({ key: AI.key, model: AI.model, on: AI.on }));
    } catch {}
  }
  const aiActive = () => AI.on && !!AI.key.trim();
  function updateAiUi() {
    $('#aiKey').value = AI.key; $('#aiModel').value = AI.model; $('#aiOn').checked = AI.on; $('#aiRemember').checked = AI.remember;
    $('#btnParse').textContent = t(aiActive() ? 'parseAi' : 'parse');
    $('#aiBadge').textContent = aiActive() ? t('aiOnBadge') : t('aiOffBadge');
    $('#aiBadge').classList.toggle('on', aiActive());
  }
  $('#aiKey').addEventListener('input', (e) => {
    const had = !!AI.key.trim(); AI.key = e.target.value.trim();
    if (!had && AI.key) AI.on = true;
    if (!AI.key) AI.on = false;
    saveAi(); updateAiUi();
  });
  $('#aiModel').addEventListener('input', (e) => { AI.model = e.target.value.trim() || 'gpt-4o-mini'; saveAi(); });
  $('#aiOn').addEventListener('change', (e) => { AI.on = e.target.checked; saveAi(); updateAiUi(); });
  $('#aiRemember').addEventListener('change', (e) => { AI.remember = e.target.checked; saveAi(); });
  $('#aiForget').addEventListener('click', () => { AI.key = ''; AI.on = false; AI.remember = false; saveAi(); updateAiUi(); });

  async function processLines(ls) {
    if (aiActive()) {
      showNotice('#parseNotice', '', t('aiBusy'));
      try {
        const text = ls.map((l) => (l.b ? '• ' : '') + l.t).join('\n');
        const out = await IMP.ai(text, { key: AI.key, model: AI.model });
        applyParsed(out.fields, out.language === 'pl' || out.language === 'nl' ? out.language : detectLang(ls), AI.model);
      } catch (err) {
        applyParsed(IMP.parse(ls), detectLang(ls));
        const n = $('#parseNotice');
        n.className = 'notice warn';
        n.innerHTML += '<br><b>' + t('aiFail', esc(t('aiErr')[err.code] || err.message || ''), esc(err.code === 'key' || err.code === 'format' ? '' : (err.message && err.message !== err.code ? err.message : ''))) + '</b>';
      }
      return;
    }
    applyParsed(IMP.parse(ls), detectLang(ls));
  }

  async function handleFile(file) {
    if (!file) return;
    showNotice('#parseNotice', '', t('reading', esc(file.name)));
    try {
      const ls = await IMP.fileToLines(file);
      if (!ls.length) throw new Error(t('noText'));
      await processLines(ls);
    } catch (err) { showNotice('#parseNotice', 'err', esc(err.code === 'doc' ? t('docOld') : (err.message || t('readErr')))); }
  }
  if (IMP) {
    const drop = $('#drop'), fileIn = $('#file');
    fileIn.addEventListener('change', () => { handleFile(fileIn.files[0]); fileIn.value = ''; });
    // De zone is een <label> om het (verborgen) bestandsveld: klikken opent de bestandskiezer vanzelf.
    ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', (e) => handleFile(e.dataTransfer.files[0]));
    $('#btnParse').onclick = async () => {
      const txt = $('#pasteText').value.trim();
      if (!txt) return showNotice('#parseNotice', 'warn', t('pasteFirst'));
      const btn = $('#btnParse'); btn.disabled = true;
      try { await processLines(IMP.textToLines(txt)); } finally { btn.disabled = false; }
    };
  }

  /* ---------- export ---------- */
  async function makePng() {
    const wasMoving = moving;
    if (wasMoving) { setMoving(false); await new Promise((r) => requestAnimationFrame(r)); }
    try { return await makePngNow(); } finally { if (wasMoving) setMoving(true); }
  }
  async function makePngNow() {
    await document.fonts.ready;
    const [pw, ph] = SIZE[state.format];
    const opts = { pixelRatio: Number($('#scale').value), width: pw, height: ph, fontEmbedCSS: await BRAND.embedFontCss(), style: { transform: 'none', left: '0', top: '0' }, backgroundColor: getComputedStyle(poster).backgroundColor || '#ffffff' };
    await htmlToImage.toPng(poster, opts);           // eerste ronde laadt afbeeldingen/lettertypen in
    return htmlToImage.toPng(poster, opts);
  }
  const slug = (s) => (s || TYPE.id).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || TYPE.id;
  const fname = (ext) => `${BRAND.id}-${slug(TYPE.file(state).name)}-${TYPE.fileNames[state.format]}.${ext}`;
  function save2(blobOrUrl, name) {
    const a = document.createElement('a');
    a.href = typeof blobOrUrl === 'string' ? blobOrUrl : URL.createObjectURL(blobOrUrl); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function makePdf(dataUrl) {
    const [pw, ph] = SIZE[state.format];
    const w = pw * 0.75, h = ph * 0.75;            // 96 dpi px -> pt
    const pdf = new window.jspdf.jsPDF({ orientation: w > h ? 'l' : 'p', unit: 'pt', format: [w, h], compress: true });
    const info = TYPE.file(state);
    pdf.setProperties({ title: info.title, author: BRAND.name });
    pdf.addImage(dataUrl, 'PNG', 0, 0, w, h);
    if (/^https?:\/\//i.test(info.link || '')) pdf.link(0, 0, w, h, { url: info.link });
    return pdf.output('blob');
  }

  async function runExport(kind) {
    const btns = $$('.downloads button'); btns.forEach((b) => (b.disabled = true));
    showNotice('#exportMsg', '', t('generating'));
    try {
      const png = await makePng();
      if (kind === 'png' || kind === 'all') save2(png, fname('png'));
      if (kind === 'pdf' || kind === 'all') { await new Promise((r) => setTimeout(r, 250)); save2(makePdf(png), fname('pdf')); }
      showNotice('#exportMsg', '', t('done'));
      setTimeout(() => ($('#exportMsg').hidden = true), 4000);
    } catch (err) { console.error(err); showNotice('#exportMsg', 'err', t('failed', esc(err.message || err))); }
    finally { btns.forEach((b) => (b.disabled = false)); }
  }
  // alle slides achter elkaar renderen en exporteren (ZIP met PNG's, of één PDF met meerdere pagina's)
  const b64bytes = (dataUrl) => { const bin = atob(dataUrl.split(',')[1]); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; };
  async function exportDeck(kind) {
    const btns = $$('.downloads button'); btns.forEach((b) => (b.disabled = true));
    showNotice('#exportMsg', '', t('generating'));
    const was = deck.active;
    try {
      const pngs = [];
      for (let i = 0; i < deck.slides.length; i++) {
        deck.active = i; state = deck.slides[i]; render();
        await document.fonts.ready;
        pngs.push(await makePng());
      }
      const base = `${BRAND.id}-${slug(TYPE.file(deck.slides[0]).name)}`, fmtName = TYPE.fileNames[deck.slides[0].format];
      if (kind === 'zip') {
        const files = pngs.map((p, i) => ({ name: `${base}-${String(i + 1).padStart(2, '0')}-${fmtName}.png`, data: b64bytes(p) }));
        save2(Zip.build(files), `${base}-${fmtName}.zip`);
      } else {
        const [pw, ph] = SIZE[deck.slides[0].format], w = pw * 0.75, h = ph * 0.75;
        const pdf = new window.jspdf.jsPDF({ orientation: w > h ? 'l' : 'p', unit: 'pt', format: [w, h], compress: true });
        pdf.setProperties({ title: TYPE.file(deck.slides[0]).title, author: BRAND.name });
        pngs.forEach((p, i) => { if (i) pdf.addPage([w, h], w > h ? 'l' : 'p'); pdf.addImage(p, 'PNG', 0, 0, w, h); });
        save2(pdf.output('blob'), `${base}-${fmtName}.pdf`);
      }
      showNotice('#exportMsg', '', t('done'));
      setTimeout(() => ($('#exportMsg').hidden = true), 4000);
    } catch (err) { console.error(err); showNotice('#exportMsg', 'err', t('failed', esc(err.message || err))); }
    finally { deck.active = was; state = deck.slides[was]; render(); btns.forEach((b) => (b.disabled = false)); }
  }
  $('#dlZip').onclick = () => exportDeck('zip');
  $('#dlPdfAll').onclick = () => exportDeck('pdf');

  /* ---------- slidebalk (carrousel) ---------- */
  function renderSlideBar() {
    const n = deck.slides.length, bar = $('#slideBar');
    bar.innerHTML = `${n > 1 ? `<div class="seg">${deck.slides.map((_, i) => `<button type="button" data-act="go" data-i="${i}" class="${i === deck.active ? 'on' : ''}">${i + 1}</button>`).join('')}</div>` : ''}
      <button class="btn ghost small" type="button" data-act="add"${n >= MAX_SLIDES ? ' disabled' : ''}>${esc(t('slideAdd'))}</button>
      ${n > 1 ? `<button class="btn ghost small" type="button" data-act="left"${deck.active === 0 ? ' disabled' : ''} title="${esc(t('slideLeft'))}">←</button>
      <button class="btn ghost small" type="button" data-act="right"${deck.active === n - 1 ? ' disabled' : ''} title="${esc(t('slideRight'))}">→</button>
      <button class="btn ghost small" type="button" data-act="del">${esc(t('slideDel'))}</button>` : ''}
      ${n > 1 ? `<span class="hint small">${esc(t('carouselHint', n))}</span>` : ''}`;
    $('#dlZip').hidden = $('#dlPdfAll').hidden = n < 2;
  }
  const goSlide = (i) => { deck.active = i; state = deck.slides[i]; $('#parseNotice').hidden = true; fillForm(); refresh(); renderSlideBar(); };
  $('#slideBar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    const act = b.dataset.act, a = deck.active, n = deck.slides.length;
    if (act === 'go') return goSlide(Number(b.dataset.i));
    if (act === 'add' && n < MAX_SLIDES) { deck.slides.splice(a + 1, 0, JSON.parse(JSON.stringify(state))); return goSlide(a + 1); }
    if (act === 'del' && n > 1) { deck.slides.splice(a, 1); return goSlide(Math.min(a, n - 2)); }
    if ((act === 'left' && a > 0) || (act === 'right' && a < n - 1)) { const j = act === 'left' ? a - 1 : a + 1; [deck.slides[a], deck.slides[j]] = [deck.slides[j], deck.slides[a]]; return goSlide(j); }
  });

  $('#dlPng').onclick = () => runExport('png');
  $('#dlPdf').onclick = () => runExport('pdf');
  $('#dlAll').onclick = () => runExport('all');

  /* ---------- start ---------- */
  $$('#langSeg button').forEach((b) => b.addEventListener('click', () => {
    lang = b.dataset.lang;
    try { localStorage.setItem(BRAND.id + '-lang', lang); } catch {}
    applyLang();
    renderSlideBar();
    $('#parseNotice').hidden = true;
    render();
  }));
  applyLang();
  renderSlideBar();
  updateAiUi();
  fillForm();
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { render(); });
  render();
  window.__poster = { get state() { return state; }, get deck() { return deck; }, render, makePng, makePdf };
})();
