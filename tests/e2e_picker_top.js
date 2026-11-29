// Step 121 browser check: in "Try your photos" the photo picker sits above the editor's top bar, on a laptop and a phone —
//   the top bar's Saved / Apply / menu never show through the picker's buttons, and the picker's buttons can be tapped.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail, DRIVE } = require('./gas_mock');
const root = path.join(__dirname, '..'), FX = path.join(__dirname, 'fixtures'), files = fs.readdirSync(FX).filter(f => f.endsWith('.jpg'));
const W = 'LAPTOPSTORIESWEDDING00118';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
[['LAPTOPSTORIESHALDI0000118', 'Haldi'], ['LAPTOPSTORIESWEDDING000118', 'Wedding']].forEach(([id, n], k) => { DRIVE.folders[id] = { name: n, parent: W }; for (let i = 0; i < 6; i++) DRIVE.files['IS' + k + i] = { name: 'p' + i + '.jpg', parent: id, mime: 'image/jpeg' }; });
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
}).listen(8946, '127.0.0.1', async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const open = async (w, h, id) => {
    call('coupleLook', { g: G, coupleKey: ck, layout: id });
    const pg = await b.newPage({ viewport: { width: w, height: h } }); pg.on('pageerror', e => errors.push(id + ': ' + e.message));
    await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });
    await pg.route('**fonts.g**', r => r.abort());
    await pg.goto('http://127.0.0.1:8946/g/' + G); await pg.waitForSelector('.pss [data-stage]', { timeout: 15000 }); await pg.waitForTimeout(600);
    return pg;
  };
  const parts = pg => pg.evaluate(() => ({ l: [...new Set([...document.querySelectorAll('.pss [data-l], .pss-ov [data-l]')].map(x => x.dataset.l.replace(/ · .*/, ' · *')))], s: [...new Set([...document.querySelectorAll('.pss [data-slot]')].map(x => x.dataset.slot).filter(k => !/^e\d/.test(k)))] }));
  try {
    for (const [w, h] of [[1280, 800], [390, 844]]) {
      const pg = await b.newPage({ viewport: { width: w, height: h } }); pg.on('pageerror', e => errors.push(e.message));
      await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });
      await pg.route('**fonts.g**', r => r.abort());
      await pg.goto('http://127.0.0.1:8946/g/' + G + '?couple=' + ck);
      await pg.waitForFunction(() => window.PGControl && PGControl.role() === 'couple', null, { timeout: 15000 });
      await pg.evaluate(() => PGControl.designLayout('tpl-c5')); await pg.waitForSelector('.pgte .pgte-slot', { state: 'attached', timeout: 10000 });
      await pg.evaluate(() => document.querySelector('.pgte-slot').click()); await pg.waitForSelector('.pgte-pick [data-id]');
      const r = await pg.evaluate(() => {
        const inPick = el => !!(el && el.closest('.pgte-pick'));
        const btns = [...document.querySelectorAll('.pgte-pick-top button')].map(x => { const b = x.getBoundingClientRect(); return inPick(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)); });
        const P = document.querySelector('.pgte-pick').getBoundingClientRect(), over = b => b.right > P.left && b.left < P.right && b.bottom > P.top && b.top < P.bottom;
        const top = [...document.querySelectorAll('.pgte-top button, .pgte-top [class*=save]')].filter(x => x.getClientRects().length && over(x.getBoundingClientRect())).map(x => { const b = x.getBoundingClientRect(); const e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !e || !x.contains(e) || inPick(e) || !!(e && e.closest('.pgte-back')); });
        return { btns, top, label: (document.querySelector('.pgte-frameit') || {}).textContent || '' };
      });
      ok(r.btns.length >= 2 && r.btns.every(Boolean), w + ' px: every picker button is on top and can be tapped');
      ok(r.top.every(Boolean), w + ' px: no top-bar button (Saved, Apply, menu) shows through the picker on its side');
      if (w === 1280) { ok(r.label === 'Move & zoom' || r.label === '', w + ' px: the framing button reads "Move & zoom" (' + r.label + ')'); await pg.screenshot({ path: '/tmp/picker121.jpg', quality: 70 }); }
      await pg.close();
    }
  } catch (e) { fails++; console.error('FAIL browser check threw:', e && e.stack || e); }
  console.log('page errors: ' + JSON.stringify(errors)); if (errors.length) fails++;
  await b.close(); srv.close(() => process.exit(fails ? 1 : 0));
});
