// Step 134 browser check: the new template editor (the 14 new templates), built on Deepak's mockup.
// Phone: the design first, five tools in a dock; tap words or a photo on the design to change them; Photos / Layers / Words slide in
// from the side; Look / More open under the design (never covering it); full-screen photo picker → full-screen Move & zoom;
// Layers shows / hides parts; the colour picker changes nothing until "Use this colour"; More keeps Motion, Logo and Find me.
// Laptop: design on the left, tools in a fixed right panel. Saved choices reach the backend. page errors: [].
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail, DRIVE } = require('./gas_mock');
const root = path.join(__dirname, '..'), FX = path.join(__dirname, 'fixtures'), files = fs.readdirSync(FX).filter(f => f.endsWith('.jpg'));
const W = 'NTEDITORWEDDING0000000134';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
[['NTEDITORHALDI00000000134', 'Haldi'], ['NTEDITORWEDDING00000134X', 'Wedding']].forEach(([id, n], k) => { DRIVE.folders[id] = { name: n, parent: W }; for (let i = 0; i < 6; i++) DRIVE.files['NE' + k + i] = { name: 'p' + i + '.jpg', parent: id, mime: 'image/jpeg' }; });
function login(email) { call('requestCode', { email }); const code = /code: (\d{6})/.exec(mail[mail.length - 1].subject)[1]; return call('verifyCode', { email, code }).token; }
const admin = login('adcmediaa@gmail.com');
const G = call('setGallery', { token: admin, orderId: call('queue', { token: admin }).recentDone[0].orderId, folderUrl: W, title: 'Anika & Rohan', eventDate: '2026-12-14' }).galleryId;
const ck = call('facesStatus', { token: admin, g: G }).gallery.coupleKey;
const bytesOf = (id) => { const n = parseInt(String(id).replace(/\D/g, ''), 10) || 0; return fs.readFileSync(path.join(FX, files[n % files.length])); };
global.__fetchBytes = bytesOf;

const srv = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api') { let b = ''; req.on('data', d => b += d); req.on('end', () => { const p = JSON.parse(b); res.end(JSON.stringify(call(p.action, p))); }); return; }
  if (req.url === '/app/config.js') { res.end("window.PG_CONFIG={apiUrl:'/api'}"); return; }
  let u = req.url.split('?')[0]; if (/^\/(g|c|ph|pg)\/[a-z0-9]+(\/[A-Za-z0-9_-]+)?$/.test(u)) u = '/app/gallery.html';
  fs.readFile(path.join(root, u), (e, d) => { if (e) { res.statusCode = 404; res.end(); } else { res.setHeader('Content-Type', u.endsWith('.html') ? 'text/html' : u.endsWith('.css') ? 'text/css' : u.endsWith('.json') ? 'application/json' : u.endsWith('.webp') ? 'image/webp' : 'text/javascript'); res.end(d); } });
}).listen(8971, '127.0.0.1', async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const shotDir = process.env.SHOTS || '';
  const shot = async (pg, n) => { if (shotDir) await pg.screenshot({ path: path.join(shotDir, n + '.png') }); };
  const openEditor = async (w, h, id) => {
    const pg = await b.newPage({ viewport: { width: w, height: h }, hasTouch: w < 700 }); pg.on('pageerror', e => errors.push(w + ': ' + e.message));
    await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });
    await pg.route('**fonts.g**', r => r.abort());
    await pg.goto('http://127.0.0.1:8961/g/'.replace('8961', '8971') + G + '?couple=' + ck);
    await pg.waitForFunction(() => window.PGControl && PGControl.role() === 'couple' && window.PGTemplateEditor, null, { timeout: 15000 });
    await pg.evaluate(i => PGTemplateEditor.open('tpl-nt-' + i), id);
    await pg.waitForSelector('.pgne iframe.pg-nt-frame', { timeout: 15000 });
    const fr = await (await pg.$('.pgne iframe.pg-nt-frame')).contentFrame();
    await fr.waitForFunction(() => document.documentElement.classList.contains('emb-ready') && document.querySelector('[data-pgw]') && document.querySelector('[data-pgk]'), null, { timeout: 15000 });
    await pg.waitForTimeout(400);
    return { pg, fr };
  };
  const rect = (pg, q) => pg.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, r: r.right }; }, q);
  const tune = pg => pg.evaluate(() => PGTemplateEditor.state().tune);
  try {
    // ---------------- phone 390 × 844 ----------------
    { const { pg, fr } = await openEditor(390, 844, 'v1r');
      ok(await pg.evaluate(() => document.querySelectorAll('.pgne-dock [data-ntab]').length === 5 && [...document.querySelectorAll('.pgne-dock [data-ntab]')].map(b => b.textContent.trim()).join(',') === 'Photos,Layers,Words,Look,More'), 'phone: five tools in the dock (Photos, Layers, Words, Look, More)');
      const st = await rect(pg, '.pgne-stage');
      ok(st && st.h > 844 * 0.6, 'phone: the design takes most of the screen (' + Math.round(st.h) + ' px)');
      ok(await pg.evaluate(() => ['.pgte-x', '.pgte-undo', '.pgte-redo', '.pgte-apply'].every(q => document.querySelector('.pgne-top ' + q))), 'phone: top bar has back, Undo, Redo and Apply');
      await shot(pg, 'phone-1-design');
      // tap words on the design → Words slides in at that box
      const key = await fr.evaluate(() => { const w = [...document.querySelectorAll('[data-pgw]')].find(e => e.getBoundingClientRect().height > 0 && /\w{3}/.test(e.textContent)); return w && w.getAttribute('data-pgw'); });
      await fr.evaluate(k => document.querySelector('[data-pgw="' + k + '"]').click(), key); await pg.waitForTimeout(400);
      const wd = await pg.evaluate(() => ({ side: document.querySelector('.pgne').classList.contains('pgne-side'), tab: PGTemplateEditor.state().tab, focus: document.activeElement && document.activeElement.dataset.tx }));
      ok(wd.side && wd.tab === 'words' && wd.focus === key, 'tap words on the design: Words opens from the side at that box (' + JSON.stringify(wd) + ')');
      ok(await fr.evaluate(k => document.querySelector('[data-pgw="' + k + '"]').classList.contains('pg-focus'), key), 'the tapped words are outlined on the design');
      await pg.keyboard.type('Our own words'); await pg.waitForTimeout(500);
      ok(await fr.evaluate(k => document.querySelector('[data-pgw="' + k + '"]').textContent === 'Our own words', key), 'typing changes the design at once');
      await pg.evaluate(() => document.activeElement.blur()); await pg.waitForTimeout(300);
      const t1 = await tune(pg);
      ok(t1.texts && t1.texts[key] === 'Our own words' && await pg.evaluate(() => !document.querySelector('.pgte-undo').disabled), 'leaving the box keeps the words (and Undo can bring the old ones back)');
      await shot(pg, 'phone-2-words');
      await pg.click('.pgne-done'); await pg.waitForTimeout(200);
      ok(await pg.evaluate(() => !document.querySelector('.pgne').classList.contains('pgne-open')), 'Done closes the side panel');
      // tap a photo on the design → full-screen picker → full-screen Move & zoom → Done
      await fr.evaluate(() => { const vp = document.getElementById('vp'); vp.scrollTop = 0; });
      const spot = await fr.evaluate(() => { const im = [...document.querySelectorAll('#vp img[data-ph]')].find(i => i.getBoundingClientRect().height > 40); im.click(); return im.getAttribute('data-ph'); });
      await pg.waitForSelector('.pgne-fs', { timeout: 5000 });
      const fsr = await rect(pg, '.pgne-fs');
      ok(fsr && fsr.w >= 389 && fsr.h >= 843, 'tap a photo: the photo picker fills the whole screen (' + JSON.stringify(fsr) + ')');
      const pick = await pg.evaluate(() => { const bt = [...document.querySelectorAll('.pgne-fsgrid [data-id]')].find(x => !x.classList.contains('on')); const id = bt.dataset.id; bt.click(); return id; });
      await pg.waitForSelector('.pgfr.pgfr-full', { timeout: 5000 });
      const frr = await rect(pg, '.pgfr.pgfr-full');
      ok(frr && frr.w >= 389 && frr.h >= 843 && await pg.evaluate(() => !!document.querySelector('.pgfr-backbtn')), 'then Move & zoom fills the whole screen, with a way back to the photos');
      const hold = await rect(pg, '.pgfr-hold');
      ok(hold && hold.h > 844 * 0.4, 'Move & zoom shows the photo big (' + Math.round(hold.h) + ' px high)');
      await shot(pg, 'phone-3-frame');
      await pg.evaluate(() => { const z = document.querySelector('.pgfr input[type=range]'); z.value = '1.6'; z.dispatchEvent(new Event('input', { bubbles: true })); });
      await pg.click('.pgfr-done'); await pg.waitForTimeout(500);
      const t2 = await tune(pg), slot = Object.keys(t2.photos || {}).find(k => t2.photos[k] === pick);
      ok(!!slot && t2.frame && t2.frame[slot] && t2.frame[slot].z === 1.6, 'Done: the chosen photo and its zoom are kept for that place (' + slot + ', from data-ph ' + spot + ')');
      // Photos tab: every place once (no doubles), tiles open the same picker
      await pg.click('[data-ntab="photos"]'); await pg.waitForTimeout(300);
      const keys = await pg.evaluate(() => [...document.querySelectorAll('.pgne-slots [data-slot]')].map(b => b.dataset.slot));
      ok(keys.length > 3 && new Set(keys).size === keys.length && !keys.includes('p58') && !keys.some(k => /^p20\d$/.test(k)), 'Photos: every photo place once — no doubles of the opening or event photos (' + keys.length + ')');
      await pg.click('.pgne-slots [data-slot]'); await pg.waitForSelector('.pgne-fs'); await pg.click('[data-fsx]'); await pg.waitForTimeout(200);
      ok(await pg.evaluate(() => !document.querySelector('.pgne-fs')), 'Cancel closes the picker and changes nothing');
      // Layers: show / hide
      await pg.click('[data-ntab="layers"]'); await pg.waitForTimeout(300);
      const lay = await pg.evaluate(() => [...document.querySelectorAll('.pgne-lays [data-eye]')].map(b => b.dataset.eye));
      ok(lay.length >= 4, 'Layers lists the parts of the page (' + lay.length + ')');
      ok(await pg.evaluate(() => !document.querySelector('.pgne-lays .pgne-grip, .pgne-lays [draggable]')), 'Layers: show / hide only (parts are not moved)');
      await pg.click('.pgne-lays [data-eye="' + lay[1] + '"]'); await pg.waitForTimeout(500);
      const t3 = await tune(pg);
      ok((t3.hide || []).includes(lay[1]) && await fr.evaluate(k => document.querySelector('[data-pgk="' + k + '"]').classList.contains('pg-hid'), lay[1]), 'the eye hides that part on the design');
      await pg.click('.pgne-lays [data-eye="' + lay[1] + '"]'); await pg.waitForTimeout(500);
      ok(!((await tune(pg)).hide || []).includes(lay[1]) && await fr.evaluate(k => !document.querySelector('[data-pgk="' + k + '"]').classList.contains('pg-hid'), lay[1]), 'tap again: the part is back');
      await pg.click('.pgne-lays [data-eye="' + lay[1] + '"]'); await pg.waitForTimeout(300);   // keep it hidden for the save check
      await shot(pg, 'phone-4-layers');
      // Look: opens UNDER the design (the design gets smaller, never covered); the colour picker changes nothing until "Use this colour"
      await pg.click('[data-ntab="look"]'); await pg.waitForTimeout(400);
      const pn = await rect(pg, '.pgne-panel'), st2 = await rect(pg, '.pgne-stage');
      ok(pn && st2 && pn.h <= 844 * 0.4 + 1 && st2.b <= pn.y + 1 && st2.h > 200, 'Look opens under the design: at most 40 % of the screen, and the design is not covered (' + Math.round(pn.h) + ' / ' + Math.round(st2.h) + ')');
      const before = JSON.stringify((await tune(pg)).colors || {});
      await pg.click('.pgne-cols [data-pick="bg"]'); await pg.waitForSelector('.pgne-cp');
      await pg.evaluate(() => { const r = document.querySelector('[data-hh]'); r.value = '200'; r.dispatchEvent(new Event('input', { bubbles: true })); }); await pg.waitForTimeout(400);
      const prev = await fr.evaluate(() => document.getElementById('screen').style.getPropertyValue('--bg').trim());
      ok(JSON.stringify((await tune(pg)).colors || {}) === before && /^#/.test(prev), 'moving the colour slider only previews it on the design — nothing is kept (' + prev + ')');
      await shot(pg, 'phone-5-colour');
      await pg.click('[data-cpx]'); await pg.waitForTimeout(300);
      ok(JSON.stringify((await tune(pg)).colors || {}) === before && await pg.evaluate(() => !document.querySelector('.pgne-cp')), 'Cancel: the colour goes back, nothing kept');
      await pg.click('.pgne-cols [data-pick="acc"]'); await pg.waitForSelector('.pgne-cp');
      await pg.click('.pgne-cpsw [data-sw="#2f5d50"]'); await pg.click('[data-cpok]'); await pg.waitForTimeout(400);
      ok(((await tune(pg)).colors || {}).light && (await tune(pg)).colors.light.acc === '#2f5d50', '"Use this colour" keeps it');
      // More: the same options as before — Motion, Logo, Find me
      await pg.click('[data-ntab="more"]'); await pg.waitForTimeout(300);
      ok(await pg.evaluate(() => ['motion', 'logo', 'findme'].every(k => document.querySelector('.pgne-panel [data-set="' + k + '"]')) && !!document.querySelector('.pgne-panel .pgte-reset')), 'More: Motion, Logo, Find me and Start again');
      await pg.click('[data-set="logo"] [data-v="center"]'); await pg.waitForTimeout(200);
      await pg.click('[data-set="findme"] [data-v="left"]'); await pg.waitForTimeout(300);
      const ch = await pg.evaluate(() => ({ hdr: document.querySelector('.pgne-hdr').className, fm: document.querySelector('.pgne-fm').classList.contains('left'), t: PGTemplateEditor.state().tune }));
      ok(/lg-center/.test(ch.hdr) && ch.fm && ch.t.header.logo === 'center' && ch.t.findme === 'left', 'Logo Centre and Find me Left show on the design at once');
      // no horizontal spill, tap targets 44 px
      const ux = await pg.evaluate(() => ({ over: document.documentElement.scrollWidth > innerWidth + 1, small: [...document.querySelectorAll('.pgne button')].filter(x => { const r = x.getBoundingClientRect(); return r.width && r.height && (r.height < 43.5 || r.width < 43.5) && !x.closest('.pgne-slot,.pgne-lname'); }).map(x => x.className || x.textContent).slice(0, 5) }));
      ok(!ux.over && !ux.small.length, 'phone: nothing wider than the screen, every button at least 44 px (' + JSON.stringify(ux) + ')');
      // Save → the choices reach the backend
      await pg.click('.pgte-save'); await pg.waitForFunction(() => PGTemplateEditor.state() && !PGTemplateEditor.state().dirty, null, { timeout: 8000 });
      const v = call('getGallery', { g: G, coupleKey: ck }).gallery.versions['tpl-nt-v1r'].story;
      ok(v && v.texts[key] === 'Our own words' && v.photos[slot] === pick && v.frame[slot].z === 1.6 && v.hide.includes(lay[1]) && v.colors.light.acc === '#2f5d50' && v.header.logo === 'center' && v.findme === 'left',
        'Save keeps words, photo, zoom, hidden part, colour, logo place and Find me side');
      await pg.close(); }
    // ---------------- laptop 1280 × 800 ----------------
    { const { pg } = await openEditor(1280, 800, 'g5');
      const st = await rect(pg, '.pgne-stage'), pn = await rect(pg, '.pgne-panel'), dk = await rect(pg, '.pgne-dock');
      ok(st && pn && pn.x >= st.r - 1 && pn.w >= 340 && pn.w <= 380 && st.w >= 860 && dk.x >= st.r - 1, 'laptop: the design on the left, the tools in a fixed right panel (' + Math.round(st.w) + ' + ' + Math.round(pn.w) + ')');
      ok(await pg.evaluate(() => getComputedStyle(document.querySelector('.pgne-scrim')).display === 'none' && getComputedStyle(document.querySelector('.pgne-done')).display === 'none'), 'laptop: nothing floats over the design');
      await pg.click('[data-ntab="layers"]'); await pg.waitForTimeout(300);
      const st2 = await rect(pg, '.pgne-stage');
      ok(Math.abs(st2.w - st.w) < 2, 'laptop: opening a tool does not cover or shrink the design');
      await shot(pg, 'laptop-1-layers');
      await pg.close(); }
    // ---------------- step 135: Light / Dark on the new templates (editor and guest Hub) ----------------
    { const { pg, fr } = await openEditor(390, 844, 'v1r');
      const bg = () => fr.evaluate(() => getComputedStyle(document.getElementById('screen')).getPropertyValue('--bg').trim().toLowerCase());
      const light = await bg();
      await pg.click('[data-ntab="look"]'); await pg.waitForTimeout(300); await pg.click('[data-set="dark"] [data-v="dark"]'); await pg.waitForTimeout(800);
      const dark = await bg();
      ok(light && dark && light !== dark, 'editor: Look › Dark really turns the design dark (' + light + ' → ' + dark + ')');
      // a collection's photo opens only that collection, at the photo chosen now
      await pg.click('[data-ntab="photos"]'); await pg.waitForTimeout(300);
      await pg.click('.pgne-slots [data-slot="ev-1"]'); await pg.waitForSelector('.pgne-fs');
      const heads = await pg.evaluate(() => [...document.querySelectorAll('.pgne-fslist h6')].map(h => h.textContent));
      ok(heads.length === 1 && heads[0] === 'Wedding', 'a collection photo (Wedding) opens only that collection (' + JSON.stringify(heads) + ')');
      const last = await pg.evaluate(() => { const b = [...document.querySelectorAll('.pgne-fsgrid [data-id]')].pop(); const id = b.dataset.id; b.click(); return id; });
      await pg.waitForSelector('.pgfr.pgfr-full'); await pg.click('.pgfr-done'); await pg.waitForTimeout(500);
      await pg.click('.pgne-slots [data-slot="ev-1"]'); await pg.waitForSelector('.pgne-fs'); await pg.waitForTimeout(200);
      const at = await pg.evaluate(id => { const b = document.querySelector('.pgne-fsgrid [data-id="' + id + '"]'), l = document.querySelector('.pgne-fslist').getBoundingClientRect(), r = b.getBoundingClientRect(); return { on: b.classList.contains('on'), seen: r.top >= l.top - 1 && r.bottom <= l.bottom + 1 }; }, last);
      ok(at.on && at.seen, 'opening it again shows the chosen photo, marked and in view (' + JSON.stringify(at) + ')');
      await pg.click('[data-fsx]');
      await pg.close();
      // guest Hub: the app's Light / Dark button turns the template dark too
      call('coupleLook', { g: G, coupleKey: ck, layout: 'tpl-nt-v1r' });
      const gp = await b.newPage({ viewport: { width: 390, height: 844 } }); gp.on('pageerror', e => errors.push('hub: ' + e.message));
      await gp.route('https://lh3.googleusercontent.com/**', r => r.fulfill({ contentType: 'image/jpeg', body: bytesOf(1) })); await gp.route('**fonts.g**', r => r.abort());
      await gp.addInitScript(() => { try { localStorage.setItem('pg_theme', 'light'); } catch (e) {} });
      await gp.goto('http://127.0.0.1:8971/g/' + G); await gp.waitForSelector('iframe.pg-nt-frame', { timeout: 15000 });
      const hf = await (await gp.$('iframe.pg-nt-frame')).contentFrame(); await hf.waitForFunction(() => document.documentElement.classList.contains('emb-ready'), null, { timeout: 15000 });
      const hb = () => hf.evaluate(() => getComputedStyle(document.getElementById('screen')).getPropertyValue('--bg').trim().toLowerCase());
      const h1 = await hb(); await gp.evaluate(() => document.documentElement.setAttribute('data-tkg-theme', 'dark')); await gp.waitForTimeout(800); const h2 = await hb();
      ok(h1 && h2 && h1 !== h2 && h2 === dark, 'guest Hub: switching the app to Dark turns the template dark too (' + h1 + ' → ' + h2 + ')');
      await gp.close(); }
    // ---------------- step 135: Free Canvas in the new editor (parts move, add a part, fonts, videos, Calm, colour picker) ----------------
    { const pg = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true }); pg.on('pageerror', e => errors.push('canvas: ' + e.message));
      await pg.route('https://lh3.googleusercontent.com/**', r => r.fulfill({ contentType: 'image/jpeg', body: bytesOf(2) })); await pg.route('**fonts.g**', r => r.abort());
      await pg.goto('http://127.0.0.1:8971/g/' + G + '?couple=' + ck); await pg.waitForFunction(() => window.PGControl && PGControl.role() === 'couple' && window.PGTemplateEditor, null, { timeout: 15000 });
      await pg.evaluate(() => PGTemplateEditor.open('canvas-quiet')); await pg.waitForSelector('.pgne .pgte-scroll'); await pg.waitForTimeout(1500);
      ok(await pg.evaluate(() => document.querySelectorAll('.pgne-dock [data-ntab]').length === 5 && !document.querySelector('.pgte-tabs')), 'Free Canvas opens in the new editor (same five tools)');
      await pg.click('[data-ntab="layers"]'); await pg.waitForTimeout(400);
      const rows = await pg.evaluate(() => [...document.querySelectorAll('.pgte-order .pgte-orow')].map(r => r.dataset.okey));
      ok(rows.length >= 3 && await pg.evaluate(() => document.querySelectorAll('.pgte-order .pgne-grip').length >= 3 && !!document.querySelector('.pgte-addkit')), 'Free Canvas › Layers: parts can still be dragged up and down (⠿) and "Add a part" is there (' + rows.length + ')');
      // drag the second part above the first
      const g2 = await pg.evaluate(() => { const r = document.querySelectorAll('.pgte-order .pgne-grip')[1].getBoundingClientRect(); const t = document.querySelectorAll('.pgte-order .pgte-orow')[0].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, ty: t.y + 4 }; });
      await pg.mouse.move(g2.x, g2.y); await pg.mouse.down(); await pg.mouse.move(g2.x, g2.ty, { steps: 6 }); await pg.mouse.up(); await pg.waitForTimeout(600);
      const sec = ((await tune(pg)).sections || []).map(q => q.k);
      await shot(pg, 'canvas-1-layers');
      ok(sec[0] === rows[1] && sec[1] === rows[0], 'dragging a part moves it (' + JSON.stringify(sec.slice(0, 2)) + ')');
      await pg.click('[data-ntab="look"]'); await pg.waitForTimeout(400);
      ok(await pg.evaluate(() => document.querySelectorAll('.pgne-cols [data-pick]').length >= 2 && !document.querySelector('.pgne-panel input[type=color]') && !!document.querySelector('.pgne-fonts .pgte-fontrow')), 'Free Canvas › Look: colours open the new colour picker, fonts are still there');
      const k = await pg.evaluate(() => document.querySelector('.pgne-cols [data-pick]').dataset.pick);
      await pg.click('.pgne-cols [data-pick="' + k + '"]'); await pg.waitForSelector('.pgne-cp');
      await pg.evaluate(() => { const r = document.querySelector('[data-ll]'); r.value = '30'; r.dispatchEvent(new Event('input', { bubbles: true })); }); await pg.waitForTimeout(500);
      await shot(pg, 'canvas-2-colour');
      ok(!((await tune(pg)).colors), 'Free Canvas: moving the colour slider keeps nothing yet');
      await pg.click('[data-cpok]'); await pg.waitForTimeout(800);
      ok(!!(((await tune(pg)).colors || {}).light || {})[k], '"Use this colour" keeps it (' + k + ')');
      await pg.click('[data-ntab="more"]'); await pg.waitForTimeout(300);
      ok(await pg.evaluate(() => !!document.querySelector('[data-set="motion"] [data-v="calm"]') && !!document.querySelector('[data-film-add]') && !!document.querySelector('[data-set="findme"] [data-v="off"]')), 'Free Canvas › More: Motion (with Calm), Your videos and Find me (with Off)');
      await pg.close(); }
    // ---------------- step 135: Living Story and Editorial Album: the new editor, Look with colours, Light / Dark ----------------
    for (const id of ['story-living', 'story-editorial']) {
      const pg = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true }); pg.on('pageerror', e => errors.push(id + ': ' + e.message));
      await pg.route('https://lh3.googleusercontent.com/**', r => r.fulfill({ contentType: 'image/jpeg', body: bytesOf(3) })); await pg.route('**fonts.g**', r => r.abort());
      await pg.addInitScript(() => { try { localStorage.setItem('pg_theme', 'light'); } catch (e) {} });
      await pg.goto('http://127.0.0.1:8971/g/' + G + '?couple=' + ck); await pg.waitForFunction(() => window.PGControl && PGControl.role() === 'couple' && window.PGTemplateEditor, null, { timeout: 15000 });
      await pg.evaluate(i => PGTemplateEditor.open(i), id); await pg.waitForSelector('.pgne .pgte-scroll'); await pg.waitForTimeout(1500);
      const nm = id === 'story-living' ? 'Living Story' : 'Editorial Album';
      ok(await pg.evaluate(() => document.querySelectorAll('.pgne-dock [data-ntab]').length === 5), nm + ' opens in the new editor');
      await pg.click('[data-ntab="layers"]'); await pg.waitForTimeout(300);
      ok(await pg.evaluate(() => document.querySelectorAll('.pgte-order .pgne-grip').length >= 2), nm + ' › Layers: parts can be dragged and hidden as before');
      await pg.click('[data-ntab="look"]'); await pg.waitForTimeout(300);
      const cols = await pg.evaluate(() => [...document.querySelectorAll('.pgne-cols [data-pick]')].map(b => b.dataset.pick).join(','));
      ok(cols === 'bg,card,ink,acc' && await pg.evaluate(() => !!document.querySelector('[data-set="dark"] [data-v="dark"]')), nm + ' › Look: Light / Dark and four colours (' + cols + ')');
      const pbg = () => pg.evaluate(() => getComputedStyle(document.querySelector('.pgte-scroll.pg-paint-story, .pgte-scroll .pg-paint-story')).getPropertyValue('--bg-cream').trim().toLowerCase());
      await pg.click('.pgne-cols [data-pick="bg"]'); await pg.waitForSelector('.pgne-cp'); await pg.click('.pgne-cpsw [data-sw="#2f5d50"]'); await pg.waitForTimeout(600);
      ok(await pbg() === '#2f5d50' && !((await tune(pg)).colors), nm + ': the picker previews the colour on the design, nothing kept yet');
      await pg.click('[data-cpok]'); await pg.waitForTimeout(900);
      await shot(pg, id + '-colour');
      ok(((((await tune(pg)).colors || {}).light) || {}).bg === '#2f5d50' && await pbg() === '#2f5d50', nm + ': "Use this colour" keeps it and the design shows it');
      await pg.click('[data-set="dark"] [data-v="dark"]'); await pg.waitForTimeout(1200);
      await shot(pg, id + '-dark');
      const dk = await pbg();
      ok(dk && dk !== '#2f5d50' && dk !== '#f6efea', nm + ': Look › Dark turns the design dark (' + dk + ')');
      await pg.click('.pgte-apply'); await pg.waitForTimeout(1500);
      await pg.close();
      // guest Hub: the couple's colour, and the app's Dark button
      const gp = await b.newPage({ viewport: { width: 390, height: 844 } }); gp.on('pageerror', e => errors.push(id + ' hub: ' + e.message));
      await gp.route('https://lh3.googleusercontent.com/**', r => r.fulfill({ contentType: 'image/jpeg', body: bytesOf(3) })); await gp.route('**fonts.g**', r => r.abort());
      await gp.addInitScript(() => { try { localStorage.setItem('pg_theme', 'light'); localStorage.setItem('pg_storyq_' + location.pathname.split('/')[2], '1'); } catch (e) {} });
      await gp.goto('http://127.0.0.1:8971/g/' + G); await gp.waitForSelector('#pgStory.pg-paint-story', { timeout: 15000 }); await gp.waitForTimeout(600);
      const hv = () => gp.evaluate(() => getComputedStyle(document.querySelector('#pgStory')).getPropertyValue('--bg-cream').trim().toLowerCase());
      const l1 = await hv(); await gp.evaluate(() => document.documentElement.setAttribute('data-tkg-theme', 'dark')); await gp.waitForTimeout(600); const d1 = await hv();
      ok(l1 === '#2f5d50' && d1 && d1 !== '#2f5d50', nm + ' guest Hub: the couple\'s colour shows, and Dark changes it (' + l1 + ' → ' + d1 + ')');
      await gp.close();
    }
    // ---------------- step 136: a reel style made for an event plays that event's photos ----------------
    { const pg = await b.newPage({ viewport: { width: 390, height: 844 } }); pg.on('pageerror', e => errors.push('reel: ' + e.message));
      await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); }); await pg.route('**fonts.g**', r => r.abort());
      await pg.goto('http://127.0.0.1:8971/g/' + G + '?couple=' + ck); await pg.waitForFunction(() => window.PGControl && PGControl.role() === 'couple' && typeof GALLERY !== 'undefined' && GALLERY.events, null, { timeout: 15000 });
      await pg.evaluate(() => pgOpenReel(GALLERY.events.flatMap(e => e.photos), true)); await pg.waitForFunction(() => window.PGReel && PGReel.state() && PGReel.state().view === 'inspo', null, { timeout: 20000 });
      const first = await pg.evaluate(() => PGReel.photoIds());
      const k = await pg.evaluate(() => PGReel.styles.find(x => PGReel.forOf(x).indexOf('wedding') > -1 && PGReel.forOf(x).indexOf('haldi') < 0));
      await pg.evaluate(x => document.querySelector('.re-ins[data-style="' + x + '"]').scrollIntoView(), k); await pg.waitForTimeout(2500);
      const now = await pg.evaluate(() => PGReel.photoIds()), wed = await pg.evaluate(() => GALLERY.events.find(e => /wedding/i.test(e.name)).photos.map(p => p.id));
      ok(first.some(id => wed.indexOf(id) < 0) && now.length && now.every(id => wed.indexOf(id) > -1), 'Reel Edits: a Wedding style plays the Wedding photos, not the first (Haldi) photos (' + k + ': ' + now.slice(0, 3) + ')');
      await pg.close(); }
    // ---------------- step 140 (Deepak's video, 4 Dec): Make a reel from the burger menu — the styles don't all show the same photos ----------------
    { const pg = await b.newPage({ viewport: { width: 390, height: 844 } }); pg.on('pageerror', e => errors.push('reel menu: ' + e.message));
      await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); }); await pg.route('**fonts.g**', r => r.abort());
      await pg.goto('http://127.0.0.1:8971/g/' + G + '?couple=' + ck); await pg.waitForFunction(() => window.PGControl && PGControl.role() === 'couple' && typeof GALLERY !== 'undefined' && GALLERY.events && window.pgOpenReelStyles, null, { timeout: 15000 });
      await pg.evaluate(() => pgOpenReelStyles()); await pg.waitForFunction(() => window.PGReel && PGReel.state() && PGReel.state().view === 'inspo', null, { timeout: 20000 });
      ok(await pg.evaluate(() => PGReel.state().choose === true), 'Make a reel: the couple/guest picks the reel\'s photos (not the first 7)');
      const sets = [];
      for (const k of await pg.evaluate(() => PGReel.styles.filter(x => !PGReel.forOf(x).some(f => /haldi|mehendi|sangeet|wedding|baraat|reception/.test(f))).slice(0, 3).concat(['BACK']))) {
        if (k === 'BACK') { const k0 = sets[0].split(':')[0]; await pg.evaluate(x => document.querySelector('.re-ins[data-style="' + x + '"]').scrollIntoView(), k0); await pg.waitForTimeout(1500); ok((await pg.evaluate(() => PGReel.photoIds())).join(',') === sets[0].split(':')[1], 'Reel Edits: scrolling back to a style shows its own photos again'); continue; }
        await pg.evaluate(x => document.querySelector('.re-ins[data-style="' + x + '"]').scrollIntoView(), k); await pg.waitForTimeout(2200); sets.push(k + ':' + (await pg.evaluate(() => PGReel.photoIds())).join(','));
      }
      ok(sets.length >= 3 && new Set(sets.map(x => x.split(':')[1])).size === sets.length, 'Reel Edits: each style shows its own photos (' + sets.map(x => x.split(',').slice(0, 2).join('+')).join(' | ') + ')');
      await pg.close(); }
    // ---------------- step 136: Quick settings — Settings › Colours opens the Hub template's editor at Look ----------------
    { call('coupleLook', { g: G, coupleKey: ck, layout: 'tpl-nt-v1r' });
      const pg = await b.newPage({ viewport: { width: 390, height: 844 } }); pg.on('pageerror', e => errors.push('quick: ' + e.message));
      await pg.route('https://lh3.googleusercontent.com/**', r => r.fulfill({ contentType: 'image/jpeg', body: bytesOf(1) })); await pg.route('**fonts.g**', r => r.abort());
      await pg.goto('http://127.0.0.1:8971/g/' + G + '?couple=' + ck); await pg.waitForFunction(() => window.PGControl && PGControl.role() === 'couple', null, { timeout: 15000 });
      await pg.evaluate(() => PGControl.open()); await pg.waitForSelector('.pgcp-quick [data-quick="look"]', { timeout: 8000 });
      const qb = await pg.evaluate(() => [...document.querySelectorAll('.pgcp-quick [data-quick]')].map(b => [b.textContent, Math.round(b.getBoundingClientRect().height)]));
      ok(qb.length === 5 && qb[4][0] === 'Videos' && qb.every(x => x[1] >= 44), 'Settings: Quick settings — Colours, Photos, Words, Layers, Videos (' + JSON.stringify(qb) + ')');
      await pg.click('.pgcp-quick [data-quick="look"]'); await pg.waitForSelector('.pgne iframe.pg-nt-frame', { timeout: 10000 }); await pg.waitForTimeout(500);
      const st = await pg.evaluate(() => ({ id: PGTemplateEditor.state().id, tab: PGTemplateEditor.state().tab, open: document.querySelector('.pgne').classList.contains('pgne-open'), cols: document.querySelectorAll('.pgne-cols [data-pick]').length }));
      ok(st.id === 'tpl-nt-v1r' && st.tab === 'look' && st.open && st.cols >= 3, 'Colours opens the Hub template straight at Look — one tap (' + JSON.stringify(st) + ')');
      await pg.click('.pgte-x'); await pg.waitForTimeout(600);
      ok(await pg.evaluate(() => !!document.querySelector('.pgcp-sheet')), 'Back returns to Settings');
      await pg.close(); }
    // ---------------- step 137: iPhone — the address bar moving (height only) must not redraw a collection from its first photo ----------------
    { const pg = await b.newPage({ viewport: { width: 390, height: 844 } }); pg.on('pageerror', e => errors.push('grid: ' + e.message));
      await pg.route('https://lh3.googleusercontent.com/**', r => r.fulfill({ contentType: 'image/jpeg', body: bytesOf(1) })); await pg.route('**fonts.g**', r => r.abort());
      await pg.goto('http://127.0.0.1:8971/g/' + G + '?couple=' + ck); await pg.waitForFunction(() => typeof GALLERY !== 'undefined' && GALLERY.events && window.pgOpenEvent, null, { timeout: 15000 });
      await pg.evaluate(() => pgOpenEvent(GALLERY.events[0].name)); await pg.waitForTimeout(1200);
      const mark = await pg.evaluate(() => { const im = document.querySelector('#view-event img'); if (!im) return false; im.dataset.keep = 'x'; return true; });
      await pg.setViewportSize({ width: 390, height: 760 }); await pg.waitForTimeout(400); await pg.setViewportSize({ width: 390, height: 844 }); await pg.waitForTimeout(400);
      ok(mark && await pg.evaluate(() => !!document.querySelector('#view-event img[data-keep="x"]')), 'iPhone address bar (height only): the collection is not drawn again from the first photo');
      await pg.setViewportSize({ width: 430, height: 844 }); await pg.waitForTimeout(400);
      ok(await pg.evaluate(() => !document.querySelector('#view-event img[data-keep="x"]')), 'a new width (turning the phone) still lays the grid out again');
      await pg.close(); }
    // ---------------- other phones: 375 × 667 and 430 × 932 ----------------
    for (const [w, h] of [[375, 667], [430, 932]]) {
      const { pg } = await openEditor(w, h, 'w1');
      await pg.click('[data-ntab="more"]'); await pg.waitForTimeout(300);
      const pn = await rect(pg, '.pgne-panel'), st = await rect(pg, '.pgne-stage');
      const ux = await pg.evaluate(() => ({ over: document.documentElement.scrollWidth > innerWidth + 1, tiny: [...document.querySelectorAll('.pgne *')].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 11 && e.getBoundingClientRect().height).length }));
      ok(pn.h <= h * 0.4 + 1 && st.b <= pn.y + 1 && !ux.over && !ux.tiny, w + ' × ' + h + ': More under the design, nothing spills, no text under 11 px (' + JSON.stringify(ux) + ')');
      await pg.close();
    }
  } catch (e) { ok(false, 'crashed: ' + e.message); }
  console.log('page errors: ' + JSON.stringify(errors)); ok(errors.length === 0, 'no page errors');
  await b.close(); srv.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
});
