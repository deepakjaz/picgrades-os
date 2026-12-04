// Browser test (step 139): an invite link is full — the couple gets a note when the app opens ("N people could not join"),
// See opens Who can see with the note on the link (Make it bigger / New link / OK); OK clears it. Fictional wedding.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail, DRIVE } = require('./gas_mock');
const root = path.join(__dirname, '..'), FX = path.join(__dirname, 'fixtures'), files = fs.readdirSync(FX).filter(f => f.endsWith('.jpg'));
const W = 'INVITEFULLWEDDING00139';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
[['INVITEFULLHALDI000139', 'Haldi'], ['INVITEFULLWEDEV000139', 'Wedding']].forEach(([id, n], k) => { DRIVE.folders[id] = { name: n, parent: W }; for (let i = 0; i < 6; i++) DRIVE.files['IF' + k + i] = { name: 'p' + i + '.jpg', parent: id, mime: 'image/jpeg' }; });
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
}).listen(8973, '127.0.0.1', async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  try {
    const link = call('inviteSave', { g: G, coupleKey: ck, name: 'College friends', size: 10, download: 'off' }).link;
    for (let n = 1; n <= 13; n++) call('guestJoin', { g: G, name: 'Guest ' + n, phone: '98765432' + String(n).padStart(2, '0'), device: 'd' + n, inv: link.code });
    const pg = await b.newPage({ viewport: { width: 390, height: 844 } }); pg.on('pageerror', e => errors.push(e.message));
    await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });
    await pg.route('**fonts.g**', r => r.abort());
    await pg.goto('http://127.0.0.1:8973/g/' + G + '?couple=' + ck);
    await pg.waitForSelector('.pgac-alert', { timeout: 15000 });
    const t = await pg.textContent('.pgac-alert');
    ok(/College friends/.test(t) && /3 people could not join/.test(t), 'the couple is told the link is full: ' + t.trim());
    await pg.click('.pgac-alert [data-see]'); await pg.waitForSelector('.pgac-fullnote', { timeout: 8000 });
    ok(/3 people could not join/.test(await pg.textContent('.pgac-fullnote')) && !!(await pg.$('.pgac-fullnote [data-edit]')) && !!(await pg.$('.pgac-fullnote [data-add]')), 'the link card says so, with Make it bigger and New link');
    await pg.click('.pgac-fullnote [data-seen]'); await pg.waitForTimeout(500);
    ok(!(await pg.$('.pgac-fullnote')) && call('inviteList', { g: G, coupleKey: ck }).links[0].turned === 0, 'OK clears the note');
    await pg.close();
  } catch (e) { ok(false, 'test crashed: ' + e.message); }
  ok(!errors.length, 'page errors: ' + JSON.stringify(errors.slice(0, 3)));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
});
