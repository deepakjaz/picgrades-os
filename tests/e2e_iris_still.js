// Step 120 browser check: Cinema Chapters' iris (phone, iPhone version, laptop) opens as a circle clip over a STILL photo —
//   no scale + counter-scale (that shook on iPhone Safari), no slow-zoom on the cover, and it opens gradually.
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
}).listen(8945, '127.0.0.1', async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const open = async (w, h, id) => {
    call('coupleLook', { g: G, coupleKey: ck, layout: id });
    const pg = await b.newPage({ viewport: { width: w, height: h } }); pg.on('pageerror', e => errors.push(id + ': ' + e.message));
    await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });
    await pg.route('**fonts.g**', r => r.abort());
    await pg.goto('http://127.0.0.1:8945/g/' + G); await pg.waitForSelector('.pss [data-stage]', { timeout: 15000 }); await pg.waitForTimeout(600);
    return pg;
  };
  const parts = pg => pg.evaluate(() => ({ l: [...new Set([...document.querySelectorAll('.pss [data-l], .pss-ov [data-l]')].map(x => x.dataset.l.replace(/ · .*/, ' · *')))], s: [...new Set([...document.querySelectorAll('.pss [data-slot]')].map(x => x.dataset.slot).filter(k => !/^e\d/.test(k)))] }));
  try {
    for (const [id, w, h, sel] of [['tpl-c5', 390, 844, '#c5f'], ['tpl-c5i', 390, 844, '#c5if'], ['tpl-c5', 1280, 800, '#c5wf']]) {
      const pg = await open(w, h, id), boxes = [], radii = [];
      for (const y of [100, 300, 500, 700]) {
        await pg.evaluate(y => window.scrollTo(0, y), y); await pg.waitForTimeout(700);
        const r = await pg.evaluate(sel => { const f = document.querySelector(sel), i = f.querySelector('img'), b = i.getBoundingClientRect();
          return { box: [b.left, b.top, b.width, b.height].map(Math.round).join(','), tf: getComputedStyle(f.firstElementChild || f).transform, clip: f.style.clipPath, kb: /\bkb\b/.test(i.className) }; }, sel);
        boxes.push(r.box); radii.push(parseFloat((/circle\(([\d.]+)px/.exec(r.clip) || [])[1] || 'NaN'));
        if (y === 100) ok(r.tf === 'none' && !r.kb, id + ' ' + w + ': the cover photo is not scaled and has no slow-zoom');
      }
      ok(new Set(boxes).size === 1, id + ' ' + w + ': the photo stays still while the iris opens (' + boxes[0] + ')');
      ok(radii.every((x, i) => !isNaN(x) && (i === 0 || x > radii[i - 1])), id + ' ' + w + ': the circle clip grows with scrolling (' + radii.map(Math.round).join(' → ') + ' px)');
      if (w === 390) ok(radii[1] < 300, id + ': it opens gradually — not almost full screen by 300 px of scrolling');
      await pg.close();
    }
  } catch (e) { fails++; console.error('FAIL browser check threw:', e && e.stack || e); }
  console.log('page errors: ' + JSON.stringify(errors)); if (errors.length) fails++;
  await b.close(); srv.close(() => process.exit(fails ? 1 : 0));
});
