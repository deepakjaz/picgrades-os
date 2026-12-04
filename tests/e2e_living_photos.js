// Browser test (step 133): the Living Story "Photos" list in the template editor, on a phone.
// Every photo tile stays inside its own box — a long event name ("Ring Ceremony & Mehendi") must not make a tile wider and slide
// over the next one. Checked at the three iPhone sizes. Page errors: [].
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail, DRIVE } = require('./gas_mock');
const root = path.join(__dirname, '..'), FX = path.join(__dirname, 'fixtures'), files = fs.readdirSync(FX).filter(f => f.endsWith('.jpg'));
const W = 'LIVINGPHOTOSWEDDING133';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
[['lH', 'Haldi'], ['lS', 'Sangeet'], ['lW', 'Wedding'], ['lR', 'Ring Ceremony & Mehendi']].forEach(([id, n], k) => { DRIVE.folders[id] = { name: n, parent: W }; for (let i = 0; i < 6; i++) DRIVE.files['LP' + k + i] = { name: 'p' + i + '.jpg', parent: id, mime: 'image/jpeg' }; });
function login(email) { call('requestCode', { email }); const code = /code: (\d{6})/.exec(mail[mail.length - 1].subject)[1]; return call('verifyCode', { email, code }).token; }
const admin = login('adcmediaa@gmail.com');
const pub = call('setGallery', { token: admin, orderId: call('queue', { token: admin }).recentDone[0].orderId, folderUrl: W, title: 'Anika & Rohan', eventDate: '2026-12-14' });
const ck = call('facesStatus', { token: admin, g: pub.galleryId }).gallery.coupleKey;
const bytesOf = (id) => { const n = parseInt(String(id).replace(/\D/g, ''), 10) || 0; return fs.readFileSync(path.join(FX, files[n % files.length])); };
global.__fetchBytes = bytesOf;

const srv = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api') { let b = ''; req.on('data', d => b += d); req.on('end', () => { const p = JSON.parse(b); res.end(JSON.stringify(call(p.action, p))); }); return; }
  if (req.url === '/app/config.js') { res.end("window.PG_CONFIG={apiUrl:'/api'}"); return; }
  let u = req.url.split('?')[0]; if (/^\/(g|c|ph|pg)\/[a-z0-9]+(\/[A-Za-z0-9_-]+)?$/.test(u)) u = '/app/gallery.html';
  fs.readFile(path.join(root, u), (e, d) => { if (e) { res.statusCode = 404; res.end(); } else { res.setHeader('Content-Type', u.endsWith('.html') ? 'text/html' : u.endsWith('.css') ? 'text/css' : u.endsWith('.json') ? 'application/json' : 'text/javascript'); res.end(d); } });
}).listen(8970, async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const URL = 'http://localhost:8970/g/' + pub.galleryId;
  try {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }), mp = await ctx.newPage(); mp.on('pageerror', e => errors.push(e.message)); mp.on('dialog', d => d.accept());
    await mp.route('https://lh3.googleusercontent.com/**', r => { const id = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(id) }); });
    await require('./fonts_local').install(mp);
    await mp.goto(URL + '?couple=' + ck); await mp.waitForSelector('#pgBoot.hide', { state: 'attached' });
    await mp.waitForFunction(() => window.PGControl && PGControl.role() === 'couple' && window.PGTemplateEditor && window.PGTune, null, { timeout: 15000 });
    const open = async () => { await mp.evaluate(() => PGControl.designLayout('story-living')); await mp.waitForSelector('.pgne .pgte-scroll section', { timeout: 8000 }); await mp.waitForTimeout(600); await mp.evaluate(() => PGTemplateEditor.tab('photos')); await mp.waitForSelector('.pgne-slots .pgne-slot'); };   // step 135: the new editor's Photos
    const close = async () => { await mp.evaluate(() => PGTemplateEditor.close(true)); await mp.waitForTimeout(300); };

    // tiles stay inside their box, at the three iPhone sizes
    for (const [w, h] of [[375, 667], [390, 844], [430, 932]]) {
      await mp.setViewportSize({ width: w, height: h }); await open();
      const r = await mp.evaluate(() => {
        const ws = [...document.querySelectorAll('.pgne-slots .pgne-slot')], out = { n: ws.length, wide: [], overlap: [], labels: [] };   // step 135: tile = the slot button, its photo = .pgne-th
        ws.forEach((el, i) => { const a = el.getBoundingClientRect(), t = el.querySelector('.pgne-th').getBoundingClientRect(), lb = el.querySelector('b');
          if (t.width > a.width + 1) out.wide.push(lb.textContent + ' tile ' + Math.round(t.width) + 'px in a ' + Math.round(a.width) + 'px box');
          const nx = ws[i + 1], nb = nx && nx.getBoundingClientRect(); if (nx && Math.abs(nb.top - a.top) < 2 && t.right > nb.left + 1) out.overlap.push(lb.textContent + ' runs over the next tile');
          if (lb.getBoundingClientRect().width > a.width + 1) out.labels.push(lb.textContent); });
        return out; });
      ok(r.n >= 4 && r.wide.length === 0, w + 'px: every photo tile fits its own box (' + JSON.stringify(r.wide) + ')');
      ok(r.overlap.length === 0, w + 'px: no photo tile slides over the next one (' + JSON.stringify(r.overlap) + ')');
      ok(r.labels.length === 0, w + 'px: a long name is cut with "…", never drawn over its neighbour (' + JSON.stringify(r.labels) + ')');
      await close();
    }

  } catch (e) { console.error(e); fails++; }
  console.log('page errors: ' + JSON.stringify(errors));
  ok(!errors.length, 'no page errors');
  await b.close(); srv.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
});
