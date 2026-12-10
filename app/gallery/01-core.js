// Core: loads the wedding, collections, filmstrip, viewer basics, Root Moment, hearts, notes, navigation, start-up.
// Part of the wedding gallery (app/gallery.html). Files load in number order; features hook into the core with pgAfter / pgBefore.
// ===== PicGrades OS live data (replaces the demo array) =====
// ---------- feature hooks ----------
// Features add to the core screens with pgAfter('renderMoments', fn) / pgBefore(...) instead of wrapping the
// functions again and again. Hooks run in the order the feature files load (see the list of files in gallery.html).
const PG_HOOKS = { before: {}, after: {} };
function pgBefore(name, fn) { (PG_HOOKS.before[name] = PG_HOOKS.before[name] || []).push(fn); }
function pgAfter(name, fn) { (PG_HOOKS.after[name] = PG_HOOKS.after[name] || []).push(fn); }
function pgHookable(name) {
  const core = window[name];
  window[name] = function () {
    const args = arguments;
    (PG_HOOKS.before[name] || []).forEach(f => f.apply(null, args));
    const r = core.apply(this, args);
    (PG_HOOKS.after[name] || []).forEach(f => f.apply(null, args));
    return r;
  };
}
// ---------- step 113: a steady screen height, and calm motion on slow phones ----------
// iPhone Safari changes the screen height while you scroll (the address bar hides and shows). Templates that sized
// themselves from that height kept re-measuring mid-scroll, so photos jumped and shook. pgVH() keeps the height it
// first saw for this width; only a real change (turning the phone, the keyboard) counts.
window.pgVH = (function () {
  let w = 0, hh = 0;
  return function () {
    const iw = window.innerWidth || 390, ih = window.innerHeight || 800;
    if (!hh || Math.abs(iw - w) > 40 || Math.abs(ih - hh) > 220) { w = iw; hh = ih; document.documentElement.style.setProperty('--pg-vh', (hh / 100) + 'px'); }
    return hh;
  };
})();
pgVH();
window.pgScreenKey = () => (window.innerWidth || 0) + 'x' + pgVH();   // changes only on a real resize (not the address bar)
// a phone that cannot keep up while scrolling (under ~25 frames a second for a while) gets calm motion: the scroll
// effects stop moving things, so nothing shakes. Templates read window.pgCalm; the 'pg-calm' class is on <html>.
(function () {
  let last = 0, slow = 0, frames = 0, on = false, raf = 0;
  const step = t => { raf = 0; if (last) { frames++; if (t - last > 40) slow++; } last = t; if (frames >= 45) { if (slow / frames > 0.5) { window.pgCalm = true; document.documentElement.classList.add('pg-calm'); document.dispatchEvent(new Event('pg:calm')); } frames = slow = 0; } if (on) raf = requestAnimationFrame(step); };
  let stopT = 0;
  document.addEventListener('scroll', () => { if (window.pgCalm) return; if (!on) { on = true; last = 0; raf = requestAnimationFrame(step); } clearTimeout(stopT); stopT = setTimeout(() => { on = false; }, 160); }, { passive: true, capture: true });
})();
const API = (window.PG_CONFIG || {}).apiUrl;
// a photographer's page (/p/<name>) uses the same app; its id is 'p-<name>' so nothing mixes with a wedding
const PG_STUDIO_SLUG = (new URLSearchParams(location.search).get('p') || (location.pathname.match(/\/p\/([a-z0-9-]+)/) || [])[1] || '').trim().toLowerCase();
const GALLERY_ID = PG_STUDIO_SLUG ? 'p-' + PG_STUDIO_SLUG : (new URLSearchParams(location.search).get('g') || (location.pathname.match(/\/(?:g|c|ph|pg)\/([a-z0-9]+)/) || [])[1] || '').trim();
// Step 61: the link decides who you are, not what this phone remembers.
//   /g/<id> guest · /c/<id>/<key> couple · /ph/<id> photographer · /pg/<id> PicGrades
// (an old couple link /g/<id>?couple=<key> becomes /c/<id>/<key>, so links already shared keep working)
const PG_AS = (function pgLinkRole() {
  const m = location.pathname.match(/^\/(g|c|ph|pg)\/([a-z0-9]+)(?:\/([A-Za-z0-9_-]+))?/), q = new URLSearchParams(location.search);
  const kind = m ? m[1] : (q.get('as') || 'g');
  const store = k => { try { if (k) localStorage.setItem('pg_couple_' + GALLERY_ID, JSON.stringify(k)); } catch (e) {} };
  if (kind === 'c' || kind === 'couple') { store(m && m[3]); return 'couple'; }
  if (kind === 'ph' || kind === 'photographer') return 'photographer';
  if (kind === 'pg' || kind === 'picgrades') return 'picgrades';
  const old = q.get('couple');
  if (old && GALLERY_ID && !PG_STUDIO_SLUG) {
    store(old); q.delete('couple');
    try { history.replaceState(null, '', '/c/' + GALLERY_ID + '/' + encodeURIComponent(old) + (q.toString() ? '?' + q : '') + location.hash); } catch (e) {}
    return 'couple';
  }
  return 'guest';
})();
const PG_STAFF_LINK = PG_AS === 'photographer' || PG_AS === 'picgrades';
// the staff login is used only on a staff link; on a guest or couple link this phone is a guest / the couple
// the copy kept on this phone is per kind of link: a couple's or staff copy never opens on the guest link
function pgCopyKey() { return 'pg_gal_' + (PG_AS === 'guest' ? '' : PG_AS + '_') + GALLERY_ID; }
function pgToken() { if (!PG_STAFF_LINK) return ''; try { return localStorage.getItem('pg_token') || ''; } catch (e) { return ''; } }
function pgSavedToken() { try { return localStorage.getItem('pg_token') || ''; } catch (e) { return ''; } }
function pgLinkFor(as) {
  const ck = (() => { try { return JSON.parse(localStorage.getItem('pg_couple_' + GALLERY_ID) || 'null'); } catch (e) { return null; } })();
  return location.origin + (as === 'couple' ? '/c/' + GALLERY_ID + (ck ? '/' + ck : '') : as === 'photographer' ? '/ph/' + GALLERY_ID : as === 'picgrades' ? '/pg/' + GALLERY_ID : '/g/' + GALLERY_ID);
}
let GALLERY = null;            // manifest from the backend
let ROOT_SET = [];             // Root Moment list
let CURRENT_SET = 'root';      // 'root' or an event name
let MOMENTS = [];              // list shown in the viewer (Root Moment or one event)
function pgDevice() {
  try { let d = localStorage.getItem('pg_device'); if (!d) { d = 'd' + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('pg_device', d); } return d; }
  catch (e) { if (!window.__pgDev) window.__pgDev = 'd' + Math.random().toString(36).slice(2) + Date.now().toString(36); return window.__pgDev; }
}
// step 62b: a Draft wedding opens only for the couple, the photographer and PicGrades, so every call from their link
// says who they are (the first load runs before 08-guests adds anything, so it is done here)
function pgAuthBody() {
  const o = {};
  if (PG_AS === 'couple') { try { const k = JSON.parse(localStorage.getItem('pg_couple_' + GALLERY_ID) || 'null'); if (k) o.coupleKey = k; } catch (e) {} }
  const t = pgToken(); if (t) o.token = t;
  // step 63b: a guest who gave their name sends it on the first load, so photos Find me found come with the gallery
  if (!o.coupleKey && !o.token) { try { const gu = JSON.parse(localStorage.getItem('pg_guest_' + GALLERY_ID) || 'null'); if (gu && gu.guestId) { o.guestId = gu.guestId; o.guestKey = gu.guestKey; } } catch (e) {} }
  return o;
}
function pgApi(action, body, waitMs) {   // step 156: waitMs — a longer wait (reading a big Drive folder)
  // step 60b: never wait forever (a blocked or lost answer left "Saving…" on screen): stop after 45 seconds and say so
  const stop = window.AbortController ? new AbortController() : null, timer = stop && setTimeout(() => stop.abort(), waitMs || 45000);
  return fetch(API, { method: 'POST', signal: stop ? stop.signal : undefined, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action: action, g: GALLERY_ID, device: pgDevice() }, PG_STUDIO_SLUG ? { slug: PG_STUDIO_SLUG } : {}, pgAuthBody(), body || {})) })
    .then(r => r.json(), e => { throw new Error(e && e.name === 'AbortError' ? 'The server did not answer. Please check your internet and try again.' : 'Your browser could not reach the PicGrades server. If your internet works, an ad blocker or another browser extension may be blocking it: allow this site, or open the link in another browser.'); })
    .then(res => { if (!res.ok) { const err = new Error(res.error || 'Something went wrong.'); err.draft = !!res.draft; err.res = res; throw err; } return res; })
    .finally(() => { if (timer) clearTimeout(timer); });
}
function pgWebId(id) { return GALLERY && GALLERY.webMap && GALLERY.webMap[id] ? GALLERY.webMap[id] : id; }
function pgImg(id, w) { if (/^demo:/.test(id)) return pgDemoImg(id, w); return 'https://lh3.googleusercontent.com/d/' + pgWebId(id) + '=w' + w; }
// step 102: PicGrades' own demo wedding photos (app/demo-wedding) — used only by template previews, never a client's photos
function pgDemoImg(id, w) { return '/app/demo-wedding/' + String(id).slice(5).replace(/[^a-z0-9-]/g, '') + (w <= 520 ? '-s' : '-l') + '.webp'; }
// Phones get photos sized for their screen (an iPhone shows ~1200 px across; 2048 px photos use 3× the memory and make Safari reload the page).
// Downloads still use the full 2048 px photo.
const PG_PHONE = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)) || Math.min(screen.width, screen.height) < 820;
const PG_FULL_W = PG_PHONE ? 1280 : 2048, PG_THUMB_W = 200;
function pgImgFallback(id, w) { if (/^demo:/.test(id)) return pgDemoImg(id, w); return 'https://drive.google.com/thumbnail?id=' + id + '&sz=w' + w; }
function pgEsc(t) { const d = document.createElement('div'); d.textContent = String(t == null ? '' : t); return d.innerHTML; }
function pgDate(iso) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + '.' + m[2] + '.' + m[1].slice(2) : ''; }
function pgMoment(photo, ceremony, n, total) {
  return {
    id: photo.id, n: n, title: (ceremony === 'Root Moment' ? GALLERY.title : ceremony),   // step 49: no "3/40" story: '',
    date: pgDate(GALLERY.eventDate), couple: String(GALLERY.title || '').toUpperCase(), ceremony: ceremony.toUpperCase(),
    camera: '', lens: GALLERY.studio ? ((GALLERY.credit === false ? '' : 'EDITED BY PICGRADES · ') + String(GALLERY.studio).toUpperCase()) : '',
    photoUrl: pgImg(photo.id, PG_FULL_W), thumbUrl: pgImg(photo.id, PG_THUMB_W),
    likes: (GALLERY.likes || {})[photo.id] || 0, liked: !!(GALLERY.mine || {})[photo.id], noteCount: (GALLERY.notes || {})[photo.id] || 0, comments: []
  };
}
function buildRootSet() {
  let list = GALLERY.root || [];
  if (!list.length) list = (GALLERY.events || []).map(e => e.photos[0]).filter(Boolean).slice(0, 12);
  return list.map((p, i) => pgMoment(p, 'Root Moment', i + 1, list.length));
}
window.pgMomentsRefresh = () => { ROOT_SET = buildRootSet(); renderMoments(); };   // step 145
function useSet(name) {
  CURRENT_SET = name;
  const ev = (GALLERY.personal || []).concat(GALLERY.events).find(e => e.name === name) || GALLERY.events[0];
  MOMENTS = ev ? ev.photos.map((p, i) => pgMoment(p, ev.name, i + 1, ev.photos.length)) : [];
  CURRENT_SET = ev ? ev.name : '';
  activeIdx = -1;
  initFilmstrip();
  const lbl = document.getElementById('pgSetLabel'); if (lbl) lbl.textContent = CURRENT_SET;
}

const rootStage = document.getElementById('mkRootStage');
const stripScroller = document.getElementById('mkFilmstripScroller');
const imgA = document.getElementById('mkImgA');
const imgB = document.getElementById('mkImgB');
const titleEl = document.getElementById('mkTitle');
const storyEl = document.getElementById('mkStory');
const metaDate = document.getElementById('mkMetaDate');
const metaCouple = document.getElementById('mkMetaCouple');
const metaCategory = document.getElementById('mkMetaCategory');
const metaCamera = document.getElementById('mkMetaCamera');
const metaLens = document.getElementById('mkMetaLens');
const counterText = document.getElementById('mkCounterText');
const nextMomentLabel = document.getElementById('mkNextMomentLabel');
const likeBtn = document.getElementById('mkLikeBtn');
const likeCountEl = document.getElementById('mkLikeCount');
const commentCountEl = document.getElementById('mkCommentCount');
const nav = document.getElementById('globalNav');

let activeIdx = -1;
let activeLayer = 'A';
let thumbEls = [];

// ============================================================================
// V11 DUAL-MODE SYNCHRONISATION ENGINE
// Mode A (Main Moment Reels Scroll):
//   - Scrolls naturally through the current moment's photo + story + metadata.
//   - When the user reaches the bottom boundary of the moment and continues
//     scrolling down (or reaches the top boundary and pulls up), advances
//     to the next/previous moment, resets scroll to top, and syncs filmstrip.
// Mode B (Side Filmstrip Direct Navigation):
//   - Tapping a thumbnail or scrolling the filmstrip jumps immediately to
//     that moment without requiring the user to scroll the current story first.
// ============================================================================
let isProgrammaticStripScroll = false;
let programmaticStripTimer = null;
let programmaticTargetTop = null;

function clearProgrammaticStripLock() {
  isProgrammaticStripScroll = false;
  programmaticTargetTop = null;
  if (programmaticStripTimer !== null) {
    clearTimeout(programmaticStripTimer);
    programmaticStripTimer = null;
  }
}

function scheduleProgrammaticStripRelease(delayMs) {
  if (programmaticStripTimer !== null) {
    clearTimeout(programmaticStripTimer);
  }
  programmaticStripTimer = setTimeout(() => {
    isProgrammaticStripScroll = false;
    programmaticTargetTop = null;
    programmaticStripTimer = null;
  }, delayMs);
}

function initFilmstrip() {
  stripScroller.innerHTML = '';
  MOMENTS.forEach((m, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mk-thumb-item';
    btn.setAttribute('role', 'option');
    btn.setAttribute('aria-label', `Photo ${idx + 1} of ${MOMENTS.length}`);
    const im = document.createElement('img');
    im.src = m.thumbUrl; im.alt = ''; im.loading = idx < 12 ? 'eager' : 'lazy'; im.decoding = 'async';
    im.dataset.full = m.thumbUrl; im.dataset.live = '1';
    im.onerror = function () { this.onerror = null; this.src = pgImgFallback(m.id, PG_THUMB_W); };
    btn.appendChild(im);
    btn.addEventListener('click', () => { selectMomentDirectly(idx, true); });
    stripScroller.appendChild(btn);
  });
  thumbEls = Array.from(stripScroller.querySelectorAll('.mk-thumb-item'));
}

// step 63b: a guest of a wedding set to "only after Find me" gets the Wedding Highlights and, per event, only what they may see.
// The Wedding Highlights become the first collection; an event with nothing to show yet keeps a public cover (its teaser).
function pgGatePrep() {
  if (!GALLERY || !GALLERY.gated) return;
  const hl = GALLERY.highlights || [];
  GALLERY.events = (GALLERY.events || []).filter(e => !e.isHighlights);
  GALLERY.events.forEach((e, i) => {
    if (!e.photos.length) { e.photos = (e.teaser && e.teaser.length ? e.teaser : hl.length ? [hl[i % hl.length]] : []).slice(); e.teaserOnly = true; }
  });
  if (hl.length) GALLERY.events.unshift({ name: 'Wedding Highlights', photos: hl.slice(), isHighlights: true });
}
function renderGalleries() {
  const wrap = document.getElementById('pgGalleryMasonry');
  wrap.innerHTML = '';
  wrap.className = 'pg-collections';
  (GALLERY.personal || []).concat(GALLERY.events || []).forEach((ev) => {
    const card = document.createElement('button');
    card.type = 'button'; card.className = 'pg-collection' + (ev.personal ? ' is-personal' : '');
    card.setAttribute('aria-label', 'Open ' + ev.name + ' collection');   // step 49: no photo counts in the app (the Control Panel has them)
    const cover = document.createElement('div'); cover.className = 'pg-cover';
    pgRotCover(cover, ev.photos);
    const h = document.createElement('h3'); h.textContent = ev.name;
    const sm = document.createElement('small'); sm.textContent = '';
    card.appendChild(cover); card.appendChild(h); card.appendChild(sm);
    card.addEventListener('click', () => (window.pgOpenEvent ? pgOpenEvent(ev.name) : openCollection(ev.name, 0)));
    wrap.appendChild(card);
  });
}
function openCollection(name, idx) {
  useSet(name);
  switchView('root');
  requestAnimationFrame(() => selectMomentDirectly(idx || 0, false));
}

// ===== Root Moment: TKG Moments reels =====
const ICON_HEART_OUTLINE = '<svg class="icon-outline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
const ICON_HEART_FILLED = '<svg class="icon-fill" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
const ICON_NOTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>';
const ICON_SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4 20-7z"/></svg>';
// Double-tap a photo: heart on if it was off, heart off if it was on (the heart button does the same).
// Shows a red heart when liking, a white outline heart when taking the like back.
function pgDoubleTapLike(m, pop) {
  const had = !!(GALLERY.mine || {})[m.id];
  pgToggleLike(m);
  if (pop) { if (had) pop.classList.add('off'); pop.innerHTML = had ? ICON_POP_OFF : ICON_POP; }
}
const ICON_POP_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
const ICON_POP = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
function renderMoments() {
  const feed = document.getElementById('pgmFeed');
  feed.innerHTML = '';
  document.getElementById('pgmTitle').textContent = GALLERY.title || '';
  if (!ROOT_SET.length) { feed.innerHTML = '<div class="pgm-empty">The Root Moment is being prepared. Open the Gallery to see all photos.</div>'; return; }
  ROOT_SET.forEach((m, i) => {
    const item = document.createElement('div');
    item.className = 'pgm-item'; item.dataset.pid = m.id;
    const blur = document.createElement('div'); blur.className = 'pgm-blur'; blur.style.backgroundImage = 'url("' + pgImg(m.id, 60) + '")';
    const img = document.createElement('img'); img.className = 'pgm-img'; img.alt = (GALLERY.title || '') + ' · Root Moment ' + (i + 1);
    img.src = pgImg(m.id, 1600); img.loading = i < 2 ? 'eager' : 'lazy'; img.decoding = 'async';
    img.onerror = function () { this.onerror = null; this.src = pgImgFallback(m.id, 1600); blur.style.backgroundImage = 'url("' + pgImgFallback(m.id, 60) + '")'; };
    const scrim = document.createElement('div'); scrim.className = 'pgm-scrim';
    scrim.innerHTML = '<div class="pgm-name">' + pgEsc(GALLERY.title || '') + '</div><div class="pgm-meta">ROOT MOMENT' + (m.date ? ' · ' + pgEsc(m.date) : '') + (GALLERY.studio ? ' · ' + pgEsc(String(GALLERY.studio).toUpperCase()) : '') + '</div>';
    const acts = document.createElement('div'); acts.className = 'pgm-actions';
    const like = document.createElement('button'); like.type = 'button'; like.className = 'pgm-btn pgm-like'; like.setAttribute('aria-label', 'Like');
    like.innerHTML = ICON_HEART_OUTLINE + ICON_HEART_FILLED + '<span class="pgm-like-count"></span>';
    const note = document.createElement('button'); note.type = 'button'; note.className = 'pgm-btn'; note.setAttribute('aria-label', 'Moment Notes');
    note.innerHTML = ICON_NOTE + '<span class="pgm-note-count"></span>';
    const share = document.createElement('button'); share.type = 'button'; share.className = 'pgm-btn'; share.setAttribute('aria-label', 'Share');
    share.innerHTML = ICON_SEND;
    like.addEventListener('click', e => { e.stopPropagation(); pgToggleLike(m); });
    note.addEventListener('click', e => { e.stopPropagation(); openNotes(m, 'Root Moment'); });
    share.addEventListener('click', e => { e.stopPropagation(); pgShare(); });
    acts.appendChild(like); acts.appendChild(note); acts.appendChild(share);
    // double-tap to like (same as TKG Moments)
    let lastTap = 0;
    item.addEventListener('click', () => {
      const now = Date.now();
      if (now - lastTap < 400) {
        const pop = document.createElement('div'); pop.className = 'pgm-pop'; pgDoubleTapLike(m, pop); item.appendChild(pop);
        setTimeout(() => pop.remove(), 850);
        lastTap = 0;
      } else lastTap = now;
    });
    item.appendChild(blur); item.appendChild(img); item.appendChild(scrim); item.appendChild(acts);
    feed.appendChild(item);
    syncCounts(m.id);
  });
}

// ===== shared like / notes / share =====
function syncCounts(id) {
  const likes = (GALLERY.likes || {})[id] || 0, liked = !!(GALLERY.mine || {})[id], notes = (GALLERY.notes || {})[id] || 0;
  document.querySelectorAll('.pgm-item[data-pid="' + id + '"]').forEach(el => {
    const b = el.querySelector('.pgm-like'); b.classList.toggle('liked', liked);
    el.querySelector('.pgm-like-count').textContent = likes || '';
    el.querySelector('.pgm-note-count').textContent = notes || '';
  });
  const cur = MOMENTS[activeIdx];
  if (cur && cur.id === id) {
    likeCountEl.textContent = likes; likeBtn.classList.toggle('is-liked', liked); commentCountEl.textContent = notes;
  }
}
const likeBusy = {};
// each phone remembers its own hearts for this wedding
// Demo wedding (step 39): what this phone tried in the Control Panel (theme, layout, page styles, functions) is kept here only
function pgDemoKey() { return 'pg_demo_' + GALLERY_ID; }
// Step 72: on a demo wedding each visit gets the next theme / layout from a shuffled list kept on this phone, so the same
// phone sees them all before any repeats. Within one visit it stays the same. A choice made in the Control Panel wins.
function pgDemoPick(kind, ids) {
  ids = (ids || []).filter(Boolean); if (!ids.length) return '';
  const now = 'pg_demo_now_' + kind + '_' + GALLERY_ID, ck = 'pg_demo_cycle_' + kind + '_' + GALLERY_ID;
  try {
    const cur = sessionStorage.getItem(now); if (cur && ids.indexOf(cur) > -1) return cur;
    let left = JSON.parse(localStorage.getItem(ck) || '[]').filter(x => ids.indexOf(x) > -1);
    if (!left.length) { left = pgShuffle(ids.slice()); const last = localStorage.getItem(ck + '_last'); if (left.length > 1 && left[0] === last) left.push(left.shift()); }
    const pick = left.shift();
    localStorage.setItem(ck, JSON.stringify(left)); localStorage.setItem(ck + '_last', pick); sessionStorage.setItem(now, pick);
    return pick;
  } catch (e) { return ids[Math.floor(Math.random() * ids.length)]; }
}
function pgDemoRotates(kind) { return typeof GALLERY !== 'undefined' && !!GALLERY && !!GALLERY.demo && !GALLERY.isStudio && !(kind in pgDemoLocal()); }
function pgDemoLocal() { try { return JSON.parse(localStorage.getItem(pgDemoKey()) || '{}') || {}; } catch (e) { return {}; } }
function pgDemoMerge(g) {
  if (!g || !g.demo) return g;
  const d = pgDemoLocal();
  if ('theme' in d) g.theme = d.theme; if ('layout' in d) g.layout = d.layout;
  if (d.pages) g.pages = Object.assign({}, g.pages || {}, d.pages);
  if (d.custom && d.custom.blocks) g.custom = d.custom;
  if (d.story) g.story = d.story;   // story photos chosen on this phone (step 56)
  if (d.versions) g.versions = Object.assign({}, g.versions || {}, d.versions);
  if ('films' in d) g.films = d.films;   // step 111: films tried on this phone (demo)
  if ('logo' in d) g.logoRaw = d.logo;   // step 99d: a logo tried on this phone
  if (g.logoRaw != null) g.logoUrl = (g.pages || {}).logo === 'image' ? g.logoRaw : '';
  if (d.canvas) g.canvas = d.canvas;   // step 77: a free-canvas layout made on this phone   // step 76: each layout's version made on this phone
  if (d.features) { const f = Object.assign({}, g.features || {}); Object.keys(d.features).forEach(k => { if (f[k] !== 'locked') f[k] = d.features[k]; }); g.features = f; }
  return g;
}
// Step 59: after a Control Panel save, the copy kept on this phone is updated too, so a restart shows the change
function pgKeepCopy(patch) {
  try { const CK = pgCopyKey(), k = JSON.parse(localStorage.getItem(CK) || 'null'); if (!k || !k.gallery) return; Object.assign(k.gallery, patch); localStorage.setItem(CK, JSON.stringify(k)); } catch (e) {}
}
function pgSaveMine() { try { localStorage.setItem('pg_mine_' + GALLERY_ID, JSON.stringify(Object.keys(GALLERY.mine || {}))); } catch (e) {} }
function pgLoadMine() { const out = {}; try { (JSON.parse(localStorage.getItem('pg_mine_' + GALLERY_ID) || '[]') || []).forEach(id => { out[id] = true; }); } catch (e) {} return out; }
function pgToggleLike(m) {
  if (likeBusy[m.id]) return;
  likeBusy[m.id] = true;
  const was = !!GALLERY.mine[m.id];
  if (was) delete GALLERY.mine[m.id]; else GALLERY.mine[m.id] = true;
  GALLERY.likes[m.id] = Math.max(0, (GALLERY.likes[m.id] || 0) + (was ? -1 : 1));
  syncCounts(m.id);
  pgApi('likePhoto', { photoId: m.id, liked: !was }).then(res => {
    GALLERY.likes[m.id] = res.likes; if (res.liked) GALLERY.mine[m.id] = true; else delete GALLERY.mine[m.id];
    pgSaveMine();
  }).catch(err => {
    if (was) GALLERY.mine[m.id] = true; else delete GALLERY.mine[m.id];
    GALLERY.likes[m.id] = Math.max(0, (GALLERY.likes[m.id] || 0) + (was ? 1 : -1));
    showToast(err.message);
  }).finally(() => { likeBusy[m.id] = false; syncCounts(m.id); });
}
function pgShare() {
  const url = (GALLERY && GALLERY.address) || location.origin + '/g/' + encodeURIComponent(GALLERY_ID);   // step 67: the wedding's own address when it has one
  const title = (GALLERY && GALLERY.title) ? GALLERY.title + ' · PicGrades' : 'PicGrades Gallery';
  if (navigator.share) { navigator.share({ title: title, url: url }).catch(() => {}); return; }
  if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => showToast('Gallery link copied'), () => showToast(url));
  else showToast(url);
}

function pgStripAcross() { return document.body.classList.contains('pgv-swipe'); }
const pgStripPos = () => (pgStripAcross() ? stripScroller.scrollLeft : stripScroller.scrollTop);
function centerThumbnail(idx, smooth = true) {
  const el = thumbEls[idx];
  if (!el) return null;
  // step 69: the filmstrip is on the right (photos move up/down) or along the bottom (photos move left/right)
  const across = pgStripAcross();
  const activeSlotOffset = across ? stripScroller.clientWidth * 0.5 : stripScroller.clientHeight * 0.48;
  const rawTarget = across ? el.offsetLeft - activeSlotOffset + (el.offsetWidth / 2) : el.offsetTop - activeSlotOffset + (el.offsetHeight / 2);
  const maxScroll = across ? Math.max(0, stripScroller.scrollWidth - stripScroller.clientWidth) : Math.max(0, stripScroller.scrollHeight - stripScroller.clientHeight);
  const clampedTarget = Math.max(0, Math.min(maxScroll, rawTarget));

  stripScroller.scrollTo(across ? { left: clampedTarget, behavior: smooth ? 'smooth' : 'auto' } : {
    top: clampedTarget,
    behavior: smooth ? 'smooth' : 'auto'
  });
  return clampedTarget;
}

function applyActiveMoment(idx) {
  if (idx < 0 || idx >= MOMENTS.length) return;
  const isSameIndex = (idx === activeIdx);
  activeIdx = idx;
  const m = MOMENTS[idx];

  thumbEls.forEach((el, i) => {
    const dist = Math.abs(i - idx);
    el.classList.toggle('is-active', i === idx);
    el.classList.toggle('is-near', dist === 1);
    el.setAttribute('aria-selected', i === idx ? 'true' : 'false');
  });

  // (the old big photo behind the viewer is hidden; the viewer feed shows the photos, so nothing is loaded here)

  titleEl.textContent = m.title;
  storyEl.textContent = m.story;
  metaDate.textContent = m.date;
  metaCouple.textContent = m.couple;
  metaCategory.textContent = m.ceremony;
  metaCamera.textContent = m.camera;
  metaLens.textContent = m.lens;
  [[metaDate, m.date], [metaCouple, m.couple], [metaCategory, m.ceremony], [metaCamera, m.camera], [metaLens, m.lens]].forEach(([el, v]) => {
    el.classList.toggle('is-empty', !v);
    if (el.previousElementSibling) el.previousElementSibling.classList.toggle('is-empty', !v);
  });
  storyEl.style.display = m.story ? '' : 'none';
  const moreBtn = document.getElementById('mkShowMoreBtn'); if (moreBtn) moreBtn.style.display = m.story ? '' : 'none';
  counterText.textContent = `${idx + 1}/${MOMENTS.length}`;

  if (nextMomentLabel) {
    if (idx < MOMENTS.length - 1) {
      nextMomentLabel.textContent = `Keep scrolling for photo ${idx + 2}/${MOMENTS.length} ↓`;
    } else {
      nextMomentLabel.textContent = `Last photo of ${CURRENT_SET} (${MOMENTS.length}/${MOMENTS.length}) · scroll up for previous ↑`;
    }
  }

  syncCounts(m.id);
}

// Mode B: Direct jump via Filmstrip click, Gallery selection, or Keyboard
function selectMomentDirectly(idx, smoothStrip = true) {
  const clamped = Math.max(0, Math.min(MOMENTS.length - 1, idx));

  clearProgrammaticStripLock();
  isProgrammaticStripScroll = true;

  // Reset main window scroll to top of the newly selected moment
  window.scrollTo({ top: 0, behavior: 'auto' });
  applyActiveMoment(clamped);

  const targetTop = centerThumbnail(clamped, smoothStrip);
  programmaticTargetTop = targetTop;

  if (!smoothStrip || targetTop === null || Math.abs(pgStripPos() - targetTop) <= 1.5) {
    requestAnimationFrame(clearProgrammaticStripLock);
  } else {
    scheduleProgrammaticStripRelease(180);
  }
}

// Mode A: Reels-style advance when user scrolls past the bottom or top boundary of the current moment


// ---- MODE B HANDLERS: Side Filmstrip Direct Scroll & Takeover ----
stripScroller.addEventListener('pointerdown', clearProgrammaticStripLock, { passive: true });
stripScroller.addEventListener('touchstart', clearProgrammaticStripLock, { passive: true });
stripScroller.addEventListener('wheel', clearProgrammaticStripLock, { passive: true });
stripScroller.addEventListener('scrollend', () => {
  if (isProgrammaticStripScroll) clearProgrammaticStripLock();
}, { passive: true });

let stripRaf = false;
stripScroller.addEventListener('scroll', () => {
  if (isProgrammaticStripScroll) {
    if (programmaticTargetTop !== null && Math.abs(pgStripPos() - programmaticTargetTop) <= 1.5) {
      clearProgrammaticStripLock();
    } else {
      scheduleProgrammaticStripRelease(120);
    }
    return;
  }

  if (!stripRaf) {
    stripRaf = true;
    requestAnimationFrame(() => {
      stripRaf = false;
      if (isProgrammaticStripScroll || !thumbEls.length) return;
      const rect = stripScroller.getBoundingClientRect();
      if (rect.height <= 0) return;
      const across = pgStripAcross();
      const activeLineY = across ? rect.left + (rect.width * 0.5) : rect.top + (rect.height * 0.48);
      let bestIdx = 0;
      let bestDist = Infinity;
      // only look near the current photo (measuring hundreds of thumbnails every frame makes the strip stutter)
      const from = activeIdx > 40 ? activeIdx - 40 : 0, to = activeIdx >= 0 ? Math.min(thumbEls.length, activeIdx + 41) : thumbEls.length;
      for (let i = from; i < to; i++) {
        const r = thumbEls[i].getBoundingClientRect();
        const cY = across ? r.left + (r.width / 2) : r.top + (r.height / 2);
        const d = Math.abs(cY - activeLineY);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      if (bestIdx !== activeIdx) {
        // Direct filmstrip scroll updates the moment immediately and resets page scroll to top
        window.scrollTo({ top: 0, behavior: 'auto' });
        applyActiveMoment(bestIdx);
      }
    });
  }
}, { passive: true });

// ---- MODE A HANDLERS: Full-Moment Reels Boundary Detection (Main Stage) ----
function isRootViewActive() {
  const rootView = document.getElementById('view-root');
  return rootView && rootView.classList.contains('active') && !document.querySelector('.reg-overlay.show');
}



// (old boundary scrolling from the first design removed — the viewer feed handles it)

// Keyboard navigation
function pgTyping(e) { const t = e.target; return !!(t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) || document.body.classList.contains('rl-on') || document.body.classList.contains('ps-on'); }
window.addEventListener('keydown', (e) => {
  if (!isRootViewActive() || pgTyping(e)) return;
  if (e.key === 'ArrowRight') {
    e.preventDefault();
    selectMomentDirectly(activeIdx + 1, true);
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    selectMomentDirectly(activeIdx - 1, true);
  }
});

// Controls
document.getElementById('mkShowMoreBtn').addEventListener('click', () => {
  document.getElementById('mkMetaTable').scrollIntoView({ behavior: 'smooth', block: 'center' });
});
document.getElementById('mkPrevOrTopBtn').addEventListener('click', () => {
  if (window.scrollY > 20) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else {
    selectMomentDirectly(activeIdx - 1, true);
  }
});
document.getElementById('mkViewProjectBtn').addEventListener('click', () => { switchView('gallery'); });

// Social & Comments
let toastTimer = null;
function showToast(msg) {
  const t = document.getElementById('pgToast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}
likeBtn.addEventListener('click', () => { const m = MOMENTS[activeIdx]; if (m) pgToggleLike(m); });

const commentBackdrop = document.getElementById('commentBackdrop');
const commentSheet = document.getElementById('commentSheet');
const commentListContainer = document.getElementById('commentListContainer');

function renderNotes(list) {
  commentListContainer.innerHTML = list.length
    ? list.map(c => `<div class="mk-comment-item"><strong>${pgEsc(c.name)}:</strong> ${pgEsc(c.text)}</div>`).join('')
    : '<div class="mk-comment-item">No notes yet. Be the first to leave one.</div>';
}
let noteTarget = null;
function openNotes(m, label) {
  if (!m) return;
  noteTarget = m;
  document.getElementById('commentSheetHeading').textContent = 'Moment Notes · ' + label;
  commentListContainer.innerHTML = '<div class="mk-comment-item">Loading notes…</div>';
  try { const nm = localStorage.getItem('pg_note_name'); if (nm) document.getElementById('commentName').value = nm; } catch (e) {}
  commentBackdrop.classList.add('show');
  commentSheet.classList.add('show');
  pgApi('getNotes', { photoId: m.id }).then(res => { if (noteTarget === m) renderNotes(res.notes); }).catch(err => { commentListContainer.innerHTML = '<div class="mk-comment-item">' + pgEsc(err.message) + '</div>'; });
}
document.getElementById('mkCommentBtn').addEventListener('click', () => { openNotes(MOMENTS[activeIdx], CURRENT_SET || ''); });
commentBackdrop.addEventListener('click', () => { commentBackdrop.classList.remove('show'); commentSheet.classList.remove('show'); });
document.getElementById('commentForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const m = noteTarget;
  const inp = document.getElementById('commentInput'), nameInp = document.getElementById('commentName');
  const val = inp.value.trim(), name = nameInp.value.trim();
  if (!m) return;
  if (!name) { nameInp.focus(); showToast('Add your name first'); return; }
  if (!val) { inp.focus(); return; }
  const btn = e.target.querySelector('button[type=submit]'); btn.disabled = true;
  try { localStorage.setItem('pg_note_name', name); } catch (er) {}
  pgApi('addNote', { photoId: m.id, name: name, text: val }).then(() => {
    inp.value = '';
    GALLERY.notes[m.id] = (GALLERY.notes[m.id] || 0) + 1;
    syncCounts(m.id);
    (GALLERY.recentNotes = GALLERY.recentNotes || []).unshift({ photoId: m.id, name: name, text: val, at: '' });
    if (window.pgRenderNotes) pgRenderNotes();
    showToast('Note added');
    return pgApi('getNotes', { photoId: m.id }).then(res => renderNotes(res.notes));
  }).catch(err => showToast(err.message)).finally(() => { btn.disabled = false; });
});
document.getElementById('mkShareBtn').addEventListener('click', pgShare);

// TKG Dock Directional Scroll & View Switching
(function initDirectionalPillScroll() {
  if (!nav) return;
  let lastWinY = window.scrollY || document.documentElement.scrollTop || 0;
  let lastStripY = stripScroller ? stripScroller.scrollTop : 0;

  window.addEventListener('scroll', () => {
    if (document.documentElement.classList.contains('pg-t-nodock')) return;   // step 125 test (?pgtest=6/7): the bar stays still
    const current = window.scrollY || document.documentElement.scrollTop || 0;
    const atEnd = current + window.innerHeight >= document.documentElement.scrollHeight - 24;   // at the bottom the full bar comes back (the page has room for it)
    if (current <= 4 || (atEnd && current > 0)) nav.classList.remove('scrolled');
    else if (current - lastWinY > 6) nav.classList.add('scrolled');
    else if (current - lastWinY < -6) nav.classList.remove('scrolled');
    lastWinY = current;
  }, { passive: true });

  if (stripScroller) {
    stripScroller.addEventListener('scroll', () => {
      const current = stripScroller.scrollTop;
      const atEnd = current + stripScroller.clientHeight >= stripScroller.scrollHeight - 24;
      if (current <= 4 || (atEnd && current > 0)) nav.classList.remove('scrolled');
      else if (current - lastStripY > 6) nav.classList.add('scrolled');
      else if (current - lastStripY < -6) nav.classList.remove('scrolled');
      lastStripY = current;
    }, { passive: true });
  }
})();

(function animateMomentsNavIcon() {
  const el = document.querySelector('.tkg-nav-moments');
  if (!el) return;
  let toggles = 0;
  const iv = setInterval(() => {
    el.classList.toggle('tkg-swap');
    if (++toggles >= 4) clearInterval(iv);
  }, 2500);
})();

function switchView(viewKey) {
  clearProgrammaticStripLock();
  document.querySelectorAll('.pg-view').forEach(v => v.classList.remove('active'));
  const target = document.getElementById('view-' + viewKey);
  if (target) target.classList.add('active');

  document.body.classList.toggle('pgm-on', viewKey === 'moments');
  document.querySelectorAll('.tkg-nav-item').forEach(item => {
    const match = item.dataset.nav === (viewKey === 'root' || viewKey === 'event' ? 'gallery' : viewKey);
    item.classList.toggle('active', match);
    if (match) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  });

  nav.classList.remove('scrolled');
  window.scrollTo({ top: 0, behavior: 'auto' });

  if (viewKey === 'root') {
    requestAnimationFrame(() => selectMomentDirectly(activeIdx >= 0 ? activeIdx : 0, false));
  }
}
function switchViewFromNav(viewKey) {
  switchView(viewKey);
}

document.querySelectorAll('.tkg-nav-item[data-nav]').forEach(link => {
  link.addEventListener('click', (e) => { e.preventDefault(); switchViewFromNav(link.dataset.nav); });
});
document.querySelectorAll('[data-goto]').forEach(btn => {
  btn.addEventListener('click', () => switchViewFromNav(btn.dataset.goto));
});

// light / dark: a sun or moon button in the header (step 43); the monogram (the couple's logo) goes to the Hub
const PG_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/></svg>';
const PG_MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>';
function pgPaintModeBtn() {
  const dark = document.documentElement.getAttribute('data-tkg-theme') === 'dark', b = document.getElementById('pgModeBtn'); if (!b) return;
  b.innerHTML = dark ? PG_SUN : PG_MOON; b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
}
document.getElementById('pgModeBtn').addEventListener('click', () => {
  const root = document.documentElement;
  const next = root.getAttribute('data-tkg-theme') === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-tkg-theme', next); pgPaintModeBtn();
  showToast(next === 'dark' ? 'Dark mode' : 'Light mode');
  try { localStorage.setItem('pg_theme', next); } catch (e) {}
  if (window.PGTheme && PGTheme.sync) PGTheme.sync();
});
document.getElementById('stampThemeBtn').addEventListener('click', () => switchViewFromNav('hub'));
// the page on screen, for the header: on the original Hub the cover photo runs behind it, so it turns white there
pgAfter('switchView', v => { document.body.dataset.view = v; });
document.getElementById('mkQuickCurlBtn').addEventListener('click', () => { nav.classList.toggle('scrolled'); });

// Initialise with live data
(function boot() {
  try { const t = localStorage.getItem('pg_theme'); if (t) document.documentElement.setAttribute('data-tkg-theme', t); } catch (e) {}
  pgPaintModeBtn();
  const bootEl = document.getElementById('pgBoot'), bootMsg = document.getElementById('pgBootMsg');
  if (!API || !GALLERY_ID) { bootMsg.textContent = 'This gallery link is incomplete. Please check the link you received.'; return; }
  // The gallery opens at once from the copy kept on this phone, then the fresh copy is fetched in the background.
  // If the phone had to reload the page, the guest comes back to the same collection and photo.
  const CK = pgCopyKey();
  let kept = null; try { const k = JSON.parse(localStorage.getItem(CK) || 'null'); if (k && k.at > Date.now() - 7 * 864e5 && k.gallery) kept = k; } catch (e) {}
  const fresh = pgApi(PG_STUDIO_SLUG ? 'getStudio' : 'getGallery').then(res => { try { localStorage.setItem(CK, JSON.stringify({ at: Date.now(), gallery: res.gallery })); } catch (e) {} return res; });
  let started = false;
  // wait until every part of the page is set up (later scripts add features to the gallery)
  const ready = new Promise(r => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', r, { once: true }) : r());
  if (kept) { started = true; ready.then(() => start({ gallery: kept.gallery }, true)); }
  Promise.all([fresh, ready]).then(([res]) => {
    if (!started) { started = true; return start(res, false); }
    // already showing the kept copy: bring in new hearts, notes and approved posts without moving the guest
    GALLERY.likes = res.gallery.likes || {}; GALLERY.notes = res.gallery.notes || {}; GALLERY.recentNotes = res.gallery.recentNotes; GALLERY.isCouple = res.gallery.isCouple; GALLERY.webMap = res.gallery.webMap || {}; // step 124
    GALLERY.faceSearch = res.gallery.faceSearch; GALLERY.guestGate = res.gallery.guestGate; GALLERY.status = res.gallery.status;   // step 62b: Draft / Published
    // the wedding's look and switches may have changed in the Control Panel since this phone's copy was kept
    pgDemoMerge(res.gallery); GALLERY.demo = res.gallery.demo;
    const look = x => JSON.stringify([x.theme || '', x.layout || '', x.features || {}, x.pages || {}, x.custom || {}, x.story || {}, x.canvas || null]), lookChanged = look(res.gallery) !== look(GALLERY);   // step 98b: the wedding's own canvas layout too (a changed photo, or a phone that kept an older copy)
    // step 59: the story photos and the photographer were never refreshed, so a restart showed the old choice
    if (!(window.PGStoryPicks && PGStoryPicks.saving())) GALLERY.story = res.gallery.story || {};
    GALLERY.photographer = res.gallery.photographer; GALLERY.studio = (res.gallery.photographer && res.gallery.photographer.name) || res.gallery.studio;   // step 155: the name set in Settings › Photographer wins after a reload too
    GALLERY.credit = res.gallery.credit;
    const titleChanged = (GALLERY.title || '') !== (res.gallery.title || '');
    GALLERY.title = res.gallery.title || ''; GALLERY.eventDate = res.gallery.eventDate || '';
    if (titleChanged) pgMonogram();
    GALLERY.theme = res.gallery.theme || ''; GALLERY.layout = res.gallery.layout || ''; GALLERY.features = res.gallery.features || {}; GALLERY.pages = res.gallery.pages || {}; GALLERY.custom = res.gallery.custom || { blocks: [] };
    if (!GALLERY.demo) { if ((GALLERY.logoUrl || '') !== (res.gallery.logoUrl || '')) { GALLERY.logoUrl = res.gallery.logoUrl || ''; pgMonogram(); } }   // step 99d: a new logo reaches returning guests
    if (!GALLERY.demo && JSON.stringify(GALLERY.films || []) !== JSON.stringify(res.gallery.films || [])) { GALLERY.films = res.gallery.films || []; if (window.PGLayout) setTimeout(() => PGLayout.refresh(), 0); }   // step 111: new films reach returning guests
    if (window.PGHeader) PGHeader.apply();   // step 99d: header choices may have changed
    if (!GALLERY.demo) GALLERY.canvas = res.gallery.canvas || null;   // step 98b: was never refreshed, so the Hub fell back to the plain one
    if (lookChanged || titleChanged) pgRenderHub();   // theme, layout, switches and the couple's name follow the Hub
    const newPosts = JSON.stringify(res.gallery.guestPosts || []) !== JSON.stringify(GALLERY.guestPosts || []);
    GALLERY.guestPosts = res.gallery.guestPosts || [];
    if (newPosts && !document.getElementById('view-moments').classList.contains('active')) { ROOT_SET = buildRootSet(); renderMoments(); }
    // step 63b: what this phone may see can change (the couple switched guest photos, Find me found them, a request was approved,
    // or — step 89 — they joined with an invite link)
    const sees = x => JSON.stringify([x.guestPhotos || '', !!x.gated, !!x.found, JSON.stringify(x.invite || null), (x.events || []).filter(e => !e.isHighlights).map(e => [e.name, (e.teaserOnly ? [] : e.photos).length, !!e.full]), (x.pool || []).length]);
    if (sees(res.gallery) !== sees(GALLERY)) { ['events', 'root', 'pool', 'highlights', 'gated', 'found', 'guestPhotos', 'invite'].forEach(k => { GALLERY[k] = res.gallery[k]; }); pgGatePrep(); pgRenderHub(); }
    renderGalleries();
  }).catch(err => {
    if (err && err.draft) { try { localStorage.removeItem(CK); } catch (e) {} return pgDraftScreen(err.res && err.res.title); }
    if (!started) bootMsg.textContent = err.message;
  });
  // step 62b: the guest link of a wedding that is not published yet: a friendly page, no photos (also replaces a kept copy)
  function pgDraftScreen(title) {
    document.body.classList.add('pg-draft-wait');
    let d = document.getElementById('pgDraft');
    if (!d) { d = document.createElement('div'); d.id = 'pgDraft'; d.className = 'pg-draft'; d.setAttribute('role', 'status'); document.body.appendChild(d); }
    d.innerHTML = '<div class="pg-draft-in"><p class="pg-draft-eyebrow">' + (title ? pgEsc(title) : 'The wedding') + '</p><h1>Your photos are being prepared</h1>' +
      '<p>The couple and the photographer are checking the photos. This link opens as soon as they publish the wedding.</p>' +
      '<p class="pg-draft-small">Please come back soon, or ask the couple when it is ready.</p><button type="button" class="mk-btn-peach" id="pgDraftAgain">Check again</button></div>';
    d.querySelector('#pgDraftAgain').addEventListener('click', () => location.reload());
    if (bootEl) bootEl.remove();
    // the couple or staff who reach this page: a way in (a couple link that is not valid, or a staff link without a sign-in)
    const inner = d.querySelector('.pg-draft-in'), more = document.createElement('p'); more.className = 'pg-draft-small';
    let ck = null; try { ck = JSON.parse(localStorage.getItem('pg_couple_' + GALLERY_ID) || 'null'); } catch (e) {}
    if (PG_STAFF_LINK) { more.innerHTML = 'Photographer or PicGrades? <a href="#" id="pgDraftIn">Sign in</a> to see the draft.'; inner.appendChild(more);
      more.querySelector('a').addEventListener('click', e => { e.preventDefault(); ready.then(() => window.PGLinks && PGLinks.signIn()); }); }
    else if (PG_AS === 'couple') { more.textContent = 'This couple link is not valid. Please ask your photographer for the right link.'; inner.appendChild(more); }
    else if (ck) { more.innerHTML = 'Are you the couple? <a href="' + pgLinkFor('couple') + '">Open your couple link</a>.'; inner.appendChild(more); }
    // step 113: from the guest link too — the photographer and PicGrades open their own link, where they sign in to see the draft
    if (!PG_STAFF_LINK && PG_AS !== 'couple') { const st = document.createElement('p'); st.className = 'pg-draft-small pg-draft-staff'; st.innerHTML = 'Photographer or PicGrades? Open your own link: <a href="' + pgLinkFor('photographer') + '">Photographer</a> · <a href="' + pgLinkFor('picgrades') + '">PicGrades</a>'; inner.appendChild(st); }
  }
  function start(res, fromKept) {
    GALLERY = pgDemoMerge(res.gallery); GALLERY.likes = GALLERY.likes || {}; GALLERY.notes = GALLERY.notes || {}; GALLERY.mine = Object.assign(pgLoadMine(), GALLERY.mine || {});
    pgGatePrep();
    const total = (GALLERY.events || []).reduce((t, e) => t + e.photos.length, 0) || (GALLERY.root || []).length;
    // PicGrades' own name shows unless PicGrades turned its credit off for this client (step 42)
    document.body.classList.toggle('pg-nocredit', GALLERY.credit === false);
    document.title = GALLERY.title + (GALLERY.credit === false ? '' : ' · PicGrades');
    document.getElementById('pgCoupleTitle').textContent = GALLERY.title;
    pgMonogram();
    const dateTxt = pgDate(GALLERY.eventDate);
    document.getElementById('pgHubEyebrow').textContent = GALLERY.title + (dateTxt ? ' · ' + dateTxt : '');
    document.getElementById('pgHubTitle').textContent = 'Wedding Hub';
    document.getElementById('pgGalleryEyebrow').textContent = GALLERY.title;
    document.getElementById('pgStudioName').textContent = GALLERY.studio || 'Your photographer';
    document.getElementById('pgStudioSub').textContent = 'Photographed by ' + (GALLERY.studio || 'your photographer') + (GALLERY.credit === false ? '.' : ' · edited and delivered with PicGrades.');
    document.getElementById('pgStudioProject').textContent = GALLERY.title;
    document.getElementById('pgStudioStats').textContent = dateTxt || '';
    ROOT_SET = buildRootSet();
    renderGalleries();
    renderMoments();
    pgRenderHub();
    pgSetAppMeta();
    if ((GALLERY.events || []).length) useSet(GALLERY.events[0].name);
    const startView = (location.hash || '').replace('#', '');
    let back = null; try { back = JSON.parse(sessionStorage.getItem('pg_pos_' + GALLERY_ID) || 'null'); } catch (e) {}
    if (back && back.at > Date.now() - 30 * 60000 && back.view === 'root' && (GALLERY.personal || []).concat(GALLERY.events || []).some(e => e.name === back.set)) openCollection(back.set, back.idx || 0);
    else switchView(back && back.at > Date.now() - 30 * 60000 && ['gallery', 'moments', 'hub', 'rooms', 'studio'].indexOf(back.view) > -1 ? back.view
      : ['gallery', 'moments', 'hub', 'rooms', 'studio'].indexOf(startView) > -1 ? startView : 'hub');
    bootEl.classList.add('hide');
    window.pgBootFromKept = fromKept;
  }
})();
['useSet', 'initFilmstrip', 'renderGalleries', 'renderMoments', 'syncCounts', 'applyActiveMoment', 'switchView'].forEach(pgHookable);
