/* Afbeeldingstype: quote (citaat met naam, functie en optionele foto). Geen lijsten, dus geen automatisch inkorten:
   de lettergrootte volgt de lengte van het citaat en de schaal wordt zo nodig verkleind. */
Types.register('quote', {
  names: { nl: 'Quote', pl: 'Cytat' },
  title: { nl: 'Quote-generator', pl: 'Generator cytatów' },
  storage: 'quote',
  css: ['../../core/poster-base.css', 'quote.css'],
  deps: [],

  formats: ['square', 'portrait', 'story'],
  sizes: { square: [1080, 1080], portrait: [1080, 1350], story: [1080, 1920] },
  fileNames: { square: '1x1', portrait: '4x5', story: '9x16' },

  listKeys: [],
  minLi: { square: 0, portrait: 0, story: 0 },
  variants: () => [undefined],

  form: [
    { legend: 'lgQuote', items: [{ k: 'quote', kind: 'textarea', rows: 5 }] },
    { legend: 'lgQAuthor', items: [
      { k: 'author', label: 'fAuthor', ph: 'Marieke de Vries' },
      { k: 'role', label: 'fRole', ph: 'Eigenaar, Bakkerij De Vries' },
    ] },
    { legend: 'lgQFoot', items: [{ k: 'foot', label: 'fFoot' }] },
    { legend: 'lgPhoto', items: [{ kind: 'photo' }] },
  ],
  labelsSummary: 'advSum',
  labelFields: [['kicker', 'lKicker']],

  file: (s) => ({ name: s.author || s.quote.slice(0, 30), title: s.author ? `Quote ${s.author}` : 'Quote', link: '' }),

  empty(A, pl = 'nl') {
    const P = A.presets[pl];
    return { format: 'square', posterLang: pl, quote: '', author: '', role: '', foot: P.foot, photo: null, labels: { ...P.labels } };
  },
  sample(A) {
    return {
      ...this.empty(A),
      quote: 'Sinds we dit gebruiken zien onze berichten er elke keer professioneel uit, en het kost me nog maar vijf minuten.',
      author: 'Marieke de Vries', role: 'Eigenaar, Bakkerij De Vries',
    };
  },

  renderPass(A) {
    const { esc, poster, BRAND } = A, K = A.kit;
    const s = A.state, L = s.labels;
    const text = s.quote.trim();
    // lettergrootte volgt de lengte; de schaal --f vangt de rest op
    const size = text.length <= 60 ? 76 : text.length <= 110 ? 64 : text.length <= 170 ? 54 : text.length <= 240 ? 46 : 40;
    K.setup(s.photo ? 'has-photo' : '', '');
    poster.style.setProperty('--qs', size + 'px');
    poster.innerHTML = `
      ${K.logo()}
      <div class="q-body">
        ${L.kicker.trim() ? `<div class="q-kicker" data-move="kicker">${esc(L.kicker)}</div>` : ''}
        <svg class="q-mark" viewBox="0 0 64 48" aria-hidden="true"><path d="M0 48V28C0 12 9 2 25 0l2 8C18 10 14 16 14 22h12v26zM36 48V28C36 12 45 2 61 0l2 8C54 10 50 16 50 22h12v26z"/></svg>
        <blockquote class="q-text" data-move="quote">${esc(K.hy(text || 'Quote'))}</blockquote>
        ${s.author.trim() || s.role.trim() ? `<div class="q-author" data-move="author">
          ${s.photo ? `<div class="q-photo" style="background-image:url('${s.photo}')"></div>` : ''}
          <div>${s.author.trim() ? `<div class="q-name">${esc(s.author)}</div>` : ''}${s.role.trim() ? `<div class="q-role">${esc(s.role)}</div>` : ''}</div>
        </div>` : ''}
      </div>
      <footer class="q-foot"><span>${esc(s.foot)}</span><span class="q-brand">${esc(BRAND.name)}</span></footer>`;
    const body = A.$('.q-body', poster);
    const fit = A.fitLoop(poster, () => body.scrollHeight > body.clientHeight + 1 || poster.scrollWidth > poster.clientWidth + 1);
    return { lists: {}, shown: {}, fit, len: text.length };
  },

  checks(A, info) {
    const { t, state } = A;
    const out = [];
    if (!state.quote.trim()) out.push(['err', t('cNoQuote')]);
    if (info.len > 240) out.push(['warn', t('cQuoteLong')]);
    if (!state.author.trim()) out.push(['warn', t('cNoAuthor')]);
    if (info.fit < 0.85) out.push(['warn', t('cSmall')]);
    return out;
  },
});
