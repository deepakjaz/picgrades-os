// Photo grids (step 35, styles step 36): the page inside each event, and Moments as an Instagram-style grid.
// The event page has styles, chosen for the wedding in the Control Panel (Pages): collage (default — each photo keeps
// its own shape, like Pixieset), mosaic (big and small tiles) or grid (all the same size).
// Moments opens as the full-screen feed, as before; its grid button shows the grid.
// 2 photos in a row by default; the guest chooses up to 5 (the buttons, or pinch with two fingers). Each phone remembers its choice.
// Bigger screens show more in a row (tablet +2, laptop / TV +4). Tapping a photo opens it the same way as today:
// the full-screen viewer for an event, the Root Moment feed for Moments.
// Part of the wedding gallery (app/gallery.html). Files load in number order.
(function pgGrids() {
  const MIN = 2, MAX = 5;
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  // step 145: Moments keeps its own choice, 3 in a row by default (like Instagram); event pages stay 2
  const ST = { ev: { key: 'pg_cols', n: 2 }, m: { key: 'pg_mcols', n: 3 } };
  Object.keys(ST).forEach(k => { ST[k].n = Math.min(MAX, Math.max(MIN, parseInt(store(ST[k].key), 10) || ST[k].n)); });
  const colsOf = sc => ST[sc || 'ev'].n;
  const colsNow = sc => { const w = window.innerWidth; return colsOf(sc) + (w >= 1100 ? 4 : w >= 600 ? 2 : 0); };
  const thumbW = sc => { const c = colsNow(sc), px = Math.min(window.innerWidth, 1600) / c; return px > 260 ? 800 : px > 160 ? 500 : 360; };
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  // ---- columns: buttons + pinch ----
  const grids = new Set();
  function paintCols() {
    document.querySelectorAll('.pgx-grid').forEach(g => { const sc = g.dataset.scope || 'ev'; g.style.setProperty('--c', colsNow(sc)); g.dataset.cols = colsOf(sc); });
    document.querySelectorAll('.pgx-cols').forEach(box => { const n = colsOf(box.dataset.scope || 'ev'); box.querySelectorAll('button').forEach(b => { const on = +b.dataset.n === n; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); });
  }
  function setCols(n, sc) { sc = sc || 'ev'; n = Math.min(MAX, Math.max(MIN, n)); if (n === ST[sc].n) return; ST[sc].n = n; store(ST[sc].key, String(n)); paintCols(); grids.forEach(fn => fn()); }
  function colsControl(dark, sc) {
    const box = h('div', 'pgx-cols' + (dark ? ' dark' : '')); box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Photos in a row'); box.dataset.scope = sc || 'ev';
    for (let n = MIN; n <= MAX; n++) {
      const b = h('button', '', '<span>' + '<i></i>'.repeat(n) + '</span>'); b.type = 'button'; b.dataset.n = n;
      b.setAttribute('aria-label', n + ' in a row'); b.title = n + ' in a row'; b.addEventListener('click', () => setCols(n, sc)); box.appendChild(b);
    }
    return box;
  }
  function pinch(el, sc) {
    let d0 = 0, done = false;
    const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    el.addEventListener('touchstart', e => { if (e.touches.length === 2) { d0 = dist(e.touches); done = false; } }, { passive: true });
    el.addEventListener('touchmove', e => {
      if (e.touches.length !== 2 || !d0 || done) return;
      const k = dist(e.touches) / d0;
      if (k < 0.75) { setCols(colsOf(sc) + 1, sc); done = true; } else if (k > 1.33) { setCols(colsOf(sc) - 1, sc); done = true; }
    }, { passive: true });
    el.addEventListener('touchend', () => { d0 = 0; }, { passive: true });
    // the pinch changes the grid, not the page zoom (iPhone Safari zooms the page otherwise)
    el.addEventListener('gesturestart', e => e.preventDefault()); el.addEventListener('gesturechange', e => e.preventDefault());
    el.addEventListener('touchmove', e => { if (e.touches.length === 2 && e.cancelable) e.preventDefault(); }, { passive: false });
  }
  // step 137: only a new WIDTH draws the grids again. On iPhone the address bar slides in and out while scrolling, which changes only
  // the height and fired this every time — the collection drew itself again from the first photo and reloaded the pictures.
  let lastW = window.innerWidth;
  window.addEventListener('resize', () => { if (Math.abs(window.innerWidth - lastW) < 2) return; lastW = window.innerWidth; paintCols(); grids.forEach(fn => fn()); });

  // one grid: items = [{ src(w), video, alt }], open(i); style = grid | collage | mosaic
  const MOSAIC = [[2, 2], [1, 1], [1, 1], [1, 2], [1, 1], [2, 1], [1, 1], [1, 1], [1, 2], [2, 2], [1, 1], [1, 1]];
  function grid(items, open, style, sc) {
    style = style || 'grid'; sc = sc || 'ev';
    const g = h('div', 'pgx-grid pgx-' + style); g.dataset.scope = sc; g.style.setProperty('--c', colsNow(sc));
    // collage: photos keep their own shape, dealt into columns left to right so the order still reads row by row
    const colsEl = style === 'collage' ? Array.from({ length: colsNow(sc) }, () => g.appendChild(h('div', 'pgx-col'))) : null;
    items.forEach((it, i) => {
      const b = h('button', 'pgx-cell' + (it.video ? ' is-video' : '')); b.type = 'button'; b.dataset.i = i; b.setAttribute('aria-label', it.alt || 'Photo ' + (i + 1));
      const img = h('img'); img.alt = ''; img.loading = i < 12 ? 'eager' : 'lazy'; img.decoding = 'async'; img.src = it.src(thumbW(sc));
      if (it.fallback) img.onerror = function () { this.onerror = null; this.src = it.fallback(thumbW(sc)); };
      if (style === 'collage') img.addEventListener('load', () => b.classList.add('ready'), { once: true });
      if (style === 'mosaic') { const c = Math.min(MOSAIC[i % MOSAIC.length][0], colsNow(sc)), r = MOSAIC[i % MOSAIC.length][1]; b.style.gridColumn = 'span ' + c; b.style.gridRow = 'span ' + r; }
      b.appendChild(img);
      if (it.video) b.appendChild(h('span', 'pgx-play', '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>'));
      b.addEventListener('click', () => open(i));
      (colsEl ? colsEl[i % colsEl.length] : g).appendChild(b);
    });
    pinch(g, sc);
    return g;
  }
  const photoItems = photos => photos.map((p, i) => ({ src: w => pgImg(p.id, w), fallback: w => pgImgFallback(p.id, w), alt: 'Photo ' + (i + 1) }));

  // ---- the event page ----
  const view = h('section', 'pg-view'); view.id = 'view-event'; view.setAttribute('aria-label', 'Event photos');
  view.innerHTML = '<div class="pgx-page"><div class="pgx-top"><button type="button" class="pgx-back" aria-label="All events"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg><span>Events</span></button></div>' +
    '<header class="pgx-head"><div class="pg-module-eyebrow" id="pgxEyebrow"></div><h2 class="pg-module-title" id="pgxTitle"></h2><p class="pgx-sub" id="pgxSub"></p></header>' +
    '<div class="pgx-bar"></div><div class="pgx-body"></div></div>';
  const home = document.getElementById('view-gallery'); home.parentNode.insertBefore(view, home.nextSibling);
  view.querySelector('.pgx-bar').appendChild(colsControl(false));
  view.querySelector('.pgx-back').addEventListener('click', () => switchView('gallery'));
  let EV = null;   // { name, photos, temp }
  function paintEvent() {
    if (!EV) return;
    const body = view.querySelector('.pgx-body'); body.innerHTML = '';
    body.appendChild(grid(photoItems(EV.photos), i => openPhoto(i), eventStyle()));
  }
  // the wedding's event-page style (Control Panel › Pages); ?eventstyle= previews one on this phone
  const STYLES = ['collage', 'mosaic', 'grid'];
  function eventStyle() {
    const q = new URLSearchParams(location.search).get('eventstyle');
    const w = (typeof GALLERY !== 'undefined' && GALLERY && GALLERY.pages) || {};
    return STYLES.indexOf(q) > -1 ? q : STYLES.indexOf(w.event) > -1 ? w.event : 'collage';
  }
  grids.add(paintEvent);
  function findSet(name) { return (GALLERY.personal || []).concat(GALLERY.events || []).find(e => e.name === name) || null; }
  function openPhoto(i) {
    // a set that is not one of the wedding's own (Loved photos) is added for this viewing only, like before
    if (!findSet(EV.name)) { GALLERY.personal = (GALLERY.personal || []).filter(x => !x.pgxTemp).concat([{ name: EV.name, photos: EV.photos, pgxTemp: true }]); openCollection(EV.name, i); GALLERY.personal = GALLERY.personal.filter(x => !x.pgxTemp); }
    else openCollection(EV.name, i);
  }
  // open an event (or any set of photos) as a grid page
  window.pgOpenEvent = function (name, photos) {
    const ev = findSet(name); photos = photos || (ev && ev.photos) || [];
    if (!photos.length) { showToast('No photos here yet'); return; }
    EV = { name, photos };
    document.getElementById('pgxEyebrow').textContent = GALLERY.title || '';
    document.getElementById('pgxTitle').textContent = name;
    document.getElementById('pgxSub').textContent = GALLERY.studio ? 'Photographed by ' + GALLERY.studio : '';
    paintEvent(); paintCols(); switchView('event');
  };
  // the viewer's back arrow returns to the grid it came from
  window.pgEventNow = () => EV;   // step 63a: the open event page (for picking many photos)
  window.pgViewerBackTo = () => (EV && CURRENT_SET === EV.name ? 'event' : 'gallery');

  // ---- Moments: grid first, tap = the Root Moment feed at that photo ----
  const mv = document.getElementById('view-moments'), feed = document.getElementById('pgmFeed');
  const mwrap = h('div', 'pgx-mgrid'); mv.insertBefore(mwrap, feed);
  const mbar = h('div', 'pgx-mbar'); mbar.appendChild(colsControl(true, 'm')); mwrap.appendChild(mbar);
  const mbody = h('div', 'pgx-mbody'); mwrap.appendChild(mbody);
  const toGrid = h('button', 'pgm-chip pgx-togrid', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg>');
  toGrid.type = 'button'; toGrid.setAttribute('aria-label', 'Show as a grid'); toGrid.title = 'Grid';
  const headR = mv.querySelector('.pgm-head-r'); if (headR) headR.insertBefore(toGrid, headR.firstChild);
  // step 145: the couple chooses which moments open Moments (Control Panel › Story & highlights › Moments)
  const choose = h('button', 'pgm-chip pgsp-btn pgx-mchoose', '<span>Choose</span>'); choose.type = 'button'; choose.setAttribute('aria-label', 'Choose the moments');
  choose.addEventListener('click', () => chooseMoments());   // step 158: choose right here in Moments (was: Control Panel › Story & highlights)
  // step 158: the Moments picker — every photo of the wedding by event; tap to add or remove a moment (up to 10), Done saves.
  // Same choice as Control Panel › Story & highlights › Moments (one list: GALLERY.story.rm).
  function chooseMoments() {
    if (!window.PGStoryPicks || !PGStoryPicks.canPick()) return;
    const MAXM = 10, P = PGStoryPicks.picks(), sel = (P.rm || []).slice(), idOf = x => (x && typeof x === 'object' ? x.id : x);
    // step 169: your current moments first; change one at a time from its own collection
    if (window.PGMomentsPicker) {
      return PGMomentsPicker.open({ current: sel.map(idOf).filter(Boolean), max: MAXM, img: (id, w) => pgImg(id, w),
        events: (GALLERY.events || []).map(ev => ({ name: ev.name || 'Photos', photos: (ev.photos || []).map(idOf).filter(Boolean) })).filter(ev => ev.photos.length),
        onSave: ids => { const next = PGStoryPicks.picks(); next.rm = ids.slice();
          PGStoryPicks.save(next).then(() => showToast(ids.length ? 'Moments saved' : 'Moments cleared')).catch(err => showToast((err && err.message) || 'Could not save'));
          if (window.pgMomentsRefresh) setTimeout(pgMomentsRefresh, 50); } });
    }
    const box = h('div', 'pgmc', '<div class="pgmc-top"><button type="button" class="pgmc-x" aria-label="Close">✕</button><div class="pgmc-t"><b>Choose the moments</b><small></small></div><button type="button" class="pgmc-done">Done</button></div><div class="pgmc-body"></div>');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Choose the moments');
    const body = box.querySelector('.pgmc-body'), count = box.querySelector('.pgmc-t small');
    const paintCount = () => { count.textContent = sel.length + ' of ' + MAXM + ' chosen · they open Moments, like posts'; };
    (GALLERY.events || []).forEach(ev => {
      const ids = (ev.photos || []).map(idOf).filter(Boolean); if (!ids.length) return;
      body.appendChild(h('h4', 'pgmc-ev', pgEsc(ev.name || 'Photos')));
      const grid = h('div', 'pgmc-grid');
      ids.forEach(id => {
        const b = h('button', 'pgmc-ph' + (sel.indexOf(id) > -1 ? ' on' : ''), '<img alt="" loading="lazy" src="' + pgImg(id, 300) + '"><i aria-hidden="true"></i>');
        b.type = 'button'; b.dataset.id = id; b.setAttribute('aria-pressed', sel.indexOf(id) > -1 ? 'true' : 'false');
        b.addEventListener('click', () => {
          const i = sel.indexOf(id);
          if (i > -1) sel.splice(i, 1); else { if (sel.length >= MAXM) { showToast('Up to ' + MAXM + ' moments — remove one first'); return; } sel.push(id); }
          box.querySelectorAll('.pgmc-ph').forEach(x => { const k = sel.indexOf(x.dataset.id); x.classList.toggle('on', k > -1); x.setAttribute('aria-pressed', k > -1 ? 'true' : 'false'); x.querySelector('i').textContent = k > -1 ? String(k + 1) : ''; });
          paintCount();
        });
        grid.appendChild(b);
      });
      body.appendChild(grid);
    });
    box.querySelectorAll('.pgmc-ph.on').forEach(x => { x.querySelector('i').textContent = String(sel.indexOf(x.dataset.id) + 1); });
    paintCount();
    const close = () => { box.remove(); document.removeEventListener('keydown', key); };
    const key = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', key);
    box.querySelector('.pgmc-x').addEventListener('click', close);
    box.querySelector('.pgmc-done').addEventListener('click', () => {
      const next = PGStoryPicks.picks(); next.rm = sel.slice(); close();
      PGStoryPicks.save(next).then(() => showToast(sel.length ? 'Moments saved' : 'Moments cleared')).catch(err => showToast((err && err.message) || 'Could not save'));
      if (window.pgMomentsRefresh) setTimeout(pgMomentsRefresh, 50);
    });
    document.body.appendChild(box); box.querySelector('.pgmc-done').focus();
  }
  if (headR) headR.insertBefore(choose, toGrid);
  // step 145: Moments opens like a reel, so show once (on each phone) that it is also a grid
  pgAfter('switchView', v => {
    if (v !== 'moments' || store('pg_mgrid_hint')) return; store('pg_mgrid_hint', '1');
    setTimeout(() => { const r = toGrid.getBoundingClientRect(); if (!r.width) return; const tip = h('div', 'pgx-mtip', 'See all the moments as a grid'); tip.setAttribute('role', 'status');
      tip.style.top = Math.round(r.bottom + 10) + 'px'; tip.style.right = Math.round(Math.max(8, innerWidth - r.right - 4)) + 'px'; document.body.appendChild(tip);
      toGrid.classList.add('pgx-glow'); const off = () => { tip.remove(); toGrid.classList.remove('pgx-glow'); }; setTimeout(off, 4500); toGrid.addEventListener('click', off, { once: true }); }, 700);
  });
  // the feed is the default; the grid button opens the grid, and tapping a photo (or back) returns to the feed at it
  let gridCloser = null;
  function showGrid() {
    document.body.classList.add('pgm-grid'); mwrap.scrollTop = 0;
    if (!gridCloser) { gridCloser = () => { gridCloser = null; document.body.classList.remove('pgm-grid'); }; pgBackPush(gridCloser); }
  }
  function showFeed(i) {
    document.body.classList.remove('pgm-grid');
    if (i != null) { const it = feed.children[i]; if (it) feed.scrollTop = it.offsetTop; }
    if (gridCloser) { const c = gridCloser; gridCloser = null; pgBackDrop(c); }
  }
  toGrid.addEventListener('click', showGrid);
  function paintMoments() {
    const items = Array.from(feed.children).filter(x => x.classList.contains('pgm-item') || x.querySelector('img,video'));
    mbody.innerHTML = '';
    if (!items.length) { mbody.innerHTML = '<div class="pgm-empty">The Root Moment is being prepared. Open the Gallery to see all photos.</div>'; return; }
    mbody.appendChild(grid(items.map((x, i) => {
      // the feed unloads far-away photos to save iPhone memory, so the grid asks for each photo by its id
      const img = x.querySelector('img.pgm-img') || x.querySelector('img'), vid = x.querySelector('video'), pid = x.dataset.pid;
      const raw = (img && img.getAttribute('src')) || (vid && vid.getAttribute('poster')) || '';
      return { src: w => (pid && !vid ? pgImg(pid, w) : raw.replace(/=w\d+/, '=w' + w)), fallback: pid ? w => pgImgFallback(pid, w) : null, video: !!vid, alt: 'Moment ' + (i + 1) };
    }), i => showFeed(Array.from(feed.children).indexOf(items[i])), 'grid', 'm'));
  }
  grids.add(paintMoments);
  let t = null; new MutationObserver(() => { clearTimeout(t); t = setTimeout(paintMoments, 60); }).observe(feed, { childList: true });
  // opening Moments always starts with the feed
  pgAfter('switchView', () => { if (document.body.classList.contains('pgm-grid') || gridCloser) showFeed(); });
  paintCols();
  pgAfter('pgRenderHub', () => { if (EV) paintEvent(); });   // a new page style from the Control Panel shows straight away
  window.PGGrids = { cols: sc => colsOf(sc), setCols, colsNow, eventStyle, STYLES, refresh: () => grids.forEach(fn => fn()) };
})();
