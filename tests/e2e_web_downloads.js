// Browser test (step 144): one download button — guests always get the web photo, the couple chooses Full size or Web;
// big photos (over 2048 px) start preparing by themselves and Publish warns first (Publish anyway works). Fictional wedding.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail, DRIVE } = require('./gas_mock');
const root = path.join(__dirname, '..'), FX = path.join(__dirname, 'fixtures'), files = fs.readdirSync(FX).filter(f => f.endsWith('.jpg'));
const W = 'BIGDLWEDDING000000144';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
[['BIGDLHALDI0000000144', 'Haldi'], ['BIGDLWEDEV0000000144', 'Wedding']].forEach(([id, n], k) => { DRIVE.folders[id] = { name: n, parent: W }; for (let i = 0; i < 6; i++) DRIVE.files['BD' + k + i] = { name: 'p' + i + '.jpg', parent: id, mime: 'image/jpeg', width: 4000, height: 2667 }; });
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
}).listen(8976, '127.0.0.1', async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const page = async (q, asked) => {
    const pg = await b.newPage({ viewport: { width: 390, height: 844 }, acceptDownloads: true }); pg.on('pageerror', e => errors.push(e.message));
    await pg.route('https://lh3.googleusercontent.com/**', r => { const u = r.request().url(), i = (u.match(/\/d\/([^=?]+)/) || [])[1]; if (/=(d|s2048)$/.test(u)) asked.push(u); r.fulfill({ contentType: 'image/jpeg', headers: { 'Access-Control-Allow-Origin': '*' }, body: bytesOf(i) }); });
    await pg.route('**fonts.g**', r => r.abort());
    await pg.goto('http://127.0.0.1:8976/g/' + G + (q || '')); await pg.waitForFunction(() => typeof GALLERY !== 'undefined' && GALLERY.events && window.pgViewerClassic && window.PGControl, null, { timeout: 20000 });
    return pg;
  };
  try {
    // ---- the couple ----
    call('publishGallery', { g: G, coupleKey: ck, publish: false });   // a new wedding in Draft
    const asked = [], cp = await page('?couple=' + ck, asked);
    const prep = await cp.evaluate(() => GALLERY.prep);
    ok(prep && prep.big === 12 && prep.running, 'big photos found when the folder was read, and preparing started by itself ' + JSON.stringify(prep));
    await cp.evaluate(() => PGControl.open()); await cp.waitForSelector('.pgpub-btn');
    ok(/web copies are being made/.test(await cp.textContent('.pgpub')), 'the Publish checklist says the web copies are being made');
    await cp.click('.pgpub-btn'); await cp.waitForSelector('.pgpub-warn', { timeout: 5000 });
    ok(/load slowly/.test(await cp.textContent('.pgpub-warn')) && !!(await cp.$('.pgpub-wgo')), 'Publish warns first: slower until preparing finishes, with a way to Prepare photos');
    ok(call('getGallery', { g: G, coupleKey: ck }).gallery.status !== 'Published', 'nothing is published before they choose');
    if (process.env.SHOT) { await cp.evaluate(() => document.querySelector('.pgpub-warn').scrollIntoView({ block: 'center' })); await cp.screenshot({ path: '/tmp/dl_warn.jpg', type: 'jpeg', quality: 60 }); }
    await cp.click('.pgpub-wany'); await cp.waitForFunction(() => GALLERY.status === 'Published', null, { timeout: 8000 });
    ok(true, 'Publish anyway publishes');
    await cp.evaluate(() => document.querySelector('.pgcp-sheet .pgcp-x, .pgcp-close') && document.querySelector('.pgcp-sheet .pgcp-x, .pgcp-close').click());
    await cp.evaluate(() => { document.querySelectorAll('.pgcp-sheet,.pgcp-back').forEach(x => x.remove()); document.documentElement.classList.remove('pgcp-open'); pgViewerClassic.open(GALLERY.events[0].name, 0); });
    await cp.waitForSelector('.pgcv .pgcv-dl');
    ok((await cp.$$('.pgcv .pgcv-dl')).length === 1 && !(await cp.$('.pgcv-original')), 'one download icon (no second "Original" button)');
    await cp.click('.pgcv .pgcv-dl'); await cp.waitForSelector('.pgdl-menu');
    if (process.env.SHOT) await cp.screenshot({ path: '/tmp/dl_menu.jpg', type: 'jpeg', quality: 60 });
    ok(/Full size/.test(await cp.textContent('.pgdl-menu')) && /Web/.test(await cp.textContent('.pgdl-menu')), 'the couple chooses Full size or Web');
    await Promise.all([cp.waitForEvent('download', { timeout: 15000 }), cp.click('.pgdl-menu [data-full]')]);
    ok(/=d$/.test(asked[asked.length - 1] || ''), 'Full size downloads the original file');
    await cp.click('.pgcv .pgcv-dl'); await cp.waitForSelector('.pgdl-menu');
    await Promise.all([cp.waitForEvent('download', { timeout: 15000 }), cp.click('.pgdl-menu [data-web]')]);
    ok(/=s2048$/.test(asked[asked.length - 1] || ''), 'Web downloads a 2048 px photo (not prepared yet: Google\'s copy)');
    await cp.close();
    // ---- a guest (invite link with downloads on) ----
    const ga = [], gp = await page('', ga);
    await gp.evaluate(() => { GALLERY.invite = { name: 'Family', download: 'on' }; pgViewerClassic.open(GALLERY.events[0].name, 1); }); await gp.waitForSelector('.pgcv .pgcv-dl');
    await Promise.all([gp.waitForEvent('download', { timeout: 15000 }), gp.click('.pgcv .pgcv-dl')]);
    ok(!(await gp.$('.pgdl-menu')) && /=s2048$/.test(ga[ga.length - 1] || ''), 'a guest taps once and gets the web photo — no Full size choice');
    await gp.close();
  } catch (e) { ok(false, 'test crashed: ' + e.message); }
  ok(!errors.length, 'page errors: ' + JSON.stringify(errors.slice(0, 3)));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
});
