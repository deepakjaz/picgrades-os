// Step 110: photos keep faces in the frame. When a photo loads into a cropped frame (cards that change their photo, covers,
// a template's photos) and nobody framed it by hand, it is centred on the faces read for this wedding — like reels already do.
// Uses the same face boxes as Reel / Post Edits (pgApi('faceBoxes')), loaded once; nothing is stored.
(function pgFaceFocus() {
  let boxes = window.pgFaceBoxes || null, asked = false;
  const waiting = new Set();
  const idOf = img => img.dataset.photo || img.dataset.pid || img.dataset.photoId || ((String(img.currentSrc || img.src).match(/googleusercontent\.com\/d\/([^=?/]+)/) || [])[1] || '');
  // step 147 (Deepak: legs only, half bodies without heads in Living Story / Editorial): a frame that changes its photo
  // is framed again for each new photo (before, the first photo's framing stayed). All faces are kept in view when they fit;
  // a photo with no faces read yet keeps its upper part (where heads are) instead of the middle.
  function place(img, noFaces) {
    if (img.dataset.framed || img.closest('[data-framed]')) return;
    if (img.style.objectPosition && img.dataset.auto !== '1') return;   // framed by the couple / the template
    if (getComputedStyle(img).objectFit !== 'cover') return;
    const B = window.pgFaceBoxes || boxes, id = idOf(img), f = id && B && B[id];
    const nw = img.naturalWidth || 0, nh = img.naturalHeight || 0, bw = img.clientWidth || 0, bh = img.clientHeight || 0;
    let pos = '';
    if (f && f.length) {
      const big = f.slice().sort((a, b) => b[2] * b[3] - a[2] * a[3])[0], bigA = big[2] * big[3];
      const keep = f.filter(b => b[2] * b[3] >= bigA * 0.25);   // the main people, not tiny faces far behind
      const x0 = Math.min(...keep.map(b => b[0])), x1 = Math.max(...keep.map(b => b[0] + b[2])), y0 = Math.min(...keep.map(b => b[1])), y1 = Math.max(...keep.map(b => b[1] + b[3]));
      const cx = Math.max(0, Math.min(1, (x0 + x1) / 2)), cy = Math.max(0, Math.min(1, (y0 + y1) / 2 + (y1 - y0) * 0.6));   // a little below the faces: shoulders too, never cut at the chin
      // object-position works on the part that does not fit: turn the centre we want into that percentage
      const sc = nw && nh && bw && bh ? Math.max(bw / nw, bh / nh) : 0, vw = sc ? bw / (nw * sc) : 1, vh = sc ? bh / (nh * sc) : 1;
      const px = vw < 1 ? Math.max(0, Math.min(1, (cx - vw / 2) / (1 - vw))) : 0.5;
      const top = Math.min(y0 - 0.06, cy - vh / 2), py = vh < 1 ? Math.max(0, Math.min(1, Math.max(0, top) / (1 - vh))) : 0.5;   // the top of the faces stays in the frame
      pos = +(px * 100).toFixed(1) + '% ' + +(py * 100).toFixed(1) + '%';
    } else if (noFaces) {
      const css = getComputedStyle(img).objectPosition;   // a template's own framing (e.g. Living Story's 50% 30%) stays
      if (img.dataset.auto !== '1' && css && css !== '50% 50%') return;
      pos = nw && nh && bw && bh && nh / nw > bh / bw * 1.05 ? '50% 18%' : '';   // taller than its frame: keep the heads
      if (!pos && img.dataset.auto === '1') { img.style.objectPosition = ''; delete img.dataset.auto; return; }   // a new wide photo: back to normal
    }
    if (!pos) return;
    img.style.objectPosition = pos; img.dataset.auto = '1';
    if (img.style.transformOrigin) img.style.transformOrigin = pos;
  }
  function load() {
    if (asked || boxes || typeof pgApi !== 'function' || !window.GALLERY || GALLERY.demo) return; asked = true;
    pgApi('faceBoxes').then(r => { const m = {}; Object.keys((r && r.boxes) || {}).forEach(id => { m[id] = r.boxes[id].map(b => b.map(v => v / 1000)); });
      boxes = window.pgFaceBoxes = window.pgFaceBoxes || m; waiting.forEach(place); waiting.clear(); }).catch(() => {});
  }
  document.addEventListener('load', ev => {
    const img = ev.target; if (!img || img.tagName !== 'IMG' || !idOf(img) || /^demo:/.test(idOf(img))) return;
    place(img, true);   // step 147: straight away (heads kept), the faces refine it when they arrive
    if (boxes || window.pgFaceBoxes) { boxes = boxes || window.pgFaceBoxes; place(img); } else { waiting.add(img); load(); }
  }, true);
  window.PGFaceFocus = { place, ready: () => !!boxes };
})();
