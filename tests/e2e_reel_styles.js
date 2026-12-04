// Browser test (step 141, Deepak's phone test): open Reel Edits from the burger menu, watch the first style for a few seconds, swipe
// to the next — it must show ITS photos, not the photos of the style before. The server is slow here on purpose (like Apps Script
// on a phone), and the photos cannot be read straight from Google (no CORS), like on a real phone.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail, DRIVE } = require('./gas_mock');
const root = path.join(__dirname, '..'), FX = path.join(__dirname, 'fixtures'), files = fs.readdirSync(FX).filter(f => f.endsWith('.jpg'));
const W = 'REELSTYLESWEDDING00141';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
[['RSHALDI00000000000141', 'Haldi'], ['RSSANGEET0000000000141', 'Sangeet'], ['RSWEDDING0000000000141', 'Wedding'], ['RSRECEPTION00000000141', 'Reception']].forEach(([id, n], k) => { DRIVE.folders[id] = { name: n, parent: W }; for (let i = 0; i < 12; i++) DRIVE.files['RS' + k + String(i).padStart(2, '0')] = { name: 'p' + i + '.jpg', parent: id, mime: 'image/jpeg' }; });
function login(email) { call('requestCode', { email }); const code = /code: (\d{6})/.exec(mail[mail.length - 1].subject)[1]; return call('verifyCode', { email, code }).token; }
const admin = login('adcmediaa@gmail.com');
const G = call('setGallery', { token: admin, orderId: call('queue', { token: admin }).recentDone[0].orderId, folderUrl: W, title: 'Anika & Rohan', eventDate: '2026-12-14' }).galleryId;
const ck = call('facesStatus', { token: admin, g: G }).gallery.coupleKey;
const bytesOf = (id) => { const n = parseInt(String(id).replace(/\D/g, ''), 10) || 0; return fs.readFileSync(path.join(FX, files[n % files.length])); };
global.__fetchBytes = bytesOf;
const SLOW = 2500;   // ms for each photoData call, like Apps Script
const srv = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api') { let b = ''; req.on('data', d => b += d); req.on('end', () => { const p = JSON.parse(b); const out = JSON.stringify(call(p.action, p)); setTimeout(() => res.end(out), p.action === 'photoData' ? SLOW : 0); }); return; }
  if (req.url === '/app/config.js') { res.end("window.PG_CONFIG={apiUrl:'/api'}"); return; }
  let u = req.url.split('?')[0]; if (/^\/(g|c|ph|pg)\/[a-z0-9]+(\/[A-Za-z0-9_-]+)?$/.test(u)) u = '/app/gallery.html';
  fs.readFile(path.join(root, u), (e, d) => { if (e) { res.statusCode = 404; res.end(); } else { res.setHeader('Content-Type', u.endsWith('.html') ? 'text/html' : u.endsWith('.css') ? 'text/css' : u.endsWith('.json') ? 'application/json' : u.endsWith('.webp') ? 'image/webp' : u.endsWith('.mp3') ? 'audio/mpeg' : 'text/javascript'); res.end(d); } });
}).listen(8974, '127.0.0.1', async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  try {
    const pg = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true }); pg.on('pageerror', e => errors.push(e.message));
    await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });   // no CORS header: fetch() fails, <img> works
    await pg.route('**fonts.g**', r => r.abort());
    await pg.goto('http://127.0.0.1:8974/g/' + G + '?couple=' + ck);
    await pg.waitForFunction(() => window.PGMenu && typeof GALLERY !== 'undefined' && GALLERY.events && GALLERY.events.length === 4, null, { timeout: 20000 });
    await pg.evaluate(() => PGMenu.open()); await pg.locator('.pgmenu .pgmenu-i').filter({ hasText: 'Make a reel' }).click();
    await pg.waitForFunction(() => window.PGReel && PGReel.state() && document.querySelector('.re-ins'), null, { timeout: 20000 });
    const cards = await pg.evaluate(() => [...document.querySelectorAll('.re-ins')].map(c => c.dataset.style));
    const seen = [], quick = [];
    for (let i = 0; i < 4; i++) {
      await pg.evaluate(k => document.querySelector('.re-ins[data-style="' + k + '"]').scrollIntoView(), cards[i]);
      if (i) { await pg.waitForTimeout(1500); quick.push(await pg.evaluate(() => PGReel.photoIds().slice().sort().join(','))); }   // got ready while the style before played
      await pg.waitForTimeout(i ? 4500 : 7000);   // Deepak watches each style 5–10 seconds
      seen.push(await pg.evaluate(() => PGReel.photoIds().slice().sort().join(',')));
    }
    console.log(seen.map((x, i) => cards[i] + ': ' + x.split(',').slice(0, 4).join(' ')).join('\n'));
    ok(quick.every((q, i) => q && q !== seen[i]), 'a swipe shows the next style\'s own photos within 1.5 seconds (they were made ready while the style before played)');
    ok(new Set(seen).size === seen.length && seen.every(Boolean), 'after 6 seconds each style shows its own photos, not the style before');
  } catch (e) { ok(false, 'test crashed: ' + e.message); }
  ok(!errors.length, 'page errors: ' + JSON.stringify(errors.slice(0, 3)));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
});
