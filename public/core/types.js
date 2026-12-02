/* Register voor afbeeldingstypen. Elk type staat in types/<id>/ en bestaat uit:
     type.js    definitie (zie hieronder), roept Types.register('<id>', {...}) aan
     strings.js teksten NL/PL van het type (Types.setStrings)
     *.css      layout van het type (genoemd in def.css)
   Definitie (def):
     names, title         {nl, pl}  naam in de keuzelijst en kop van de app
     storage              sleutel-deel voor localStorage: `<klant>-<storage>-v1`
     css, deps            bestanden in de map van het type (CSS en scripts, in volgorde geladen)
     formats, sizes, fileNames   beschikbare formaten, pixelmaten, naamdeel in bestandsnaam
     form, labelFields    veldenlijst waaruit het formulier wordt gebouwd (zie core/app.js: buildForm)
     listKeys, minItems, minLi, liSelector, variants(format)   voor het automatisch inkorten (solve)
     importer             optioneel: tekst/bestand -> velden (alleen als het type dat nodig heeft)
     empty(A, lang), sample(A)   beginstaat; A is de app-API
     renderPass(A, cut, variant, clamp) -> info   tekent de poster
     checks(A, info) -> [[type, tekst], ...]       meldingen onder het voorbeeld
     file(state)          { name, title, link } voor bestandsnaam / PDF */
(function () {
  const registry = {};
  const strings = {};
  const loaded = new Set();
  const addScript = (src) => new Promise((res, rej) => {
    if (loaded.has(src)) return res();
    const s = document.createElement('script');
    s.src = src; s.onload = () => { loaded.add(src); res(); }; s.onerror = () => rej(new Error('Kon ' + src + ' niet laden.'));
    document.head.appendChild(s);
  });
  const addCss = (href) => new Promise((res) => {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = href; l.onload = l.onerror = () => res();
    // vóór core/app.css, zodat de volgorde in de cascade gelijk blijft aan die van vóór het typesysteem
    document.head.insertBefore(l, document.querySelector('link[href="core/app.css"]'));
  });
  window.Types = {
    registry,
    register(id, def) { registry[id] = Object.assign({ id, base: `types/${id}/` }, def); },
    setStrings(id, s) { strings[id] = s; },
    load: (id) => addScript(`types/${id}/type.js`),
    // laadt CSS, scripts en teksten van het actieve type
    async activate(def) {
      await Promise.all((def.css || []).map((f) => addCss(def.base + f)));
      for (const d of def.deps || []) await addScript(def.base + d);
      await addScript(def.base + 'strings.js');
      for (const lg of Object.keys(strings[def.id] || {})) Object.assign(window.I18N[lg] || (window.I18N[lg] = {}), strings[def.id][lg]);
    },
  };
})();
