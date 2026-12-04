// Opens the reel maker (app/reel.js).
// Part of the wedding gallery (app/gallery.html). Files load in number order; features hook into the core with pgAfter / pgBefore.
let pgReelLoad = null;
function pgOpenReel(photos, choose, start) {   // start (step 98): the collection the photo picker opens on, e.g. 'Your photos'
  photos = (photos || []).filter(Boolean);
  if (!photos.length) { showToast('No photos to make a reel'); return; }
  if (!pgReelLoad) pgReelLoad = new Promise((res, rej) => { const s = document.createElement('script'); s.src = '/app/reel.js'; s.onload = res; s.onerror = () => { pgReelLoad = null; rej(new Error('Could not open the reel maker. Check the internet.')); }; document.head.appendChild(s); });
  pgReelLoad.then(() => PGReel.open({ photos: photos.map(p => ({ id: p.id })), choose: !!choose, start: start || '', demo: !!GALLERY.demo, title: GALLERY.title, date: pgDate(GALLERY.eventDate), studio: GALLERY.studio, api: pgApi,
    collections: (GALLERY.personal || []).concat(GALLERY.events || []).concat((GALLERY.root || []).length ? [{ name: 'Root Moment', photos: GALLERY.root }] : []).map(c => ({ name: c.name, photos: c.photos.map(p => ({ id: p.id })) })) }))
    .then(() => {
      // step 83: the faces we already read keep people in view when a photo is framed in the reel (same as Post Edits).
      // The reel opens at once; the faces arrive a moment later. All photos, so ones chosen later in the picker get them too.
      if (!GALLERY.faceSearch) return;
      (window.pgFaceBoxes ? Promise.resolve(window.pgFaceBoxes) : pgApi('faceBoxes').then(r => {
        const m = {}; Object.keys(r.boxes || {}).forEach(id => { m[id] = r.boxes[id].map(b => b.map(v => v / 1000)); }); return (window.pgFaceBoxes = m);
      })).then(m => PGReel.setFaces(m)).catch(() => {});   // no faces: the reel works as before
    })
    .catch(e => showToast(e.message));
}
document.getElementById('fmReel').addEventListener('click', () => {
  const set = (GALLERY.personal || []).find(e => e.name === 'Your photos') || (GALLERY.personal || [])[0];
  document.getElementById('fmClose').click();
  pgOpenReel(set ? set.photos : [], true, set ? set.name : '');   // step 98: you choose the reel's photos (up to 80) — none are picked for you
});
document.getElementById('fmPost').addEventListener('click', () => {
  const set = (GALLERY.personal || []).find(e => e.name === 'Your photos') || (GALLERY.personal || [])[0];
  document.getElementById('fmClose').click();
  pgOpenPost((set ? set.photos : []).slice(0, 10));
});
// step 140: Make a reel (Hub button and the burger menu): a mix from every event shows the styles; the couple/guest picks the reel's photos
function pgOpenReelStyles() {
  const pools = (GALLERY.events || []).map(e => pgShuffle(e.photos)), pick = [];
  while (pick.length < 12 && pools.some(p => p.length)) pools.forEach(p => { if (p.length && pick.length < 12) pick.push(p.shift()); });
  pgOpenReel(pick.length ? pick : (GALLERY.root || []), true);
}
window.pgOpenReelStyles = pgOpenReelStyles;
document.getElementById('pghReel').addEventListener('click', pgOpenReelStyles);
