/* Afbeeldingstype: aanbieding (titel, foto met prijs en voordeel, punten, geldigheid, voorwaarden, contactvoet).
   Vaste teksten en voorwaarden per klant staan in brand.json -> types.aanbieding.presets. */
Types.register('aanbieding', {
  names: { nl: 'Aanbieding', pl: 'Oferta' },
  title: { nl: 'Aanbieding-generator', pl: 'Generator ofert' },
  storage: 'aanbieding',
  css: ['aanbieding.css'],
  deps: [],

  formats: ['square', 'portrait', 'story'],
  sizes: { square: [1080, 1080], portrait: [1080, 1350], story: [1080, 1920] },
  fileNames: { square: '1x1', portrait: '4x5', story: '9x16' },

  listKeys: ['points'],
  limits: { square: 3, portrait: 3, story: 4 },
  minLi: { square: 22, portrait: 24, story: 24 },
  liSelector: '.a-points li',
  variants: () => [undefined],

  form: [
    { legend: 'lgAMain', items: [
      { k: 'title', label: 'fTitle', ph: 'Zomeractie: 30% korting' },
      { k: 'subtitle', label: 'fSubtitle', ph: 'Alleen deze maand' },
    ] },
    { legend: 'lgAPrice', items: [{ grid: [
      { k: 'priceNew', label: 'fPriceNew', ph: '€ 34,95' },
      { k: 'priceOld', label: 'fPriceOld', ph: '€ 49,95' },
      { k: 'priceNote', label: 'fPriceNote', ph: 'per stuk' },
      { k: 'deal', label: 'fDeal', ph: '-30%' },
    ] }] },
    { legend: 'lgAValid', items: [{ k: 'validity', label: 'fValid', ph: 'Geldig t/m 31 augustus' }] },
    { legend: 'lgAPoints', items: [{ k: 'points', kind: 'textarea', rows: 4 }] },
    { legend: 'lgAApply', items: [
      { k: 'cta', label: 'fCta' },
      { k: 'ctaSub', label: 'fCtaSub' },
      { grid: [{ k: 'phone', label: 'fPhone' }, { k: 'email', label: 'fEmail' }, { k: 'web', label: 'fWeb' }] },
      { k: 'applyUrl', label: 'fUrl', input: 'url', ph: 'https://…' },
    ] },
    { legend: 'lgATerms', items: [{ k: 'terms', kind: 'textarea', rows: 2 }] },
    { legend: 'lgPhoto', items: [{ kind: 'photo' }] },
  ],
  labelsSummary: 'advSum',
  labelFields: [['kicker', 'lKicker'], ['was', 'lWas'], ['qr', 'lQr']],

  file: (s) => ({ name: s.title, title: s.title || 'Aanbieding', link: s.applyUrl }),

  empty(A, pl = 'nl') {
    const P = A.presets[pl];
    return {
      format: 'square', posterLang: pl, title: '', subtitle: '', priceNew: '', priceOld: '', priceNote: '', deal: '', validity: '',
      points: '', applyUrl: '', photo: null, phone: '', email: '', web: '', ...A.BRAND.contact,
      cta: P.cta, ctaSub: P.ctaSub, terms: P.terms, labels: { ...P.labels },
    };
  },
  sample(A) {
    return {
      ...this.empty(A),
      title: 'Zomeractie: 30% korting op ons hele assortiment', subtitle: 'Alleen deze maand',
      priceNew: '€ 34,95', priceOld: '€ 49,95', priceNote: 'per stuk', deal: '-30%', validity: 'Geldig t/m 31 augustus',
      points: ['Gratis advies op maat', 'Gratis bezorging in de regio', '14 dagen bedenktijd'].join('\n'),
    };
  },

  renderPass(A, cut, variant, clamp) {
    const { $, esc, lines, svg, poster, BRAND } = A;
    const s = A.state, L = s.labels, lim = this.limits[s.format];
    const hy = (txt) => (s.posterLang === 'nl' ? Hyphen.hyphenate(txt) : txt);
    const titleSize = (len) => (len <= 20 ? 76 : len <= 32 ? 66 : len <= 46 ? 58 : 50);
    const lists = { points: lines(s.points) };
    const shown = { points: Math.max(0, Math.min(lim, lists.points.length) - (cut.points || 0)) };
    const items = lists.points.slice(0, shown.points);
    const hasPhoto = !!s.photo;
    const contact = [['phone', s.phone], ['email', s.email], ['web', s.web]].filter(([, v]) => v && v.trim());
    const qr = s.applyUrl.trim() ? A.qrSvg(s.applyUrl.trim()) : '';
    const sh = BRAND.shapes;
    const hasPrice = s.priceNew.trim() || s.priceOld.trim();

    poster.className = `poster fmt-${s.format}${hasPhoto ? ' has-photo' : ''}${clamp ? ' clamp' : ''}`;
    poster.lang = s.posterLang === 'pl' ? 'pl' : 'nl';
    poster.style.setProperty('--ts', titleSize(s.title.length) + 'px');
    poster.innerHTML = `
      <div class="a-top">
        <div class="p-blob"><img src="${BRAND.url(sh.blob.src)}" width="${sh.blob.width}" height="${sh.blob.height}" alt=""></div>
        <img class="p-logo" src="${BRAND.url(BRAND.logo)}" alt="${esc(BRAND.name)}">
        ${L.kicker.trim() ? `<div class="a-kicker">${esc(L.kicker)}</div>` : ''}
        <h1 class="a-title">${esc(hy(s.title || 'Titel'))}</h1>
        ${s.subtitle.trim() ? `<div class="a-sub">${esc(hy(s.subtitle))}</div>` : ''}
      </div>
      <div class="a-body">
        <div class="a-hero"${hasPhoto ? ` style="background-image:url('${s.photo}')"` : ''}>
          ${s.deal.trim() ? `<div class="a-deal${s.deal.trim().length > 6 ? ' long' : ''}"><span>${esc(s.deal)}</span></div>` : ''}
          ${hasPrice ? `<div class="a-price">
            ${s.priceOld.trim() ? `<div class="a-was">${L.was.trim() ? `${esc(L.was)} ` : ''}<s>${esc(s.priceOld)}</s></div>` : ''}
            ${s.priceNew.trim() ? `<div class="a-now">${esc(s.priceNew)}</div>` : ''}
            ${s.priceNote.trim() ? `<div class="a-note">${esc(s.priceNote)}</div>` : ''}
          </div>` : ''}
        </div>
        ${items.length ? `<ul class="a-points">${items.map((i) => `<li>${esc(hy(i))}</li>`).join('')}</ul>` : ''}
        ${s.validity.trim() ? `<div class="a-valid">${svg('calendar')}<span>${esc(s.validity)}</span></div>` : ''}
      </div>
      <footer class="a-foot">
        <div class="a-cta"><div class="a-cta-t">${esc(s.cta)}</div>${s.ctaSub.trim() ? `<div class="a-cta-s">${esc(s.ctaSub)}</div>` : ''}</div>
        <div class="a-contact">${contact.map(([k, v]) => `<div>${svg(k)}<span>${esc(v)}</span></div>`).join('')}</div>
        ${qr ? `<div class="a-qr">${qr}${L.qr.trim() ? `<small>${esc(L.qr)}</small>` : ''}</div>` : ''}
        ${s.terms.trim() ? `<div class="a-terms">${esc(s.terms)}</div>` : ''}
      </footer>`;
    const fit = this.fit(A);
    return { lists, lim, shown, clamp: !!clamp, fit, hasPrice: !!hasPrice, hasPhoto };
  },

  fit(A) {
    const { $, poster } = A;
    const body = $('.a-body', poster);
    const over = () => poster.scrollWidth > poster.clientWidth + 1 || body.scrollHeight > body.clientHeight + 1
      || poster.scrollHeight > poster.clientHeight + 1 || ($('.a-title', poster).scrollWidth > $('.a-title', poster).clientWidth + 1);
    // alleen de titel verkleinen als één lang woord anders niet past
    const fitTitle = () => {
      const tt = $('.a-title', poster);
      let k = 1; poster.style.setProperty('--tk', '1');
      while (tt.scrollWidth > tt.clientWidth + 1 && k > 0.5) { k -= 0.04; poster.style.setProperty('--tk', k.toFixed(2)); }
    };
    return A.fitLoop(poster, over, fitTitle);
  },

  checks(A, info) {
    const { t, state } = A;
    const out = [];
    if (!state.title.trim()) out.push(['err', t('cNoTitle')]);
    if (!info.hasPrice && !state.deal.trim()) out.push(['warn', t('cNoPrice')]);
    if (!state.validity.trim()) out.push(['warn', t('cNoValid')]);
    const names = t('names');
    if (info.shown.points < info.lists.points.length) out.push(['warn', t('cMany', names.points, info.shown.points, info.lists.points.length)]);
    const long = info.lists.points.filter((x) => x.length > 60).length;
    if (long) out.push(['warn', t('cLong', long)]);
    if (info.fit < 0.85) out.push(['warn', t('cSmall')]);
    if (!state.terms.trim()) out.push(['warn', t('cNoTerms')]);
    if (!info.hasPhoto) out.push(['warn', t('cNoPhoto')]);
    if (!state.phone.trim() && !state.email.trim() && !state.web.trim()) out.push(['err', t('cNoContact')]);
    return out;
  },
});
