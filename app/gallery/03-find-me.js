// Couple monogram + Find me (selfie → your photos).
// Part of the wedding gallery (app/gallery.html). Files load in number order; features hook into the core with pgAfter / pgBefore.
function pgMonogram() {
  const el = document.getElementById('pgMono'); if (!el || !GALLERY) return;
  if (GALLERY.logoUrl) { el.innerHTML = '<img alt="" src="' + pgEsc(GALLERY.logoUrl) + '">'; return; }   // (the nav keeps "PG" when a logo picture is used)
  const parts = String(GALLERY.title || '').split(/\s*(?:&|\band\b|\+|\/|,|·)\s*/i).map(x => x.trim()).filter(Boolean);
  el.textContent = parts.length >= 2 ? parts[0][0].toUpperCase() + '&' + parts[1][0].toUpperCase() : String(GALLERY.title || 'PG').slice(0, 2).toUpperCase();
  // the Hub button in the nav bar shows the same initials (it follows light / dark like the header button)
  const nav = document.getElementById('pgNavMono'); if (nav) { nav.textContent = el.textContent || 'PG'; nav.setAttribute('font-size', el.textContent.length > 3 ? '10' : el.textContent.length > 2 ? '12' : '14'); }
}
(function pgFindMe() {
  const $ = (id) => document.getElementById(id);
  let stream = null, loopTimer = null, coreReady = null, lastResult = null;
  const sheet = $('fmSheet'), back = $('fmBackdrop'), video = $('fmVideo'), overlay = $('fmOverlay');
  function status(t) { $('fmStatus').textContent = t || ''; }
  // Step 60: guests use the camera only (no uploaded photo, so no cropped Instagram picture) and pass a live check:
  // turn the head to one side and the other, then look straight. The couple and the photographer can still choose a photo.
  function strict() { const r = window.PGControl ? PGControl.role() : 'guest'; return !(r === 'couple' || r === 'photographer' || r === 'picgrades' || (window.pgIsCouple && pgIsCouple())); }
  let live = null;
  const LIVE_SIDE = 0.12, LIVE_STRAIGHT = 0.07;
  // Step 60c: the live check is guided for everyone (older guests too): a picture of what to do first, then RIGHT → LEFT → CENTRE
  // with a beep at each step, big words, three ticks, and the selfie is taken by itself at the end.
  // The camera picture is mirrored, so turning to your right moves the nose to the left of the raw camera frame (yaw below 0).
  let audio = null;
  function beep(freq, ms, at) {
    try {
      if (!audio) return;
      const t = audio.currentTime + (at || 0), o = audio.createOscillator(), g = audio.createGain();
      o.type = 'sine'; o.frequency.value = freq; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
      o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + ms / 1000 + 0.05);
      window.__beeps = (window.__beeps || 0) + 1;
    } catch (e) {}
  }
  function steps() {
    let b = $('fmSteps'); if (b) return b;
    b = document.createElement('div'); b.id = 'fmSteps'; b.className = 'fm-steps';
    b.innerHTML = '<span data-s="right">→ Right</span><span data-s="left">← Left</span><span data-s="centre">● Centre</span>';
    $('fmCam').appendChild(b);
    // step 182: say it plainly — the selfie never leaves the phone
    const note = document.createElement('p'); note.id = 'fmPrivacyNote'; note.className = 'fm-privacy'; note.style.cssText = 'margin:8px 0 0;font-size:12px;opacity:.75;text-align:center';
    note.textContent = 'Your selfie stays on your phone.'; $('fmCam').appendChild(note);
    return b;
  }
  function tick() { const b = steps(); ['right', 'left', 'centre'].forEach(k => b.querySelector('[data-s=' + k + ']').classList.toggle('done', !!(live && live[k]))); }
  function guide() {
    let g = $('fmGuide');
    if (!g) {
      g = document.createElement('div'); g.id = 'fmGuide'; g.className = 'fm-guide'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-labelledby', 'fmGuideT');
      g.innerHTML = '<h4 id="fmGuideT">Please follow the instructions to take your selfie</h4>' +
        '<svg class="fm-guide-face" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="44" class="fg-head"/><g class="fg-feat"><circle cx="45" cy="54" r="5"/><circle cx="75" cy="54" r="5"/><path d="M60 58 L56 74 L64 74" class="fg-nose"/><path d="M48 86 Q60 94 72 86" class="fg-mouth"/></g>' +
        '<text x="60" y="116" class="fg-cap fg-c1">→ right</text><text x="60" y="116" class="fg-cap fg-c2">← left</text><text x="60" y="116" class="fg-cap fg-c3">● centre</text></svg>' +
        '<ol><li><b>Turn your head to the RIGHT</b> — wait for the beep</li><li><b>Turn your head to the LEFT</b> — beep</li><li><b>Look at the CENTRE</b> — beep, hold still for a few quick shots</li></ol>' +
        '<p>Hold the phone in front of your face, in good light. Turn up the sound to hear the beeps.</p>' +
        '<button type="button" class="mk-btn-peach" id="fmGuideOk">OK, start the camera</button>';
      $('fmActions').before(g);
      g.querySelector('#fmGuideOk').addEventListener('click', () => {
        try { const A = window.AudioContext || window.webkitAudioContext; if (A && !audio) audio = new A(); if (audio && audio.resume) audio.resume(); } catch (e) {}
        g.classList.add('hidden'); sheet.classList.remove('fm-guiding'); startCam();
      });
    }
    g.classList.remove('hidden'); $('fmActions').classList.add('hidden'); sheet.classList.add('fm-guiding');   // the long intro steps aside so OK fits on the screen
  }
  function loadCore() {
    if (!coreReady) coreReady = new Promise((res, rej) => { if (window.PGFaces) return res(); const s = document.createElement('script'); s.src = '/app/faces-core.js'; s.onload = res; s.onerror = () => { coreReady = null; rej(new Error('Could not load face search. Check the internet and try again.')); }; document.head.appendChild(s); });
    return coreReady;
  }
  function prepare() {
    status('Getting face search ready… the first time takes a few seconds.');
    return loadCore().then(() => PGFaces.load()).then(() => status(''));
  }
  function reset() { const gd = $('fmGuide'); if (gd) gd.classList.add('hidden'); sheet.classList.remove('fm-guiding'); const how = document.querySelector('#fmSheet .fm-sub-how'); if (how) how.textContent = strict() ? 'Take a selfie with the camera: a quick live check (turn your head right, left, then look at the centre) makes sure it is really you.' : 'Take a selfie or choose a photo of yourself.'; live = null; askBox().classList.add('hidden'); $('fmFile').closest('label').classList.toggle('hidden', strict()); $('fmResult').classList.add('hidden'); $('fmActions').classList.remove('hidden'); $('fmCam').classList.add('hidden'); $('fmShoot').classList.add('hidden'); status(''); }
  function open() { reset(); back.classList.add('show'); sheet.classList.add('show'); prepare().catch(e => status(e.message)); }
  function close() { stopCam(); back.classList.remove('show'); sheet.classList.remove('show'); }
  function stopCam() { clearTimeout(loopTimer); loopTimer = null; if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } video.srcObject = null; }

  function startCam() {
    const other = strict() ? 'Please open this link in Chrome or Safari and allow the camera.' : 'Choose a photo instead.';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { status('This browser cannot use the camera here. ' + other); return; }
    status('Allow the camera when your phone asks.');
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1080 }, height: { ideal: 1440 } }, audio: false }).then(s => {
      stream = s; video.srcObject = s; $('fmCam').classList.remove('hidden'); $('fmActions').classList.add('hidden'); $('fmShoot').classList.remove('hidden'); status('');
      return video.play().catch(() => {});
    }).then(() => prepare()).then(loop).catch(e => {
      stopCam(); reset();
      status(e && e.name === 'NotAllowedError' ? 'Camera permission was blocked. Allow the camera in your browser settings' + (strict() ? '.' : ', or choose a photo instead.') : (e && e.message) || 'The camera could not start. ' + other);
    });
  }
  function loop() {
    if (!stream || (live && live.burst)) return;
    const w = video.videoWidth, h = video.videoHeight;
    if (!w) { loopTimer = setTimeout(loop, 250); return; }
    const guest = strict();
    (guest ? PGFaces.pose(video, 0.5).then(p => p ? [p] : []) : PGFaces.locate(video, 0.5)).then(list => {
      if (!stream) return;
      overlay.width = w; overlay.height = h;
      const ctx = overlay.getContext('2d'); ctx.clearRect(0, 0, w, h);
      const big = list.sort((a, b) => b.box.width - a.box.width)[0];
      const ok = big && big.box.width > w * 0.18;
      let hint = ok ? 'Face found ✓ Tap “Take selfie”' : big ? 'Come a little closer' : 'Look at the camera', ready = !!ok;
      if (guest) {
        if (!live) live = { stage: 'turn', right: false, left: false, centre: false, still: 0 };
        ready = false; hint = big ? 'Come a little closer' : 'Look at the camera';
        if (ok && live.stage !== 'shot') {
          const y = big.yaw || 0;
          if (!live.right && y < -LIVE_SIDE) { live.right = true; beep(880, 160); }
          else if (!live.left && y > LIVE_SIDE) { live.left = true; beep(880, 160); }
          if (live.right && live.left) {
            if (Math.abs(y) < LIVE_STRAIGHT) live.still++; else live.still = 0;
            if (live.still >= 2) { live.centre = true; live.stage = 'shot'; beep(988, 140); beep(1319, 220, 0.18); }
          }
          hint = live.stage === 'shot' ? 'Well done ✓ Taking your selfie…' : !live.right ? 'Turn your head to the RIGHT' : !live.left ? 'Now turn your head to the LEFT' : 'Now look at the CENTRE';
        }
        tick();
        sheet.dataset.live = live.stage === 'shot' ? 'done' : live.right && live.left ? 'back' : 'turn';
        if (live.stage === 'shot' && !live.taken) { live.taken = true; ready = true; setTimeout(() => { if (stream && $('fmShoot')) shoot(); }, 450); }
        else if (live.stage === 'shot') ready = true;
      }
      if (big) { ctx.strokeStyle = ready ? '#3ddc84' : '#ffffff'; ctx.lineWidth = Math.max(3, w / 160); const b = big.box; ctx.strokeRect(b.x, b.y, b.width, b.height); }
      $('fmHint').textContent = hint; $('fmHint').classList.toggle('big', guest); $('fmShoot').classList.toggle('hidden', guest);   // guests: the selfie is taken by itself
      $('fmHint').classList.toggle('ok', ready); $('fmShoot').disabled = !ready;
      loopTimer = setTimeout(loop, guest ? 200 : 300);
    }).catch(() => { loopTimer = setTimeout(loop, 600); });
  }
  function shoot() {
    if (!stream || !video.videoWidth) return;
    if (strict() && (!live || live.stage !== 'shot')) return;   // the live check comes first
    if (strict()) { if (!live.burst) { live.burst = true; clearTimeout(loopTimer); burst(); } return; }   // step 182: guests get several shots, not one
    const c = document.createElement('canvas'); c.width = video.videoWidth; c.height = video.videoHeight; c.getContext('2d').drawImage(video, 0, 0);
    stopCam(); $('fmCam').classList.add('hidden'); $('fmShoot').classList.add('hidden');
    findIn(c);
  }
  // a small card shows what is happening; we let the screen paint before the heavy face work starts
  const busy = (on, step) => { $('fmBusy').classList.toggle('hidden', !on); if (step) $('fmBusyStep').textContent = step; };
  const paint = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 30))));
  function findIn(input) {
    status(''); $('fmActions').classList.add('hidden'); $('fmCam').classList.add('hidden'); $('fmShoot').classList.add('hidden');
    busy(true, 'Getting face search ready…');
    return paint().then(prepare).then(() => { busy(true, 'Reading your face…'); return paint(); }).then(() => PGFaces.detect(input, 0.5)).then(found => {
      if (!found.length) { busy(false); reset(); status('No face found. Use a clear, front-facing photo in good light.'); return; }
      busy(true, 'Matching with the wedding photos…');
      // only this one face code is sent; the matching happens on the PicGrades server
      const me = found.sort((a, b) => b.box.width * b.box.height - a.box.width * a.box.height)[0];
      const code = PGFaces.pack(me.descriptor);
      return pgApi('findFaces', { ds: [code], d: code }).then(m => { busy(false); showResult(m, found.length > 1); });
    }).catch(e => { busy(false); reset(); status(e.message); });
  }
  // Step 182: while the guest looks at the centre, the same live camera takes 5 quick frames and 1 full-quality still.
  // Each shot is checked on the phone (a face, big enough, looking straight, sharp); a poor shot is retaken by itself.
  // Only the face codes (128 numbers each) are sent — no picture leaves the phone, nothing is saved.
  function frame() { const c = document.createElement('canvas'); c.width = video.videoWidth || 640; c.height = video.videoHeight || 480; c.getContext('2d').drawImage(video, 0, 0, c.width, c.height); return c; }
  function still() {
    try {
      const track = stream && stream.getVideoTracks && stream.getVideoTracks()[0];
      if (track && typeof window.ImageCapture === 'function') {
        return Promise.race([new ImageCapture(track).takePhoto(), new Promise((r, j) => setTimeout(() => j(new Error('slow')), 2500))]).then(blob => new Promise((res, rej) => {
          const url = URL.createObjectURL(blob), im = new Image();
          im.onload = () => { URL.revokeObjectURL(url); res(im); }; im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('still')); }; im.src = url;
        })).catch(() => frame());
      }
    } catch (e) {}
    return Promise.resolve(frame());
  }
  function checkShot(input) {   // one face reading per shot (the face's turn comes with it)
    const w = input.naturalWidth || input.videoWidth || input.width || 1;
    return PGFaces.detect(input, 0.5).then(found => {
      if (!found || !found.length) return { ok: false, why: 'More light, please' };
      const big = found.sort((a, b) => b.box.width * b.box.height - a.box.width * a.box.height)[0], spare = PGFaces.pack(big.descriptor);
      const poor = why => ({ ok: false, why: why, spare: spare });   // a face, but not a clear one: kept in case no clear shot comes
      if (big.box.width < w * 0.16) return poor('Come a little closer');
      if (typeof big.yaw === 'number' && Math.abs(big.yaw) > 0.14) return poor('Hold still and look straight');
      if (typeof big.quality === 'number' && big.quality < (PGFaces.WEAK_Q || 35)) return poor(big.score < 0.7 ? 'More light, please' : 'Hold still');
      return { ok: true, code: spare };
    });
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function burst() {
    const codes = [], spares = []; let tries = 0, gotStill = false;
    $('fmHint').textContent = 'Hold still · a few quick shots…';
    const next = () => {
      if (!stream) return Promise.reject(new Error('The camera stopped. Please try again.'));
      if (codes.length >= 5 && gotStill) return Promise.resolve();
      if (tries >= 12) {   // no more retakes: use the clear shots, or else the best faces we saw, so nobody gets stuck
        if (!codes.length) spares.slice(-3).forEach(c => codes.push(c));
        return codes.length ? Promise.resolve() : Promise.reject(new Error('We could not see your face. Try again in good light, looking straight at the camera.'));
      }
      tries++;
      const wantStill = codes.length >= 5 && !gotStill;
      return (wantStill ? still() : Promise.resolve(frame())).then(checkShot).then(r => {
        if (wantStill) gotStill = true;   // the still is tried once; if it is poor, the 5 frames are enough
        if (r.ok) codes.push(r.code); else { $('fmHint').textContent = r.why; if (r.spare) spares.push(r.spare); }
        return wait(r.ok ? 200 : 250).then(next);
      });
    };
    return next().then(() => {
      stopCam(); $('fmCam').classList.add('hidden'); $('fmShoot').classList.add('hidden');
      busy(true, 'Matching with the wedding photos…');
      return paint().then(() => pgApi('findFaces', { ds: codes.slice(0, 6), d: codes[0], again: againOnce() })).then(m => { busy(false); showResult(m, false); });
    }).catch(e => { stopCam(); busy(false); reset(); status(e.message); });
  }
  function photoIndex() {
    const map = {}, order = [];
    (GALLERY.events || []).concat([{ name: 'Root Moment', photos: GALLERY.root || [] }, { name: 'pool', photos: GALLERY.pool || [] }]).forEach(ev => ev.photos.forEach(p => { if (!map[p.id]) { map[p.id] = p; order.push(p.id); } }));
    return { map, order };
  }
  // Step 183: a guest has 3 Find me searches in total. "Not me? Search again" replaces the old result (it is not added to it).
  // The couple or PicGrades can give the guest 3 new searches in Control Panel › Guests (Found with Find me).
  let searchAgain = false;
  const againOnce = () => { const a = searchAgain; searchAgain = false; return a || undefined; };
  const leftText = n => n === 1 ? '1 search left' : n + ' searches left';
  function showResult(m, several) {
    if (m.limit) {   // step 183: all 3 searches used
      GALLERY.personal = []; renderGalleries(); lastResult = null;
      $('fmActions').classList.add('hidden'); $('fmResult').classList.add('hidden');
      status('You have used your 3 searches. The couple or the photographer can send you your photos — or reset your searches.');
      showAsk(0, 'help'); return;
    }
    if (m.items && m.items.length) { const have = new Set((GALLERY.pool || []).map(p => p.id)); GALLERY.pool = (GALLERY.pool || []).concat(m.items.filter(p => !have.has(p.id))); }   // step 63b
    const idx = photoIndex(), inOrder = (ids) => { const set = new Set(ids); return idx.order.filter(id => set.has(id)).map(id => idx.map[id]); };
    if (m.unclear || m.close) { GALLERY.personal = []; $('fmActions').classList.add('hidden'); lastResult = null; }
    if (m.unclear) { status('We could not be sure this is you: your face looks close to more than one person here. Try again in good light, alone, looking straight.'); $('fmActions').classList.remove('hidden'); if (m.canAsk) showAsk(0, 'help'); return; }
    if (m.close) { status(''); showAsk(m.need || 3); return; }
    const sure = inOrder(m.sure), maybe = inOrder(m.maybe);
    GALLERY.personal = [];
    if (sure.length) GALLERY.personal.push({ name: 'Your photos', photos: sure, personal: true });
    if (maybe.length) GALLERY.personal.push({ name: 'Maybe you', photos: maybe, personal: true });
    renderGalleries();
    if (sure.length && window.PGGate) PGGate.found();   // step 63b: now the events' highlights open
    lastResult = sure.length ? 'Your photos' : maybe.length ? 'Maybe you' : null;
    $('fmActions').classList.add('hidden');
    // step 60b: nothing found = nothing to save or make: only "Try another selfie"
    const none = !lastResult;
    ['fmOpen', 'fmSave', 'fmReel', 'fmPost'].forEach(id => $(id).classList.toggle('hidden', none)); $('fmSaved').classList.add('hidden');
    $('fmAgain').textContent = strict() ? (none ? 'Try another selfie' : 'Not me? Search again') + (typeof m.left === 'number' ? ' · ' + leftText(m.left) : '') : 'Try another photo';
    $('fmAgain').dataset.again = strict() && !none ? '1' : '';
    $('fmAgain').classList.toggle('hidden', strict() && m.left === 0);
    if (none) {
      $('fmResult').classList.remove('hidden'); $('fmThumbs').innerHTML = '';
      status(strict() && m.left === 0 ? 'We could not find you in this wedding’s photos, and that was your last search. The couple or the photographer can send you your photos.'   // step 183
        : strict() ? 'We could not find you in this wedding’s photos. Try again in good light, looking straight at the camera.' : 'We could not find you in this gallery. Try a clearer, front-facing photo in good light.');
      if (m.canAsk) showAsk(0, 'help');   // step 60d: after 2 tries the guest can ask the couple or the photographer
      return;
    }
    status((sure.length ? 'We found your photos' : 'These may be you') + (sure.length && maybe.length ? ' · and a few that may be you' : '') + (several ? ' (we used the biggest face in your photo)' : ''));   // step 49: no counts
    $('fmThumbs').innerHTML = '';
    (sure.length ? sure : maybe).slice(0, 8).forEach(p => { const im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; im.src = pgImg(p.id, 300); im.onerror = function () { this.onerror = null; this.src = pgImgFallback(p.id, 300); }; $('fmThumbs').appendChild(im); });
    $('fmOpen').textContent = sure.length ? 'See your photos' : 'See the possible photos';
    $('fmResult').classList.remove('hidden');
  }
  // a close match: fewer photos than needed. Nothing is shown; the guest leaves an email and the couple approves.
  function askBox() {
    let b = $('fmAsk'); if (b) return b;
    b = document.createElement('div'); b.id = 'fmAsk'; b.className = 'fm-ask hidden';
    b.innerHTML = '<b>You are a close match</b><p id="fmAskText"></p><div class="fm-ask-row"><input type="email" id="fmAskEmail" placeholder="Your email" autocomplete="email" aria-label="Your email"><button type="button" class="mk-btn-peach" id="fmAskSend">Send</button></div><p class="fm-ask-done hidden" id="fmAskDone"></p><button type="button" class="fm-link" id="fmAskAgain">Try another selfie</button>';
    $('fmStatus').after(b);
    b.querySelector('#fmAskAgain').addEventListener('click', reset);
    b.querySelector('#fmAskSend').addEventListener('click', () => {
      const email = $('fmAskEmail').value.trim(), btn = $('fmAskSend');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { showToast('Please write a valid email address'); $('fmAskEmail').focus(); return; }
      btn.disabled = true; btn.textContent = 'Sending…';
      pgApi('askAccess', Object.assign({ email }, window.pgGuestBody ? pgGuestBody() : {})).then(() => {
        b.querySelector('.fm-ask-row').classList.add('hidden');
        $('fmAskDone').textContent = b.dataset.mode === 'help' ? 'Request sent ✓ The couple or the photographer will email you.' : 'Request sent ✓ When the couple approves, we will email you the link to your photos.'; $('fmAskDone').classList.remove('hidden');
      }).catch(e => showToast(e.message)).finally(() => { btn.disabled = false; btn.textContent = 'Send'; });
    });
    return b;
  }
  function showAsk(need, mode) {
    const b = askBox(), help = mode === 'help';
    b.querySelector('b').textContent = help ? 'Ask the couple or the photographer' : 'You are a close match';
    $('fmAskText').textContent = help ? 'We could not find you after 2 tries. Share your email and the couple or the photographer will send you your photos.' : 'We found you in fewer than ' + need + ' photos, so the couple needs to approve before you can see them. Share your email and we will send your access link.';
    b.dataset.mode = help ? 'help' : 'close';
    b.querySelector('.fm-ask-row').classList.remove('hidden'); $('fmAskDone').classList.add('hidden');
    b.classList.remove('hidden');
  }
  $('fmCamBtn').addEventListener('click', () => { if (strict()) guide(); else startCam(); });
  // the role (couple, staff) can arrive after the sheet opened: if nothing has started yet, show that role's version
  document.addEventListener('pg:role', () => { if (sheet.classList.contains('show') && !stream && $('fmResult').classList.contains('hidden') && $('fmBusy').classList.contains('hidden')) reset(); });   // guests see the instructions first (step 60c)
  $('fmShoot').addEventListener('click', shoot);
  $('fmFile').addEventListener('change', function () {
    const f = this.files[0]; this.value = ''; if (!f || strict()) return;   // guests: camera only (step 60)
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => { findIn(im).then(() => URL.revokeObjectURL(url)); };
    im.onerror = () => { status('That file could not be opened. Choose a JPG or PNG photo.'); URL.revokeObjectURL(url); };
    im.src = url;
  });
  $('fmOpen').addEventListener('click', () => { if (!lastResult) return; close(); if (window.pgOpenEvent) pgOpenEvent(lastResult); else openCollection(lastResult, 0); });
  $('fmAgain').addEventListener('click', () => { searchAgain = $('fmAgain').dataset.again === '1'; reset(); });
  $('fmClose').addEventListener('click', close);
  back.addEventListener('click', close);
  document.querySelectorAll('[data-findme]').forEach(b => b.addEventListener('click', open));
  pgAfter('renderGalleries', () => {
    const enabled = !!(GALLERY && GALLERY.faceSearch);
    document.querySelectorAll('[data-findme]').forEach(b => b.classList.toggle('hidden', !enabled));
    const consent = $('pgcFindConsent'); if (consent) consent.classList.toggle('hidden', !enabled);
  });
})();
