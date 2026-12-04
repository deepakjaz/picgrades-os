// Browser test (step 151): the slideshow shows only the photos — the filmstrip, the icons and the bars hide while it plays and
// come back when it stops (a tap or a key). Phone and laptop. Fictional wedding.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail, DRIVE } = require('./gas_mock');
const root = path.join(__dirname, '..'), FX = path.join(__dirname, 'fixtures'), files = fs.readdirSync(FX).filter(f => f.endsWith('.jpg'));
const W = 'SLIDESHOWWEDDING000151';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
[['SLIDESHOWHALDI00000151', 'Haldi'], ['SLIDESHOWWEDEV00000151', 'Wedding']].forEach(([id, n], k) => { DRIVE.folders[id] = { name: n, parent: W }; for (let i = 0; i < 6; i++) DRIVE.files['SS' + k + i] = { name: 'p' + i + '.jpg', parent: id, mime: 'image/jpeg' }; });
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
}).listen(8981, '127.0.0.1', async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  try {
    for (const [w, hgt] of [[1440, 900], [390, 844]]) {
      const pg = await b.newPage({ viewport: { width: w, height: hgt } }); pg.on('pageerror', e => errors.push(e.message));
      await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); }); await pg.route('**fonts.g**', r => r.abort());
      await pg.goto('http://127.0.0.1:8981/g/' + G + '?couple=' + ck); await pg.waitForFunction(() => typeof openCollection === 'function' && typeof GALLERY !== 'undefined' && (GALLERY.events || []).length && window.PGPlay, null, { timeout: 20000 });
      await pg.evaluate(() => { if (window.pgViewerClassic) localStorage.setItem('pg_viewer', 'live'); openCollection(GALLERY.events[0].name, 0); }); await pg.waitForTimeout(900);
      const seen = () => pg.evaluate(() => ['.mk-filmstrip-rail', '#pgvTop', '#pgvBar', '.tkg-global-nav'].map(s => { const e = document.querySelector(s); const cs = e && getComputedStyle(e), r = e && e.getBoundingClientRect(); return e && r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0' ? s : ''; }).filter(Boolean));
      const before = await seen(), tag = w > 800 ? 'laptop' : 'phone';
      await pg.evaluate(() => PGPlay.play()); await pg.waitForTimeout(700);
      const during = await seen(); if (process.env.SHOT) await pg.screenshot({ path: '/tmp/play_' + tag + '.jpg', type: 'jpeg', quality: 50 });
      ok(before.length >= 2 && during.length === 0, tag + ': while it plays only the photo shows (before ' + before.join(',') + ' · during ' + (during.join(',') || 'nothing') + ')');
      await pg.keyboard.press('Space'); await pg.waitForTimeout(600);
      const after = await seen();
      ok(!(await pg.evaluate(() => PGPlay.playing())) && after.join() === before.join(), tag + ': a key stops it and everything comes back (' + after.join(',') + ')');
      await pg.evaluate(() => PGPlay.play()); await pg.waitForTimeout(500); await pg.mouse.click(w / 2, hgt / 2); await pg.waitForTimeout(600);
      const tap = await seen();
      ok(!(await pg.evaluate(() => PGPlay.playing())) && tap.join() === before.join(), tag + ': a tap stops it and everything comes back (' + tap.join(',') + ')');
      await pg.close();
    }
  } catch (e) { ok(false, 'test crashed: ' + e.message); }
  ok(!errors.length, 'page errors: ' + JSON.stringify(errors.slice(0, 3)));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
});
