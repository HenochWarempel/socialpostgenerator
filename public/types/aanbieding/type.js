/* Afbeeldingstype: aanbieding (titel, foto met prijs en voordeel, punten, geldigheid, voorwaarden, contactvoet).
   Vaste teksten en voorwaarden per klant staan in brand.json -> types.aanbieding.presets. */
Types.register('aanbieding', {
  names: { nl: 'Aanbieding', pl: 'Oferta' },
  title: { nl: 'Aanbieding-generator', pl: 'Generator ofert' },
  storage: 'aanbieding',
  css: ['../../core/poster-base.css', '../../core/poster-card.css'],
  deps: [],

  formats: ['square', 'portrait', 'story'],
  sizes: { square: [1080, 1080], portrait: [1080, 1350], story: [1080, 1920] },
  fileNames: { square: '1x1', portrait: '4x5', story: '9x16' },

  listKeys: ['points'],
  limits: { square: 3, portrait: 3, story: 4 },
  minLi: { square: 22, portrait: 24, story: 24 },
  liSelector: '.s-list li',
  variants: () => [undefined],

  form: (A) => [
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
      { grid: [{ k: 'phone', label: 'fPhone' }, { k: 'email', label: 'fEmail' }, { k: 'web', label: 'fWeb' }, { k: 'address', label: 'fAddress' }] },
      { k: 'applyUrl', label: 'fUrl', input: 'url', ph: 'https://…' },
    ] },
    { legend: 'lgATerms', items: [{ k: 'terms', kind: 'textarea', rows: 2 }] },
    ...(A.layout === 'kaart' ? [PosterKit.look({ align: true, divider: true })] : []),
    { legend: 'lgPhoto', items: [{ kind: 'photo' }] },
  ],
  labelsSummary: 'advSum',
  labelFields: [['kicker', 'lKicker'], ['was', 'lWas'], ['qr', 'lQr']],

  file: (s) => ({ name: s.title, title: s.title || 'Aanbieding', link: s.applyUrl }),

  empty(A, pl = 'nl') {
    const P = A.presets[pl];
    return {
      format: 'square', posterLang: pl, title: '', subtitle: '', priceNew: '', priceOld: '', priceNote: '', deal: '', validity: '',
      points: '', applyUrl: '', photo: null, phone: '', email: '', web: '', address: '', ...A.BRAND.contact,
      cta: P.cta, ctaSub: P.ctaSub, terms: P.terms, labels: { ...P.labels },
      ...(A.layout === 'kaart' ? { bg: A.BRAND.palette[0].color, font: 'sans', align: 'left', divider: 'yes', logoPos: 'right' } : {}),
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

  // kaart-opmaak: gekleurd vlak, witte kaart met alles erin, logo en contact onderaan
  renderCard(A, cut) {
    const { lines, poster } = A, K = A.kit;
    const s = A.state, L = s.labels, lim = this.limits[s.format];
    const lists = { points: lines(s.points) };
    const shown = { points: Math.max(0, Math.min(lim, lists.points.length) - (cut.points || 0)) };
    const hasPrice = !!(s.priceNew.trim() || s.priceOld.trim());
    K.cardSetup(`art${s.photo ? ' has-photo' : ''}`);
    poster.style.setProperty('--ts', K.titleSize(s.title.length) + 'px');
    poster.innerHTML = `${K.article({
      kicker: L.kicker, title: s.title || 'Titel', subtitle: s.subtitle, photo: s.photo,
      figure: K.price({ old: s.priceOld, oldLabel: L.was, now: s.priceNew, note: s.priceNote, stamp: s.deal }),
      list: K.list(lists.points.slice(0, shown.points)), meta: K.meta([['calendar', s.validity]]), terms: s.terms,
    })}${K.logoImg()}${K.contactBlock()}`;
    const fit = K.fitArticle();
    return { lists, lim, shown, clamp: false, fit, hasPrice, hasPhoto: !!s.photo };
  },

  renderPass(A, cut, variant, clamp) {
    if (A.layout === 'kaart') return this.renderCard(A, cut);
    const { esc, lines, poster } = A, K = A.kit;
    const s = A.state, L = s.labels, lim = this.limits[s.format];
    const lists = { points: lines(s.points) };
    const shown = { points: Math.max(0, Math.min(lim, lists.points.length) - (cut.points || 0)) };
    const items = lists.points.slice(0, shown.points);
    const hasPhoto = !!s.photo;
    const hasPrice = s.priceNew.trim() || s.priceOld.trim();

    K.setup(`${hasPhoto ? 'has-photo' : ''}${clamp ? ' clamp' : ''}`, s.title);
    poster.innerHTML = `
      ${K.top({ kicker: L.kicker, title: s.title || 'Titel', subtitle: s.subtitle })}
      <div class="s-body">
        <div class="s-hero"${hasPhoto ? ` style="background-image:url('${s.photo}')"` : ''}>
          ${K.deal(s.deal)}
          ${hasPrice ? `<div class="s-price" data-move="price">
            ${s.priceOld.trim() ? `<div class="s-was">${L.was.trim() ? `${esc(L.was)} ` : ''}<s>${esc(s.priceOld)}</s></div>` : ''}
            ${s.priceNew.trim() ? `<div class="s-now">${esc(s.priceNew)}</div>` : ''}
            ${s.priceNote.trim() ? `<div class="s-note">${esc(s.priceNote)}</div>` : ''}
          </div>` : ''}
        </div>
        ${K.list(items)}
        ${K.pill('calendar', s.validity)}
      </div>
      ${K.foot(L)}`;
    const fit = K.fitBanner();
    return { lists, lim, shown, clamp: !!clamp, fit, hasPrice: !!hasPrice, hasPhoto };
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
    if (!state.phone.trim() && !state.email.trim() && !state.web.trim() && !(state.address || '').trim()) out.push(['err', t('cNoContact')]);
    return out;
  },
});
