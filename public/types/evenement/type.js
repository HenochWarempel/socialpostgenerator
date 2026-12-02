/* Afbeeldingstype: evenement (titel, datum en tijd op de hero, locatie en prijs als pillen, programma, aanmelden). */
Types.register('evenement', {
  names: { nl: 'Evenement', pl: 'Wydarzenie' },
  title: { nl: 'Evenement-generator', pl: 'Generator wydarzeń' },
  storage: 'evenement',
  css: ['../../core/poster-base.css', '../../core/poster-card.css', 'evenement.css'],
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
    { legend: 'lgEMain', items: [
      { k: 'title', label: 'fTitle', ph: 'Open dag: kom langs en proef mee' },
      { k: 'subtitle', label: 'fSubtitle', ph: 'Voor alle buurtbewoners' },
    ] },
    { legend: 'lgEWhen', items: [{ grid: [
      { k: 'date', label: 'fDate', ph: 'Zaterdag 14 juni' },
      { k: 'time', label: 'fTime', ph: '14:00 – 17:00 uur' },
      { k: 'location', label: 'fLocation', ph: 'Dorpsstraat 12, Ulft' },
      { k: 'price', label: 'fPrice', ph: 'Gratis' },
    ] }] },
    { legend: 'lgEPoints', items: [{ k: 'points', kind: 'textarea', rows: 4 }] },
    { legend: 'lgEApply', items: [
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

  file: (s) => ({ name: s.title, title: s.title || 'Evenement', link: s.applyUrl }),

  empty(A, pl = 'nl') {
    const P = A.presets[pl];
    return {
      format: 'square', posterLang: pl, title: '', subtitle: '', date: '', time: '', location: '', price: '', points: '', applyUrl: '', photo: null,
      phone: '', email: '', web: '', address: '', ...A.BRAND.contact, cta: P.cta, ctaSub: P.ctaSub, terms: P.terms, labels: { ...P.labels },
      ...(A.layout === 'kaart' ? { bg: A.BRAND.palette[0].color, font: 'sans', align: 'left', divider: 'yes', logoPos: 'right' } : {}),
    };
  },
  sample(A) {
    return {
      ...this.empty(A),
      title: 'Open dag: kom langs en proef mee', subtitle: 'Voor alle buurtbewoners',
      date: 'Zaterdag 14 juni', time: '14:00 – 17:00 uur', location: 'Dorpsstraat 12, Ulft', price: 'Gratis',
      points: ['Rondleiding door het bedrijf', 'Proeverij en demonstraties', 'Speciale openingsaanbiedingen'].join('\n'),
    };
  },

  renderCard(A, cut) {
    const { esc, lines, poster } = A, K = A.kit;
    const s = A.state, L = s.labels, lim = this.limits[s.format];
    const lists = { points: lines(s.points) };
    const shown = { points: Math.max(0, Math.min(lim, lists.points.length) - (cut.points || 0)) };
    const when = s.date.trim() || s.time.trim()
      ? `<div class="c-fig"><div data-move="when">${s.date.trim() ? `<div class="c-date">${esc(s.date)}</div>` : ''}${s.time.trim() ? `<div class="c-time">${esc(s.time)}</div>` : ''}</div></div>` : '';
    K.cardSetup(`art${s.photo ? ' has-photo' : ''}`);
    poster.style.setProperty('--ts', K.titleSize(s.title.length) + 'px');
    poster.innerHTML = `${K.article({
      kicker: L.kicker, title: s.title || 'Titel', subtitle: s.subtitle, photo: s.photo, figure: when,
      list: K.list(lists.points.slice(0, shown.points)), meta: K.meta([['location', s.location], ['salary', s.price]]), terms: s.terms,
    })}${K.logoImg()}${K.contactBlock()}`;
    const fit = K.fitArticle();
    return { lists, lim, shown, clamp: false, fit };
  },

  renderPass(A, cut, variant, clamp) {
    if (A.layout === 'kaart') return this.renderCard(A, cut);
    const { esc, lines, poster } = A, K = A.kit;
    const s = A.state, L = s.labels, lim = this.limits[s.format];
    const lists = { points: lines(s.points) };
    const shown = { points: Math.max(0, Math.min(lim, lists.points.length) - (cut.points || 0)) };
    const hasPhoto = !!s.photo;
    K.setup(`${hasPhoto ? 'has-photo' : ''}${clamp ? ' clamp' : ''}`, s.title);
    poster.innerHTML = `
      ${K.top({ kicker: L.kicker, title: s.title || 'Titel', subtitle: s.subtitle })}
      <div class="s-body">
        <div class="s-hero"${hasPhoto ? ` style="background-image:url('${s.photo}')"` : ''}>
          ${s.date.trim() || s.time.trim() ? `<div class="e-when" data-move="when">
            ${s.date.trim() ? `<div class="e-date">${esc(K.hy(s.date))}</div>` : ''}
            ${s.time.trim() ? `<div class="e-time">${esc(s.time)}</div>` : ''}
          </div>` : ''}
        </div>
        ${s.location.trim() || s.price.trim() ? `<div class="e-facts">${K.pill('location', s.location)}${K.pill('salary', s.price)}</div>` : ''}
        ${K.list(lists.points.slice(0, shown.points))}
      </div>
      ${K.foot(L)}`;
    const fit = K.fitBanner();
    return { lists, lim, shown, clamp: !!clamp, fit };
  },

  checks(A, info) {
    const { t, state } = A;
    const out = [];
    if (!state.title.trim()) out.push(['err', t('cNoTitle')]);
    if (!state.date.trim()) out.push(['warn', t('cNoDate')]);
    if (!state.location.trim()) out.push(['warn', t('cNoLocation')]);
    if (info.shown.points < info.lists.points.length) out.push(['warn', t('cMany', t('names').points, info.shown.points, info.lists.points.length)]);
    if (!state.photo) out.push(['warn', t('cNoPhoto')]);
    return out.concat(A.kit.commonChecks(state, info, t));
  },
});
