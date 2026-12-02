/* Afbeeldingstype: openingstijden (kop plus regels "dag: tijd of status", per regel gewoon of vet). */
Types.register('openingstijden', {
  names: { nl: 'Openingstijden', pl: 'Godziny otwarcia' },
  title: { nl: 'Openingstijden-generator', pl: 'Generator godzin otwarcia' },
  storage: 'openingstijden',
  css: ['../../core/poster-base.css', '../../core/poster-card.css'],
  deps: [],

  formats: ['square', 'portrait', 'story'],
  sizes: { square: [1080, 1080], portrait: [1080, 1350], story: [1080, 1920] },
  fileNames: { square: '1x1', portrait: '4x5', story: '9x16' },

  listKeys: [],
  minLi: { square: 0, portrait: 0, story: 0 },
  variants: () => [undefined],

  form: [
    { legend: 'lgOHead', items: [{ k: 'heading', label: 'fOHead', ph: 'Openingstijden deze week' }] },
    { legend: 'lgORows', items: [{ k: 'rows', kind: 'textarea', rows: 7 }] },
    PosterKit.look({ divider: true }),
  ],
  labelFields: [],

  file: (s) => ({ name: s.heading || 'openingstijden', title: s.heading || 'Openingstijden', link: '' }),

  empty(A, pl = 'nl') {
    const P = A.presets[pl];
    return { format: 'square', posterLang: pl, heading: P.heading || '', rows: '', bg: A.BRAND.palette[0].color, font: 'head', divider: 'yes', logoPos: 'left', labels: { ...P.labels } };
  },
  sample(A) {
    return {
      ...this.empty(A),
      rows: ['dinsdag: besloten feest', 'woensdag: gesloten i.v.m. familie afspraken', 'donderdag: bakdag', '', '*vrijdag: open 10 tot 18 uur', '*zaterdag: open 10 tot 17 uur'].join('\n'),
    };
  },

  renderPass(A) {
    const { esc, lines, poster } = A, K = A.kit;
    const s = A.state;
    const rows = s.rows.split(/\r?\n/).map((l) => l.trim());
    while (rows.length && !rows[rows.length - 1]) rows.pop();
    const n = rows.filter(Boolean).length;
    const html = rows.map((raw) => {
      if (!raw) return '<div class="c-gap"></div>';
      const bold = raw.startsWith('*');
      const l = bold ? raw.slice(1).trim() : raw;
      const i = l.indexOf(':');
      return i > 0
        ? `<div class="c-row${bold ? ' b' : ''}"><span>${esc(l.slice(0, i + 1))}</span><span>${esc(l.slice(i + 1).trim())}</span></div>`
        : `<div class="c-row full${bold ? ' b' : ''}"><span>${esc(l)}</span></div>`;
    }).join('');
    K.cardSetup('');
    poster.style.setProperty('--cs', (n <= 4 ? 52 : n <= 6 ? 46 : n <= 8 ? 40 : 34) + 'px');
    poster.innerHTML = `
      <div class="c-card" data-move="card">
        ${s.heading.trim() ? `<div class="c-head">${esc(s.heading)}</div>` : ''}
        ${s.heading.trim() && n && s.divider === 'yes' ? '<div class="c-div"></div>' : ''}
        <div class="c-rows">${html || '<div class="c-row full"><span>dag: tijd</span></div>'}</div>
      </div>
      ${K.logoImg()}`;
    const fit = A.fitLoop(poster, K.cardOver(A.$('.c-card', poster)));
    return { lists: {}, shown: {}, fit, len: n };
  },

  checks(A, info) {
    const { t, state } = A;
    const out = [];
    if (!state.rows.trim()) out.push(['err', t('cNoRows')]);
    if (info.len > 9) out.push(['warn', t('cManyRows')]);
    if (info.fit < 0.85) out.push(['warn', t('cSmall')]);
    return out;
  },
});
