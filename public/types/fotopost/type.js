/* Afbeeldingstype: foto-post (één foto met afgeronde hoeken in een kleurkader of met dunne rand, korte tekst op een witte strook). */
Types.register('fotopost', {
  names: { nl: 'Foto-post', pl: 'Post ze zdjęciem' },
  title: { nl: 'Foto-post-generator', pl: 'Generator postów ze zdjęciem' },
  storage: 'fotopost',
  css: ['../../core/poster-base.css', '../../core/poster-card.css'],
  deps: [],

  formats: ['square', 'portrait', 'story'],
  sizes: { square: [1080, 1080], portrait: [1080, 1350], story: [1080, 1920] },
  fileNames: { square: '1x1', portrait: '4x5', story: '9x16' },

  listKeys: [],
  minLi: { square: 0, portrait: 0, story: 0 },
  variants: () => [undefined],

  form: [
    { legend: 'lgPhotoMain', items: [{ kind: 'photo' }] },
    { legend: 'lgFCaption', items: [{ k: 'caption', label: 'fCaption', ph: 'Opera taart, nu in de vitrine' }] },
    { legend: 'lgLook', items: [
      { k: 'bg', kind: 'choice', label: 'fBg', options: 'palette' },
      { k: 'frame', kind: 'choice', label: 'fFrame', options: [{ v: 'kader', label: 'oFrameFilled' }, { v: 'rand', label: 'oFrameLine' }] },
      { k: 'font', kind: 'choice', label: 'fFont', options: [{ v: 'sans', label: 'oSans' }, { v: 'head', label: 'oSerif' }] },
      { k: 'logoPos', kind: 'choice', label: 'fLogo', options: [{ v: 'right', label: 'oRight' }, { v: 'left', label: 'oLeft' }, { v: 'none', label: 'oNone' }] },
    ] },
  ],
  labelFields: [],

  file: (s) => ({ name: s.caption || 'foto', title: s.caption || 'Foto-post', link: '' }),

  empty(A, pl = 'nl') {
    const P = A.presets[pl];
    return { format: 'square', posterLang: pl, caption: '', photo: null, bg: A.BRAND.palette[0].color, frame: 'kader', font: 'sans', logoPos: 'none', labels: { ...P.labels } };
  },
  sample(A) { return { ...this.empty(A), caption: 'Nieuw in de vitrine' }; },

  renderPass(A) {
    const { esc, poster } = A, K = A.kit;
    const s = A.state;
    const cap = s.caption.trim();
    K.cardSetup(`frame-${s.frame || 'kader'} ${s.photo ? 'has-photo' : ''}`);
    poster.style.setProperty('--cs', (cap.length <= 30 ? 52 : cap.length <= 60 ? 44 : 38) + 'px');
    poster.innerHTML = `
      <div class="c-bigphoto"${s.photo ? ` style="background-image:url('${s.photo}')"` : ''}></div>
      ${cap ? `<div class="c-cap" data-move="caption">${esc(cap)}</div>` : ''}
      ${K.logoImg()}`;
    const capEl = A.$('.c-cap', poster);
    const fit = capEl ? A.fitLoop(poster, () => capEl.scrollHeight > capEl.clientHeight + 1 || capEl.offsetHeight > poster.clientHeight * 0.3) : 1;
    return { lists: {}, shown: {}, fit, len: cap.length, hasPhoto: !!s.photo };
  },

  checks(A, info) {
    const { t, state } = A;
    const out = [];
    if (!info.hasPhoto) out.push(['err', t('cNoPhoto')]);
    if (info.len > 80) out.push(['warn', t('cCapLong')]);
    return out;
  },
});
