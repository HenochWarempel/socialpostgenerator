/* Afbeeldingstype: mededeling (witte kaart op gekleurd vlak met een grote tekst, optionele kop en scheidslijn, foto en logo onderaan). */
Types.register('mededeling', {
  names: { nl: 'Mededeling', pl: 'Komunikat' },
  title: { nl: 'Mededeling-generator', pl: 'Generator komunikatów' },
  storage: 'mededeling',
  css: ['../../core/poster-base.css', '../../core/poster-card.css'],
  deps: [],

  formats: ['square', 'portrait', 'story'],
  sizes: { square: [1080, 1080], portrait: [1080, 1350], story: [1080, 1920] },
  fileNames: { square: '1x1', portrait: '4x5', story: '9x16' },

  listKeys: [],
  minLi: { square: 0, portrait: 0, story: 0 },
  variants: () => [undefined],

  form: [
    { legend: 'lgMTitle', items: [{ k: 'title', label: 'fMTitle', ph: 'Koopzondag 1 november' }] },
    { legend: 'lgMText', items: [{ k: 'text', kind: 'textarea', rows: 5 }] },
    PosterKit.look({ align: true, divider: true }),
    { legend: 'lgPhoto', items: [{ kind: 'photo' }] },
  ],
  labelFields: [],

  file: (s) => ({ name: s.title || s.text.slice(0, 30), title: s.title || 'Mededeling', link: '' }),

  empty(A, pl = 'nl') {
    const P = A.presets[pl];
    return { format: 'square', posterLang: pl, title: '', text: '', photo: null, bg: A.BRAND.palette[0].color, font: 'sans', align: 'center', divider: 'yes', logoPos: 'right', labels: { ...P.labels } };
  },
  sample(A) {
    return { ...this.empty(A), text: 'Deze week hebben we wat meer tijd nodig om te bakken.\n\nVanaf donderdag kan je weer gezellig bij ons terecht! ☕🍰' };
  },

  renderPass(A) {
    const { esc, poster } = A, K = A.kit;
    const s = A.state;
    const text = s.text.trim(), title = s.title.trim();
    const n = text.length + title.length;
    const size = n <= 50 ? 72 : n <= 100 ? 62 : n <= 160 ? 54 : n <= 240 ? 46 : 40;
    K.cardSetup(s.photo ? 'has-photo' : '');
    poster.style.setProperty('--cs', size + 'px');
    poster.innerHTML = `
      <div class="c-card" data-move="card">
        ${title ? `<div class="c-title">${esc(title)}</div>` : ''}
        ${title && text && s.divider === 'yes' ? '<div class="c-div"></div>' : ''}
        <div class="c-text">${esc(text || 'Tekst van de mededeling')}</div>
      </div>
      ${s.photo ? `<div class="c-photo" data-move="photo" style="background-image:url('${s.photo}')"></div>` : ''}
      ${K.logoImg()}`;
    const fit = A.fitLoop(poster, K.cardOver(A.$('.c-card', poster)));
    return { lists: {}, shown: {}, fit, len: n };
  },

  checks(A, info) {
    const { t, state } = A;
    const out = [];
    if (!state.text.trim()) out.push(['err', t('cNoText')]);
    if (info.len > 260) out.push(['warn', t('cTextLong')]);
    if (info.fit < 0.85) out.push(['warn', t('cSmall')]);
    return out;
  },
});
