// Step 103: "Try your photos" for every template — the couple's choices laid over the real template, never a copy of its design.
// A template's choices (one set per template, kept in the wedding's versions):
//   photos { spot: photoId } · hide [spot] · names · date · colors { light, dark } · frame { spot: { fx, fy, z } } · motion 'off'
// The Template Studio templates (32-story-studio.js) already understand them. This file teaches the rest:
//   - canvas templates (34-canvas.js): the choices go into a copy of the design just before it is drawn
//   - Living Story and Editorial Album (30 / 31): the choices go into the story's photos and parts
// Each kind gives the editor (33-template-editor.js) the same things: mount() → { slots, photo, layers, refresh, destroy }, colors().
(function pgTune() {
  const clone = o => JSON.parse(JSON.stringify(o));
  const TYPE = { photo: 'Photo', title: 'Heading', text: 'Words', names: 'Names', date: 'Date line', action: 'Button', shape: 'Shape', art: 'Decoration', video: 'Video', card: 'Card', strip: 'Photo strip', blessings: 'Blessing', line: 'Line', icon: 'Icon' };
  const COLNAME = { bg: 'Background', ink: 'Words', acc: 'Accent', acc2: 'Second accent', card: 'Cards', sea: 'Extra' };
  const WORDY = { text: 1, action: 1 };   // step 106: parts whose words the couple can change (names and the date line have their own boxes)
  const darkApp = () => document.documentElement.getAttribute('data-tkg-theme') === 'dark';

  // ---- canvas ----
  // step 107: a part added from another template's design kit — its ids get the add's key in front, so the couple's choices for it
  // (photos, words, hide, order) stay separate from the template's own parts
  function kitSection(a) {
    const l = window.PGLayout && PGLayout.find(a.from), src = l && l.canvas && (l.canvas.sections || []).find(x => x.id === a.sec); if (!src) return null;
    const s = clone(src), pre = a.id + '-'; s.id = pre + src.id; s.kit = { from: a.from, sec: a.sec, name: (l.name || '').replace(/\s*\(editor\)\s*$/i, '') };
    (s.els || []).forEach(e => { e.id = pre + e.id; }); return s;
  }
  function withKit(doc, t) {
    (t.add || []).forEach(a => { const s = kitSection(a); if (!s) return; const at = doc.sections.findIndex(x => x.id === a.after); if (at < 0) doc.sections.push(s); else doc.sections.splice(at + 1, 0, s); });
    return doc;
  }
  function overlayCanvas(doc, t, dark) {
    doc = clone(doc || { sections: [] }); t = t || {};
    doc.sections = doc.sections || []; withKit(doc, t);
    const ph = t.photos || {}, hide = new Set(t.hide || []), fr = t.frame || {}, tx = t.texts || {};
    (t.sections || []).forEach(q => { if (q.on === false) hide.add(q.k); });
    if ((t.sections || []).length) {   // step 106: the couple's order of the parts (parts they never moved keep their place after)
      const pos = {}; t.sections.forEach((q, i) => { pos[q.k] = i; });
      const all = doc.sections || [], known = all.filter(x => x.id in pos).sort((a, b) => pos[a.id] - pos[b.id]); let ki = 0;
      doc.sections = all.map(x => (x.id in pos ? known[ki++] : x));
    }
    doc.sections = (doc.sections || []).filter(s => !hide.has(s.id));
    doc.sections.forEach(s => {
      if (s.bg && s.bg.src && ph['bg-' + s.id]) s.bg.src = { k: 'id', id: ph['bg-' + s.id] };
      if (s.bg && fr['bg-' + s.id]) { const f = fr['bg-' + s.id]; s.bg.fx = f.fx; s.bg.fy = f.fy; s.bg.z = f.z; }
      (s.els || []).forEach(e => {
        if (e.t === 'photo' && ph[e.id]) e.src = { k: 'id', id: ph[e.id] };
        if (e.t === 'photo' && fr[e.id]) { const f = fr[e.id]; e.s = Object.assign({}, e.s, { fx: f.fx, fy: f.fy, zm: f.z }); if (e.sl) e.sl = Object.assign({}, e.sl, { fx: f.fx, fy: f.fy, zm: f.z }); }
        if (hide.has(e.id)) { e.p = Object.assign({}, e.p, { hide: true }); if (e.l) e.l = Object.assign({}, e.l, { hide: true }); }
        if (WORDY[e.t] && typeof tx[e.id] === 'string' && tx[e.id].trim()) e.text = tx[e.id];   // step 106: the couple's own words
      });
    });
    if (t.fonts) {   // step 108: the couple's fonts — parts written in the template's heading / body font take the new one
      const was = Object.assign({}, doc.fonts), swap = { [was.head]: t.fonts.head, [was.body]: t.fonts.body };
      doc.sections.forEach(sx => (sx.els || []).forEach(e => ['s', 'sl'].forEach(k => { if (e[k] && e[k].font && swap[e[k].font]) e[k] = Object.assign({}, e[k], { font: swap[e[k].font] }); })));
      doc.fonts = Object.assign({}, doc.fonts, t.fonts);
    }
    const c = (t.colors || {})[dark ? 'dark' : 'light'];
    if (c) doc.colors = Object.assign({}, doc.colors, c);
    return doc;
  }
  function overlayWords(D, t) {
    if (!t) return D; D = Object.assign({}, D);
    if (t.names) D.names = t.names;
    if (t.date) { D.date = t.date; D.place = ''; }
    return D;
  }
  function sectionName(s, i) {
    if (s.kit) return 'Added · ' + s.kit.name;
    const has = k => (s.els || []).some(e => e.t === k);
    return has('names') ? 'Opening' : has('card') ? 'Cards' : (s.els || []).some(e => e.t === 'action' && /reel|post/.test(e.act || '')) ? 'Make something' : 'Part ' + (i + 1);
  }
  function mountCanvas(box, D, act, o) {
    const t = o.tune || {}, raw = o.doc || (t.doc) || { sections: [] }, base = withKit(clone(raw), t);   // base: the template + parts added from kits (for the lists)
    const doc = overlayCanvas(raw, t, o.dark != null ? o.dark : darkApp());
    const inst = PGCanvas.render(box, doc, overlayWords(D, t), act || (() => {}), { scroller: o.scroller, still: t.motion === 'off', calm: t.motion === 'calm', width: o.width, mode: o.mode });
    const shown = id => { const im = box.querySelector('.pgc-el[data-el="' + CSS.escape(id) + '"] img[data-photo]'); return im ? im.dataset.photo : ''; };
    const bgShown = id => { const im = box.querySelector('.pgc-sec[data-sec="' + CSS.escape(id) + '"] .pgc-bgimg'); return im ? im.dataset.photo : ''; };
    if (o.pick) box.addEventListener('click', ev => {   // tap a photo on the page → choose another (step 106: tap words → change them)
      const w = ev.target.closest('.pgc-t-text, .pgc-t-action'); if (w && w.dataset.el && o.pickText) { ev.preventDefault(); ev.stopPropagation(); o.pickText(w.dataset.el); return; }
      const el = ev.target.closest('.pgc-t-photo'), sec = !el && ev.target.closest('.pgc-sec');
      if (el && el.dataset.el) { ev.preventDefault(); ev.stopPropagation(); o.pick(el.dataset.el); return; }
      if (sec && sec.querySelector(':scope > .pgc-bgimg, .pgc-bgimg') && !ev.target.closest('.pgc-el')) { ev.preventDefault(); o.pick('bg-' + sec.dataset.sec); }
    }, true);
    return {
      slots() {
        const out = [];
        (base.sections || []).forEach((s, i) => {
          if (s.bg && s.bg.src) out.push({ k: 'bg-' + s.id, label: sectionName(s, i) + ' · background', id: bgShown(s.id) });
          (s.els || []).filter(e => e.t === 'photo').sort((a, b) => ((a.p || {}).y || 0) - ((b.p || {}).y || 0)).forEach((e, j) => out.push({ k: e.id, label: sectionName(s, i) + ' · photo ' + (j + 1), id: shown(e.id) }));
        });
        return out.filter(x => x.id || !(t.hide || []).includes(x.k));
      },
      photo: k => (/^bg-/.test(k) ? bgShown(k.slice(3)) : shown(k)),
      layers() {
        const out = [];
        (base.sections || []).forEach((s, i) => {
          out.push({ key: s.id, name: sectionName(s, i), depth: 0 });
          (s.els || []).forEach(e => out.push({ key: e.id, name: e.name || (TYPE[e.t] || 'Part') + (e.t === 'action' && e.act ? ' · ' + ((PGCanvas.LABEL || {})[e.act] || e.act) : ''), depth: 1 }));
        });
        return out;
      },
      texts() {   // step 106: every word on the page the couple can change, part by part
        const out = [];
        (base.sections || []).forEach((s, i) => (s.els || []).filter(e => WORDY[e.t]).sort((a, b) => ((a.p || {}).y || 0) - ((b.p || {}).y || 0)).forEach(e => {
          const txt = e.t === 'action' ? (e.text || (PGCanvas.LABEL || {})[e.act] || 'Button') : (e.text || ''); if (!String(txt).trim()) return;
          out.push({ key: e.id, part: sectionName(s, i), text: txt, button: e.t === 'action' }); }));
        return out;
      },
      canOrder: true, canKit: true, order: () => (base.sections || []).map((s, i) => ({ key: s.id, name: sectionName(s, i), kit: !!s.kit })),
      refresh() {}, destroy() { if (inst && inst.destroy) inst.destroy(); }
    };
  }
  function canvasColors(doc, dark) { return Object.keys((doc && doc.colors) || {}).filter(k => COLNAME[k]).map(k => ({ k, name: COLNAME[k], value: doc.colors[k] })); }

  // ---- Living Story / Editorial Album ----
  const STORY = { living: () => window.PGStoryLiving, editorial: () => window.PGStoryEditorial };
  function storyCover(D) {
    if (Array.isArray(D.cover) && D.cover.length) return D.cover.slice();
    const out = []; (D.events || []).forEach(e => { const f = (e.featured || [])[0] || ((e.photos || [])[0] || {}).id; if (f) out.push(f.id || f); }); return out;
  }
  function overlayStory(D, t) {
    D = overlayWords(D, t); const ph = (t && t.photos) || {}; if (!Object.keys(ph).length) return D;
    D = Object.assign({}, D);
    const cover = storyCover(D); Object.keys(ph).forEach(k => { const m = /^cover-(\d+)$/.exec(k); if (m) cover[+m[1]] = ph[k]; }); D.cover = cover.filter(Boolean);
    D.events = (D.events || []).map((e, i) => { const f = ((e.featured && e.featured.length) ? e.featured : (e.photos || []).map(p => p.id || p)).slice(); let ch = false;
      Object.keys(ph).forEach(k => { const m = /^ev-(\d+)-(\d+)$/.exec(k); if (m && +m[1] === i) { f[+m[2]] = ph[k]; ch = true; } }); return ch ? Object.assign({}, e, { featured: f.filter(Boolean) }) : e; });
    if (ph.bride || ph.groom) D.couple = Object.assign({}, D.couple, ph.bride ? { bride: ph.bride } : {}, ph.groom ? { groom: ph.groom } : {});
    return D;
  }
  function mountStory(kind, box, D, act, o) {
    const mod = STORY[kind](), t = o.tune || {}, D2 = overlayStory(D, t);
    box.classList.add('pgs-inbox');
    mod.render(box, D2, act || (() => {}), { first: false, scroller: o.scroller, galleryId: typeof GALLERY_ID !== 'undefined' ? GALLERY_ID : '' });
    paintStory(box, t, o.dark);   // step 135: the couple's colours (and the editor's Light / Dark)
    const hid = new Set(t.hide || []), secs = (t.sections || []).filter(q => !hid.has(q.k)).concat([...hid].map(k => ({ k, on: false })));
    if (window.PGLayout && PGLayout.storyTune) PGLayout.storyTune(box, Object.assign({}, t, { sections: secs }));
    const slotsOf = () => {
      const out = [], cover = storyCover(D2);
      cover.slice(0, 3).forEach((id, i) => out.push({ k: 'cover-' + i, label: 'Cover · photo ' + (i + 1), id }));
      (D2.events || []).forEach((e, i) => { const f = (e.featured && e.featured.length ? e.featured : (e.photos || []).map(p => p.id || p)); f.slice(0, 3).forEach((id, j) => out.push({ k: 'ev-' + i + '-' + j, label: e.name + ' · photo ' + (j + 1), id: id && (id.id || id) })); });
      if (D2.couple && D2.couple.bride) out.push({ k: 'bride', label: 'Bride portrait', id: D2.couple.bride });
      if (D2.couple && D2.couple.groom) out.push({ k: 'groom', label: 'Groom portrait', id: D2.couple.groom });
      return out;
    };
    if (o.pickText && PGLayout.storyTextsOf) PGLayout.storyTextsOf(box).forEach(x => { if (x.el) x.el.dataset.tkey = x.key; });
    if (o.pick) box.addEventListener('click', ev => {
      const tw = ev.target.closest('[data-tkey]'); if (tw && o.pickText) { ev.preventDefault(); ev.stopPropagation(); o.pickText(tw.dataset.tkey); return; }
      const im = ev.target.closest('img'); const id = im && (im.dataset.pid || im.dataset.photoId); if (!id) return;
      const s = slotsOf().find(x => x.id === id); if (s) { ev.preventDefault(); ev.stopPropagation(); o.pick(s.k); }
    }, true);
    return {
      slots: slotsOf,
      photo: k => (slotsOf().find(x => x.k === k) || {}).id || '',
      layers: () => (PGLayout.storyPartsOf ? PGLayout.storyPartsOf(box) : []).filter(p => !p.fixed).map(p => ({ key: p.k, name: p.name, depth: 0 })),
      texts: () => (PGLayout.storyTextsOf ? PGLayout.storyTextsOf(box) : []).map(x => ({ key: x.key, part: x.part, text: x.text })),
      canOrder: true, order: () => (PGLayout.storyPartsOf ? PGLayout.storyPartsOf(box) : []).filter(p => !p.fixed).map(p => ({ key: p.k, name: p.name })),
      refresh() {}, destroy() { if (mod.destroy) mod.destroy(); }
    };
  }

  // ---- the editor's door ----
  const isStudio = k => !!(window.PGStoryStudio && PGStoryStudio.mods[k]);
  function handles(kind) { return isStudio(kind) || kind === 'canvas' || !!STORY[kind]; }
  function mount(kind, box, D, act, o) {
    if (isStudio(kind)) return PGStoryStudio.mount(kind, box, D, act, o);
    if (kind === 'canvas') return mountCanvas(box, D, act, o);
    return mountStory(kind, box, D, act, o);
  }
  function colors(kind, dark, doc) { return isStudio(kind) ? PGStoryStudio.colors(kind, dark) : kind === 'canvas' ? canvasColors(doc, dark) : STORY[kind] ? storyColors(dark) : []; }
  // step 135: Living Story and Editorial Album paint with the app's theme colours — background, boxes, text, accent. Their Look lists those
  // (light and dark, from the wedding's theme or the app's own), and the couple's choices are painted on the template only, not the whole app.
  const STORY_VARS = { bg: '--bg-cream', card: '--bg-box', ink: '--ink', acc: '--cta-peach' }, STORY_NAMES = { bg: 'Background', card: 'Boxes', ink: 'Text', acc: 'Accent' };
  const STORY_BASE = { light: { bg: '#F6EFEA', card: '#EFE5DC', ink: '#1E1916', ink2: '#4A423B', line: '#D5C7BC', acc: '#F7B186' }, dark: { bg: '#12100E', card: '#1C1916', ink: '#F4EFEA', ink2: '#C4B9AF', line: '#332D28', acc: '#D98A5C' } };
  function storyBase(dark) {
    const th = window.PGTheme && PGTheme.list().find(x => x.id === PGTheme.current()), c = th && th[dark ? 'dark' : 'light'];
    const b = Object.assign({}, STORY_BASE[dark ? 'dark' : 'light']);
    if (c) Object.assign(b, { bg: c.bg || b.bg, card: c.surface || b.card, ink: c.ink || b.ink, ink2: c.ink2 || b.ink2, line: c.line || b.line, acc: c.accent || b.acc });
    return b;
  }
  // one watcher: the app's Light / Dark or theme changes → every story template on screen paints again
  new MutationObserver(() => document.querySelectorAll('.pg-paint-story').forEach(b => { if (b.isConnected && b._pgPaint) paintStory(b, b._pgPaint.tune, b._pgPaint.forced); }))
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-tkg-theme', 'data-pg-theme'] });
  function storyColors(dark) { const b = storyBase(dark); return Object.keys(STORY_VARS).map(k => ({ k, name: STORY_NAMES[k], value: b[k] })); }
  function paintStory(box, tune, forced) {   // forced = the editor's Light / Dark; otherwise the app's
    box._pgPaint = { tune, forced }; box.classList.add('pg-paint-story');
    const appD = darkApp(), dark = forced != null ? !!forced : appD, own = ((tune || {}).colors || {})[dark ? 'dark' : 'light'] || {}, st = box.style;
    const all = forced != null && !!forced !== appD;   // the editor shows the other mode: every colour of that mode, not only the couple's
    const b = storyBase(dark), hexOk = v => /^#[0-9a-f]{6}$/i.test(v || '');
    const set = (v, x) => { if (x) st.setProperty(v, x); else st.removeProperty(v); };
    Object.keys(STORY_VARS).forEach(k => set(STORY_VARS[k], hexOk(own[k]) ? own[k] : all ? b[k] : ''));
    const bg = hexOk(own.bg) ? own.bg : all ? b.bg : ''; set('--bg-cream-rgb', bg ? [1, 3, 5].map(i => parseInt(bg.slice(i, i + 2), 16)).join(', ') : '');
    set('--ink-soft', all ? b.ink2 : ''); set('--border-hairline', all ? b.line : ''); set('--cta-peach-ink', all ? (dark ? '#12100E' : '#1E1916') : '');
    set('background-color', bg || (all ? b.bg : '')); set('color', all ? (hexOk(own.ink) ? own.ink : b.ink) : '');
  }
  const canFrame = kind => isStudio(kind);   // 1 Dec: the new templates have Move & zoom too   // Move & zoom on the page itself: the studio templates (canvas has it in the Advanced editor)

  // step 107: the design kits — every canvas template's parts, ready to add to another canvas template
  function kits(exceptId) {
    return (window.PGLayout ? PGLayout.list() : []).filter(l => l.canvas && l.id !== exceptId && (l.canvas.sections || []).length && l.group !== 'old' && (!l.hidden || l.group === 'kit' || /\(editor\)/i.test(l.name || '')))
      .sort((a, b) => (b.group === 'kit') - (a.group === 'kit'))   // step 111: Extras (the films card) first
      .map(l => ({ id: l.id, name: (l.name || '').replace(/\s*\(editor\)\s*$/i, ''), parts: (l.canvas.sections || []).map((s, i) => ({ sec: s.id, name: sectionName(s, i) })) }));
  }
  function drawPart(box, kitId, secId, hostDoc, D) {   // one part, drawn live, for the list
    const l = PGLayout.find(kitId), s = l && l.canvas && (l.canvas.sections || []).find(x => x.id === secId); if (!s) return null;
    return PGCanvas.render(box, { name: 'kit', colors: Object.assign({}, (l.canvas || {}).colors, (hostDoc || {}).colors), fonts: (hostDoc || {}).fonts || (l.canvas || {}).fonts, sections: [clone(s)] }, D, () => {}, { still: true, mode: 'p' });
  }
  window.PGTune = { handles, mount, colors, canFrame, overlayCanvas, overlayStory, overlayWords, kits, drawPart, paintStory };
})();
