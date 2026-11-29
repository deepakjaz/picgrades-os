// Step 124 browser check: Cloud Pages on a phone opens as a screen-size CARD — the card fits the
//   screen with a 10 px edge, no page zoom, the photo stays inside the card while the mountain edge opens (GSAP, self-hosted), nothing
//   slides sideways, every opening part keeps its label; the laptop keeps its wide design; page errors: [].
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
}).listen(8949, '127.0.0.1', async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const open = async (w, h, id) => {
    call('coupleLook', { g: G, coupleKey: ck, layout: id });
    const pg = await b.newPage({ viewport: { width: w, height: h } }); pg.on('pageerror', e => errors.push(id + ': ' + e.message));
    await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });
    await pg.route('**fonts.g**', r => r.abort());
    await pg.goto('http://127.0.0.1:8949/g/' + G); await pg.waitForSelector('.pss [data-stage]', { timeout: 15000 }); await pg.waitForTimeout(600);
    return pg;
  };
  const parts = pg => pg.evaluate(() => ({ l: [...new Set([...document.querySelectorAll('.pss [data-l], .pss-ov [data-l]')].map(x => x.dataset.l.replace(/ · .*/, ' · *')))], s: [...new Set([...document.querySelectorAll('.pss [data-slot]')].map(x => x.dataset.slot).filter(k => !/^e\d/.test(k)))] }));
  try {
    call('coupleLook', { g: G, coupleKey: ck, layout: 'tpl-c3' });
    for (const [w, h] of [[390, 844], [430, 932], [375, 667]]) {
      const pg = await b.newPage({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); pg.on('pageerror', e => errors.push(e.message));
      await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });
      await pg.route('**fonts.g**', r => r.abort());
      await pg.goto('http://127.0.0.1:8949/g/' + G); await pg.waitForSelector('.pss.pss-card [data-stage].pcard', { timeout: 15000 });
      await pg.waitForFunction(() => window.gsap && window.ScrollTrigger && ScrollTrigger.getAll().length > 0, null, { timeout: 10000 });
      const card = () => pg.evaluate(() => { const c = document.querySelector('.pcard-card').getBoundingClientRect(), f = document.querySelector('.pc3-frame'), cs = getComputedStyle(f);
        return { l: Math.round(c.left), r: Math.round(c.right), t: Math.round(c.top), b: Math.round(c.bottom), clip: cs.clipPath, zoom: document.querySelector('.pss').style.zoom, side: document.documentElement.scrollWidth - innerWidth }; });
      const top = await card();
      ok(top.l === 10 && top.r === w - 10 && !top.zoom, w + '×' + h + ': the card is the screen with a 10 px edge, no page zoom (' + JSON.stringify(top) + ')');
      const reveals = [];
      for (const y of [0, 350, 700, 1000]) { await pg.evaluate(y => scrollTo(0, y), y); await pg.waitForTimeout(900); const c = await card(); reveals.push(100 - parseFloat((/inset\(([\d.]+)%/.exec(c.clip) || [])[1])); if (w === 390) await pg.screenshot({ path: '/tmp/card124-' + y + '.jpg', quality: 60 });
        if (c.side > 0) ok(false, w + ': slid sideways at ' + y); }
      ok(reveals.every((x, i) => !isNaN(x) && (i === 0 || x >= reveals[i - 1])) && reveals[3] > reveals[0] + 30, w + ': the mountain photo reveals inside the card as you scroll (' + reveals.map(Math.round).join(' → ') + ' %)');
      if (w === 390) {
        const labels = await pg.evaluate(() => [...document.querySelectorAll('.pcard [data-l]')].map(x => x.dataset.l));
        ok(['Mountains (far)', 'Mountains (near)', 'Cover photo (in mountain)', 'Clouds', 'Couple names', 'Date'].every(l => labels.includes(l)), 'every opening part keeps its label for the editor');
        ok(await pg.evaluate(() => !!document.querySelector('.pcard img[data-slot]')), 'the mountain cover is still a photo slot the couple can change');
      }
      await pg.close();
    }
    const lp = await b.newPage({ viewport: { width: 1280, height: 800 } }); lp.on('pageerror', e => errors.push(e.message));
    await lp.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });
    await lp.goto('http://127.0.0.1:8949/g/' + G); await lp.waitForSelector('.pss [data-stage]', { timeout: 15000 });
    ok(await lp.evaluate(() => !!document.querySelector('.pss.pss-w') && !document.querySelector('.pcard')), 'a laptop keeps the wide design (no card)');
    await lp.close();
  } catch (e) { fails++; console.error('FAIL browser check threw:', e && e.stack || e); }
  console.log('page errors: ' + JSON.stringify(errors)); if (errors.length) fails++;
  await b.close(); srv.close(() => process.exit(fails ? 1 : 0));
});
