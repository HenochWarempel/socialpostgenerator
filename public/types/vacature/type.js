/* Afbeeldingstype: vacature (poster met titel, kerngegevens, drie lijstblokken, contactvoet).
   De algemene motor (core/app.js) bouwt het formulier uit `form`, kiest de beste layoutvariant en exporteert. */
Types.register('vacature', {
  names: { nl: 'Vacature', pl: 'Oferta pracy' },
  title: { nl: 'Vacatureposter-generator', pl: 'Generator plakatów ofert pracy' },
  storage: 'poster',                       // bewaard onder `<klant>-poster-v1` (zelfde sleutel als vóór het typesysteem)
  css: ['poster.css'],
  deps: ['parser.js', 'ai.js'],

  formats: ['square', 'portrait', 'landscape'],
  sizes: { square: [1080, 1080], portrait: [1080, 1350], landscape: [1200, 628] },
  fileNames: { square: '1x1', portrait: '4x5', landscape: '1200x628' },

  // automatisch inkorten van lijsten (zie solve() in core/app.js)
  listKeys: ['tasks', 'profile', 'offer'],
  limits: { square: { tasks: 3, profile: 3, offer: 4 }, portrait: { tasks: 4, profile: 4, offer: 4 }, landscape: { tasks: 3, profile: 3, offer: 3 } },
  minLi: { square: 22, portrait: 24, landscape: 20 },
  liSelector: '.p-sec li',
  variants: (format) => (format === 'landscape' ? [undefined] : ['lay-a', 'lay-c']),

  // formulier (teksten via i18n-sleutels uit strings.js)
  form: [
    { legend: 'lgFunction', items: [
      { k: 'title', label: 'fTitle', ph: 'Pracownik Działu Technicznego' },
      { k: 'employer', label: 'fEmployer', ph: 'Międzynarodowa firma produkcyjna' },
      { k: 'highlight', label: 'fHighlight', ph: '35 dodatkowych dni wolnych' },
    ] },
    { legend: 'lgFacts', items: [{ grid: [
      { k: 'location', label: 'fLocation', ph: 'Ulft-Varsseveld' },
      { k: 'hours', label: 'fHours', ph: '40 godz. · 1 zmiana' },
      { k: 'contract', label: 'fContract', ph: 'Umowa od ręki' },
      { k: 'salary', label: 'fSalary', ph: '€ 16–19 / godz.' },
    ] }] },
    { legend: 'lgTasks', items: [{ k: 'tasks', kind: 'textarea', rows: 5 }] },
    { legend: 'lgProfile', items: [{ k: 'profile', kind: 'textarea', rows: 5 }] },
    { legend: 'lgOffer', items: [{ k: 'offer', kind: 'textarea', rows: 5 }] },
    { legend: 'lgApply', items: [
      { k: 'cta', label: 'fCta' },
      { k: 'ctaSub', label: 'fCtaSub' },
      { grid: [
        { k: 'phone', label: 'fPhone' }, { k: 'email', label: 'fEmail' }, { k: 'web', label: 'fWeb' },
        { k: 'reference', label: 'fRef', ph: 'JR-2026-014' },
      ] },
      { k: 'applyUrl', label: 'fUrl', input: 'url', phBrand: 'exampleUrl' },
    ] },
    { legend: 'lgPhoto', items: [{ kind: 'photo' }] },
  ],
  labelsSummary: 'advSum',
  labelFields: [['tasks', 'lTasks'], ['profile', 'lProfile'], ['offer', 'lOffer'], ['tagline', 'lTagline'], ['kicker', 'lKicker'],
    ['location', 'lLocation'], ['hours', 'lHours'], ['contract', 'lContract'], ['salary', 'lSalary'], ['qr', 'lQr']],

  importer: {
    parse: (ls) => VacancyParser.parse(ls),
    textToLines: (t) => VacancyParser.textToLines(t),
    fileToLines: (f) => VacancyParser.fileToLines(f),
    ai: (text, opts) => AIExtract.extract(text, opts),
    keys: ['title', 'employer', 'highlight', 'location', 'hours', 'contract', 'salary', 'tasks', 'profile', 'offer', 'reference', 'applyUrl'],
    reportKeys: ['title', 'location', 'hours', 'salary', 'tasks', 'profile', 'offer'],
    listKeys: ['tasks', 'profile', 'offer'],
  },

  file: (s) => ({ name: s.title, title: s.title || 'Vacature', link: s.applyUrl }),

  empty(A, pl = A.presets.pl ? 'pl' : 'nl') {
    const P = A.presets[pl];
    return {
      format: 'square', posterLang: pl, title: '', employer: '', highlight: '', location: '', hours: '', contract: '', salary: '',
      tasks: '', profile: '', offer: '', reference: '', applyUrl: '', photo: null,
      phone: '', email: '', web: '', ...A.BRAND.contact, cta: P.cta, ctaSub: P.ctaSub, labels: { ...P.labels },
    };
  },
  sample(A) {
    if (!A.presets.pl) {
      return {
        ...this.empty(A),
        title: 'Medewerker Technische Dienst', employer: 'Internationale machinebouwer',
        highlight: '35 extra vrije dagen', location: 'Ulft-Varsseveld', hours: 'Dagdienst · 1 ploeg', contract: 'Vast contract',
        tasks: ['Onderhoud en inspectie van machines', 'Storingen analyseren en verhelpen', 'Reparaties en kleine aanpassingen', 'Meewerken aan verbetering van processen'].join('\n'),
        profile: ['Technische opleiding op mbo-niveau of vergelijkbare ervaring', 'Kennis van werktuigbouw, elektrotechniek of automatisering', 'Goede beheersing van Nederlands of Engels', 'Woonachtig in de regio Ulft-Doetinchem'].join('\n'),
        offer: ['Dagdienst, één ploeg', '35 extra vrije dagen per jaar', 'Vast contract en een goed salaris', 'Moderne techniek en afwisselende projecten'].join('\n'),
      };
    }
    return {
      ...this.empty(A),
      title: 'Pracownik Działu Technicznego', employer: 'Międzynarodowy producent maszyn',
      highlight: '35 dodatkowych dni wolnych', location: 'Ulft-Varsseveld', hours: 'Jedna zmiana · dzienna', contract: 'Stabilne zatrudnienie',
      tasks: ['Przeglądy techniczne i konserwacja maszyn', 'Diagnozowanie i usuwanie awarii', 'Naprawy i drobne modyfikacje maszyn', 'Udział w modernizacji procesów produkcyjnych'].join('\n'),
      profile: ['Wykształcenie techniczne na poziomie MBO lub odpowiednie doświadczenie', 'Znajomość mechaniki, elektrotechniki lub automatyki', 'Komunikatywny angielski lub niemiecki (holenderski mile widziany)', 'Własne zakwaterowanie w regionie Ulft-Doetinchem'].join('\n'),
      offer: ['Praca na jedną zmianę, w godzinach dziennych', 'Aż 35 dodatkowych dni wolnych w roku', 'Stabilne zatrudnienie i atrakcyjne wynagrodzenie', 'Nowoczesne technologie i ciekawe projekty'].join('\n'),
    };
  },

  /* ---------- poster tekenen ---------- */
  renderPass(A, cut, variant, clamp) {
    const { $, esc, lines, svg, poster, BRAND } = A;
    const s = A.state, L = s.labels, lim = this.limits[s.format];
    const titleSize = (len) => (len <= 20 ? 76 : len <= 32 ? 66 : len <= 46 ? 58 : 50);
    // Nederlandse samenstellingen logisch afbreken (Magazijn-medewerker); bij Pools doet de browser dat zelf
    const hy = (txt) => (s.posterLang === 'nl' ? Hyphen.hyphenate(txt) : txt);
    const lists = { tasks: lines(s.tasks), profile: lines(s.profile), offer: lines(s.offer) };
    const shown = {};
    for (const k of Object.keys(lists)) shown[k] = Math.max(0, Math.min(lim[k], lists[k].length) - (cut[k] || 0));
    const facts = ['location', 'hours', 'contract', 'salary'].filter((k) => s[k].trim());
    const land = s.format === 'landscape';
    const hasPhoto = !!s.photo && !land;
    const sec = (k, cls = '') => {
      const items = lists[k].slice(0, shown[k]);
      return items.length ? `<section class="p-sec ${cls}" data-move="${k}"><h2>${esc(L[k])}</h2><ul>${items.map((i) => `<li>${esc(hy(i))}</li>`).join('')}</ul></section>` : '';
    };
    const contact = [['phone', s.phone], ['email', s.email], ['web', s.web]].filter(([, v]) => v && v.trim());
    const qr = s.applyUrl.trim() ? A.qrSvg(s.applyUrl.trim()) : '';
    const factHtml = facts.map((k) => `<div class="p-fact"><div class="p-ico">${svg(k)}</div><div class="p-fact-t"><div class="p-fact-l">${esc(L[k])}</div><div class="p-fact-v">${esc(s[k])}</div></div></div>`).join('');
    const titleHtml = `${L.kicker.trim() && land ? `<div class="p-employer" style="margin:0 0 10px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;font-size:calc(18px*var(--s))">${esc(L.kicker)}</div>` : ''}
          <h1 class="p-title" data-move="title">${esc(hy(s.title || 'Functietitel'))}</h1>
          ${s.employer.trim() ? `<div class="p-employer" data-move="employer">${esc(hy(s.employer))}</div>` : ''}
          ${s.highlight.trim() ? `<div class="p-badge" data-move="badge">${esc(s.highlight)}</div>` : ''}`;
    const sh = BRAND.shapes;
    const blob = `<div class="p-blob"><img src="${BRAND.shapeUrl('blob')}" width="${sh.blob.width}" height="${sh.blob.height}" alt=""></div><img class="p-logo" src="${BRAND.url(BRAND.logo)}" alt="${esc(BRAND.name)}"${BRAND.logoStyle() ? ` style="${BRAND.logoStyle()}"` : ''}>`;
    const foot = `<footer class="p-foot">
        <div class="p-cta"><div class="p-cta-t">${esc(s.cta)}</div>${s.ctaSub.trim() ? `<div class="p-cta-s">${esc(s.ctaSub)}</div>` : ''}</div>
        <div class="p-contact">${contact.map(([k, v]) => `<div>${svg(k)}<span>${esc(v)}</span></div>`).join('')}</div>
        ${qr ? `<div class="p-qr">${qr}${L.qr.trim() ? `<small>${esc(L.qr)}</small>` : ''}</div>` : ''}
        ${s.reference.trim() ? `<div class="p-ref">${esc(s.reference)}</div>` : ''}
      </footer>`;

    const offerLong = Math.max(0, ...lists.offer.slice(0, shown.offer).map((x) => x.length)) > 32;
    poster.className = `poster fmt-${s.format}${hasPhoto ? ' has-photo' : ''}${offerLong ? ' offer-1' : ''}${clamp ? ' clamp' : ''}`;
    poster.lang = s.posterLang === 'pl' ? 'pl' : 'nl';
    poster.style.setProperty('--ts', titleSize(s.title.length) + 'px');
    if (land) {
      poster.innerHTML = `
        <aside class="L-left">${blob}
          ${titleHtml}
          ${facts.length ? `<div class="L-facts">${factHtml}</div>` : ''}
        </aside>
        <section class="L-right">${sec('tasks')}${sec('profile')}${sec('offer')}</section>
        ${foot}`;
    } else {
      const two = (lists.tasks.length ? 1 : 0) + (lists.profile.length ? 1 : 0);
      const cols = two ? `<div class="p-cols"${two === 1 ? ' style="grid-template-columns:1fr"' : ''}>${sec('tasks')}${sec('profile')}</div>` : '';
      poster.innerHTML = `
        <div class="p-bgtop"${hasPhoto ? ` style="background-image:url('${s.photo}')"` : ''}></div>
        <div class="p-top">${blob}${facts.length ? `<div class="p-facts">${factHtml}</div>` : ''}</div>
        <div class="p-main">
          <img class="p-wave" src="${BRAND.shapeUrl('wave')}" width="${sh.wave.width}" height="${sh.wave.height}" alt="">
          <img class="p-union" src="${BRAND.shapeUrl('union')}" width="${sh.union.width}" height="${sh.union.height}" alt="">
          <div class="p-content">${titleHtml}${cols}${sec('offer', 'p-offer')}</div>
        </div>
        ${foot}`;
    }
    // hero groeit mee als de kerngegevens (onder elkaar rechts) meer ruimte nodig hebben
    poster.style.removeProperty('--hh'); poster.style.setProperty('--f', '1');
    const factsEl = $('.p-facts', poster);
    if (factsEl) {
      const def = parseFloat(getComputedStyle(poster).getPropertyValue('--hh')) || 300;
      const need = factsEl.offsetHeight + 62;
      if (need > def) poster.style.setProperty('--hh', Math.ceil(need) + 'px');
    }
    poster.classList.remove('lay-a', 'lay-c');
    if (!land) poster.classList.add(variant || 'lay-a');
    const fit = this.fit(A);
    return { lists, lim, facts, shown, clamp: !!clamp, fit };
  },

  fit(A) {
    const { $, poster } = A;
    const content = $('.p-content', poster), main = $('.p-main', poster), right = $('.L-right', poster), left = $('.L-left', poster);
    const over = () => {
      if (poster.scrollWidth > poster.clientWidth + 1) return true;
      const tt = $('.p-title', poster);
      if (tt && tt.scrollWidth > tt.clientWidth + 1) return true;      // één lang woord mag niet midden in het woord breken
      if (content) return content.offsetTop + content.offsetHeight > main.clientHeight + 1 || poster.scrollHeight > poster.clientHeight + 1;
      return right.scrollHeight > right.clientHeight + 1 || left.scrollHeight > left.clientHeight + 1;
    };
    // alleen de titel verkleinen als één lang woord anders niet past (de rest van de poster blijft groot)
    const fitTitle = () => {
      const tt = $('.p-title', poster); if (!tt) return;
      let k = 1; poster.style.setProperty('--tk', '1');
      while (tt.scrollWidth > tt.clientWidth + 1 && k > 0.5) { k -= 0.04; poster.style.setProperty('--tk', k.toFixed(2)); }
    };
    return A.fitLoop(poster, over, fitTitle);
  },

  /* ---------- controle ---------- */
  checks(A, info) {
    const { t, state } = A;
    const { lists, facts, shown, clamp } = info;
    const out = [];
    if (!state.title.trim()) out.push(['err', t('cNoTitle')]);
    const names = t('names');
    for (const k of Object.keys(lists)) {
      if (!lists[k].length) out.push(['warn', t('cEmpty', names[k])]);
      else if (shown[k] < lists[k].length) out.push(['warn', t('cMany', names[k], shown[k], lists[k].length)]);
    }
    const long = Object.values(lists).flat().filter((x) => x.length > 90).length;
    if (long) out.push(['warn', t('cLong', long)]);
    if (clamp) out.push(['warn', t('cClamp')]);
    if (info.fit * ({ square: 1, portrait: 1.12, landscape: 0.84 }[state.format]) < 0.85) out.push(['warn', t('cSmall')]);
    if (!facts.length) out.push(['warn', t('cNoFacts')]);
    if (!state.phone.trim() && !state.email.trim() && !state.web.trim()) out.push(['err', t('cNoContact')]);
    if (!state.applyUrl.trim()) out.push(['warn', t('cQr')]);
    return out;
  },
});
