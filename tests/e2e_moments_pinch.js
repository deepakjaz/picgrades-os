// Browser test (step 142): Moments — pinch with two fingers lifts the photo over everything (the screen dims), it follows the fingers,
// and springs back into its place when the fingers lift (like Instagram). The feed does not move. Fictional wedding.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail, DRIVE } = require('./gas_mock');
const root = path.join(__dirname, '..'), FX = path.join(__dirname, 'fixtures'), files = fs.readdirSync(FX).filter(f => f.endsWith('.jpg'));
const W = 'MOMENTSPINCHWEDDING142';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
[['MOMENTSHALDI000000142', 'Haldi'], ['MOMENTSWEDEV000000142', 'Wedding']].forEach(([id, n], k) => { DRIVE.folders[id] = { name: n, parent: W }; for (let i = 0; i < 6; i++) DRIVE.files['MP' + k + i] = { name: 'p' + i + '.jpg', parent: id, mime: 'image/jpeg' }; });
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
}).listen(8975, '127.0.0.1', async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  try {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), pg = await ctx.newPage(); pg.on('pageerror', e => errors.push(e.message));
    await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });
    await pg.route('**fonts.g**', r => r.abort());
    await pg.goto('http://127.0.0.1:8975/g/' + G + '?couple=' + ck);
    await pg.waitForFunction(() => typeof switchViewFromNav === 'function' && typeof GALLERY !== 'undefined' && (GALLERY.events || []).length, null, { timeout: 20000 });
    await pg.evaluate(() => switchViewFromNav('moments')); await pg.waitForSelector('#pgmFeed .pgm-item .pgm-img', { timeout: 10000 });
    await pg.waitForFunction(() => { const i = document.querySelector('#pgmFeed .pgm-item .pgm-img'); return i && i.complete && i.naturalWidth; }, null, { timeout: 10000 }); await pg.waitForTimeout(400);
    const c = await pg.$eval('#pgmFeed .pgm-item', e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const top0 = await pg.evaluate(() => document.getElementById('pgmFeed').scrollTop);
    const cdp = await ctx.newCDPSession(pg), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    await touch('touchStart', [[c.x - 30, c.y], [c.x + 30, c.y]]);
    for (let s = 1; s <= 6; s++) { await touch('touchMove', [[c.x - 30 - s * 18, c.y + s * 4], [c.x + 30 + s * 18, c.y + s * 4]]); await pg.waitForTimeout(16); }
    const mid = await pg.evaluate(() => { const p = document.querySelector('.pgpop-img'), o = document.querySelector('#pgmFeed .pgm-item .pgm-img'); if (!p) return null; const m = new DOMMatrix(getComputedStyle(p).transform); return { s: m.a, hidden: getComputedStyle(o).visibility === 'hidden', dim: +getComputedStyle(document.querySelector('.pgpop-back')).opacity, z: +getComputedStyle(p).zIndex }; });
    ok(mid && mid.s > 2 && mid.hidden && mid.dim > 0.3 && mid.z > 99999, 'pinch: the photo lifts out over everything, grows with the fingers, the screen dims ' + JSON.stringify(mid));
    if (process.env.SHOT) await pg.screenshot({ path: '/tmp/pinch_mid.jpg', type: 'jpeg', quality: 60 });
    await touch('touchEnd', []); await pg.waitForTimeout(450);
    const after = await pg.evaluate(() => ({ pop: !!document.querySelector('.pgpop-img, .pgpop-back'), vis: getComputedStyle(document.querySelector('#pgmFeed .pgm-item .pgm-img')).visibility, top: document.getElementById('pgmFeed').scrollTop }));
    ok(!after.pop && after.vis === 'visible', 'let go: it springs back into its place (nothing stays zoomed)');
    ok(Math.abs(after.top - top0) < 2, 'the feed did not move while pinching');
    ok(await pg.evaluate(() => !window.visualViewport || visualViewport.scale === 1), 'the page itself is not zoomed');
  } catch (e) { ok(false, 'test crashed: ' + e.message); }
  ok(!errors.length, 'page errors: ' + JSON.stringify(errors.slice(0, 3)));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
});
