// Browser test (step 147): a frame that changes its photo (Living Story / Editorial event cards, covers) is framed again for each
// photo: faces stay in (the top of the heads too); a photo with no faces read keeps its upper part, never only legs. Fictional wedding.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail, DRIVE } = require('./gas_mock');
const root = path.join(__dirname, '..'), FX = path.join(__dirname, 'fixtures'), files = fs.readdirSync(FX).filter(f => f.endsWith('.jpg'));
const W = 'FACEFRAMEWEDDING00147';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
[['FACEFRAMEHALDI000147', 'Haldi'], ['FACEFRAMEWEDEV000147', 'Wedding']].forEach(([id, n], k) => { DRIVE.folders[id] = { name: n, parent: W }; for (let i = 0; i < 6; i++) DRIVE.files['FF' + k + i] = { name: 'p' + i + '.jpg', parent: id, mime: 'image/jpeg' }; });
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
}).listen(8978, '127.0.0.1', async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const PORTRAIT = fs.readFileSync(path.join(FX, 'sample_portrait.jpg'));
  try {
    const pg = await b.newPage({ viewport: { width: 390, height: 844 } }); pg.on('pageerror', e => errors.push(e.message));
    await pg.route('https://lh3.googleusercontent.com/**', r => r.fulfill({ contentType: 'image/jpeg', body: PORTRAIT }));   // tall photos (700×1050)
    await pg.route('**fonts.g**', r => r.abort());
    await pg.goto('http://127.0.0.1:8978/g/' + G); await pg.waitForFunction(() => window.PGFaceFocus && typeof GALLERY !== 'undefined', null, { timeout: 20000 });
    // a wide event card (390×220) showing tall photos, like Living Story's event stage
    const shown = await pg.evaluate(async () => {
      window.pgFaceBoxes = { FACEHIGH0000000000001: [[0.42, 0.08, 0.16, 0.11], [0.62, 0.12, 0.14, 0.1]], FACELOW00000000000002: [[0.30, 0.62, 0.2, 0.13]] };
      const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:0;top:0;width:390px;height:220px;z-index:99999';
      const im = document.createElement('img'); im.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block'; box.appendChild(im); document.body.appendChild(box);
      const visible = (face) => {   // where the face sits inside the frame (0..1 of the frame height)
        const sc = Math.max(390 / im.naturalWidth, 220 / im.naturalHeight), H = im.naturalHeight * sc, py = parseFloat(im.style.objectPosition.split(' ')[1]) / 100, off = (H - 220) * py;
        return [(face[1] * H - off) / 220, ((face[1] + face[3]) * H - off) / 220];
      };
      const show = id => new Promise(res => { im.dataset.pid = id; im.onload = () => setTimeout(res, 80); im.src = 'https://lh3.googleusercontent.com/d/' + id + '=w900'; });
      const out = {};
      await show('FACEHIGH0000000000001'); out.high = visible(window.pgFaceBoxes.FACEHIGH0000000000001[0]); out.p1 = im.style.objectPosition;
      await show('FACELOW00000000000002'); out.low = visible(window.pgFaceBoxes.FACELOW00000000000002[0]); out.p2 = im.style.objectPosition;
      await show('NOFACES0000000000003'); out.p3 = im.style.objectPosition;
      return out;
    });
    ok(shown.high[0] >= 0 && shown.high[1] <= 1, 'faces at the top of a tall photo are fully in the frame (head included) ' + JSON.stringify(shown.high) + ' ' + shown.p1);
    ok(shown.low[0] >= 0 && shown.low[1] <= 1 && shown.p2 !== shown.p1, 'the next photo (faces lower down) is framed again for its own faces ' + JSON.stringify(shown.low) + ' ' + shown.p2);
    ok(shown.p3 === '50% 18%', 'a tall photo with no faces read keeps its upper part, not the middle (' + shown.p3 + ')');
  } catch (e) { ok(false, 'test crashed: ' + e.message); }
  ok(!errors.length, 'page errors: ' + JSON.stringify(errors.slice(0, 3)));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
});
