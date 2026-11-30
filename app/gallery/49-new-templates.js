// 30 Nov: the 14 new Hub templates (Template Studio) inside the real gallery.
// They are shown only to PicGrades staff (layouts.json group "pgnew") until Deepak approves each one;
// approving = changing that layout's group to "story" in layouts.json.
// Each template runs in the Template Studio page (app/demo-studio, ?embed=1) filled with THIS wedding's
// names, events and photos; its buttons (Find me, Upload, Reel, Post, Blessings, an event) call the app.
(function () {
  if (!window.PGStoryStudio) return;
  const IDS = ['v1r', 'v7r', 'v8r', 'v9r', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'w1', 'w2', 'w3'];
  const url = id => (id ? (window.pgImg ? pgImg(id, 1400) : 'https://lh3.googleusercontent.com/d/' + id + '=w1400') : '');
  const idOf = x => (x && typeof x === 'object' ? x.id : x);
  // "Try your photos": the opening photo and one photo per event can be changed (tune.photos: hero, ev-0, ev-1 …)
  function slotsFor(data, tune) {
    const ph = (tune && tune.photos) || {}, out = [], first = e => idOf((e.featured || [])[0] || (e.photos || [])[0] || (e.teaser || [])[0]);
    const cover = (data.cover || [])[0] || (data.pool || [])[0] || ((data.events || [])[0] && first(data.events[0]));
    out.push({ k: 'hero', label: 'Opening photo', id: ph.hero || idOf(cover) || '' });
    (data.events || []).slice(0, 12).forEach((e, i) => out.push({ k: 'ev-' + i, label: (e.name || 'Event ' + (i + 1)) + ' · photo', id: ph['ev-' + i] || first(e) || '' }));
    return out;
  }
  const WORDS = {};   // the words each template showed last time (for the Words tab while the page reloads)
  function dataFor(data, tune) {
    tune = tune || {}; const ph = tune.photos || {};
    const seen = {}, pool = [], add = x => { const id = idOf(x); if (id && !seen[id]) { seen[id] = 1; pool.push(id); } };
    if (ph.hero) add(ph.hero);
    (data.cover || []).forEach(add);
    if (data.couple) { add(data.couple.bride); add(data.couple.groom); }
    (data.pool || []).forEach(add);
    const evs = (data.events || []).map((e, i) => {
      const first = ph['ev-' + i] || (e.featured || [])[0] || (e.photos || [])[0] || (e.teaser || [])[0];
      (e.featured || []).slice(0, 6).forEach(add); (e.photos || e.teaser || []).slice(0, 4).forEach(add);
      return { n: e.name || 'Event', t: e.when || e.day || e.date || '', photo: url(idOf(first)) };
    });
    return {
      pg: 'studio-data',
      names: tune.names || data.names || '', date: tune.date || [data.date, data.place].filter(Boolean).join(' · '), texts: tune.texts || {},
      hero: url(pool[0]), photos: pool.slice(0, 60).map(url), events: evs,
      dark: document.documentElement.getAttribute('data-tkg-theme') === 'dark'
    };
  }
  function mount(id, box, data, act, opts) {
    opts = opts || {}; const scroller = opts.scroller || null;
    box.classList.add('pg-nt-box');
    const fr = document.createElement('iframe');
    fr.className = 'pg-nt-frame'; fr.title = 'Wedding page';
    fr.src = '/app/demo-studio/index.html?embed=1&t=' + encodeURIComponent(id);
    const size = () => { const h = scroller ? scroller.clientHeight : (window.pgVH ? pgVH() : window.innerHeight); fr.style.height = h + 'px'; };
    fr.style.cssText = 'display:block;width:100%;border:0;background:transparent';
    size(); box.appendChild(fr);
    const send = () => { try { fr.contentWindow.postMessage(dataFor(data || {}, opts.tune), location.origin); } catch (e) {} };
    const onMsg = e => {
      if (e.origin !== location.origin || e.source !== fr.contentWindow) return;
      const m = e.data || {}; if (m.pg !== 'studio-act') return;
      if (m.a === 'hello') return send();
      if (m.a === 'ready') return;
      if (m.a === 'texts') { const had = JSON.stringify(WORDS[id] || []); WORDS[id] = m.x || []; if (had !== JSON.stringify(WORDS[id]) && opts.onWords) opts.onWords(); return; }
      if (m.a === 'nophoto') return pulseGalleries();
      if (act) act(m.a, m.x);
    };
    window.addEventListener('message', onMsg); window.addEventListener('resize', size);
    fr.addEventListener('load', send);
    return {
      kind: 'nt-' + id, root: fr, ov: null, events: [],
      slots: () => slotsFor(data || {}, opts.tune), photo: k => (slotsFor(data || {}, opts.tune).find(x => x.k === k) || {}).id || '',
      texts: () => WORDS[id] || [], layers: () => [], order: () => [], refresh: size,
      destroy() { window.removeEventListener('message', onMsg); window.removeEventListener('resize', size); fr.remove(); box.classList.remove('pg-nt-box'); }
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
  PGStoryStudio.info = kind => (ntId(kind) ? { id: kind, name: NAMES[ntId(kind)] || kind, venue: '', pal: {}, dpal: {}, fd: '', motion: [] } : baseInfo(kind));
  if (baseColors) PGStoryStudio.colors = (kind, dark) => (ntId(kind) ? [] : baseColors(kind, dark));
  IDS.forEach(id => {
    const kind = 'nt-' + id; let live = null;
    PGStoryStudio.mods[kind] = {
      render(box, data, act, opts) { if (live) live.destroy(); live = mount(id, box, data, act, opts); return live; },
      destroy() { if (live) live.destroy(); live = null; }
    };
    if (PGStoryStudio.kinds.indexOf(kind) < 0) PGStoryStudio.kinds.push(kind);
  });
})();
