/* Afbeeldingstype: productpost (productfoto op wit, prijs, badge, kenmerken, bestellen). */
Types.register('product', {
  names: { nl: 'Product', pl: 'Produkt' },
  title: { nl: 'Productpost-generator', pl: 'Generator postów produktowych' },
  storage: 'product',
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
    { legend: 'lgPMain', items: [
      { k: 'title', label: 'fName', ph: 'Ambachtelijke notenbrood' },
      { k: 'subtitle', label: 'fTagline', ph: 'Elke ochtend vers gebakken' },
    ] },
    { legend: 'lgPPrice', items: [{ grid: [
      { k: 'priceNew', label: 'fPrice', ph: '€ 4,50' },
      { k: 'priceNote', label: 'fPriceNote', ph: 'per brood' },
      { k: 'badge', label: 'fBadge', ph: 'Nieuw' },
    ] }] },
    { legend: 'lgPPoints', items: [{ k: 'points', kind: 'textarea', rows: 4 }] },
    { legend: 'lgPApply', items: [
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
  labelFields: [['kicker', 'lKicker'], ['qr', 'lQr']],

  file: (s) => ({ name: s.title, title: s.title || 'Product', link: s.applyUrl }),

  empty(A, pl = 'nl') {
    const P = A.presets[pl];
    return {
      format: 'square', posterLang: pl, title: '', subtitle: '', priceNew: '', priceNote: '', badge: '', points: '', applyUrl: '', photo: null,
      phone: '', email: '', web: '', address: '', ...A.BRAND.contact, cta: P.cta, ctaSub: P.ctaSub, terms: P.terms, labels: { ...P.labels },
      ...(A.layout === 'kaart' ? { bg: A.BRAND.palette[0].color, font: 'sans', align: 'left', divider: 'yes', logoPos: 'right' } : {}),
    };
  },
  sample(A) {
    return {
      ...this.empty(A),
      title: 'Ambachtelijk notenbrood', subtitle: 'Elke ochtend vers gebakken',
      priceNew: '€ 4,50', priceNote: 'per brood', badge: 'Nieuw',
      points: ['Gemaakt met zuurdesem', 'Zonder toegevoegde suikers', 'Ook in een kleine variant'].join('\n'),
    };
  },

  renderCard(A, cut) {
    const { lines, poster } = A, K = A.kit;
    const s = A.state, L = s.labels, lim = this.limits[s.format];
    const lists = { points: lines(s.points) };
    const shown = { points: Math.max(0, Math.min(lim, lists.points.length) - (cut.points || 0)) };
    const hasPrice = !!s.priceNew.trim();
    K.cardSetup(`art photo-contain${s.photo ? ' has-photo' : ''}`);
    poster.style.setProperty('--ts', K.titleSize(s.title.length) + 'px');
    poster.innerHTML = `${K.article({
      kicker: L.kicker, title: s.title || 'Productnaam', subtitle: s.subtitle, photo: s.photo,
      figure: K.price({ now: s.priceNew, note: s.priceNote, stamp: s.badge }),
      list: K.list(lists.points.slice(0, shown.points)), terms: s.terms,
    })}${K.logoImg()}${K.contactBlock()}`;
    const fit = K.fitArticle();
    return { lists, lim, shown, clamp: false, fit, hasPhoto: !!s.photo, hasPrice };
  },

  renderPass(A, cut, variant, clamp) {
    if (A.layout === 'kaart') return this.renderCard(A, cut);
    const { esc, lines, poster } = A, K = A.kit;
    const s = A.state, L = s.labels, lim = this.limits[s.format];
    const lists = { points: lines(s.points) };
    const shown = { points: Math.max(0, Math.min(lim, lists.points.length) - (cut.points || 0)) };
    const hasPhoto = !!s.photo;
    const hasPrice = !!s.priceNew.trim();
    K.setup(`${hasPhoto ? 'has-photo' : ''}${clamp ? ' clamp' : ''}`, s.title);
    poster.innerHTML = `
      ${K.top({ kicker: L.kicker, title: s.title || 'Productnaam', subtitle: s.subtitle })}
      <div class="s-body">
        <div class="s-hero${hasPhoto ? ' contain' : ''}"${hasPhoto ? ` style="background-image:url('${s.photo}')"` : ''}>
          ${K.deal(s.badge)}
          ${hasPrice ? `<div class="s-price" data-move="price">
            <div class="s-now">${esc(s.priceNew)}</div>
            ${s.priceNote.trim() ? `<div class="s-note">${esc(s.priceNote)}</div>` : ''}
          </div>` : ''}
        </div>
        ${K.list(lists.points.slice(0, shown.points))}
      </div>
      ${K.foot(L)}`;
    const fit = K.fitBanner();
    return { lists, lim, shown, clamp: !!clamp, fit, hasPhoto, hasPrice };
  },

  checks(A, info) {
    const { t, state } = A;
    const out = [];
    if (!state.title.trim()) out.push(['err', t('cNoName')]);
    if (!info.hasPhoto) out.push(['warn', t('cNoPhoto')]);
    if (!info.hasPrice) out.push(['warn', t('cNoPrice')]);
    if (info.shown.points < info.lists.points.length) out.push(['warn', t('cMany', t('names').points, info.shown.points, info.lists.points.length)]);
    return out.concat(A.kit.commonChecks(state, info, t));
  },
});
