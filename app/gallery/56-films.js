// Step 111: the films card — the couple's videos (YouTube, Shorts, Google Drive) playing one after another, like the TKG TV:
// it starts quietly when it comes into view, goes on to the next video by itself (YouTube tells us when one ends), and keeps going round.
// Sound: one tap. The list is the wedding's own (GALLERY.films, set by the couple / photographer). Uses YouTube's and Drive's own
// players only — nothing is stored or passed through us.
(function pgFilms() {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const url = (f, sound) => f.k === 'yt' ? 'https://www.youtube-nocookie.com/embed/' + f.id + '?autoplay=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1' + (sound ? '' : '&mute=1') + '&origin=' + encodeURIComponent(location.origin)
    : 'https://drive.google.com/file/d/' + f.id + '/preview';
  const thumb = f => f.k === 'yt' ? 'https://i.ytimg.com/vi/' + f.id + '/hqdefault.jpg' : '';
  const stream = f => '/api/stream?g=' + encodeURIComponent(typeof GALLERY_ID !== 'undefined' ? GALLERY_ID : '') + '&id=' + encodeURIComponent(f.id);   // step 138: a guest video from Root Moment
  const ok = f => f && /^(yt|drive|rm)$/.test(f.k) && /^[A-Za-z0-9_-]{6,80}$/.test(f.id);
  // step 138: what guests get — the videos switched on (Control Panel › Videos), shuffled if the couple chose Shuffle; nothing when Videos is off
  const feat = k => { const f = typeof GALLERY !== 'undefined' && GALLERY && GALLERY.features; return !f || !f[k] || f[k] === 'on'; };
  function list(films) {
    if (!feat('films')) return [];
    const out = (films || (typeof GALLERY !== 'undefined' && GALLERY && GALLERY.films) || []).filter(f => ok(f) && !f.off);
    if (!feat('filmOrder')) for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  }
  function mount(node, films, opts) {
    films = list(films); opts = opts || {};
    if (!films.length) { node.innerHTML = opts.owner ? '<div class="pgf-empty"><b>Your films play here</b><span>Add YouTube, Shorts or Drive links in Try your photos › More › Your videos.</span></div>' : ''; return { destroy() {} }; }
    let i = 0, sound = false, started = false, fr = null, alive = true;
    node.innerHTML = '<div class="pgf"><div class="pgf-stage"></div><div class="pgf-bar">' +
      (films.length > 1 ? '<button type="button" class="pgf-prev" aria-label="Previous video">‹</button>' : '') +
      '<button type="button" class="pgf-sound" aria-label="Sound on">Sound on</button>' +
      (films.length > 1 ? '<button type="button" class="pgf-next" aria-label="Next video">›</button>' : '') + '</div></div>';
    const stage = node.querySelector('.pgf-stage');
    function show() {
      const f = films[i]; stage.classList.toggle('short', !!f.sh);
      if (!started) { stage.innerHTML = (thumb(f) ? '<img alt="" src="' + esc(thumb(f)) + '">' : '') + '<button type="button" class="pgf-play" aria-label="Play">▶</button>'; return; }
      if (f.k === 'rm') {   // step 138: our own player for Root Moment videos; at the end → the next one
        stage.innerHTML = '<video playsinline webkit-playsinline autoplay preload="metadata" src="' + esc(stream(f)) + '"></video>'; fr = null;
        const v = stage.querySelector('video'); v.muted = !sound; v.playsInline = true; const pr = v.play(); if (pr && pr.catch) pr.catch(() => {});
        v.addEventListener('ended', () => { if (alive) go(1); }); return;
      }
      stage.innerHTML = '<iframe title="Wedding film" src="' + esc(url(f, sound)) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
      fr = stage.querySelector('iframe');
      fr.addEventListener('load', () => { try { fr.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'pgf', channel: 'widget' }), '*'); } catch (e) {} });
    }
    const go = d => { i = (i + d + films.length) % films.length; show(); };
    const onMsg = e => {   // YouTube says when a video ends → the next one (round and round)
      if (!fr || e.source !== fr.contentWindow) return; let d = e.data; if (typeof d === 'string') { try { d = JSON.parse(d); } catch (x) { return; } }
      const st = d && (d.event === 'onStateChange' ? d.info : d.event === 'infoDelivery' && d.info ? d.info.playerState : null);
      if (st === 0 && alive) go(1);
    };
    window.addEventListener('message', onMsg);
    node.addEventListener('click', ev => {
      if (ev.target.closest('.pgf-play')) { started = true; show(); }
      else if (ev.target.closest('.pgf-next')) { started = true; go(1); }
      else if (ev.target.closest('.pgf-prev')) { started = true; go(-1); }
      else if (ev.target.closest('.pgf-sound')) { sound = !sound; started = true; const b = node.querySelector('.pgf-sound'); b.textContent = sound ? 'Sound off' : 'Sound on'; b.setAttribute('aria-label', b.textContent);
        const vv = stage.querySelector('video'); if (vv) { vv.muted = !sound; return; }
        if (fr && films[i].k === 'yt') { try { fr.contentWindow.postMessage(JSON.stringify({ event: 'command', func: sound ? 'unMute' : 'mute', args: [] }), '*'); } catch (e) { show(); } } else show(); }
    });
    // starts quietly the first time it comes into view (light mode / reduced motion: waits for a tap)
    const still = document.documentElement.classList.contains('pg-lite') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || opts.still;
    let io = null;
    if (!still && 'IntersectionObserver' in window) { io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting) && !started) { started = true; show(); io.disconnect(); } }, { root: opts.scroller || null, threshold: 0.4 }); io.observe(node); }
    show();
    return { destroy() { alive = false; window.removeEventListener('message', onMsg); if (io) io.disconnect(); }, next: () => go(1), index: () => i };
  }
  // step 138: the films full screen, like a TV — from a template's film card (49-new-templates.js) or the Control Panel preview.
  // Starts with sound (the guest tapped), goes round the list, ✕ or Back closes it.
  function open(films, opts) {
    films = list(films); opts = opts || {};
    if (!films.length) { if (opts.owner && typeof showToast === 'function') showToast('Add your videos in Control Panel › Videos'); return null; }
    const box = document.createElement('div'); box.className = 'pgf-tv'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Wedding films');
    box.innerHTML = '<button type="button" class="pgf-tv-x" aria-label="Close">✕</button><div class="pgf-tv-in"></div>';
    document.body.appendChild(box); document.documentElement.classList.add('pgf-tv-open');
    const p = mount(box.querySelector('.pgf-tv-in'), films, { still: true });
    const play = box.querySelector('.pgf-sound'); if (play) play.click();   // the tap that opened it counts: start with sound
    let done = false;
    const close = () => { if (done) return; done = true; p.destroy(); box.remove(); document.documentElement.classList.remove('pgf-tv-open'); document.removeEventListener('keydown', key); window.removeEventListener('popstate', pop); if (history.state && history.state.pgfTv) history.back(); };
    const key = e => { if (e.key === 'Escape') close(); };
    const pop = () => { if (!done) { done = true; p.destroy(); box.remove(); document.documentElement.classList.remove('pgf-tv-open'); document.removeEventListener('keydown', key); window.removeEventListener('popstate', pop); } };
    box.querySelector('.pgf-tv-x').addEventListener('click', close);
    document.addEventListener('keydown', key);
    try { history.pushState({ pgfTv: 1 }, ''); window.addEventListener('popstate', pop); } catch (e) {}
    return { close, player: p };
  }
  window.PGFilms = { mount, open, list, thumb };
})();
