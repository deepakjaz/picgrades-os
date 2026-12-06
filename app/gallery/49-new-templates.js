// 30 Nov: the 14 new Hub templates (Template Studio) inside the real gallery.
// 1 Dec: approved — visible to everyone in Stories (layouts.json group "story").
// Each template runs in the slim template page (app/templates/nt.html, ?embed=1) filled with THIS wedding's
// names, events and photos; its buttons (Find me, Upload, Reel, Post, Blessings, an event) call the app.
(function () {
  if (!window.PGStoryStudio) return;
  const IDS = ['v1r', 'v7r', 'v8r', 'v9r', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'w1', 'w2', 'w3'];
  const PAL = {"v1r": {"pal": {"bg": "#F6ECDF", "ink": "#5E1515", "acc": "#B8862F", "card": "#FFFBF4", "band": "#1C0E0B"}, "dpal": {"bg": "#1C0E0B", "ink": "#F3DDB0", "acc": "#D6A049", "card": "#2A1510", "band": "#F6ECDF"}, "fd": "Cormorant Garamond"}, "v7r": {"pal": {"bg": "#F4EFE4", "ink": "#3E3A26", "acc": "#9A7B3E", "card": "#FBF8F0", "band": "#1B1C14"}, "dpal": {"bg": "#1B1C14", "ink": "#EDE6D2", "acc": "#C8A867", "card": "#25271B", "band": "#F4EFE4"}, "fd": "Cormorant Garamond"}, "v8r": {"pal": {"bg": "#F1E2C8", "ink": "#4A1810", "acc": "#B07A2A", "acc2": "#7A2A1E", "card": "#E8D3AE", "band": "#6B2318"}, "dpal": {"bg": "#1D110B", "ink": "#F3DDB0", "acc": "#D2A04C", "acc2": "#E2B868", "card": "#2A1811", "band": "#6B2318"}, "fd": "Cormorant Garamond"}, "v9r": {"pal": {"bg": "#F6F0E6", "ink": "#3A3028", "acc": "#B8954F", "card": "#FFFDF8", "band": "#1C1915"}, "dpal": {"bg": "#1C1915", "ink": "#F1E8DA", "acc": "#C9A35E", "card": "#27231E", "band": "#F6F0E6"}, "fd": "Cormorant Garamond"}, "g1": {"pal": {"bg": "#F6F2EC", "ink": "#1E1B18", "acc": "#B8925A", "acc2": "#7A5A32", "card": "#EFE8DC", "band": "#12151C"}, "dpal": {"bg": "#12151C", "ink": "#F9F7F3", "acc": "#CFA86E", "acc2": "#E5C38E", "card": "#1B202B", "band": "#F6F2EC"}, "fd": "Cormorant Garamond"}, "g2": {"pal": {"bg": "#F4F6F2", "ink": "#18261E", "acc": "#4B6B56", "acc2": "#8C9E90", "card": "#E8EDE6", "band": "#0F1713"}, "dpal": {"bg": "#0F1713", "ink": "#ECF1EC", "acc": "#7FA38B", "acc2": "#567360", "card": "#18241E", "band": "#F4F6F2"}, "fd": "Instrument Serif"}, "g3": {"pal": {"bg": "#FAF9F6", "ink": "#141413", "acc": "#8E795E", "acc2": "#C5B8A5", "card": "#F1EFEA", "band": "#0E0E0D"}, "dpal": {"bg": "#0E0E0D", "ink": "#F5F4F0", "acc": "#BFA98A", "acc2": "#5C554B", "card": "#191917", "band": "#FAF9F6"}, "fd": "Bodoni Moda"}, "g4": {"pal": {"bg": "#FAF6F0", "ink": "#231F1D", "acc": "#8E3538", "acc2": "#6B2427", "card": "#F2ECE1", "band": "#171413"}, "dpal": {"bg": "#171413", "ink": "#F5EFE6", "acc": "#C86D70", "acc2": "#E09496", "card": "#211D1B", "band": "#FAF6F0"}, "fd": "Cormorant Garamond"}, "g5": {"pal": {"bg": "#F9F6EE", "ink": "#1F1E1B", "acc": "#B58E52", "acc2": "#7E6031", "card": "#F1ECE0", "band": "#141412"}, "dpal": {"bg": "#141412", "ink": "#F5F1E8", "acc": "#CFA96B", "acc2": "#E2C28B", "card": "#1E1D1A", "band": "#F9F6EE"}, "fd": "Cormorant Garamond"}, "g6": {"pal": {"bg": "#F5F1EA", "ink": "#241E1A", "acc": "#B89454", "acc2": "#5C4332", "card": "#EAE3D7", "band": "#151210"}, "dpal": {"bg": "#151210", "ink": "#F3EDE4", "acc": "#CFA966", "acc2": "#DFC18A", "card": "#201B18", "band": "#F5F1EA"}, "fd": "Cormorant Garamond"}, "g7": {"pal": {"bg": "#121110", "ink": "#F8F5F0", "acc": "#D69E58", "acc2": "#ECC28B", "card": "#1C1A18", "band": "#0C0B0A"}, "dpal": {"bg": "#0C0B0A", "ink": "#F8F5F0", "acc": "#E2AC66", "acc2": "#F3CE9A", "card": "#161412", "band": "#121110"}, "fd": "Cormorant Garamond"}, "w1": {"pal": {"bg": "#0E0C0A", "ink": "#F8F4EE", "acc": "#D4A857", "acc2": "#E7C582", "card": "#191613", "band": "#090807"}, "dpal": {"bg": "#090807", "ink": "#F8F4EE", "acc": "#E2B968", "acc2": "#F2D394", "card": "#141210", "band": "#0E0C0A"}, "fd": "Cormorant Garamond"}, "w2": {"pal": {"bg": "#091114", "ink": "#F4F8F8", "acc": "#7EC4CF", "acc2": "#A8DCE4", "card": "#111E23", "band": "#070D10"}, "dpal": {"bg": "#070D10", "ink": "#F4F8F8", "acc": "#8AD0DA", "acc2": "#B4E2E8", "card": "#0F1A1F", "band": "#091114"}, "fd": "Cormorant Garamond"}, "w3": {"pal": {"bg": "#100E0C", "ink": "#F8F5F0", "acc": "#D9AE61", "acc2": "#EBC888", "card": "#1B1714", "band": "#0B0A08"}, "dpal": {"bg": "#0B0A08", "ink": "#F8F5F0", "acc": "#E5BC6E", "acc2": "#F2D496", "card": "#161310", "band": "#100E0C"}, "fd": "Cormorant Garamond"}};   // each template's own colours (from app/templates/nt.html)
  const COLOR_NAMES = { bg: 'Background', card: 'Cards & frames', band: 'Bands & scrolls', ink: 'Text', acc: 'Gold / accent', acc2: 'Second accent' };   // step 158: each part of a template, as layers
  const WORDS = {}, PHOTOS = {}, BYURL = {}, LAYERS = {};   // step 134: LAYERS = the parts of each template's page (for Layers: show / hide)   // the words / photos each template showed last time; photo id by its address
  const idFromUrl = u => BYURL[u] || '';   // the words each template showed last time (for the Words tab while the page reloads)
  const url = id => { const u = id ? (window.pgImg ? pgImg(id, 1400) : 'https://lh3.googleusercontent.com/d/' + id + '=w1400') : ''; if (u) BYURL[u] = id; return u; };
  const idOf = x => (x && typeof x === 'object' ? x.id : x);
  // "Try your photos": the opening photo and one photo per event can be changed (tune.photos: hero, ev-0, ev-1 …)
  function slotsFor(data, tune, kind) {
    const ph = (tune && tune.photos) || {}, out = [], first = e => idOf((e.featured || [])[0] || (e.photos || [])[0] || (e.teaser || [])[0]);
    const cover = (data.cover || [])[0] || (data.pool || [])[0] || ((data.events || [])[0] && first(data.events[0]));
    out.push({ k: 'hero', label: 'Opening photo', id: ph.hero || idOf(cover) || '' });
    (data.events || []).slice(0, 12).forEach((e, i) => out.push({ k: 'ev-' + i, label: (e.name || 'Event ' + (i + 1)) + ' · photo', id: ph['ev-' + i] || first(e) || '' }));
    (PHOTOS[kind] || []).forEach(x => out.push({ k: x.k, label: x.label, id: ph[x.k] || idFromUrl(x.url) }));   // every other photo on the page
    return out;
  }
  // step 148: an event's day and time from its photos' capture time ("Sat 14 Dec · Evening"); nothing when unknown
  function whenOf(photos) {
    const ts = (photos || []).map(p => p && p.t).filter(t => /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(String(t || ''))).sort(); if (!ts.length) return '';
    const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2})/.exec(ts[0]), d = new Date(+m[1], +m[2] - 1, +m[3], +m[4]), h = +m[4];
    return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + (h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : h < 21 ? 'Evening' : 'Night');
  }
  function dataFor(data, tune, dark) {
    tune = tune || {}; const ph = tune.photos || {};
    const seen = {}, pool = [], add = x => { const id = idOf(x); if (id && !seen[id]) { seen[id] = 1; pool.push(id); } };
    if (ph.hero) add(ph.hero);
    (data.cover || []).forEach(add);
    if (data.couple) { add(data.couple.bride); add(data.couple.groom); }
    (data.pool || []).forEach(add);
    const evs = (data.events || []).map((e, i) => {
      const first = ph['ev-' + i] || (e.featured || [])[0] || (e.photos || [])[0] || (e.teaser || [])[0];
      (e.featured || []).slice(0, 6).forEach(add); (e.photos || e.teaser || []).slice(0, 4).forEach(add);
      return { n: e.name || 'Event', t: e.when || e.day || e.date || whenOf(e.photos), photo: url(idOf(first)) };
    });
    return {
      pg: 'studio-data',
      names: tune.names || data.names || '', date: tune.date || [data.date, data.place].filter(Boolean).join(' · '), texts: tune.texts || {},
      frame: tune.frame || {}, colors: tune.colors || {}, header: tune.header || {}, hide: tune.hide || [],
      slotPhotos: Object.keys(ph).filter(k => /^p\d{1,3}$/.test(k)).reduce((o, k) => { o[k] = url(ph[k]); return o; }, {}),
      hero: url(pool[0]), photos: pool.slice(0, 60).map(url), events: evs,
      films: window.PGFilms ? PGFilms.list().length : 0,
      studio: (typeof GALLERY !== 'undefined' && GALLERY.studio) || (data.studio !== 'Your photographer' && data.studio) || '',   // step 155: the real photographer / studio name
      venue: data.place || '', notes: ((typeof GALLERY !== 'undefined' && GALLERY.recentNotes) || []).slice(-12).reverse().map(n => ({ x: n.text, by: n.name })),   // step 148   // step 138: how many videos guests can play (the film card shows ▶ Play our film)
      dark: dark != null ? !!dark : document.documentElement.getAttribute('data-tkg-theme') === 'dark'   // step 135: the editor's Light / Dark choice wins; otherwise the app's
    };
  }
  function mount(id, box, data, act, opts) {
    opts = opts || {}; const scroller = opts.scroller || null;
    box.classList.add('pg-nt-box');
    const fr = document.createElement('iframe');
    fr.className = 'pg-nt-frame'; fr.title = 'Wedding page';
    fr.src = '/app/templates/nt.html?embed=1&t=' + encodeURIComponent(id) + (opts.edit ? '&edit=1' : '');   // step 134: edit=1 inside the editor
    const size = () => { const h = opts.height ? opts.height() : scroller ? scroller.clientHeight : (window.pgVH ? pgVH() : window.innerHeight); fr.style.height = h + 'px'; };   // step 136: a zoomed preview gives its own height
    fr.style.cssText = 'display:block;width:100%;border:0;background:transparent';
    size(); box.appendChild(fr);
    // while the page loads: the wedding's opening photo, never an empty or demo screen
    const coverId = ((opts.tune || {}).photos || {}).hero || idOf((data.cover || [])[0] || (data.pool || [])[0]);
    let cover = coverId ? document.createElement('div') : null;
    if (cover) { cover.className = 'pg-nt-cover'; cover.style.cssText = 'position:absolute;left:0;right:0;top:0;height:' + fr.style.height + ';z-index:2;pointer-events:none;transition:opacity .3s;background:#000 url("' + url(coverId) + '") center/cover no-repeat'; box.style.position = 'relative'; box.appendChild(cover); }
    const send = () => { try { fr.contentWindow.postMessage(dataFor(data || {}, opts.tune, opts.dark), location.origin); } catch (e) {} };
    const edit = () => { try { fr.contentWindow.postMessage(Object.assign(dataFor(data || {}, opts.tune, opts.dark), { pg: 'studio-edit' }), location.origin); } catch (e) {} };
    // step 135: a guest flips Light / Dark in the app → the template page changes too (it was told only once, when it opened)
    const mo = new MutationObserver(() => { if (opts.dark == null) edit(); }); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tkg-theme'] });
    const onMsg = e => {
      if (e.origin !== location.origin || e.source !== fr.contentWindow) return;
      const m = e.data || {}; if (m.pg !== 'studio-act') return;
      if (m.a === 'hello') return send();
      if (m.a === 'films') { if (window.PGFilms) PGFilms.open(null, { owner: !!(window.PGControl && ['couple', 'photographer', 'picgrades', 'demo'].indexOf(PGControl.role()) > -1) }); return; }   // step 138: the film card → the films full screen
      if (m.a === 'ready') { if (cover) { cover.style.opacity = '0'; setTimeout(() => cover && cover.remove(), 300); } return; }
      if (m.a === 'photos') { const had = JSON.stringify(PHOTOS['nt-' + id] || []); PHOTOS['nt-' + id] = m.x || []; if (had !== JSON.stringify(m.x || []) && opts.onWords) opts.onWords(); return; }
      if (m.a === 'texts') { const had = JSON.stringify(WORDS[id] || []); WORDS[id] = m.x || []; if (had !== JSON.stringify(WORDS[id]) && opts.onWords) opts.onWords(); return; }
      if (m.a === 'layers') { const had = JSON.stringify(LAYERS[id] || []); LAYERS[id] = m.x || []; if (had !== JSON.stringify(LAYERS[id]) && opts.onWords) opts.onWords(); return; }
      if (m.a === 'tapword') { if (opts.pickText) opts.pickText(String(m.x || '')); return; }   // step 134: words tapped on the page (editor only)
      if (m.a === 'tapphoto') { if (opts.pick) opts.pick(String(m.x || '')); return; }   // step 134: a photo tapped on the page (editor only)
      if (m.a === 'nophoto') return pulseGalleries();
      if (act) act(m.a, m.x);
    };
    window.addEventListener('message', onMsg); window.addEventListener('resize', size);
    fr.addEventListener('load', send);
    return {
      kind: 'nt-' + id, root: fr, ov: null, events: [],
      slots: () => slotsFor(data || {}, opts.tune, 'nt-' + id), photo: k => (slotsFor(data || {}, opts.tune, 'nt-' + id).find(x => x.k === k) || {}).id || '',
      boxOf: k => { try { const d = fr.contentDocument, n = d && d.querySelector('#vp img[data-ph="' + (fr.contentWindow.pgSpot ? fr.contentWindow.pgSpot(k) : '') + '"]'); if (!n) return null; const r = n.getBoundingClientRect(), op = fr.contentWindow.getComputedStyle(n).objectPosition.split(' '); return { ratio: r.width / r.height, dfy: /%$/.test(op[1] || '') ? parseFloat(op[1]) : 50 }; } catch (e) { return null; } },
      texts: () => WORDS[id] || [], layers: () => LAYERS[id] || [], order: () => [], refresh: size,
      focus(k) { try { fr.contentWindow.postMessage({ pg: 'studio-focus', k: k || '' }, location.origin); } catch (e) {} },   // step 134: outline a part / words / photo and bring it into view
      update(tune, o) { opts.tune = tune; if (o && 'dark' in o) opts.dark = o.dark; edit(); },   // a change in the editor: no reload (step 135: with its Light / Dark)
      destroy() { mo.disconnect(); window.removeEventListener('message', onMsg); window.removeEventListener('resize', size); fr.remove(); if (cover) cover.remove(); box.classList.remove('pg-nt-box'); }
    };
  }
  // a photo that does nothing when tapped: the Galleries button glows once, to show where the photos are
  function pulseGalleries() {
    const b = document.querySelector('.tkg-nav-item[data-nav="gallery"]'); if (!b) return;
    b.classList.remove('pg-nav-pulse'); void b.offsetWidth; b.classList.add('pg-nav-pulse');
    clearTimeout(b._pgPulse); b._pgPulse = setTimeout(() => b.classList.remove('pg-nav-pulse'), 1300);
  }
  // the layout preview and Try your photos mount through PGStoryStudio.mount / .info (via 54-tune.js): send the new kinds here
  const NAMES = { v1r: 'Haveli · Silk Thread', v7r: 'Vineyard Estate', v8r: 'Royal Fort', v9r: 'Grand Ballroom', g1: 'Heritage Courtyard · Dusk', g2: 'Misty Tea Estate', g3: 'Alabaster Gallery', g4: 'The Letter', g5: 'Window Light', g6: 'The Album', g7: 'Colour Splash', w1: 'The Wedding Wheel', w2: 'Touch the Water', w3: 'Deck of Moments' };
  const baseMount = PGStoryStudio.mount, baseInfo = PGStoryStudio.info, baseColors = PGStoryStudio.colors;
  const ntId = k => (/^nt-/.test(k || '') ? k.slice(3) : null);
  PGStoryStudio.mount = (kind, box, data, act, opts) => (ntId(kind) ? mount(ntId(kind), box, data, act, opts) : baseMount(kind, box, data, act, opts));
  PGStoryStudio.info = kind => (ntId(kind) ? { id: kind, name: NAMES[ntId(kind)] || kind, venue: '', pal: (PAL[ntId(kind)] || {}).pal || {}, dpal: (PAL[ntId(kind)] || {}).dpal || {}, fd: (PAL[ntId(kind)] || {}).fd || '', motion: [] } : baseInfo(kind));
  if (baseColors) PGStoryStudio.colors = (kind, dark) => { if (!ntId(kind)) return baseColors(kind, dark); const p = (PAL[ntId(kind)] || {})[dark ? 'dpal' : 'pal'] || {}; return Object.keys(COLOR_NAMES).filter(k => /^#/.test(p[k] || '')).map(k => ({ k, name: COLOR_NAMES[k], value: p[k] })); };
  // the couple's own colours also go on the rest of the app (gallery, moments, nav), over the template's theme
  function appColours(cur) {
    const r = document.documentElement.style, V = { bg: ['--bg-cream'], card: ['--bg-box'], ink: ['--ink'], acc: ['--cta-peach'], acc2: ['--accent-terracotta'] };
    Object.values(V).forEach(a => a.forEach(v => r.removeProperty(v)));
    ['--bg-cream-rgb', '--pg-glass', '--ink-soft', '--border-hairline', '--pg-glass-line'].forEach(v => r.removeProperty(v));
    const t = cur && ntId(cur.story) && cur.tune, dark = document.documentElement.getAttribute('data-tkg-theme') === 'dark';
    const c = t && t.colors && t.colors[dark ? 'dark' : 'light']; if (!c) return;
    Object.keys(V).forEach(k => { if (/^#[0-9a-f]{6}$/i.test(c[k] || '')) V[k].forEach(v => r.setProperty(v, c[k])); });
    // step 158: the nav bar, sheets and lines follow the couple's colours too (they come from the theme otherwise)
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
    if (/^#[0-9a-f]{6}$/i.test(c.bg || '')) r.setProperty('--bg-cream-rgb', rgb(c.bg));
    const glass = /^#[0-9a-f]{6}$/i.test(c.card || '') ? c.card : (/^#[0-9a-f]{6}$/i.test(c.bg || '') ? c.bg : '');
    if (glass) r.setProperty('--pg-glass', 'rgba(' + rgb(glass) + ',0.72)');
    if (/^#[0-9a-f]{6}$/i.test(c.ink || '')) { r.setProperty('--ink-soft', 'rgba(' + rgb(c.ink) + ',0.72)'); r.setProperty('--border-hairline', 'rgba(' + rgb(c.ink) + ',0.16)'); r.setProperty('--pg-glass-line', 'rgba(' + rgb(c.ink) + ',0.12)'); }
  }
  let lastCur = null; window.pgNtColours = cur => { lastCur = cur; appColours(cur); };
  new MutationObserver(() => appColours(lastCur)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tkg-theme'] });
  IDS.forEach(id => {
    const kind = 'nt-' + id; let live = null;
    PGStoryStudio.mods[kind] = {
      render(box, data, act, opts) { if (live) live.destroy(); live = mount(id, box, data, act, opts); return live; },
      destroy() { if (live) live.destroy(); live = null; }
    };
    if (PGStoryStudio.kinds.indexOf(kind) < 0) PGStoryStudio.kinds.push(kind);
  });
})();
