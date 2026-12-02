/* Gedeelde bouwstenen voor posters in de typen aanbieding, evenement, product en quote.
   Gebruik in type.js: A.kit.top(...), A.kit.list(...), A.kit.foot(...), A.kit.fitBanner() enz. */
window.PosterKit = function (A) {
  const { $, esc, svg, poster, BRAND } = A;
  const hy = (txt) => (A.state.posterLang === 'nl' ? Hyphen.hyphenate(String(txt)) : String(txt));
  const titleSize = (len) => (len <= 20 ? 76 : len <= 32 ? 66 : len <= 46 ? 58 : 50);
  const logo = () => `<div class="p-blob"><img src="${BRAND.shapeUrl('blob')}" width="${BRAND.shapes.blob.width}" height="${BRAND.shapes.blob.height}" alt=""></div><img class="p-logo" src="${BRAND.url(BRAND.logo)}" alt="${esc(BRAND.name)}"${BRAND.logoStyle() ? ` style="${BRAND.logoStyle()}"` : ''}>`;
  return {
    hy, titleSize, logo,
    // zet klasse, taal en titelgrootte van de poster
    setup(cls, title) {
      const s = A.state;
      poster.className = `poster fmt-${s.format} ${cls || ''}`.trim();
      poster.lang = s.posterLang === 'pl' ? 'pl' : 'nl';
      poster.style.setProperty('--ts', titleSize(String(title || '').length) + 'px');
    },
    top({ kicker, title, subtitle }) {
      return `<div class="s-top">${logo()}
        ${kicker && kicker.trim() ? `<div class="s-kicker">${esc(kicker)}</div>` : ''}
        <h1 class="s-title">${esc(hy(title))}</h1>
        ${subtitle && subtitle.trim() ? `<div class="s-sub">${esc(hy(subtitle))}</div>` : ''}
      </div>`;
    },
    list(items) { return items.length ? `<ul class="s-list">${items.map((i) => `<li>${esc(hy(i))}</li>`).join('')}</ul>` : ''; },
    // cirkel met kort label of voordeel; de lettergrootte volgt het langste woord zodat niets buiten de cirkel valt
    deal(text) {
      const t = (text || '').trim();
      if (!t) return '';
      const longest = Math.max(...t.split(/\s+/).map((w) => w.length));
      const base = t.length > 6 ? 30 : 46;
      const fs = Math.max(20, Math.min(base, Math.floor(128 / (longest * 0.62))));
      return `<div class="s-deal"><span style="--ds:${fs}px">${esc(t)}</span></div>`;
    },
    pill(icon, text) { return text && text.trim() ? `<div class="s-pill">${svg(icon)}<span>${esc(text)}</span></div>` : ''; },
    // voet: oproep + contact uit de klantconfig + optionele QR en voorwaarden
    foot(L) {
      const s = A.state;
      const contact = [['phone', s.phone], ['email', s.email], ['web', s.web], ['location', s.address]].filter(([, v]) => v && v.trim());
      const qr = s.applyUrl && s.applyUrl.trim() ? A.qrSvg(s.applyUrl.trim()) : '';
      return `<footer class="s-foot">
        <div class="s-cta"><div class="s-cta-t">${esc(s.cta)}</div>${s.ctaSub && s.ctaSub.trim() ? `<div class="s-cta-s">${esc(s.ctaSub)}</div>` : ''}</div>
        <div class="s-contact">${contact.map(([k, v]) => `<div>${svg(k)}<span>${esc(v)}</span></div>`).join('')}</div>
        ${qr ? `<div class="s-qr">${qr}${L.qr && L.qr.trim() ? `<small>${esc(L.qr)}</small>` : ''}</div>` : ''}
        ${s.terms && s.terms.trim() ? `<div class="s-terms">${esc(s.terms)}</div>` : ''}
      </footer>`;
    },
    // schaal zoeken voor de banner-opmaak (.s-top + .s-body + .s-foot)
    fitBanner() {
      const body = $('.s-body', poster), tt = $('.s-title', poster);
      const over = () => poster.scrollWidth > poster.clientWidth + 1 || body.scrollHeight > body.clientHeight + 1
        || poster.scrollHeight > poster.clientHeight + 1 || tt.scrollWidth > tt.clientWidth + 1;
      // alleen de titel verkleinen als één lang woord anders niet past
      const fitTitle = () => {
        let k = 1; poster.style.setProperty('--tk', '1');
        while (tt.scrollWidth > tt.clientWidth + 1 && k > 0.5) { k -= 0.04; poster.style.setProperty('--tk', k.toFixed(2)); }
      };
      return A.fitLoop(poster, over, fitTitle);
    },
    // --- kaart-opmaak: gekleurd vlak, witte kaart, logo vrij in een hoek ---
    cardSetup(extra) {
      const s = A.state;
      poster.className = `poster fmt-${s.format} c-poster logo-${s.logoPos || 'none'} f-${s.font || 'sans'} a-${s.align || 'center'} ${extra || ''}`.trim();
      poster.lang = s.posterLang === 'pl' ? 'pl' : 'nl';
      poster.style.setProperty('--bg', s.bg);
    },
    logoImg() { return A.state.logoPos && A.state.logoPos !== 'none' ? `<img class="c-logo" src="${BRAND.url(BRAND.logo)}" alt="${esc(BRAND.name)}">` : ''; },
    // de kaart mag niet tot in logo of foto onderaan reiken
    cardOver(card) {
      return () => {
        const items = A.$$('.c-logo,.c-photo', poster);
        const limit = items.length ? Math.min(...items.map((e) => e.offsetTop)) - 24 : poster.clientHeight - 24;
        return card.offsetTop + card.offsetHeight > limit || poster.scrollWidth > poster.clientWidth + 1;
      };
    },
    // meldingen die voor alle typen gelden
    commonChecks(state, info, t, { contact = true } = {}) {
      const out = [];
      if (info.fit < 0.85) out.push(['warn', t('cSmall')]);
      if (contact && !(state.phone || '').trim() && !(state.email || '').trim() && !(state.web || '').trim() && !(state.address || '').trim()) out.push(['err', t('cNoContact')]);
      return out;
    },
  };
};

// formulierblok "Uiterlijk" voor typen met kaart-opmaak; opties: align, divider
window.PosterKit.look = (o = {}) => ({
  legend: 'lgLook',
  items: [
    { k: 'bg', kind: 'choice', label: 'fBg', options: 'palette' },
    { k: 'font', kind: 'choice', label: 'fFont', options: [{ v: 'sans', label: 'oSans' }, { v: 'head', label: 'oSerif' }] },
    ...(o.align ? [{ k: 'align', kind: 'choice', label: 'fAlign', options: [{ v: 'center', label: 'oCenter' }, { v: 'left', label: 'oLeftAlign' }] }] : []),
    ...(o.divider ? [{ k: 'divider', kind: 'choice', label: 'fDivider', options: [{ v: 'yes', label: 'oYes' }, { v: 'no', label: 'oNo' }] }] : []),
    { k: 'logoPos', kind: 'choice', label: 'fLogo', options: [{ v: 'right', label: 'oRight' }, { v: 'left', label: 'oLeft' }, { v: 'none', label: 'oNone' }] },
  ],
});
