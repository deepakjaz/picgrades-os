// Step 118 browser check: laptops (700 px+) get Gemini's 1200 px wide design of the 8 story templates.
//   · full width, no sideways pan, opening plays, every phone part (data-l) and photo slot is on the laptop too
//   · phones are unchanged; crossing 700 px redraws the other design; page errors: []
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
}).listen(8942, '127.0.0.1', async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const open = async (w, h, id) => {
    call('coupleLook', { g: G, coupleKey: ck, layout: id });
    const pg = await b.newPage({ viewport: { width: w, height: h } }); pg.on('pageerror', e => errors.push(id + ': ' + e.message));
    await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });
    await pg.route('**fonts.g**', r => r.abort());
    await pg.goto('http://127.0.0.1:8942/g/' + G); await pg.waitForSelector('.pss [data-stage]', { timeout: 15000 }); await pg.waitForTimeout(600);
    return pg;
  };
  const parts = pg => pg.evaluate(() => ({ l: [...new Set([...document.querySelectorAll('.pss [data-l], .pss-ov [data-l]')].map(x => x.dataset.l.replace(/ · .*/, ' · *')))], s: [...new Set([...document.querySelectorAll('.pss [data-slot]')].map(x => x.dataset.slot).filter(k => !/^e\d/.test(k)))] }));
  try {
    for (const id of ['tpl-c1', 'tpl-c2', 'tpl-c3', 'tpl-c4', 'tpl-c5', 'tpl-g1', 'tpl-g2', 'tpl-g3']) {
      const ph = await open(390, 844, id), pp = await parts(ph);
      ok(!(await ph.evaluate(() => !!document.querySelector('.pss.pss-w'))), id + ': a phone still gets the phone design');
      await ph.close();
      const pg = await open(1280, 800, id), lp = await parts(pg);
      const r = await pg.evaluate(() => { const r = document.querySelector('.pss').getBoundingClientRect(); return { w: !!document.querySelector('.pss.pss-w'), l: Math.round(r.left), r: Math.round(r.right) }; });
      ok(r.w && r.l <= 0 && r.r >= 1280, id + ': the laptop gets the wide design, edge to edge (' + r.l + '–' + r.r + ')');
      const missL = pp.l.filter(x => !lp.l.includes(x)), missS = pp.s.filter(x => !lp.s.includes(x));
      ok(!missL.length, id + ': every phone part is on the laptop too' + (missL.length ? ' — missing ' + missL.join(', ') : ''));
      ok(!missS.length, id + ': every phone photo slot is on the laptop too' + (missS.length ? ' — missing ' + missS.join(', ') : ''));
      let side = 0; for (const y of [300, 700, 1100, 2000]) { await pg.evaluate(y => window.scrollTo(0, y), y); await pg.waitForTimeout(500); side = Math.max(side, await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth)); }
      ok(side <= 1, id + ': the page never pans sideways (' + side + ' px)');
      if (id === 'tpl-c5') {
        await pg.setViewportSize({ width: 600, height: 800 }); await pg.waitForTimeout(500);
        ok(await pg.evaluate(() => !!document.querySelector('.pss') && !document.querySelector('.pss.pss-w')), 'narrowing the window below 700 px redraws the phone design');
        await pg.setViewportSize({ width: 1920, height: 1080 }); await pg.waitForTimeout(500);
        ok(await pg.evaluate(() => document.querySelectorAll('.pss').length === 1 && !!document.querySelector('.pss.pss-w')), 'widening it again redraws the laptop design, once');
      }
      await pg.close();
    }
  } catch (e) { fails++; console.error('FAIL browser check threw:', e && e.stack || e); }
  console.log('page errors: ' + JSON.stringify(errors)); if (errors.length) fails++;
  await b.close(); srv.close(() => process.exit(fails ? 1 : 0));
});
