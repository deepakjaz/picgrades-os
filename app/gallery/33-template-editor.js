// Template editor (step 76): tap a Story or Minimal template in Control Panel › Hub layout and it opens here straight away —
// no preview page first. The template is drawn live with this wedding's photos; beside it (below it on a phone):
//   Colours · Photos · Parts · Words · More
// - Colours: the template's own colours, for light and for dark.
// - Photos: any photo of the template can be any of the wedding's photos (or tap the photo in the preview).
// - Parts: show or hide any part (the layers of the Template Studio).
// - Words: the names and the date line.  - More: motion on/off, the Find me button, start again.
// Save keeps this version for the template (nothing changes for guests). Apply makes it the wedding's Hub (and keeps the version).
// Each template remembers its own version: choose it again later and the couple's changes are still there.
// Step 103: this is "Try your photos" for EVERY template (canvas, Living Story, Editorial too, through 54-tune.js). Only the couple's
// choices are kept — never a copy of the design — so the template, its motion and its scroll stay exactly as made.
// Canvas templates also offer the Advanced editor (a switch under the name, when it is on); story templates have only this.
(function pgTemplateEditor() {
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const clone = o => JSON.parse(JSON.stringify(o));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const handles = k => !!(window.PGTune && PGTune.handles(k));
  const TABS = [['colours', 'Look'], ['photos', 'Photos'], ['parts', 'Parts'], ['words', 'Words'], ['more', 'More']];
  const isNt = k => /^nt-/.test(k || '');
  let E = null;   // { id, l, el, tune, saved, undo, redo, inst, dark, tab }

  // the couple's saved version of this template, or the one in use, or a fresh start
  function versionOf(id, kind) {
    const v = (GALLERY.versions || {})[id] || (GALLERY.layout === 'custom' && GALLERY.custom && GALLERY.custom.base === id ? GALLERY.custom : null);
    const t = v && v.story && v.story.kind === kind ? clone(v.story) : { kind };
    t.kind = kind; return t;
  }
  const isDarkApp = () => document.documentElement.getAttribute('data-tkg-theme') === 'dark';

  // step 113: like the PicGrades ↔ Guest switch — Try your photos ↔ Advanced, only for canvas templates and only when the Advanced editor is on
  const advSwitch = l => l.story === 'canvas' && !!window.PGCanvasEditor && !!window.PGControl && PGControl.advanced();
  function open(id) {
    const l = window.PGLayout && PGLayout.find(id); if (!l || !handles(l.story) || E) return false;
    if (PGLayout.stop) PGLayout.stop();   // the Hub's own copy of a template uses the same ids: stop it while editing
    const tune = versionOf(id, l.story);
    E = { id, l, tune, saved: JSON.stringify(tune), undo: [], redo: [], inst: null, dark: isDarkApp(), tab: 'photos', drawerOpen: false, kind: l.story };
    const el = h('div', 'pgte' + (isNt(l.story) ? ' pgte-nt' : '')); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Design ' + l.name); E.el = el;
    return openNt(l, el);   // step 134: the new editor screen (Deepak's mockup); step 135: every template uses it (Free Canvas, Living Story, Editorial Album too)
    el.innerHTML = '<div class="pgte-top"><button type="button" class="pgte-x" aria-label="Close">‹</button>' +
      '<div class="pgte-title"><b>' + esc(l.name) + '</b>' + (advSwitch(l) ? '<div class="pgte-mode"><button type="button" class="pgte-modebtn" aria-haspopup="true" aria-expanded="false">Try your photos <span aria-hidden="true">▾</span></button><div class="pgte-modemenu" hidden role="menu"><button type="button" role="menuitemradio" aria-checked="true" class="on">Try your photos</button><button type="button" role="menuitemradio" aria-checked="false" class="pgte-adv">Advanced editor</button></div></div>' : '<small>Try your photos</small>') + '</div>' +
      '<button type="button" class="pgte-ic pgte-undo" aria-label="Undo">↶</button><button type="button" class="pgte-ic pgte-redo" aria-label="Redo">↷</button>' +
      '<button type="button" class="pgte-btn pgte-save">Save</button><button type="button" class="pgte-btn pgte-apply">Apply</button></div>' +
      '<div class="pgte-body"><div class="pgte-stage"><div class="pgte-phone"><div class="pgte-scroll"></div></div><p class="pgte-tip">Scroll the page to see it move. Tap any photo to change it.</p></div>' +
      '<div class="pgte-panel"><div class="pgte-tabs" role="tablist">' + TABS.map(([k, n]) => '<button type="button" role="tab" data-tab="' + k + '">' + n + '</button>').join('') + '<button type="button" class="pgte-drawer-toggle" aria-label="Open tools" aria-expanded="false">⌃</button></div><div class="pgte-pane"></div></div></div>';
    el.querySelector('.pgte-x').addEventListener('click', () => { close(); if (!E && window.pgBackToPanel) pgBackToPanel(); });   // clean-up #1: back to where it was opened from
    el.querySelector('.pgte-undo').addEventListener('click', () => { if (!E.undo.length) return; E.redo.push(JSON.stringify(E.tune)); E.tune = JSON.parse(E.undo.pop()); draw(); });
    el.querySelector('.pgte-redo').addEventListener('click', () => { if (!E.redo.length) return; E.undo.push(JSON.stringify(E.tune)); E.tune = JSON.parse(E.redo.pop()); draw(); });
    el.querySelector('.pgte-save').addEventListener('click', () => save(false));
    el.querySelector('.pgte-apply').addEventListener('click', () => save(true));
    const advB = el.querySelector('.pgte-mode .pgte-adv'); if (advB) {   // step 113: the switch, like PicGrades ↔ Guest: a small menu under the name
      const mb = el.querySelector('.pgte-modebtn'), mm = el.querySelector('.pgte-modemenu'), shut = () => { mm.hidden = true; mb.setAttribute('aria-expanded', 'false'); };
      mb.addEventListener('click', ev => { ev.stopPropagation(); mm.hidden = !mm.hidden; mb.setAttribute('aria-expanded', String(!mm.hidden)); });
      el.addEventListener('pointerdown', ev => { if (!mm.hidden && !ev.target.closest('.pgte-mode')) shut(); });
      mm.querySelector('.on').addEventListener('click', shut);
      advB.addEventListener('click', () => { shut(); const id = E.id; close(); if (!E) PGCanvasEditor.open(id, { from: 'try' }); });
    }
    el.querySelector('.pgte-tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { const same = E.tab === b.dataset.tab; E.tab = b.dataset.tab; setDrawer(!(same && E.drawerOpen)); panel(); } });
    el.querySelector('.pgte-drawer-toggle').addEventListener('click', () => setDrawer(!E.drawerOpen));
    document.body.appendChild(el); document.body.classList.add('pgte-on');
    draw();
    return true;
  }
  // ===================== step 134: the new editor screen for the 14 new templates =====================
  // Deepak's mockup (Haveli · Silk Thread): a dark top bar, the design first, five tools in a dock (Photos · Layers · Words · Look · More).
  // Phone: Photos, Layers and Words slide in from the side (like the mockup's Layers); Look and More open under the design, which gets
  // smaller (never covered). Laptop: the design on the left, the tools in a fixed panel on the right.
  // It uses the same choices as before (tune.photos, frame, texts, names, date, colours, motion) — only the screen is new.
  // New: tap a photo or words on the design to change them; Layers shows / hides parts (tune.hide); a full-screen photo picker and Move & zoom;
  // a colour picker that changes nothing until "Use this colour".
  const NT_TABS = [['photos', 'Photos', '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>'],
    ['layers', 'Layers', '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>'],
    ['words', 'Words', '<path d="M5 6h14M12 6v13M8 19h8"/>'],
    ['look', 'Look', '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 000 16z" fill="currentColor"/>'],
    ['more', 'More', '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>']];
  const NT_SIDE = { photos: 1, layers: 1, words: 1 };
  const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10 10 0 0112 5c6.4 0 10 7 10 7a17 17 0 01-3.2 4M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7c1.6 0 3-.4 4.3-1"/></svg>';
  const wide = () => window.matchMedia('(min-width:700px)').matches;
  function openNt(l, el) {
    E.nt = true; E.tab = 'photos'; E.drawerOpen = false; E.lopen = {};
    const t = E.tune;   // the Find me side is kept where the app reads it (tune.findme); an older choice made in tune.header moves there
    if (t.header && t.header.findme) { if (!t.findme && t.header.findme !== 'right') t.findme = t.header.findme; delete t.header.findme; if (!Object.keys(t.header).length) delete t.header; }
    E.saved = JSON.stringify(t);
    el.className = 'pgne';
    el.innerHTML = '<header class="pgne-top"><button type="button" class="pgne-ib pgte-x" aria-label="Back">‹</button><button type="button" class="pgne-ib pgte-undo" aria-label="Undo">↶</button><button type="button" class="pgne-ib pgte-redo" aria-label="Redo">↷</button>' +
      '<div class="pgne-ttl"><b>' + esc(l.name) + '</b><small>Try your photos</small></div><button type="button" class="pgne-save pgte-save">Save</button><button type="button" class="pgne-apply pgte-apply">Apply</button></header>' +
      '<div class="pgne-body"><div class="pgne-stage"><div class="pgne-hdr" aria-hidden="true"><span class="pgne-mono"></span><span class="pgne-ics">☾ ☰</span></div>' +
      '<div class="pgte-phone pgne-phone"><div class="pgte-scroll"></div><div class="pgne-fm" aria-hidden="true">Find me</div></div></div>' +
      '<nav class="pgne-dock" role="tablist" aria-label="Editor tools">' + NT_TABS.map(([k, n, ic]) => '<button type="button" role="tab" class="pgne-tab" data-ntab="' + k + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + ic + '</svg><span>' + n + '</span></button>').join('') + '</nav>' +
      '<div class="pgne-scrim" hidden></div><section class="pgne-panel" aria-label="Tools"><div class="pgne-ph"><b class="pgne-ptitle"></b><button type="button" class="pgne-done">Done</button></div><div class="pgte-pane"></div></section></div>';
    el.querySelector('.pgte-x').addEventListener('click', () => { close(); if (!E && window.pgBackToPanel) pgBackToPanel(); });
    el.querySelector('.pgte-undo').addEventListener('click', () => { if (!E.undo.length) return; E.cp = null; E.redo.push(JSON.stringify(E.tune)); E.tune = JSON.parse(E.undo.pop()); draw(); });
    el.querySelector('.pgte-redo').addEventListener('click', () => { if (!E.redo.length) return; E.cp = null; E.undo.push(JSON.stringify(E.tune)); E.tune = JSON.parse(E.redo.pop()); draw(); });
    el.querySelector('.pgte-save').addEventListener('click', () => save(false));
    el.querySelector('.pgte-apply').addEventListener('click', () => save(true));
    el.querySelectorAll('[data-ntab]').forEach(b => b.addEventListener('click', () => ntTab(b.dataset.ntab)));
    el.querySelector('.pgne-done').addEventListener('click', ntShut);
    el.querySelector('.pgne-scrim').addEventListener('click', ntShut);
    E.onResize = () => ntLayout(); window.addEventListener('resize', E.onResize);
    document.body.appendChild(el); document.body.classList.add('pgte-on');
    ntLayout(); draw();
    return true;
  }
  function ntTab(k) {
    if (!E) return;
    if (!wide() && E.tab === k && E.drawerOpen) return ntShut();   // the same tool again closes it (phone)
    if (E.tab !== k) E.cp = null;
    E.tab = k; E.drawerOpen = true; ntLayout(); panel();
  }
  function ntShut() { if (!E) return; E.drawerOpen = false; E.cp = null; if (E.inst && E.inst.focus) E.inst.focus(''); ntLayout(); }
  function ntLayout() {
    if (!E || !E.nt) return;
    const w = wide(), side = !!NT_SIDE[E.tab], open = w || E.drawerOpen, el = E.el;
    el.classList.toggle('pgne-wide', w); el.classList.toggle('pgne-open', open);
    el.classList.toggle('pgne-side', !w && side); el.classList.toggle('pgne-sheet', !w && !side);
    el.querySelector('.pgne-scrim').hidden = w || !E.drawerOpen || !side;
    el.querySelectorAll('[data-ntab]').forEach(b => { const on = open && b.dataset.ntab === E.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    el.querySelector('.pgne-ptitle').textContent = (NT_TABS.find(x => x[0] === E.tab) || [0, ''])[1];
    requestAnimationFrame(() => { if (E && E.inst) E.inst.refresh(); });   // the design gets smaller or bigger with the tools: the page fits again
  }
  // the app's own header and Find me button, as guests will see them above / on the template (More › Logo and Find me)
  function ntChrome() {
    const t = E.tune, hd = E.el.querySelector('.pgne-hdr'), lg = (t.header || {}).logo || (GALLERY.pages || {}).header || 'right';
    hd.className = 'pgne-hdr lg-' + lg;
    const nm = String((t.names || PGLayout.storyData().names || '')).split(/\s*(?:&|and|\+)\s*/i).filter(Boolean).map(x => x.trim()[0]).join('&');
    hd.querySelector('.pgne-mono').textContent = nm || 'PG';
    E.el.querySelector('.pgne-fm').classList.toggle('left', t.findme === 'left');
    E.el.querySelector('.pgne-fm').hidden = t.findme === 'off';
  }
  // a photo tapped on the design, or in Photos: the full-screen picker → Move & zoom → done
  function ntPick(slot) {
    if (!E) return;
    // step 135: a collection's photo (Haldi, Sangeet…) opens only that collection; the picker opens at the photo chosen now
    const evi = (/^(?:ev-|e)(\d+)(?:h\d+|-\d+)?$/.exec(slot) || [])[1], ev = evi != null ? (GALLERY.events || [])[+evi] : null;
    const all = photoGroups(), groups = ev ? all.filter(g => g[0] === ev.name) : all;
    const cur = E.inst.photo(slot), mine = !!(E.tune.photos || {})[slot], s = slotList().find(x => x.k === slot);
    if (E.inst.focus) E.inst.focus(slot);
    const fs = h('div', 'pgne-fs'); fs.setAttribute('role', 'dialog'); fs.setAttribute('aria-label', 'Choose a photo');
    fs.innerHTML = '<div class="pgne-fstop"><button type="button" class="pgne-fsbtn" data-fsx>Cancel</button><div class="pgne-fsttl"><b>Choose a photo</b><small>' + esc(s ? s.label : 'Photo') + '</small></div>' +
      (cur && PGTune.canFrame(E.kind) ? '<button type="button" class="pgne-fsbtn pri" data-fsfit>Move &amp; zoom</button>' : '<span class="pgne-fsgap"></span>') + '</div>' +
      '<div class="pgne-fslist">' + (mine ? '<button type="button" class="pgne-fsbtn pgne-fsauto" data-fsauto>Use the automatic photo</button>' : '') +
      groups.map(([name, ids], gi) => '<h6>' + esc(name) + '</h6><div class="pgne-fsgrid">' + ids.slice(0, ids.indexOf(cur) >= 60 ? ids.length : 60).map(id => '<button type="button" data-id="' + esc(id) + '" class="' + (id === cur ? 'on' : '') + '" aria-label="Use this photo"><img loading="lazy" alt="" src="' + pgImg(id, 360) + '"></button>').join('') +
        (ids.length > 60 && ids.indexOf(cur) < 60 ? '<button type="button" class="pgne-fsmore" data-more="' + gi + '">All ' + ids.length + '</button>' : '') + '</div>').join('') +
      (groups.length ? '' : '<p class="pgne-note">No photos yet. Add photos to the wedding first.</p>') + '</div>';
    const shut = () => fs.remove();
    fs.querySelector('[data-fsx]').addEventListener('click', shut);
    const fit = fs.querySelector('[data-fsfit]'); if (fit) fit.addEventListener('click', () => { shut(); ntFrame(slot, cur, false); });
    const au = fs.querySelector('[data-fsauto]'); if (au) au.addEventListener('click', () => { shut(); change(t => { delete t.photos[slot]; if (!Object.keys(t.photos).length) delete t.photos; if (t.frame) { delete t.frame[slot]; if (!Object.keys(t.frame).length) delete t.frame; } }); });
    fs.querySelector('.pgne-fslist').addEventListener('click', e => {
      const m = e.target.closest('[data-more]'); if (m) { const ids = groups[+m.dataset.more][1]; m.insertAdjacentHTML('beforebegin', ids.slice(60).map(id => '<button type="button" data-id="' + esc(id) + '" aria-label="Use this photo"><img loading="lazy" alt="" src="' + pgImg(id, 360) + '"></button>').join('')); m.remove(); return; }
      const b = e.target.closest('[data-id]'); if (!b) return; shut();
      if (PGTune.canFrame(E.kind) && window.PGFrame) ntFrame(slot, b.dataset.id, true);
      else change(t => { t.photos = Object.assign({}, t.photos, { [slot]: b.dataset.id }); });
    });
    E.el.appendChild(fs);
    const on = fs.querySelector('.pgne-fsgrid .on'); if (on) on.scrollIntoView({ block: 'center' });   // back where the chosen photo is
  }
  // Move & zoom on the whole screen (the same framing as before: tune.frame[slot] = { fx, fy, z })
  function ntFrame(slot, id, isNew) {
    if (!E || !id) return;
    const bx = (E.inst.boxOf && E.inst.boxOf(slot)) || {}, same = id === E.inst.photo(slot);
    const ratio = bx.ratio > 0 && isFinite(bx.ratio) ? bx.ratio : 0.8, dfy = bx.dfy != null && isFinite(bx.dfy) ? bx.dfy : 40;
    PGFrame.open({ id, ratio, dfy, full: true, title: 'Move & zoom', backLabel: '‹ Photos', onBack: () => ntPick(slot), frame: isNew && !same ? null : (E.tune.frame || {})[slot],
      onDone: f => change(t => { if (isNew) t.photos = Object.assign({}, t.photos, { [slot]: id }); t.frame = Object.assign({}, t.frame); if (f) t.frame[slot] = f; else delete t.frame[slot]; if (!Object.keys(t.frame).length) delete t.frame; }) });
  }
  // words tapped on the design: Words opens at that box, and the words are outlined on the design
  function ntPickText(key) {
    if (!E) return;
    E.tab = 'words'; E.drawerOpen = true; E.cp = null; E.focusKey = key; ntLayout(); panel();
    const i = E.el.querySelector('[data-tx="' + CSS.escape(key) + '"]'); if (i) { i.closest('.pgne-field').classList.add('on'); i.scrollIntoView({ block: 'center' }); i.focus({ preventScroll: true }); }
    if (E.inst.focus) E.inst.focus(key);
  }
  // a preview without keeping it (Words while typing, the colour picker): the design changes, Undo and Save do not
  function ntPreview(fn) {
    const tmp = clone(E.tune); fn(tmp);
    if (E.inst && E.inst.update) { E.inst.update(tmp); return; }
    clearTimeout(E.pvT); E.pvT = setTimeout(() => { if (!E) return; const keep = E.tune; E.tune = tmp; draw(); E.tune = keep; }, 220);   // step 135: canvas / story templates draw again
  }
  const segNt = (name, cur, opts) => '<div class="pgne-seg" data-set="' + name + '">' + opts.map(o => '<button type="button" data-v="' + o[0] + '" class="' + (cur === o[0] ? 'on' : '') + '" aria-pressed="' + (cur === o[0]) + '">' + o[1] + '</button>').join('') + '</div>';
  function panelNt() {
    const pane = E.el.querySelector('.pgte-pane'), t = E.tune;
    if (E.tab === 'look' && E.cp) return;   // the colour picker is open: keep it
    const fo = document.activeElement; if (E.tab === 'words' && fo && pane.contains(fo) && /^(INPUT|TEXTAREA)$/.test(fo.tagName)) return;   // typing: the box keeps its place
    let html = '';
    if (E.tab === 'photos') {
      const S = slotList(), mine = t.photos || {};
      html = '<p class="pgne-note">Tap a photo here, or on the design, to change it or move it in its frame.' + (GALLERY.guestPhotos === 'findme' ? ' Guests will see the photos you choose here, even before Find me.' : '') + '</p><div class="pgne-slots">' +
        S.map(s => '<button type="button" class="pgne-slot" data-slot="' + esc(s.k) + '"><span class="pgne-th" style="' + (s.id ? 'background-image:url(\'' + pgImg(s.id, 300) + '\')' : '') + '"></span><b>' + esc(s.label) + '</b><small>' + (mine[s.k] ? 'Your choice' : 'Automatic') + ((t.frame || {})[s.k] ? ' · moved' : '') + '</small></button>').join('') + '</div>';
    } else if (E.tab === 'layers' && !isNt(E.kind)) {
      // step 135: Free Canvas, Living Story, Editorial Album — the parts as before: drag ⠿ up or down, the eye hides, canvas can add a part
      const hid = new Set(t.hide || []); (t.sections || []).forEach(q => { if (q.on === false) hid.add(q.k); });
      const eyeRow = (key, name, off, cls) => '<div class="pgne-lay' + (cls || '') + (off ? ' off' : '') + '" data-okey="' + esc(key) + '">' + (/pgte-orow/.test(cls || '') ? '<button type="button" class="pgte-grip pgne-grip" aria-label="Drag to move ' + esc(name) + '">⠿</button>' : '') +
        '<button type="button" class="pgne-lname" tabindex="-1"><span>' + esc(name) + '</span></button><button type="button" class="pgne-eye" data-layer="' + esc(key) + '" aria-pressed="' + !off + '" aria-label="' + (off ? 'Show ' : 'Hide ') + esc(name) + '">' + (off ? EYE_OFF : EYE) + '</button></div>';
      if (E.inst.canOrder) {
        const ord = orderedParts(t);
        html = '<p class="pgne-note">Drag ⠿ to move a part up or down. The eye hides a part — it stays saved here.</p>' +
          (E.inst.canKit ? '<button type="button" class="pgne-mini pgte-addkit pgne-wide-btn">+ Add a part from another template</button>' : '') + '<div class="pgne-lays pgte-order">' +
          ord.map(x => x.kit ? '<div class="pgne-lay pgte-orow kit" data-okey="' + esc(x.key) + '"><button type="button" class="pgte-grip pgne-grip" aria-label="Drag to move ' + esc(x.name) + '">⠿</button><button type="button" class="pgne-lname" tabindex="-1"><span>' + esc(x.name) + '</span></button><button type="button" class="pgne-mini" data-unkit="' + esc(x.key) + '">Remove</button></div>'
            : eyeRow(x.key, x.name, hid.has(x.key), ' pgte-orow')).join('') + '</div>' +
          (E.kind === 'canvas' ? '<details class="pgne-small"><summary>Hide smaller things (a button, a photo…)</summary><div class="pgne-lays">' + E.inst.layers().filter(x => x.depth > 0).map(x => eyeRow(x.key, x.name, hid.has(x.key), ' kid')).join('') + '</div></details>' : '');
      } else html = '<p class="pgne-note">The eye hides a part. Hidden parts stay saved here, so you can bring them back.</p><div class="pgne-lays">' + E.inst.layers().map(x => eyeRow(x.key, x.name, hid.has(x.key), x.depth ? ' kid' : '')).join('') + '</div>';
    } else if (E.tab === 'layers') {
      const L = E.inst.layers ? E.inst.layers() : [], hid = new Set(t.hide || []), kids = {};
      L.forEach(x => { if (x.depth) (kids[x.parent] = kids[x.parent] || []).push(x); });
      const row = (x, kid, off) => '<div class="pgne-lay' + (kid ? ' kid' : '') + (off ? ' off' : '') + '"><button type="button" class="pgne-lname" data-lfocus="' + esc(x.k) + '">' +
        (!kid && kids[x.k] ? '<i aria-hidden="true">' + (E.lopen[x.k] ? '▾' : '▸') + '</i>' : '') + '<span>' + esc(x.name) + '</span></button>' +
        '<button type="button" class="pgne-eye" data-eye="' + esc(x.k) + '" aria-pressed="' + !hid.has(x.k) + '" aria-label="' + (hid.has(x.k) ? 'Show ' : 'Hide ') + esc(x.name) + '">' + (hid.has(x.k) ? EYE_OFF : EYE) + '</button></div>';
      html = '<p class="pgne-note">Tap the eye to show or hide a part. Tap a name to find it on the design' + (L.some(x => x.depth) ? ', ▸ to see what is inside' : '') + '.</p>' +
        (L.length ? '<div class="pgne-lays">' + L.filter(x => !x.depth).map(x => row(x, false, hid.has(x.k)) + (E.lopen[x.k] ? (kids[x.k] || []).map(c => row(c, true, hid.has(c.k) || hid.has(x.k))).join('') : '')).join('') + '</div>' : '<p class="pgne-note">The design is still opening…</p>');
    } else if (E.tab === 'words') {
      const D = PGLayout.storyData(), TX = E.inst.texts ? E.inst.texts() : [], tx = t.texts || {};
      html = '<p class="pgne-note">Tap words on the design, or change them here. Leave a box empty to keep the template’s words.</p>' +
        '<label class="pgne-field"><span>Names</span><input type="text" maxlength="60" data-text="names" placeholder="' + esc(D.names) + '" value="' + esc(t.names || '') + '"></label>' +
        '<label class="pgne-field"><span>Date line</span><input type="text" maxlength="80" data-text="date" placeholder="' + esc([D.date, D.place].filter(Boolean).join(' · ')) + '" value="' + esc(t.date || '') + '"></label>';
      let last = '';
      html += TX.map(x => (x.part !== last ? '<div class="pgne-tpart">' + esc(last = x.part) + '</div>' : '') +
        '<label class="pgne-field' + (x.key === E.focusKey ? ' on' : '') + '">' + (x.button ? '<span>Button</span>' : '') + (String(x.text).length > 40 ? '<textarea rows="2" maxlength="120" data-tx="' + esc(x.key) + '" placeholder="' + esc(x.text) + '">' + esc(tx[x.key] || '') + '</textarea>' : '<input type="text" maxlength="120" data-tx="' + esc(x.key) + '" placeholder="' + esc(x.text) + '" value="' + esc(tx[x.key] || '') + '">') + '</label>').join('');
    } else if (E.tab === 'look') {
      const mode = E.dark ? 'dark' : 'light', own = (t.colors || {})[mode] || {};
      html = (E.l && E.l.onlyDark ? '<div class="pgne-group"><h4>Only dark</h4><p class="pgne-note">This template is made only in dark, so guests don’t get a light / dark button.</p></div>'   // step 149
        : '<div class="pgne-group"><h4>Light or dark</h4><p class="pgne-note">Guests on dark mode see the dark colours.</p>' + segNt('dark', mode, [['light', 'Light'], ['dark', 'Dark']]) + '</div>') +
        '<div class="pgne-group"><h4>Colours (' + (E.dark ? 'dark' : 'light') + ')</h4><p class="pgne-note">Tap a colour to choose your own. Nothing changes until you tap “Use this colour”.</p><div class="pgne-cols">' +
        PGTune.colors(E.kind, E.dark, E.l.canvas).map(c => '<div class="pgne-col"><button type="button" class="pgne-sw" data-pick="' + c.k + '" style="background:' + esc(own[c.k] || c.value) + '" aria-label="Choose the ' + esc(c.name) + ' colour"></button><span>' + esc(c.name) + '<small>' + (own[c.k] ? 'Your colour' : 'Original') + '</small></span>' +
          (own[c.k] ? '<button type="button" class="pgne-mini" data-uncol="' + c.k + '">Reset</button>' : '') + '</div>').join('') + '</div>' +
        (isNt(E.kind) ? '<button type="button" class="pgne-mini pgte-fromphoto" style="margin-top:10px">Take colours from our photo</button><p class="pgne-note pgte-fromnote"></p>' : '') + '</div>' +
        (E.kind === 'canvas' ? '<div class="pgne-group pgne-fonts">' + fontRows(t) + '</div>' : '');   // step 135: Free Canvas keeps its fonts
    } else {
      const lg = (t.header || {}).logo || (GALLERY.pages || {}).header || 'right', cv = E.kind === 'canvas';
      html = '<div class="pgne-group"><h4>Motion</h4><p class="pgne-note">' + (cv ? 'Calm: parts only fade in — nothing keeps moving. ' : '') + 'Off keeps every part still (the page still opens as guests scroll).</p>' +
          segNt('motion', t.motion === 'off' ? 'off' : t.motion === 'calm' && cv ? 'calm' : 'on', cv ? [['on', 'On'], ['calm', 'Calm'], ['off', 'Off']] : [['on', 'On'], ['off', 'Off']]) + '</div>' +
        filmsNt() +   // step 138: every template has the film card
        (isNt(E.kind) ? '<div class="pgne-group"><h4>Logo</h4><p class="pgne-note">Where the logo sits in the top bar. Guests see it after you tap Apply.</p>' + segNt('logo', lg, [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']]) + '</div>' : '') +
        '<div class="pgne-group"><h4>Find me</h4><p class="pgne-note">Which side the Find me button sits on' + (isNt(E.kind) ? '' : ', or Off') + '.</p>' + segNt('findme', t.findme === 'left' ? 'left' : t.findme === 'off' && !isNt(E.kind) ? 'off' : 'right', isNt(E.kind) ? [['left', 'Left'], ['right', 'Right']] : [['left', 'Left'], ['right', 'Right'], ['off', 'Off']]) + '</div>' +
        (advSwitch(E.l) ? '<div class="pgne-group"><h4>Advanced editor</h4><p class="pgne-note">Move and change every part by hand.</p><button type="button" class="pgne-mini pgne-adv">Open the Advanced editor</button></div>' : '') +
        '<div class="pgne-group"><h4>Start again</h4><p class="pgne-note">Back to the template as it was made (Undo brings your version back).</p><button type="button" class="pgne-mini pgte-reset">Start again</button></div>';
    }
    pane.innerHTML = html;
    pane.querySelectorAll('[data-slot]').forEach(b => b.addEventListener('click', () => ntPick(b.dataset.slot)));
    pane.querySelectorAll('[data-lfocus]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.lfocus; if (b.querySelector('i')) { E.lopen[k] = !E.lopen[k]; panelNt(); } if (E.inst.focus) E.inst.focus(k); }));
    pane.querySelectorAll('[data-eye]').forEach(b => b.addEventListener('click', () => change(t => { const s = new Set(t.hide || []), k = b.dataset.eye; if (s.has(k)) s.delete(k); else s.add(k); t.hide = [...s]; if (!t.hide.length) delete t.hide; })));
    pane.querySelectorAll('[data-set] button').forEach(b => b.addEventListener('click', () => {
      const k = b.closest('[data-set]').dataset.set, v = b.dataset.v;
      if (k === 'dark') { E.dark = v === 'dark'; draw(); return; }
      change(t => {
        if (k === 'logo') { t.header = Object.assign({}, t.header, { logo: v }); }
        else if (k === 'findme') { if (v === 'right') delete t.findme; else t.findme = v; }   // left / off
        else if (k === 'motion') { if (v === 'on') delete t.motion; else t.motion = v; }
      });
    }));
    pane.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => ntColour(b.dataset.pick)));
    // step 135: the parts of Free Canvas / Living Story / Editorial Album (same choices as before: tune.hide, tune.sections, tune.add)
    pane.querySelectorAll('[data-layer]').forEach(b => b.addEventListener('click', () => change(t => { const s = new Set(t.hide || []), k = b.dataset.layer; (t.sections || []).forEach(q => { if (q.k === k && q.on === false) { q.on = true; s.add(k); } });
      if (s.has(k)) s.delete(k); else s.add(k); t.hide = [...s]; if (!t.hide.length) delete t.hide; })));
    pane.querySelectorAll('.pgte-grip').forEach(g => g.addEventListener('pointerdown', ev => dragPart(ev, g.closest('.pgte-orow'))));
    const ak = pane.querySelector('.pgte-addkit'); if (ak) ak.addEventListener('click', () => pickKit());
    pane.querySelectorAll('[data-unkit]').forEach(b => b.addEventListener('click', () => change(t => { const k = b.dataset.unkit, id = k.split('-')[0];
      t.add = (t.add || []).filter(a => a.id !== id); if (!t.add.length) delete t.add; if (t.sections) { t.sections = t.sections.filter(q => q.k !== k); if (!t.sections.length) delete t.sections; } })));
    pane.querySelectorAll('.pgte-fontrow').forEach(d => d.addEventListener('toggle', () => { if (d.open) pane.querySelectorAll('.pgte-fontrow').forEach(o => { if (o !== d) o.open = false; }); }));
    pane.querySelectorAll('[data-font]').forEach(b => b.addEventListener('click', () => { const k = b.closest('[data-fk]').dataset.fk, f = b.dataset.font;
      change(t => { t.fonts = Object.assign({}, t.fonts); if (f) t.fonts[k] = f; else delete t.fonts[k]; if (!Object.keys(t.fonts).length) delete t.fonts; }); }));
    pane.querySelectorAll('[data-film-del]').forEach(b => b.addEventListener('click', () => { const F = (GALLERY.films || []).slice(); F.splice(+b.dataset.filmDel, 1); saveFilms(F); }));
    const fa = pane.querySelector('[data-film-add]'); if (fa) fa.addEventListener('change', () => { const v = PGCanvas.videoFromLink(fa.value); if (!v) { showToast('That link is not a YouTube, Shorts or Google Drive video'); return; } if ((GALLERY.films || []).some(f => f.id === v.id)) { fa.value = ''; showToast('That video is already there'); return; } fa.value = ''; saveFilms((GALLERY.films || []).concat([v])); });
    const adv = pane.querySelector('.pgne-adv'); if (adv) adv.addEventListener('click', () => { const id = E.id; close(); if (!E) PGCanvasEditor.open(id, { from: 'try' }); });
    pane.querySelectorAll('[data-uncol]').forEach(b => b.addEventListener('click', () => change(t => { const m = E.dark ? 'dark' : 'light'; delete ((t.colors || {})[m] || {})[b.dataset.uncol]; })));
    const fp = pane.querySelector('.pgte-fromphoto'); if (fp) fp.addEventListener('click', fromPhoto);
    const rs = pane.querySelector('.pgte-reset'); if (rs) rs.addEventListener('click', () => change(t => { Object.keys(t).forEach(k => { if (k !== 'kind') delete t[k]; }); }));
    // words: the design changes while typing; the change is kept (and can be undone) when the box is left
    const keepTx = (t, k, v) => { t.texts = Object.assign({}, t.texts); if (v) t.texts[k] = v; else delete t.texts[k]; if (!Object.keys(t.texts).length) delete t.texts; };
    const clean = v => v.replace(/[<>]/g, '').trim();
    pane.querySelectorAll('[data-tx]').forEach(inp => {
      inp.addEventListener('focus', () => { E.focusKey = inp.dataset.tx; pane.querySelectorAll('.pgne-field.on').forEach(x => x.classList.remove('on')); inp.closest('.pgne-field').classList.add('on'); if (E.inst.focus) E.inst.focus(inp.dataset.tx); });
      inp.addEventListener('input', () => ntPreview(t => keepTx(t, inp.dataset.tx, clean(inp.value))));
      inp.addEventListener('change', () => change(t => keepTx(t, inp.dataset.tx, clean(inp.value))));
    });
    pane.querySelectorAll('[data-text]').forEach(inp => {
      inp.addEventListener('input', () => ntPreview(t => { const v = clean(inp.value); if (v) t[inp.dataset.text] = v; else delete t[inp.dataset.text]; }));
      inp.addEventListener('change', () => change(t => { const v = clean(inp.value); if (v) t[inp.dataset.text] = v; else delete t[inp.dataset.text]; }));
    });
  }
  // ---- the colour picker: swatches, colour / strength / light, a colour code; the design shows it at once, but nothing is kept until "Use this colour" ----
  const hex2rgb = x => { x = String(x || '').replace('#', ''); if (x.length === 3) x = x.split('').map(c => c + c).join(''); const n = parseInt(x.slice(0, 6), 16); return isNaN(n) ? [0, 0, 0] : [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgb2hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  function rgb2hsl([r, g, b]) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx === mn) return [0, 0, Math.round(l * 100)];
    const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); let hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [Math.round(hh * 60), Math.round(s * 100), Math.round(l * 100)]; }
  function hsl2hex(hh, s, l) { s /= 100; l /= 100; const k = n => (n + hh / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return rgb2hex([f(0) * 255, f(8) * 255, f(4) * 255]); }
  function ntColour(k) {
    const pane = E.el.querySelector('.pgte-pane'), mode = E.dark ? 'dark' : 'light', list = PGTune.colors(E.kind, E.dark, E.l.canvas), c = list.find(x => x.k === k); if (!c) return;
    const own = ((E.tune.colors || {})[mode] || {})[k], start = String(own || c.value).slice(0, 7);
    let cur = start, hsl = rgb2hsl(hex2rgb(start));
    const sw = [...new Set([c.value].concat(list.map(x => x.value), ['#ffffff', '#f6ecdf', '#efe3cf', '#1c1a19', '#2a1510', '#5e1515', '#8a2b3b', '#b8862f', '#d6a049', '#2f5d50', '#3a4a6b', '#6b4e8a'].map(x => x.toLowerCase())).map(x => String(x).slice(0, 7).toLowerCase()))].slice(0, 16);
    E.cp = k;
    pane.innerHTML = '<div class="pgne-cp"><div class="pgne-cphead"><span class="pgne-cpnow"></span><b>' + esc(c.name) + '</b><small class="pgne-cphex"></small></div>' +
      '<div class="pgne-cpsw">' + sw.map(x => '<button type="button" data-sw="' + x + '" style="background:' + x + '" aria-label="Colour ' + x + '"></button>').join('') + '</div>' +
      '<label class="pgne-cpr"><span>Colour</span><input type="range" min="0" max="359" data-hh></label><label class="pgne-cpr"><span>Strength</span><input type="range" min="0" max="100" data-ss></label><label class="pgne-cpr"><span>Light</span><input type="range" min="0" max="100" data-ll></label>' +
      '<label class="pgne-field"><span>Colour code</span><input type="text" maxlength="7" spellcheck="false" autocomplete="off" data-hex></label>' +
      '<div class="pgne-cpacts"><button type="button" class="pgne-mini" data-cpx>Cancel</button><button type="button" class="pgne-mini pgne-pri" data-cpok>Use this colour</button></div></div>';
    const $ = q => pane.querySelector(q), H = $('[data-hh]'), S = $('[data-ss]'), L = $('[data-ll]'), X = $('[data-hex]');
    const paint = (fromHsl) => {
      if (fromHsl) cur = hsl2hex(hsl[0], hsl[1], hsl[2]);
      H.value = hsl[0]; S.value = hsl[1]; L.value = hsl[2]; if (document.activeElement !== X) X.value = cur;
      H.style.background = 'linear-gradient(90deg,' + [0, 60, 120, 180, 240, 300, 359].map(a => hsl2hex(a, Math.max(hsl[1], 40), 50)).join(',') + ')';
      S.style.background = 'linear-gradient(90deg,' + hsl2hex(hsl[0], 0, hsl[2]) + ',' + hsl2hex(hsl[0], 100, hsl[2]) + ')';
      L.style.background = 'linear-gradient(90deg,#000,' + hsl2hex(hsl[0], hsl[1], 50) + ',#fff)';
      $('.pgne-cpnow').style.background = cur; $('.pgne-cphex').textContent = cur;
      pane.querySelectorAll('[data-sw]').forEach(b => b.classList.toggle('on', b.dataset.sw === cur));
      ntPreview(t => { t.colors = t.colors || {}; t.colors[mode] = Object.assign({}, t.colors[mode], { [k]: cur }); });
    };
    [H, S, L].forEach(r => r.addEventListener('input', () => { hsl = [+H.value, +S.value, +L.value]; paint(true); }));
    X.addEventListener('input', () => { const v = X.value.trim().toLowerCase(); if (/^#?[0-9a-f]{6}$/.test(v)) { cur = v[0] === '#' ? v : '#' + v; hsl = rgb2hsl(hex2rgb(cur)); paint(false); } });
    pane.querySelectorAll('[data-sw]').forEach(b => b.addEventListener('click', () => { cur = b.dataset.sw; hsl = rgb2hsl(hex2rgb(cur)); paint(false); }));
    $('[data-cpx]').addEventListener('click', () => { E.cp = null; clearTimeout(E.pvT); if (E.inst.update) { E.inst.update(E.tune); panelNt(); } else draw(); });
    $('[data-cpok]').addEventListener('click', () => { E.cp = null; clearTimeout(E.pvT); if (cur === start) { if (E.inst.update) panelNt(); else draw(); return; } change(t => { t.colors = t.colors || {}; t.colors[mode] = Object.assign({}, t.colors[mode], { [k]: cur }); }); });
    paint(false);
  }
  function setDrawer(open) { if (!E) return; E.drawerOpen = !!open; E.el.classList.toggle('pgte-drawer-open', E.drawerOpen); const b = E.el.querySelector('.pgte-drawer-toggle'); b.textContent = E.drawerOpen ? '⌄' : '⌃'; b.setAttribute('aria-expanded', String(E.drawerOpen)); b.setAttribute('aria-label', E.drawerOpen ? 'Close tools' : 'Open tools'); }
  function close(force) {
    if (!E) return;
    if (!force && JSON.stringify(E.tune) !== E.saved && !window.confirm('Leave without saving your changes to ' + E.l.name + '?')) return;
    if (E.onResize) window.removeEventListener('resize', E.onResize);
    if (E.inst) E.inst.destroy(); E.el.remove(); E = null; document.body.classList.remove('pgte-on');
    if (window.PGLayout) PGLayout.refresh();
  }
  function change(fn) { E.undo.push(JSON.stringify(E.tune)); if (E.undo.length > 60) E.undo.shift(); E.redo = []; fn(E.tune); draw(); }

  // ---- the live template ----
  function draw() {
    const sc = E.el.querySelector('.pgte-scroll'), y = sc.scrollTop;
    if (E.inst && E.inst.update && E.inst.kind === E.kind) { E.inst.update(E.tune, { dark: E.dark }); E.inst.refresh(); syncBar(); if (E.nt) ntChrome(); panel(); return; }   // the new templates: change in place, no reload
    if (E.inst) E.inst.destroy();
    sc.innerHTML = '';
    E.inst = PGTune.mount(E.kind, sc, PGLayout.storyData(), a => showToast('Guests can use this once the Hub is applied'),
      { tune: E.tune, scroller: sc, ovHost: E.el.querySelector('.pgte-phone'), dark: E.dark, edit: !!E.nt, pick: slot => (E.nt ? ntPick(slot) : pickPhoto(slot)), pickText: k => (E.nt ? ntPickText(k) : pickText(k)), doc: E.l.canvas,
        onWords: () => { if (E && (E.tab === 'words' || E.tab === 'photos' || (E.nt && E.tab === 'layers'))) panel(); } });
    sc.scrollTop = y; E.inst.refresh();
    syncBar(); if (E.nt) ntChrome(); panel();
  }
  function syncBar() {
    E.el.querySelector('.pgte-undo').disabled = !E.undo.length; E.el.querySelector('.pgte-redo').disabled = !E.redo.length;
    const dirty = JSON.stringify(E.tune) !== E.saved; E.el.querySelector('.pgte-save').textContent = dirty ? 'Save' : 'Saved'; E.el.querySelector('.pgte-save').disabled = !dirty;
  }

  // every photo of the template, with names people understand ("Film strip 1, 2, 3…")
  function slotList() {
    const S = E.inst.slots(), seen = {}, total = {};
    S.forEach(s => { s.label = s.label.replace(/^(Event|Chapter|Stop|Fold|Sticker|Story page) · /, '').replace(/\s*\(.*\)$/, '').replace(/^Create · /, ''); total[s.label] = (total[s.label] || 0) + 1; });
    S.forEach(s => { const m = /^e(\d+)h(\d+)$/.exec(s.k); if (m) { s.label = (((GALLERY.events || [])[+m[1]] || {}).name || 'Event ' + (+m[1] + 1)) + ' · photo ' + (+m[2] + 1); total[s.label] = 1; } });   // clean-up #4: an event's own strip photos are named after the event
    S.forEach(s => { if (total[s.label] > 1) { seen[s.label] = (seen[s.label] || 0) + 1; s.label += ' ' + seen[s.label]; } });
    return S;
  }

  // ---- the panel ----
  const seg = (name, cur, opts) => '<div class="pgte-seg" data-set="' + name + '">' + opts.map(o => '<button type="button" data-v="' + o[0] + '" class="' + (cur === o[0] ? 'on' : '') + '">' + o[1] + '</button>').join('') + '</div>';
  function panel() {
    if (E.nt) return panelNt();
    const pane = E.el.querySelector('.pgte-pane'), t = E.tune;
    if (E.tab === 'colours' && !PGTune.colors(E.kind, E.dark, E.l.canvas).length) E.tab = 'photos';
    E.el.querySelectorAll('[data-tab]').forEach(b => { b.classList.toggle('on', b.dataset.tab === E.tab); b.setAttribute('aria-selected', b.dataset.tab === E.tab); if (b.dataset.tab === 'colours') b.hidden = !PGTune.colors(E.kind, E.dark, E.l.canvas).length; });
    let html = '';
    if (E.tab === 'colours') {
      const mode = E.dark ? 'dark' : 'light', own = (t.colors || {})[mode] || {};
      html = '<p class="pgte-note">The template’s own colours. Guests on dark mode see the dark set.</p>' + seg('dark', mode, [['light', 'Light'], ['dark', 'Dark']]) +
        PGTune.colors(E.kind, E.dark, E.l.canvas).map(c => '<label class="pgte-col"><span>' + esc(c.name) + '</span><input type="color" data-col="' + c.k + '" value="' + esc(String(own[c.k] || c.value).slice(0, 7)) + '">' +
          (own[c.k] ? '<button type="button" class="pgte-mini" data-uncol="' + c.k + '">Reset</button>' : '<em>original</em>') + '</label>').join('') + fontRows(t) +
        (isNt(E.kind) ? '<button type="button" class="pgte-mini pgte-fromphoto">Take colours from our photo</button><p class="pgte-note pgte-fromnote"></p>' : '');
    } else if (E.tab === 'photos') {
      const S = slotList(), mine = t.photos || {};
      html = '<p class="pgte-note">Every photo on this page. Tap one to choose another of your wedding photos. ' + (GALLERY.guestPhotos === 'findme' ? 'Guests will see the photos you choose here, even before Find me.' : '') + '</p>' +
        '<div class="pgte-slots">' + S.map(s => '<div class="pgte-slotw"><button type="button" class="pgte-slot" data-slot="' + s.k + '"><span style="' + (s.id ? 'background-image:url(\'' + pgImg(s.id, 240) + '\')' : '') + '"></span><b>' + esc(s.label.replace(/^(Event|Chapter|Stop|Fold|Sticker|Story page) · /, '')) + '</b><small>' + (mine[s.k] ? 'Your choice' : 'Automatic') + ((t.frame || {})[s.k] ? ' · framed' : '') + '</small></button>' + (s.id && PGTune.canFrame(E.kind) ? '<button type="button" class="pgte-mini pgte-frame" data-frame="' + s.k + '" aria-label="Frame this photo">Frame</button>' : '') + '</div>').join('') + '</div>';
    } else if (E.tab === 'parts') {
      const hid = new Set(t.hide || []);
      (t.sections || []).forEach(q => { if (q.on === false) hid.add(q.k); });
      if (E.inst.canOrder) {   // step 106: drag a part up or down by its handle (touch or mouse); hide the ones you don't want
        const ord = orderedParts(t);
        html = '<p class="pgte-note">Drag ⠿ to move a part up or down. Hide anything you don’t want — it stays saved here.</p>' +
          (E.inst.canKit ? '<button type="button" class="pgte-addkit">+ Add a part from another template</button>' : '') + '<div class="pgte-order">' +
          ord.map(x => '<div class="pgte-layer pgte-orow' + (hid.has(x.key) ? ' off' : '') + (x.kit ? ' kit' : '') + '" data-okey="' + esc(x.key) + '"><button type="button" class="pgte-grip" aria-label="Drag to move ' + esc(x.name) + '">⠿</button><span>' + esc(x.name) + '</span>' +
            (x.kit ? '<button type="button" data-unkit="' + esc(x.key) + '"><span>Remove</span></button>' : '<button type="button" data-layer="' + esc(x.key) + '" aria-pressed="' + !hid.has(x.key) + '"><span>' + (hid.has(x.key) ? 'Hidden' : 'Shown') + '</span></button>') + '</div>').join('') + '</div>' +
          (E.kind === 'canvas' ? '<details class="pgte-more-parts"><summary>Hide smaller things (a button, a photo…)</summary>' + E.inst.layers().filter(x => x.depth > 0).map(x => '<div class="pgte-layer' + (hid.has(x.key) ? ' off' : '') + '" style="padding-left:14px"><span>' + esc(x.name) + '</span><button type="button" data-layer="' + esc(x.key) + '" aria-pressed="' + !hid.has(x.key) + '"><span>' + (hid.has(x.key) ? 'Hidden' : 'Shown') + '</span></button></div>').join('') + '</details>' : '');
      } else html = '<p class="pgte-note">Hide anything you don’t want. Hidden parts stay saved here, so you can bring them back.</p>' +
        E.inst.layers().map(x => '<div class="pgte-layer' + (hid.has(x.key) ? ' off' : '') + '" style="padding-left:' + (10 + x.depth * 16) + 'px"><span>' + esc(x.name) + '</span><button type="button" data-layer="' + x.key + '" aria-pressed="' + !hid.has(x.key) + '"><span>' + (hid.has(x.key) ? 'Hidden' : 'Shown') + '</span></button></div>').join('');
    } else if (E.tab === 'words') {
      const D = PGLayout.storyData();
      html = '<p class="pgte-note">Leave a box empty to keep the wedding’s own words.</p>' +
        '<label class="pgte-text"><small>Names</small><input type="text" maxlength="60" data-text="names" placeholder="' + esc(D.names) + '" value="' + esc(t.names || '') + '"></label>' +
        '<label class="pgte-text"><small>Date line</small><input type="text" maxlength="80" data-text="date" placeholder="' + esc([D.date, D.place].filter(Boolean).join(' · ')) + '" value="' + esc(t.date || '') + '"></label>';
      const TX = E.inst.texts ? E.inst.texts() : [], tx = t.texts || {};   // step 106: every word on the page, part by part (tap a word on the page to come here)
      let lastPart = '';
      html += TX.map(x => (x.part !== lastPart ? '<div class="pgte-tpart">' + esc(lastPart = x.part) + '</div>' : '') +
        '<label class="pgte-text"><small>' + (x.button ? 'Button' : 'Words') + '</small>' + (String(x.text).length > 40 ? '<textarea rows="2" maxlength="120" data-tx="' + esc(x.key) + '" placeholder="' + esc(x.text) + '">' + esc(tx[x.key] || '') + '</textarea>' : '<input type="text" maxlength="120" data-tx="' + esc(x.key) + '" placeholder="' + esc(x.text) + '" value="' + esc(tx[x.key] || '') + '">') + '</label>').join('');
    } else {
      html = '<div class="pgte-group"><b>Motion</b><p class="pgte-note">' + (E.kind === 'canvas' ? 'Calm: parts only fade in — nothing keeps moving. ' : '') + 'Off keeps every part still (the page still opens as guests scroll).</p>' + seg('motion', t.motion === 'off' ? 'off' : t.motion === 'calm' ? 'calm' : 'on', E.kind === 'canvas' ? [['on', 'On'], ['calm', 'Calm'], ['off', 'Off']] : [['on', 'On'], ['off', 'Off']]) + '</div>' +
        filmsGroup() +
        (isNt(E.kind)
          ? '<div class="pgte-group"><b>Logo</b><p class="pgte-note">Choose where the logo sits in the template header.</p>' + seg('logo', (t.header || {}).logo || 'left', [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']]) + '</div>' +
            '<div class="pgte-group"><b>Find me</b><p class="pgte-note">Choose which side the Find me button sits on.</p>' + seg('findme', (t.header || {}).findme || 'right', [['left', 'Left'], ['right', 'Right']]) + '</div>'
          : '<div class="pgte-group"><b>Find me button</b><p class="pgte-note">Floats on the page while guests scroll.</p>' + seg('findme', t.findme || 'right', [['left', 'Left'], ['right', 'Right'], ['off', 'Off']]) + '</div>') +
        '<div class="pgte-group"><b>Start again</b><p class="pgte-note">Back to the template as it was made (Undo brings your version back).</p><button type="button" class="pgte-mini pgte-reset">Start again</button></div>';
    }
    pane.innerHTML = html;
    pane.querySelectorAll('[data-set] button').forEach(b => b.addEventListener('click', () => {
      const k = b.closest('[data-set]').dataset.set, v = b.dataset.v;
      if (k === 'dark') { E.dark = v === 'dark'; draw(); return; }
      change(t => {
        if (isNt(E.kind) && (k === 'logo' || k === 'findme')) {
          t.header = Object.assign({}, t.header, { [k]: v });
        } else {
          t[k] = v;
          if (k === 'findme' && v === 'right') delete t.findme;
        }
        if (k === 'motion' && v === 'on') delete t.motion;
      });
    }));
    pane.querySelectorAll('[data-col]').forEach(inp => inp.addEventListener('change', () => change(t => { const m = E.dark ? 'dark' : 'light'; t.colors = t.colors || {}; t.colors[m] = Object.assign({}, t.colors[m], { [inp.dataset.col]: inp.value }); })));
    const fp = pane.querySelector('.pgte-fromphoto'); if (fp) fp.addEventListener('click', fromPhoto);
    pane.querySelectorAll('[data-uncol]').forEach(b => b.addEventListener('click', () => change(t => { const m = E.dark ? 'dark' : 'light'; delete ((t.colors || {})[m] || {})[b.dataset.uncol]; })));
    pane.querySelectorAll('.pgte-slot').forEach(b => b.addEventListener('click', () => pickPhoto(b.dataset.slot)));
    pane.querySelectorAll('[data-frame]').forEach(b => b.addEventListener('click', () => frameSlot(b.dataset.frame)));
    pane.querySelectorAll('[data-layer]').forEach(b => b.addEventListener('click', () => change(t => { const s = new Set(t.hide || []), k = b.dataset.layer; (t.sections || []).forEach(q => { if (q.k === k && q.on === false) { q.on = true; s.add(k); } });
      if (s.has(k)) s.delete(k); else s.add(k); t.hide = [...s]; if (!t.hide.length) delete t.hide; })));
    pane.querySelectorAll('[data-tx]').forEach(inp => inp.addEventListener('change', () => change(t => { const v = inp.value.replace(/[<>]/g, '').trim(), k = inp.dataset.tx; t.texts = Object.assign({}, t.texts); if (v) t.texts[k] = v; else delete t.texts[k]; if (!Object.keys(t.texts).length) delete t.texts; })));
    pane.querySelectorAll('.pgte-fontrow').forEach(d => d.addEventListener('toggle', () => { if (d.open) pane.querySelectorAll('.pgte-fontrow').forEach(o => { if (o !== d) o.open = false; }); }));   // one open at a time
    pane.querySelectorAll('[data-font]').forEach(b => b.addEventListener('click', () => { const k = b.closest('[data-fk]').dataset.fk, f = b.dataset.font;
      change(t => { t.fonts = Object.assign({}, t.fonts); if (f) t.fonts[k] = f; else delete t.fonts[k]; if (!Object.keys(t.fonts).length) delete t.fonts; }); }));
    pane.querySelectorAll('[data-film-del]').forEach(b => b.addEventListener('click', () => { const F = (GALLERY.films || []).slice(); F.splice(+b.dataset.filmDel, 1); saveFilms(F); }));
    const fa = pane.querySelector('[data-film-add]'); if (fa) fa.addEventListener('change', () => { const v = PGCanvas.videoFromLink(fa.value); if (!v) { showToast('That link is not a YouTube, Shorts or Google Drive video'); return; } if ((GALLERY.films || []).some(f => f.id === v.id)) { fa.value = ''; showToast('That video is already there'); return; } fa.value = ''; saveFilms((GALLERY.films || []).concat([v])); });
    const ak = pane.querySelector('.pgte-addkit'); if (ak) ak.addEventListener('click', () => pickKit());   // step 107
    pane.querySelectorAll('[data-unkit]').forEach(b => b.addEventListener('click', () => change(t => { const k = b.dataset.unkit, id = k.split('-')[0];
      t.add = (t.add || []).filter(a => a.id !== id); if (!t.add.length) delete t.add; if (t.sections) { t.sections = t.sections.filter(q => q.k !== k); if (!t.sections.length) delete t.sections; } })));
    pane.querySelectorAll('.pgte-grip').forEach(g => g.addEventListener('pointerdown', ev => dragPart(ev, g.closest('.pgte-orow'))));
    pane.querySelectorAll('[data-text]').forEach(inp => inp.addEventListener('change', () => change(t => { const v = inp.value.replace(/[<>]/g, '').trim(); if (v) t[inp.dataset.text] = v; else delete t[inp.dataset.text]; })));
    const rs = pane.querySelector('.pgte-reset'); if (rs) rs.addEventListener('click', () => change(t => { Object.keys(t).forEach(k => { if (k !== 'kind') delete t[k]; }); }));
  }

  // step 111: the wedding's films (YouTube, Shorts, Drive) — for the films card. They belong to the wedding, so they are saved at once.
  function filmsGroup() {
    if (E.kind !== 'canvas') return '';
    const F = GALLERY.films || [], name = f => f.k === 'drive' ? 'Drive video' : f.sh ? 'YouTube Short' : 'YouTube video';
    return '<div class="pgte-group"><b>Your videos</b><p class="pgte-note">They play one after another in the films card (Parts › Add a part › Extras).</p>' +
      F.map((f, i) => '<div class="pgte-layer"><span>' + name(f) + ' · ' + esc(f.id.slice(0, 8)) + '…</span><button type="button" data-film-del="' + i + '">Remove</button></div>').join('') +
      (F.length < 12 ? '<label class="pgte-text"><small>Add a link</small><input type="url" inputmode="url" data-film-add placeholder="YouTube, Shorts or Google Drive link"></label>' : '') + '</div>';
  }
  function filmsNt() {   // step 135: Your videos (Free Canvas), in the new editor's style
    const F = GALLERY.films || [], name = f => f.k === 'drive' ? 'Drive video' : f.k === 'rm' ? 'Root Moment video' : f.sh ? 'YouTube Short' : 'YouTube video';
    return '<div class="pgne-group"><h4>Your videos</h4><p class="pgne-note">' + (E.kind === 'canvas' ? 'They play one after another in the films card (Layers › Add a part › Extras).' : 'Guests tap “Play our film” on the page and they play full screen, one after another.') + ' On/off, order and shuffle: Control Panel › Videos.</p><div class="pgne-lays">' +
      F.map((f, i) => '<div class="pgne-lay"><span class="pgne-lname"><span>' + name(f) + (f.off ? ' (off)' : '') + ' · ' + esc(f.id.slice(0, 8)) + '…</span></span><button type="button" class="pgne-mini" data-film-del="' + i + '">Remove</button></div>').join('') + '</div>' +
      (F.length < 12 ? '<label class="pgne-field" style="margin-top:10px"><span>Add a link</span><input type="url" inputmode="url" data-film-add placeholder="YouTube, Shorts or Google Drive link"></label>' : '') + '</div>';
  }
  function saveFilms(list) {
    return PGControl.save({ films: JSON.stringify(list) }).then(r => { GALLERY.films = r.films || list; draw(); panel(); showToast('Videos saved'); }).catch(e => showToast(e.message || 'Could not save'));
  }
  // step 108: fonts for a canvas template — closed rows; tap one to see the fonts, each written in itself
  // the couple's opening photo gives the colours: a calm background from it, its strongest colour as the accent
  function fromPhoto() {
    const note = E.el.querySelector('.pgte-fromnote'), id = E.inst.photo('hero'); if (!id) return;
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.onerror = () => { if (note) note.textContent = 'Could not read this photo. Pick the colours by hand.'; };
    im.onload = () => {
      try {
        const c = document.createElement('canvas'), W = 48, H = Math.max(1, Math.round(48 * im.height / im.width)); c.width = W; c.height = H;
        const g = c.getContext('2d'); g.drawImage(im, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data, px = [];
        for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2]]);
        const hex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''), L = a => (0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]) / 255;
        const sat = a => { const mx = Math.max(...a), mn = Math.min(...a); return mx ? (mx - mn) / mx : 0; };
        const avg = list => list.reduce((s, a) => [s[0] + a[0], s[1] + a[1], s[2] + a[2]], [0, 0, 0]).map(v => v / Math.max(1, list.length));
        const byL = px.slice().sort((a, b) => L(a) - L(b)), dark = byL.slice(0, Math.ceil(px.length * 0.15)), light = byL.slice(-Math.ceil(px.length * 0.15));
        const vivid = px.filter(a => L(a) > 0.2 && L(a) < 0.85).sort((a, b) => sat(b) - sat(a)), acc = avg(vivid.slice(0, Math.max(1, Math.ceil(vivid.length * 0.08))));
        const acc2 = avg(vivid.slice(Math.ceil(vivid.length * 0.15), Math.ceil(vivid.length * 0.3)) || [acc]);
        const m = E.dark ? 'dark' : 'light', bg = avg(m === 'dark' ? dark : light), ink = m === 'dark' ? [245, 240, 234] : [28, 24, 21];
        const card = bg.map((v, i) => v * 0.9 + ink[i] * 0.1);
        change(t => { t.colors = t.colors || {}; const have = {}; PGTune.colors(E.kind, E.dark).forEach(x => { have[x.k] = 1; });
          const set = { bg: hex(bg), ink: hex(ink), acc: hex(acc), acc2: hex(acc2), card: hex(card) }; Object.keys(set).forEach(k => { if (!have[k]) delete set[k]; });
          t.colors[m] = Object.assign({}, t.colors[m], set); });
      } catch (e) { if (note) note.textContent = 'Could not read this photo. Pick the colours by hand.'; }
    };
    im.src = pgImg(id, 400);
  }
  function fontRows(t) {
    if (E.kind !== 'canvas' || !window.PGCanvas) return '';
    const base = (E.l.canvas || {}).fonts || {}, own = t.fonts || {};
    return '<div class="pgte-tpart">Fonts</div>' + [['head', 'Headings'], ['body', 'Other text']].map(([k, n]) => { const cur = own[k] || base[k] || 'Jost';
      return '<details class="pgte-fontrow" data-fk="' + k + '"><summary><span>' + n + '</span><b style="font-family:\'' + esc(cur) + '\'">' + esc(cur) + '</b>' + (own[k] ? '' : '<em>original</em>') + '</summary><div class="pgte-fontlist">' +
        PGCanvas.FONTS.map(f => '<button type="button" data-font="' + esc(f) + '" class="' + (f === cur ? 'on' : '') + '" style="font-family:\'' + esc(f) + '\'">' + esc(f) + '</button>').join('') +
        (own[k] ? '<button type="button" data-font="" class="pgte-fontreset">Back to the template\'s font</button>' : '') + '</div></details>'; }).join('');
  }
  // step 106: the parts in the couple's order (parts they never moved keep their place)
  function orderedParts(t) {
    const all = E.inst.order(), pos = {}; (t.sections || []).forEach((q, i) => { pos[q.k] = i; });
    const known = all.filter(x => x.key in pos).sort((a, b) => pos[a.key] - pos[b.key]); let ki = 0;
    return all.map(x => (x.key in pos ? known[ki++] : x));
  }
  // drag a part row by its handle: the row follows the finger / mouse, the others make room; let go to keep the new order
  function dragPart(ev, row) {
    if (!row) return; ev.preventDefault(); const list = row.parentNode, grip = ev.currentTarget || row.querySelector('.pgte-grip');
    try { grip.setPointerCapture(ev.pointerId); } catch (e) {}
    row.classList.add('drag'); let lastY = ev.clientY;
    const move = e => { lastY = e.clientY; const rows = [...list.children].filter(r => r !== row);
      const after = rows.find(r => { const b = r.getBoundingClientRect(); return lastY < b.top + b.height / 2; });
      if (after) list.insertBefore(row, after); else list.appendChild(row); };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); row.classList.remove('drag');
      const keys = [...list.querySelectorAll('.pgte-orow')].map(r => r.dataset.okey);
      change(t => { const off = new Set((t.sections || []).filter(q => q.on === false).map(q => q.k)); t.sections = keys.map(k => ({ k, on: !off.has(k) })); }); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);   // the page, not the handle: moving the row lets go of the handle
  }
  // tap words on the page → the Words tab opens at that box
  function pickText(key) { E.tab = 'words'; setDrawer(true); panel(); const i = E.el.querySelector('[data-tx="' + CSS.escape(key) + '"]'); if (i) { i.scrollIntoView({ block: 'center' }); i.focus({ preventScroll: true }); } }

  // step 107: add a part from another template's design kit — the kits in a row, their parts drawn live with this wedding's photos,
  // where to put it, then Add. Only the choice is kept (which part, from which template, after which part).
  function pickKit() {
    if (!E) return;
    const kits = PGTune.kits(E.id); if (!kits.length) return;
    const D = PGLayout.storyData(), order = orderedParts(E.tune);
    let kit = kits[0].id, part = null, after = order.length ? order[order.length - 1].key : '';
    const back = h('div', 'pgte-back'), sh = h('div', 'pgte-pick pgte-kitsheet'); sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-label', 'Add a part');
    const insts = [];
    const paint = () => {
      insts.splice(0).forEach(i => { if (i && i.destroy) i.destroy(); });
      const k = kits.find(x => x.id === kit);
      sh.innerHTML = '<div class="pgte-pick-top"><b>Add a part</b><button type="button" class="pgte-x" aria-label="Close">✕</button></div>' +
        '<div class="pgte-kitrow" role="tablist">' + kits.map(x => '<button type="button" role="tab" data-kit="' + esc(x.id) + '" class="' + (x.id === kit ? 'on' : '') + '" aria-selected="' + (x.id === kit) + '">' + esc(x.name) + '</button>').join('') + '</div>' +
        '<div class="pgte-kitparts">' + k.parts.map(p => '<button type="button" data-part="' + esc(p.sec) + '" class="pgte-kitpart' + (p.sec === part ? ' on' : '') + '" aria-label="' + esc(p.name) + '"><div class="pgte-kitpv"><div class="pgte-kitin"></div></div><small>' + esc(p.name) + '</small></button>').join('') + '</div>' +
        '<div class="pgte-kitafter"><small>Put it after</small><div class="pgte-kitrow">' + order.map(o => '<button type="button" data-after="' + esc(o.key) + '" class="' + (o.key === after ? 'on' : '') + '">' + esc(o.name) + '</button>').join('') + '</div></div>' +
        '<button type="button" class="pgte-kitadd"' + (part ? '' : ' disabled') + '>' + (part ? 'Add this part' : 'Choose a part') + '</button>';
      sh.querySelectorAll('.pgte-kitpart').forEach(b => { const inner = b.querySelector('.pgte-kitin'); inner.style.width = '390px'; inner.style.zoom = String(120 / 390);
        try { insts.push(PGTune.drawPart(inner, kit, b.dataset.part, E.l.canvas, D)); } catch (e) {} });
      sh.querySelector('.pgte-x').addEventListener('click', shut);
      sh.querySelectorAll('[data-kit]').forEach(b => b.addEventListener('click', () => { kit = b.dataset.kit; part = null; paint(); const on = sh.querySelector('[data-kit].on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' }); }));
      sh.querySelectorAll('[data-part]').forEach(b => b.addEventListener('click', () => { part = b.dataset.part; sh.querySelectorAll('[data-part]').forEach(x => x.classList.toggle('on', x === b)); const a = sh.querySelector('.pgte-kitadd'); a.disabled = false; a.textContent = 'Add this part'; }));
      sh.querySelectorAll('[data-after]').forEach(b => b.addEventListener('click', () => { after = b.dataset.after; sh.querySelectorAll('[data-after]').forEach(x => x.classList.toggle('on', x === b)); }));
      sh.querySelector('.pgte-kitadd').addEventListener('click', () => { if (!part) return; shut();
        change(t => { const add = t.add || [], used = new Set(add.map(a => a.id)); let n = 1; while (used.has('x' + n)) n++; const id = 'x' + n;
          t.add = add.concat([{ id, from: kit, sec: part, after }]);
          const keys = orderedParts(t).map(o => o.key), off = new Set((t.sections || []).filter(q => q.on === false).map(q => q.k)), nk = id + '-' + part;
          const rest = keys.filter(k => k !== nk), at = rest.indexOf(after); rest.splice(at < 0 ? rest.length : at + 1, 0, nk);
          t.sections = rest.map(k => ({ k, on: !off.has(k) })); });
        showToast('Part added — drag ⠿ to move it'); });
    };
    const shut = () => { insts.forEach(i => { if (i && i.destroy) i.destroy(); }); back.remove(); sh.remove(); };
    back.addEventListener('click', shut);
    E.el.append(back, sh); paint();
  }

  // ---- choose a photo: the cover photos, the highlights, then each event ----
  function photoGroups() {
    const st = GALLERY.story || {}, groups = [];
    if ((st.cover || []).length) groups.push(['Cover photos', st.cover]);
    if ((st.wh || []).length) groups.push(['Wedding highlights', st.wh]);
    (GALLERY.events || []).forEach(e => { const ids = (e.photos || []).map(p => p.id); if (ids.length) groups.push([e.name, ids]); });
    return groups;
  }
  function pickPhoto(slot) {
    if (!E) return;
    const groups = photoGroups();
    const cur = E.inst.photo(slot), mine = !!(E.tune.photos || {})[slot];
    const back = h('div', 'pgte-back'), sh = h('div', 'pgte-pick'); sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-label', 'Choose a photo');
    sh.innerHTML = '<div class="pgte-pick-top"><b>Choose a photo</b>' + (cur && PGTune.canFrame(E.kind) ? '<button type="button" class="pgte-mini pgte-frameit">Move &amp; zoom</button>' : '') + (mine ? '<button type="button" class="pgte-mini pgte-auto">Use automatic</button>' : '') + '<button type="button" class="pgte-x" aria-label="Close">✕</button></div>' +
      '<div class="pgte-pick-list">' + groups.map(([name, ids], gi) => '<h6>' + esc(name) + '</h6><div class="pgte-grid" data-g="' + gi + '">' + ids.slice(0, 48).map(id => '<button type="button" data-id="' + esc(id) + '" class="' + (id === cur ? 'on' : '') + '"><img loading="lazy" alt="" src="' + pgImg(id, 240) + '"></button>').join('') +
        (ids.length > 48 ? '<button type="button" class="pgte-more" data-more="' + gi + '">All ' + ids.length + '</button>' : '') + '</div>').join('') + '</div>';
    const shut = () => { back.remove(); sh.remove(); };
    back.addEventListener('click', shut); sh.querySelector('.pgte-x').addEventListener('click', shut);
    const fit = sh.querySelector('.pgte-frameit'); if (fit) fit.addEventListener('click', () => { shut(); frameSlot(slot); });
    const auto = sh.querySelector('.pgte-auto'); if (auto) auto.addEventListener('click', () => { shut(); change(t => { delete t.photos[slot]; if (!Object.keys(t.photos).length) delete t.photos; }); });
    sh.querySelector('.pgte-pick-list').addEventListener('click', e => {
      const m = e.target.closest('[data-more]'); if (m) { const [, ids] = groups[+m.dataset.more]; m.insertAdjacentHTML('beforebegin', ids.slice(48).map(id => '<button type="button" data-id="' + esc(id) + '"><img loading="lazy" alt="" src="' + pgImg(id, 240) + '"></button>').join('')); m.remove(); return; }
      const b = e.target.closest('[data-id]'); if (!b) return; shut(); change(t => { t.photos = Object.assign({}, t.photos, { [slot]: b.dataset.id }); if (t.frame) { delete t.frame[slot]; if (!Object.keys(t.frame).length) delete t.frame; } });   // a new photo starts unframed
    });
    E.el.append(back, sh);
  }
  // step 79: move the photo inside its holder and zoom, like Photo Edits
  function frameSlot(slot) {
    if (!E || !window.PGFrame) return;
    const id = E.inst.photo(slot); if (!id) return;
    const node = E.el.querySelector('.pss [data-slot="' + slot + '"]');
    let ratio = 0.8, dfy = 40;
    const bx = !node && E.inst.boxOf && E.inst.boxOf(slot); if (bx) { ratio = bx.ratio || ratio; dfy = bx.dfy != null ? bx.dfy : dfy; }   // the new templates: the photo's holder inside their page
    if (node) { const r = node.getBoundingClientRect(); if (r.width && r.height) ratio = r.width / r.height; const op = getComputedStyle(node).objectPosition.split(' '); if (op[1] && /%$/.test(op[1])) dfy = parseFloat(op[1]); }
    PGFrame.open({ id, ratio, dfy, frame: (E.tune.frame || {})[slot], title: 'Frame this photo', onDone: f => change(t => { t.frame = Object.assign({}, t.frame); if (f) t.frame[slot] = f; else delete t.frame[slot]; if (!Object.keys(t.frame).length) delete t.frame; }) });
  }

  // ---- save this version, or apply it to the wedding ----
  function save(apply) {
    const custom = { base: E.id, story: clone(E.tune), blocks: [] }, body = { version: JSON.stringify({ id: E.id, custom }) };
    if (apply) { body.layout = 'custom'; body.custom = JSON.stringify(custom); if (E.l.theme) body.theme = E.l.theme; }   // 1 Dec: a template brings its own theme to the whole app
    const lg = E.nt && (E.tune.header || {}).logo; if (apply && lg && lg !== (GALLERY.pages || {}).header) body.pages = JSON.stringify(Object.assign({}, GALLERY.pages, { header: lg }));   // step 134: More › Logo moves the logo guests see
    const btn = E.el.querySelector(apply ? '.pgte-apply' : '.pgte-save'), was = btn.textContent; btn.disabled = true; btn.textContent = apply ? 'Applying…' : 'Saving…';
    return PGControl.save(body).then(r => {
      if (r.versions) GALLERY.versions = r.versions; else { GALLERY.versions = Object.assign({}, GALLERY.versions); GALLERY.versions[E.id] = custom; }
      const demo = PGControl.role() === 'demo';
      if (r.pages) { GALLERY.pages = r.pages; if (window.PGHeader) PGHeader.apply(); }
      if (apply) { GALLERY.layout = r.layout; GALLERY.custom = r.custom; if (r.theme != null) GALLERY.theme = r.theme; E.saved = JSON.stringify(E.tune); window.pgEditorBack = null; close(true); if (window.switchViewFromNav) switchViewFromNav('hub'); window.scrollTo(0, 0);
        showToast(demo ? 'Applied on this phone (demo)' : 'Applied — every guest sees this Hub now'); return; }
      E.saved = JSON.stringify(E.tune); btn.disabled = false; draw(); showToast('Saved — your version of ' + E.l.name + ' is kept. Guests see it once you apply it.');
    }).catch(err => { showToast(err.message || 'Could not save'); btn.disabled = false; btn.textContent = was; });
  }

  window.PGTemplateEditor = { videos: () => setTimeout(() => { const i = E && E.el.querySelector('[data-film-add]'); if (!i) return; const g = i.closest('.pgne-group') || i; g.scrollIntoView({ block: 'start' }); g.classList.add('pgne-flash'); setTimeout(() => g.classList.remove('pgne-flash'), 1400); }, 120),   // step 141: Quick settings › Videos
    open, close, handles, state: () => (E ? { id: E.id, tab: E.tab, tune: clone(E.tune), dirty: JSON.stringify(E.tune) !== E.saved } : null), tab: k => { if (!E) return; if (E.nt) { E.tab = ''; E.drawerOpen = false; return ntTab(k); } E.tab = k; setDrawer(true); panel(); } };
})();
