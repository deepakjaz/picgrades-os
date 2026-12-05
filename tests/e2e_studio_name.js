// Browser test (step 155): every Hub template shows the real "Photographed by" name — the studio of the order, then the
// name set in Settings › Photographer (also after a reload) — never the sample "Studio Alpha". Fictional wedding.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail, DRIVE, DB } = require('./gas_mock');

const root = path.join(__dirname, '..'), FX = path.join(__dirname, 'fixtures'), files = fs.readdirSync(FX).filter(f => f.endsWith('.jpg'));
const W = 'STUDIONAMEWEDDING00155';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
DRIVE.folders.STUDIONAMEEV000000155 = { name: 'Wedding', parent: W }; for (let i = 0; i < 6; i++) DRIVE.files['SN' + i] = { name: 'p' + i + '.jpg', parent: 'STUDIONAMEEV000000155', mime: 'image/jpeg' };
function login(email) { call('requestCode', { email }); const code = /code: (\d{6})/.exec(mail[mail.length - 1].subject)[1]; return call('verifyCode', { email, code }).token; }
const admin = login('adcmediaa@gmail.com');
const OID = call('queue', { token: admin }).recentDone[0].orderId;
{ const H = DB.Orders[0], row = DB.Orders.slice(1).find(r => String(r[H.indexOf('orderId')]) === String(OID)); row[H.indexOf('companyName')] = 'Moonlit Frames'; }   // a studio other than the sample name
const G = call('setGallery', { token: admin, orderId: OID, folderUrl: W, title: 'Anika & Rohan', eventDate: '2026-12-14' }).galleryId;
const ck = call('facesStatus', { token: admin, g: G }).gallery.coupleKey;
const bytesOf = (id) => { const n = parseInt(String(id).replace(/\D/g, ''), 10) || 0; return fs.readFileSync(path.join(FX, files[n % files.length])); };
global.__fetchBytes = bytesOf;
const srv = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api') { let b = ''; req.on('data', d => b += d); req.on('end', () => { const p = JSON.parse(b); res.end(JSON.stringify(call(p.action, p))); }); return; }
  if (req.url === '/app/config.js') { res.end("window.PG_CONFIG={apiUrl:'/api'}"); return; }
  let u = req.url.split('?')[0]; if (/^\/(g|c|ph|pg)\/[a-z0-9]+(\/[A-Za-z0-9_-]+)?$/.test(u)) u = '/app/gallery.html';
  fs.readFile(path.join(root, u), (e, d) => { if (e) { res.statusCode = 404; res.end(); } else { res.setHeader('Content-Type', u.endsWith('.html') ? 'text/html' : u.endsWith('.css') ? 'text/css' : u.endsWith('.json') ? 'application/json' : u.endsWith('.webp') ? 'image/webp' : 'text/javascript'); res.end(d); } });
}).listen(8979, '127.0.0.1', async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const scan = async (id) => {
    call('coupleLook', { g: G, coupleKey: ck, layout: 'tpl-nt-' + id });
    const pg = await b.newPage({ viewport: { width: 390, height: 844 } }); pg.on('pageerror', e => errors.push(id + ': ' + e.message));
    await pg.route('https://lh3.googleusercontent.com/**', r => r.fulfill({ contentType: 'image/jpeg', body: bytesOf(1) })); await pg.route('**fonts.g**', r => r.abort());
    await pg.goto('http://127.0.0.1:8979/g/' + G); await pg.waitForSelector('iframe.pg-nt-frame', { timeout: 15000 });
    const fr = await (await pg.$('iframe.pg-nt-frame')).contentFrame();
    await fr.waitForFunction(() => document.documentElement.classList.contains('emb-ready'), null, { timeout: 15000 }); await pg.waitForTimeout(500);
    const t = await fr.evaluate(() => document.getElementById('vp').textContent);
    await pg.close(); return t;
  };
  const IDS = ['v1r', 'v7r', 'v8r', 'v9r', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7'], NOCREDIT = ['w1', 'w2', 'w3'];   // the three Gemini full-bleed templates have no credit line
  try {
    const studio = call('getGallery', { g: G }).gallery.studio;
    ok(!!studio && studio !== 'Studio Alpha', 'the order has a studio (' + studio + ')');
    for (const id of IDS) { const t = await scan(id); ok(t.toUpperCase().includes(studio.toUpperCase()) && !/Studio Alpha|\$\{/i.test(t), id + ': shows the studio of the order'); }
    for (const id of NOCREDIT) { const t = await scan(id); ok(!/Studio Alpha|\$\{/i.test(t), id + ': no sample studio name'); }
    const r = call('setPhotographer', { token: admin, g: G, photographer: { name: 'Lens & Light Co' } });
    ok(r.photographer && r.photographer.name === 'Lens & Light Co', 'Settings › Photographer saves the name');
    for (const id of ['v1r', 'g4', 'g7']) { const t = await scan(id); ok(/Lens & Light Co/i.test(t) && !t.toUpperCase().includes(studio.toUpperCase() + '\n') && !/Studio Alpha/i.test(t), id + ': shows the name from Settings after a reload'); }
  } catch (e) { ok(false, 'crashed: ' + e.message); }
  ok(!errors.length, 'no page errors ' + JSON.stringify(errors.slice(0, 3)));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
});
