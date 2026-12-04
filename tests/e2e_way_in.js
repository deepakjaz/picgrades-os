// Browser test (step 148, the way-in audit): the 14 templates show only what is real — no made-up photo counts, no sample
// blessings with made-up names (the real ones, or an invitation to write the first), no made-up venue; event days come
// from the photos' capture time. Fictional wedding.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail, DRIVE } = require('./gas_mock');
const root = path.join(__dirname, '..'), FX = path.join(__dirname, 'fixtures'), files = fs.readdirSync(FX).filter(f => f.endsWith('.jpg'));
const W = 'WAYINWEDDING0000000148';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
[['WAYINHALDI000000000148', 'Haldi'], ['WAYINWEDDINGEV00000148', 'Wedding']].forEach(([id, n], k) => { DRIVE.folders[id] = { name: n, parent: W }; for (let i = 0; i < 6; i++) DRIVE.files['WI' + k + i] = { name: 'p' + i + '.jpg', parent: id, mime: 'image/jpeg', time: k ? '2026:12:14 19:30:00' : '2026:12:13 10:05:00' }; });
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
}).listen(8980, '127.0.0.1', async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const FAKE = /MAASI|ADITI & ROHAN|VIKRAM & MEERA|Nani|table seven|cousins|Mandir Courtyard|Grand Ballroom|Main Pavilion|Main Venue|Courtyard Lawns|Sunlit Courtyard|Waterside Courtyard|Nashik Estate|Mandu Fort|Hill Estate|Heirloom Estate|East Verandah|Architectural Hall/;
  const scan = async (id) => {
    call('coupleLook', { g: G, coupleKey: ck, layout: 'tpl-nt-' + id });
    const pg = await b.newPage({ viewport: { width: 390, height: 844 } }); pg.on('pageerror', e => errors.push(id + ': ' + e.message));
    await pg.route('https://lh3.googleusercontent.com/**', r => r.fulfill({ contentType: 'image/jpeg', body: bytesOf(1) })); await pg.route('**fonts.g**', r => r.abort());
    await pg.goto('http://127.0.0.1:8980/g/' + G); await pg.waitForSelector('iframe.pg-nt-frame', { timeout: 15000 });
    const fr = await (await pg.$('iframe.pg-nt-frame')).contentFrame();
    await fr.waitForFunction(() => document.documentElement.classList.contains('emb-ready'), null, { timeout: 15000 }); await pg.waitForTimeout(500);
    const r = await fr.evaluate(() => { const vp = document.getElementById('vp'); return { txt: vp.innerText, html: vp.innerHTML, evt: EVT.slice(0, 2) }; });
    await pg.close(); return r;
  };
  const IDS = ['v1r', 'v7r', 'v8r', 'v9r', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'w1', 'w2', 'w3'];
  try {
    // no blessings yet
    for (const id of IDS) {
      const r = await scan(id);
      const counts = r.txt.match(/\b\d{1,5}(\s+of\s+\d{1,5})?\s+photos\b/gi), fake = r.txt.match(FAKE);
      ok(!counts && !fake, id + ': nothing made up (counts ' + JSON.stringify(counts) + ', ' + JSON.stringify(fake && fake[0]) + ')');
      if (id === 'v1r') ok(/Be the first to leave a blessing/.test(r.txt), 'no blessings yet: an invitation to write the first');
      if (id === 'v1r') ok(/Sun,? 13 Dec · Morning/.test(r.evt[0]) && /Mon,? 14 Dec · Evening/.test(r.evt[1]), 'event days come from the photos (' + r.evt.join(' | ') + ')');
    }
    // a real blessing arrives
    const ids = call('getGallery', { g: G, coupleKey: ck }).gallery.events[0].photos.map(p => p.id);
    call('addNote', { g: G, photoId: ids[0], device: 'devwayin00001', name: 'Meera', text: 'So happy for you two!' });
    for (const id of ['v1r', 'g1']) { const r = await scan(id); ok(/So happy for you two!/.test(r.txt) && !FAKE.test(r.txt), id + ': shows the real blessing'); }
    // step 149: Colour Splash is made only in dark — no light/dark button in the top bar; other templates keep it
    for (const [id, want] of [['g7', false], ['g7-own', false], ['v1r', true]]) {
      if (id === 'g7-own') { call('coupleLook', { g: G, coupleKey: ck, layout: 'custom', custom: JSON.stringify({ blocks: [], base: 'tpl-nt-g7', story: { kind: 'nt-g7' } }) }); ok(call('getGallery', { g: G }).gallery.layout === 'custom', 'the couple\'s own version is saved as their Hub'); }   // the couple applied their own version
      else call('coupleLook', { g: G, coupleKey: ck, layout: 'tpl-nt-' + id });
      const pg = await b.newPage({ viewport: { width: 390, height: 844 } }); pg.on('pageerror', e => errors.push(id + ': ' + e.message));
      await pg.route('https://lh3.googleusercontent.com/**', r => r.fulfill({ contentType: 'image/jpeg', body: bytesOf(1) })); await pg.route('**fonts.g**', r => r.abort());
      await pg.goto('http://127.0.0.1:8980/g/' + G); await pg.waitForSelector('iframe.pg-nt-frame', { timeout: 15000 }); await pg.waitForTimeout(400);
      ok(await pg.isVisible('#pgModeBtn') === want, id + (want ? ': the light/dark button is there' : ' (Colour Splash, Only Dark): no light/dark button'));
      if (!want) { const c = await pg.evaluate(() => getComputedStyle(document.querySelector('.tkg-nav-item:not(.active)')).color); ok(/255, 255, 255/.test(c), 'Colour Splash: the bottom bar icons are white (' + c + ')'); if (process.env.SHOT) await pg.screenshot({ path: '/tmp/g7_nav.jpg', type: 'jpeg', quality: 55 });
        await pg.evaluate(() => PGMenu.open()); await pg.waitForTimeout(300); ok(!/Light mode|Dark mode/.test(await pg.evaluate(() => (document.querySelector('.pgmenu') || {}).innerText || '')), 'Colour Splash: the menu has no Light / Dark mode either'); }
      await pg.close();
    }
    // step 152: Haveli — the laptop arch (wide carved wall) on a laptop, the phone arch on a phone
    call('coupleLook', { g: G, coupleKey: ck, layout: 'tpl-nt-v1r' });
    for (const [w, hgt, desk] of [[1440, 900, true], [390, 844, false]]) {
      const pg = await b.newPage({ viewport: { width: w, height: hgt } }); pg.on('pageerror', e => errors.push('haveli: ' + e.message));
      await pg.route('https://lh3.googleusercontent.com/**', r => r.fulfill({ contentType: 'image/jpeg', body: bytesOf(1) })); await pg.route('**fonts.g**', r => r.abort());
      await pg.goto('http://127.0.0.1:8980/g/' + G); await pg.waitForSelector('iframe.pg-nt-frame', { timeout: 15000 });
      const fr = await (await pg.$('iframe.pg-nt-frame')).contentFrame(); await fr.waitForFunction(() => document.documentElement.classList.contains('emb-ready'), null, { timeout: 15000 }); await pg.waitForTimeout(1500);
      const r = await fr.evaluate(() => { const d = document.querySelector('#vp .rt-desk'), m = document.querySelector('#vp [data-hero] .rzoom'), im = d && d.querySelector('img[src*="fbb8cf511c1d"]'); const ph = d && d.querySelector('.vph'), hw = document.querySelector('#vp [data-hero]').clientWidth; return { desk: !!d && getComputedStyle(d).display !== 'none', mob: !!m && getComputedStyle(m).display !== 'none', loaded: !!(im && im.complete && im.naturalWidth), inOpening: !!ph && ph.parentElement.getBoundingClientRect().width < hw * 0.4 }; });
      ok(desk ? r.desk && !r.mob && r.loaded && r.inOpening : !r.desk && r.mob, 'Haveli ' + (desk ? 'laptop: the wide carved wall with the photo in its opening' : 'phone: the phone arch as before') + ' ' + JSON.stringify(r));
      await pg.close();
    }
  } catch (e) { ok(false, 'test crashed: ' + e.message); }
  ok(!errors.length, 'page errors: ' + JSON.stringify(errors.slice(0, 3)));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
});
