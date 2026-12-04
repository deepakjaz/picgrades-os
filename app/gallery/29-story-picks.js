// Story photos (step 56): the couple or the photographer chooses which photos the story Hubs show —
//   cover photos (up to 15), the bride's and the groom's portraits (the varmala moment), and 10–15 highlights for each event.
// Nothing is guessed: until something is chosen, the story leaves that part out (or uses the event's own photos for highlights).
// How they choose: open any photo → "Story" (only the couple and the photographer see it) → tick Cover / Bride / Groom / Highlight.
// Control Panel › Story shows everything chosen, to reorder or remove.
// Saved for the whole wedding (couple link or login); in a demo wedding it stays on this phone.
// Part of the wedding gallery (app/gallery.html). Files load in number order.
(function pgStoryPicks() {
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const MAX = 15, RMMAX = 10;   // RMMAX (step 145): moments chosen for Moments
  const HLMAX = () => (typeof GALLERY !== 'undefined' && GALLERY && GALLERY.demo ? 40 : MAX);   // step 72: a demo wedding shows up to 40 per event
  const STAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>';
  const role = () => (window.PGControl ? PGControl.role() : 'guest');
  const canPick = () => ['couple', 'photographer', 'picgrades', 'demo'].indexOf(role()) > -1;
  const picks = () => { const s = (typeof GALLERY !== 'undefined' && GALLERY && GALLERY.story) || {}; return { cover: (s.cover || []).slice(), bride: s.bride || '', groom: s.groom || '', hl: Object.assign({}, s.hl || {}), wh: (s.wh || []).slice(), welcome: s.welcome || '', rm: (s.rm || []).slice() }; };
  const eventOf = id => { const ev = ((typeof GALLERY !== 'undefined' && GALLERY && GALLERY.events) || []).find(e => e.photos.some(p => p.id === id)); return ev ? ev.name : ''; };
  const token = () => pgToken();   // only on a staff link (step 61)

  // ---- saving (step 59) ----
  // A tap shows at once and the pane stays usable: the choice is saved in the background, with a thin progress bar
  // at the top of the screen. Taps made while a save runs are sent together as soon as it finishes (the latest choice wins).
  // If the server says no, the last saved choice comes back and the reason is shown.
  let saved = null, inflight = null, waiting = null, settle = [];
  const bar = () => { let b = document.getElementById('pgSaveBar'); if (!b) { b = h('div', 'pg-savebar', '<i></i><span>Saving…</span>'); b.id = 'pgSaveBar'; b.setAttribute('role', 'status'); document.body.appendChild(b); } return b; };
  const showBar = on => { const b = bar(); b.classList.toggle('on', on); };
  let redraw = 0;
  let lastRm = null;
  const refreshHub = () => { clearTimeout(redraw); redraw = setTimeout(() => { if (window.PGLayout) PGLayout.refresh();
    const rm = JSON.stringify(((GALLERY && GALLERY.story) || {}).rm || []); if (rm !== lastRm) { lastRm = rm; if (window.pgMomentsRefresh) pgMomentsRefresh(); } }, 400); };   // step 145: Moments shows the new choice   // a story Hub shows the new choice
  function send() {
    const next = waiting, done = settle; waiting = null; settle = [];
    const r = role();
    showBar(true);
    inflight = (r === 'demo'
      ? (() => { const d = pgDemoLocal(); d.story = next; try { localStorage.setItem(pgDemoKey(), JSON.stringify(d)); } catch (e) {} return Promise.resolve({ story: next }); })()
      : pgApi('storyPicks', Object.assign(r === 'couple' ? {} : { token: token() }, { picks: next })))
      .then(res => {
        saved = res.story || next;
        if (res.couplePhotos) { GALLERY.couplePhotos = res.couplePhotos; refreshHub(); }   // step 146: new varmala portrait → the couple's photos found again
        if (!waiting) { GALLERY.story = saved; if (window.pgKeepCopy) pgKeepCopy({ story: saved }); }
        done.forEach(d => d.ok(saved));
      }, err => {
        waiting = null; const back = saved || {}; GALLERY.story = back; refreshHub();
        document.dispatchEvent(new CustomEvent('pg:story-reverted'));
        showToast((err && err.message) || 'Could not save. Check the internet and try again.');
        done.concat(settle).forEach(d => d.no(err)); settle = [];
      })
      .then(() => { inflight = null; if (waiting) send(); else showBar(false); });
  }
  function save(next) {
    if (!inflight && !waiting) saved = JSON.parse(JSON.stringify(GALLERY.story || {}));   // the last saved choice, to come back to if the server says no
    GALLERY.story = next; refreshHub();
    waiting = next;
    const p = new Promise((ok, no) => settle.push({ ok, no }));
    if (!inflight) send();
    return p;
  }
  const saving = () => !!(inflight || waiting);

  // ---- the "Story" sheet for one photo ----
  function sheet(photo) {
    if (!photo || !photo.id || !canPick()) return;
    const id = photo.id, ev = eventOf(id);
    const back = h('div', 'overlay-backdrop show'), box = h('div', 'reg-overlay show pgsp-sheet');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Use this photo in the story');
    const close = () => { box.remove(); back.remove(); };
    back.addEventListener('click', close);
    function paint() {
      const P = picks(), hl = (P.hl[ev] || []);
      const row = (k, title, sub, on, full) => '<button type="button" class="pgsp-row' + (on ? ' on' : '') + '" data-k="' + k + '"' + (full && !on ? ' data-full="1"' : '') + '><i>' + (on ? '✓' : '') + '</i><span><b>' + title + '</b><small>' + sub + '</small></span></button>';
      box.innerHTML = '<div class="reg-overlay-handle"></div><div class="pgsp-head"><img alt="" src="' + pgImg(id, 240) + '"><div><h3 class="fm-title">Use in the story</h3><p>Choose where this photo appears in the story Hub. Only you see this.</p></div></div>' +
        row('wh', 'Wedding Highlight', P.wh.length + ' of ' + MAX + ' chosen · the public photos every guest can see', P.wh.indexOf(id) > -1, P.wh.length >= MAX) +
        row('rm', 'Moment', P.rm.length + ' of ' + RMMAX + ' chosen · shown in Moments, like posts', P.rm.indexOf(id) > -1, P.rm.length >= RMMAX) +   // step 145
        row('welcome', 'Welcome photo', P.welcome === id ? 'This photo · guests see it first' : P.welcome ? 'Another photo is chosen · tap to use this one' : 'Not chosen yet · a full-length photo of you two, the first thing guests see', P.welcome === id) +
        row('cover', 'Cover photo', P.cover.length + ' of ' + MAX + ' chosen · opens the story', P.cover.indexOf(id) > -1, P.cover.length >= MAX) +
        row('bride', 'Bride’s portrait', P.bride === id ? 'This photo' : P.bride ? 'Another photo is chosen · tap to use this one' : 'Not chosen yet · for the varmala moment', P.bride === id) +
        row('groom', 'Groom’s portrait', P.groom === id ? 'This photo' : P.groom ? 'Another photo is chosen · tap to use this one' : 'Not chosen yet · for the varmala moment', P.groom === id) +
        (ev ? row('hl', 'Highlight of ' + pgEsc(ev), hl.length + ' of ' + HLMAX() + ' chosen · shown when guests enter ' + pgEsc(ev), hl.indexOf(id) > -1, hl.length >= HLMAX()) : '') +
        '<button type="button" class="mk-btn-peach ios-wide pgsp-done">Done</button>';
      box.querySelector('.pgsp-done').addEventListener('click', close);
      box.querySelectorAll('.pgsp-row').forEach(b => b.addEventListener('click', () => {
        if (b.dataset.full) { showToast('Up to ' + (b.dataset.k === 'hl' ? HLMAX() : b.dataset.k === 'rm' ? RMMAX : MAX) + ' — remove one in Control Panel › Story first'); return; }
        const P2 = picks(), k = b.dataset.k, tog = (list) => { const i = list.indexOf(id); if (i > -1) list.splice(i, 1); else list.push(id); return list; };
        if (k === 'cover') tog(P2.cover);
        if (k === 'wh') tog(P2.wh);
        if (k === 'rm') tog(P2.rm);
        if (k === 'welcome') P2.welcome = P2.welcome === id ? '' : id;
        if (k === 'bride') { P2.bride = P2.bride === id ? '' : id; if (P2.bride && P2.groom === id) P2.groom = ''; }
        if (k === 'groom') { P2.groom = P2.groom === id ? '' : id; if (P2.groom && P2.bride === id) P2.bride = ''; }
        if (k === 'hl') { P2.hl[ev] = tog((P2.hl[ev] || []).slice()); if (!P2.hl[ev].length) delete P2.hl[ev]; }
        save(P2).then(() => { if (box.isConnected) paint(); }).catch(() => { if (box.isConnected) paint(); });
        paint();
      }));
    }
    paint();
    document.body.append(back, box);
  }

  // ---- the button in the photo views (couple and photographer only) ----
  function curMain() { try { return (typeof MOMENTS !== 'undefined' && activeIdx > -1) ? MOMENTS[activeIdx] : null; } catch (e) { return null; } }
  function mainButton() {
    const wrap = document.querySelector('.mk-actions-wrap'); if (!wrap) return;
    let b = document.getElementById('mkStoryBtn');
    if (!b) {
      b = h('button', 'mk-social-pill pgsp-btn', STAR + '<span>Story</span>'); b.type = 'button'; b.id = 'mkStoryBtn'; b.setAttribute('aria-label', 'Use this photo in the story');
      b.addEventListener('click', () => sheet(curMain()));
      const share = document.getElementById('mkShareBtn'); if (share) share.after(b); else wrap.appendChild(b);
    }
    // the photo view's icon bar (the usual way photos open): the same button as an icon
    const bar = document.getElementById('pgvBar');
    if (bar && !document.getElementById('pgvStory')) {
      const ic = h('button', 'pgv-ic pgsp-btn', STAR); ic.type = 'button'; ic.id = 'pgvStory'; ic.setAttribute('aria-label', 'Use this photo in the story'); ic.title = 'Use in the story';
      ic.addEventListener('click', () => sheet(curMain()));
      const sh = document.getElementById('pgvShare'); if (sh) sh.after(ic); else bar.appendChild(ic);
    }
  }   // shown only to the couple / photographer / PicGrades / demo by CSS (body.pg-role-…), so it follows the role at once
  document.addEventListener('pg:classic-photo', e => {
    const d = e.detail || {}; if (!d.photo) return;
    const acts = document.querySelector('.pgcv .pgcv-acts'); if (!acts || acts.querySelector('.pgsp-btn')) return;
    const b = h('button', 'pgcv-btn pgsp-btn', STAR); b.type = 'button'; b.setAttribute('aria-label', 'Use this photo in the story');
    b.addEventListener('click', () => sheet(window.pgViewerClassic && pgViewerClassic.photo()));
    acts.insertBefore(b, acts.querySelector('.pgcv-dl'));
  });

  // ---- Control Panel › Story: everything chosen, to reorder or remove ----
  function pane() {
    const p = h('div', 'pgcp-pane pgsp-pane');
    function thumbs(list, key) {
      if (!list.length) return '<p class="pgsp-empty">Nothing chosen yet.</p>';
      return '<div class="pgsp-thumbs">' + list.map((id, i) => '<span class="pgsp-th" data-key="' + key + '" data-i="' + i + '"><img alt="" loading="lazy" src="' + pgImg(id, 200) + '">' +
        '<button type="button" data-do="left" aria-label="Move earlier"' + (i ? '' : ' disabled') + '>‹</button><button type="button" data-do="del" aria-label="Remove">×</button>' +
        '<button type="button" data-do="right" aria-label="Move later"' + (i < list.length - 1 ? '' : ' disabled') + '>›</button></span>').join('') + '</div>';
    }
    function slot(k, label) {
      const id = picks()[k];
      return '<div class="pgsp-slot" data-key="' + k + '">' + (id ? '<img alt="" src="' + pgImg(id, 300) + '"><button type="button" data-do="del" aria-label="Remove ' + label + '">×</button>' : '<span class="pgsp-ph"><i></i>Choose in a photo</span>') + '<b>' + label + '</b></div>';
    }
    function paint() {
      const P = picks(), evs = (GALLERY.events || []).filter(e => e.photos && e.photos.length);
      p.innerHTML = '<h4>Story photos</h4><p class="pgcp-note">The story Hub layouts show only what you choose here. To add a photo, open it and tap <b>★ Story</b>. Until you choose, that part of the story is left out.</p>' +
        '<h4>Wedding Highlights <small>' + P.wh.length + ' / ' + MAX + '</small></h4><p class="pgcp-note">10–15 photos of the whole wedding. These are public: every guest can see them, also before Find me. To pick many at once, press and hold a photo in an event.</p>' + thumbs(P.wh, 'wh') +
        '<h4 id="pgspMoments">Moments <small>' + P.rm.length + ' / ' + RMMAX + '</small></h4><p class="pgcp-note">About 10 photos that open Moments, the wedding’s feed, like posts. Everyone sees them. Until you choose, Moments shows a fresh mix from every event (or your 00_Root_Moment folder). To pick many at once, press and hold a photo in an event, then “Add to Moments”.</p>' + thumbs(P.rm, 'rm') +   // step 145
        '<h4>Couple portraits</h4><p class="pgcp-note">For the varmala moment, when the two come together.</p><div class="pgsp-slots">' + slot('bride', 'Bride') + slot('groom', 'Groom') + '</div>' +
        '<h4>Welcome photo</h4><p class="pgcp-note">A full-length photo of you two. Guests see it first, when they open the guest link.</p><div class="pgsp-slots">' + slot('welcome', 'Welcome') + '</div>' +
        '<h4>Cover photos <small>' + P.cover.length + ' / ' + MAX + '</small></h4><p class="pgcp-note">The first thing guests see. “Next moment” moves through them.</p>' + thumbs(P.cover, 'cover') +
        '<p class="pgcp-note" style="margin-top:14px"><b>Event highlights</b> · ' + (HLMAX() > MAX ? 'up to ' + HLMAX() : '10–15') + ' for each event. Guests see them after Find me finds them.</p>' + evs.map(e => { const l = P.hl[e.name] || []; return '<h4>' + pgEsc(e.name) + ' highlights <small>' + l.length + ' / ' + HLMAX() + '</small></h4>' + (l.length ? thumbs(l, 'hl:' + e.name) : '<p class="pgsp-empty">Not chosen · the story uses photos from across ' + pgEsc(e.name) + '.</p>'); }).join('');
    }
    p.addEventListener('click', e => {
      const b = e.target.closest('button[data-do]'); if (!b) return;
      const P = picks(), holder = b.closest('[data-key]'), key = holder.dataset.key, i = +holder.dataset.i;
      if (key === 'bride' || key === 'groom' || key === 'welcome') P[key] = '';
      else {
        const list = key === 'cover' ? P.cover : key === 'wh' ? P.wh : key === 'rm' ? P.rm : (P.hl[key.slice(3)] || []).slice();
        if (b.dataset.do === 'del') list.splice(i, 1);
        else { const j = b.dataset.do === 'left' ? i - 1 : i + 1; [list[i], list[j]] = [list[j], list[i]]; }
        if (key !== 'cover' && key !== 'wh' && key !== 'rm') { if (list.length) P.hl[key.slice(3)] = list; else delete P.hl[key.slice(3)]; }
      }
      save(P).catch(() => { if (p.isConnected) paint(); });
      paint();
    });
    paint();
    return p;
  }

  mainButton(); pgAfter('pgRenderHub', mainButton);
  window.PGStoryPicks = { sheet, pane, picks, save, canPick, saving };
})();
