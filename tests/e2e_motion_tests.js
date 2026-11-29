// Step 122 browser check: the ?pgtest=1…5 links take the story motion apart piece by piece for iPhone testing
//   (Cloud Pages on a 393 px phone, so the page zoom is not 1 — step 123: Cinema Chapters is now a card with no page zoom), and ?pgtest=0 brings everything back.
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
}).listen(8947, '127.0.0.1', async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const open = async (w, h, id) => {
    call('coupleLook', { g: G, coupleKey: ck, layout: id });
    const pg = await b.newPage({ viewport: { width: w, height: h } }); pg.on('pageerror', e => errors.push(id + ': ' + e.message));
    await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });
    await pg.route('**fonts.g**', r => r.abort());
    await pg.goto('http://127.0.0.1:8947/g/' + G); await pg.waitForSelector('.pss [data-stage]', { timeout: 15000 }); await pg.waitForTimeout(600);
    return pg;
  };
  const parts = pg => pg.evaluate(() => ({ l: [...new Set([...document.querySelectorAll('.pss [data-l], .pss-ov [data-l]')].map(x => x.dataset.l.replace(/ · .*/, ' · *')))], s: [...new Set([...document.querySelectorAll('.pss [data-slot]')].map(x => x.dataset.slot).filter(k => !/^e\d/.test(k)))] }));
  try {
    const pg = await b.newPage({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true }); pg.on('pageerror', e => errors.push(e.message));
    await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });
    await pg.route('**fonts.g**', r => r.abort());
    call('coupleLook', { g: G, coupleKey: ck, layout: 'tpl-g2' });
    const look = async q => { await pg.goto('http://127.0.0.1:8947/g/' + G + q); await pg.waitForSelector('.pss [data-stage]', { timeout: 15000 }); await pg.waitForTimeout(500);
      await pg.evaluate(() => window.scrollTo(0, 450)); await pg.waitForTimeout(700);
      return pg.evaluate(() => ({ badge: (document.getElementById('pgTestBadge') || {}).textContent || '', zoom: document.querySelector('.pss').style.zoom,
        kb: [...document.querySelectorAll('.pss .kb')].reduce((n, e) => n + e.getAnimations().length, 0),
        anim: [...document.querySelectorAll('.pss *')].reduce((n, e) => n + e.getAnimations().length, 0),
        imgMoved: [...document.querySelectorAll('.pss [style*="transform"]')].filter(x => (x.tagName === 'IMG' || x.querySelector('img')) && !/^\s*$|none/.test(x.style.transform)).length,
        calm: !!window.pgCalm })); };
    let r = await look('?pgtest=1');
    ok(r.badge === 'Test 1' && !r.zoom && r.anim === 0 && r.calm, 'test 1: a still page — no zoom, no animations, opening shown finished (' + JSON.stringify(r) + ')');
    r = await look('?pgtest=2');
    ok(r.badge === 'Test 2' && !r.zoom && r.kb === 0 && r.imgMoved === 0 && !r.calm, 'test 2: scroll effects on, but no photo moves and no slow-zoom (' + JSON.stringify(r) + ')');
    r = await look('?pgtest=3');
    ok(r.badge === 'Test 3' && !r.zoom && r.kb === 0 && r.imgMoved > 0, 'test 3: photos move with the scroll; no slow-zoom, no zoom (' + JSON.stringify(r) + ')');
    r = await look('?pgtest=4');
    ok(r.badge === 'Test 4' && !!r.zoom && r.kb === 0, 'test 4: the page zoom is back (' + r.zoom + ')');
    r = await look('');
    ok(r.badge === 'Test 4', 'the test choice stays while moving around the app (same tab)');
    r = await look('?pgtest=5');
    ok(r.badge === 'Test 5' && !!r.zoom && r.kb === 0, 'test 5: everything but the slow-zoom');
    // step 125: 6 and 7 calm the APP around the story (no glass blur, the bottom bar stays still; 7 also hides the bars)
    const app = async q => { await look(q); await pg.evaluate(() => window.scrollTo(0, 900)); await pg.waitForTimeout(400);
      return pg.evaluate(() => { const n = document.getElementById('globalNav'); return { badge: (document.getElementById('pgTestBadge') || {}).textContent || '', blur: n ? getComputedStyle(n).backdropFilter || getComputedStyle(n).webkitBackdropFilter || 'none' : 'none', shrunk: !!(n && n.classList.contains('scrolled')), shown: !!(n && n.getClientRects().length), head: !!(document.querySelector('.pghd') && document.querySelector('.pghd').getClientRects().length) }; }); };
    r = await app('?pgtest=6');
    ok(r.badge === 'Test 6' && r.blur === 'none' && !r.shrunk && r.shown, 'test 6: no glass blur, the bottom bar stays still while scrolling (' + JSON.stringify(r) + ')');
    r = await app('?pgtest=7');
    ok(r.badge === 'Test 7' && !r.shown && !r.head, 'test 7: the app bars are hidden — only the story (' + JSON.stringify(r) + ')');
    r = await look('?pgtest=0');
    ok(!r.badge && !!r.zoom && r.kb > 0, 'pgtest=0: back to normal — badge gone, zoom and slow-zoom back');
    await pg.close();
  } catch (e) { fails++; console.error('FAIL browser check threw:', e && e.stack || e); }
  console.log('page errors: ' + JSON.stringify(errors)); if (errors.length) fails++;
  await b.close(); srv.close(() => process.exit(fails ? 1 : 0));
});
