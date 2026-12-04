// Browser test (step 138): Control Panel › Videos — the couple pastes YouTube / Drive links, switches one off, changes the order,
// turns Shuffle and the master switch on/off. Every template's film card: with videos it says "Play our film" and a tap opens the
// films full screen (like a TV); without videos there is no fake "playing" sign. Fictional wedding, test photos only.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail, DRIVE } = require('./gas_mock');
const root = path.join(__dirname, '..'), FX = path.join(__dirname, 'fixtures'), files = fs.readdirSync(FX).filter(f => f.endsWith('.jpg'));
const W = 'VIDEOSWEDDING000000138';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
[['VIDEOSHALDI0000000138', 'Haldi'], ['VIDEOSWEDDINGEV000138', 'Wedding']].forEach(([id, n], k) => { DRIVE.folders[id] = { name: n, parent: W }; for (let i = 0; i < 6; i++) DRIVE.files['VD' + k + i] = { name: 'p' + i + '.jpg', parent: id, mime: 'image/jpeg' }; });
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
}).listen(8972, '127.0.0.1', async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const gal = () => call('getGallery', { g: G }).gallery;
  const page = async (q) => {
    const pg = await b.newPage({ viewport: { width: 390, height: 844 } }); pg.on('pageerror', e => errors.push(e.message));
    await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });
    await pg.route(/youtube-nocookie\.com|i\.ytimg\.com|drive\.google\.com/, r => r.fulfill({ contentType: 'text/html', body: '<html><body style="background:#111"></body></html>' }));
    await pg.route('**fonts.g**', r => r.abort());
    await pg.goto('http://127.0.0.1:8972/g/' + G + (q || '')); return pg;
  };
  try {
    // ---- the couple: Control Panel › Videos ----
    const cp = await page('?couple=' + ck);
    await cp.waitForFunction(() => window.PGControl && PGControl.role() === 'couple', null, { timeout: 15000 });
    // step 141: the TV section is not shown yet (Quick settings › Videos has the links); its code still works
    await cp.evaluate(() => PGControl.open()); await cp.waitForSelector('.pgcp-sheet [data-tab="functions"]');
    ok(!(await cp.$('.pgcp-sheet [data-tab="videos"]')), 'Control Panel: the Videos (TV) section waits for the TV design');
    await cp.evaluate(() => PGControl.go('videos')); await cp.waitForSelector('.pgv-add input');
    for (const link of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/view', 'https://youtu.be/aBcDeFgHiJk']) {
      const n0 = await cp.evaluate(() => (GALLERY.films || []).length);
      await cp.fill('.pgv-add input', link); await cp.click('.pgv-addbtn');
      await cp.waitForFunction(n => (GALLERY.films || []).length === n && document.querySelectorAll('.pgv-list .pgv-row').length === n, n0 + 1, { timeout: 8000 });
    }
    let F = gal().films; ok(F.length === 3 && F[0].k === 'yt' && F[1].k === 'drive', 'pasted links are saved for the wedding (' + F.map(f => f.k).join(',') + ')');
    await cp.fill('.pgv-add input', 'https://example.com/clip.mp4'); await cp.click('.pgv-addbtn'); await cp.waitForTimeout(300);
    ok(gal().films.length === 3, 'a link that is not YouTube / Drive is refused');
    // switch the second one off
    await cp.evaluate(() => { const s = document.querySelector('[data-von="1"]'); s.checked = false; s.dispatchEvent(new Event('change')); });
    await cp.waitForFunction(() => (GALLERY.films[1] || {}).off === 1, null, { timeout: 8000 });
    ok(gal().films[1].off === 1, 'one video switched off is kept, marked off');
    ok(await cp.evaluate(() => PGFilms.list().length === 2 && PGFilms.list().every(f => !f.off)), 'guests get only the videos that are on');
    // order: move the last one up
    await cp.evaluate(() => document.querySelector('[data-vup="2"]').click());
    await cp.waitForFunction(() => GALLERY.films[1].id === 'aBcDeFgHiJk', null, { timeout: 8000 });
    ok(gal().films[1].id === 'aBcDeFgHiJk' && gal().films[2].off === 1, 'the order can be changed (↑ / ↓)');
    // shuffle
    await cp.evaluate(() => { const s = document.querySelector('[data-vk="filmOrder"]'); s.checked = true; s.dispatchEvent(new Event('change')); });
    await cp.waitForFunction(() => GALLERY.features.filmOrder === 'off', null, { timeout: 8000 });
    ok(gal().features.filmOrder === 'off', 'Shuffle is saved');
    // master switch off → nothing for guests
    await cp.evaluate(() => { const s = document.querySelector('[data-vk="films"]'); s.checked = false; s.dispatchEvent(new Event('change')); });
    await cp.waitForFunction(() => GALLERY.features.films === 'off', null, { timeout: 8000 });
    ok(gal().features.films === 'off' && await cp.evaluate(() => PGFilms.list().length === 0), 'the master switch turns all videos off');
    await cp.evaluate(() => { const s = document.querySelector('[data-vk="films"]'); s.checked = true; s.dispatchEvent(new Event('change')); });
    for (let i = 0; i < 40 && gal().features.films !== 'on'; i++) await cp.waitForTimeout(100);   // saved on the server, not only on the phone
    ok(gal().features.films === 'on', 'the master switch turns the videos back on');
    await cp.close();

    // ---- every template's film card ----
    const ids = ['v1r', 'v7r', 'v8r', 'v9r', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'w1', 'w2', 'w3'];
    const withCard = [];
    for (const id of ids) {
      call('coupleLook', { g: G, coupleKey: ck, layout: 'tpl-nt-' + id });
      const pg = await page(); await pg.waitForSelector('iframe.pg-nt-frame', { timeout: 15000 });
      const fr = await (await pg.$('iframe.pg-nt-frame')).contentFrame();
      await fr.waitForFunction(() => document.documentElement.classList.contains('emb-ready'), null, { timeout: 15000 }); await pg.waitForTimeout(300);
      const r = await fr.evaluate(() => { const t = [...document.querySelectorAll('#vp .pill-play,#vp .pg-filmtag')]; return { n: t.length, txt: t.map(x => x.textContent).join('|'), fake: /playing/i.test(t.map(x => x.textContent).join(' ')) }; });
      if (r.n) { withCard.push(id); ok(/play our film|▶ PLAY/i.test(r.txt) && !r.fake, id + ': the film card says “Play our film” (no fake “playing”)' + (/play our film|▶ PLAY/i.test(r.txt) ? '' : ' [' + r.txt + ']')); }
      if (process.env.SHOT && r.n) { await fr.evaluate(() => document.querySelector('#vp .pill-play,#vp .pg-filmtag').scrollIntoView({ block: 'center' })); await pg.waitForTimeout(500); await pg.screenshot({ path: '/tmp/vid_' + id + '.jpg', type: 'jpeg', quality: 60 }); }
      if (r.n && withCard.length === 1) {
        await fr.evaluate(() => { const t = document.querySelector('#vp .pill-play,#vp .pg-filmtag'); t.scrollIntoView({ block: 'center' }); t.click(); });
        await pg.waitForSelector('.pgf-tv .pgf-stage iframe', { timeout: 6000 });
        ok(await pg.evaluate(() => /youtube-nocookie|drive\.google/.test(document.querySelector('.pgf-tv iframe').src)), id + ': a tap opens the films full screen and plays');
        await pg.click('.pgf-tv-x'); await pg.waitForTimeout(300);
        ok(!(await pg.$('.pgf-tv')), id + ': ✕ closes the films');
      }
      await pg.close();
    }
    ok(withCard.length >= 6, 'templates with a film card: ' + withCard.join(', '));
    // step 141: Quick settings › Videos opens the editor at the video links
    { call('coupleLook', { g: G, coupleKey: ck, layout: 'tpl-nt-v1r' });
      const qp = await page('?couple=' + ck); await qp.waitForFunction(() => window.PGControl && PGControl.role() === 'couple', null, { timeout: 15000 });
      await qp.evaluate(() => PGControl.open()); await qp.waitForSelector('.pgcp-quick [data-quick="videos"]', { timeout: 8000 });
      await qp.click('.pgcp-quick [data-quick="videos"]'); await qp.waitForSelector('.pgne [data-film-add]', { timeout: 10000 }); await qp.waitForTimeout(600);
      const v = await qp.evaluate(() => { const i = document.querySelector('.pgne [data-film-add]'), r = i.getBoundingClientRect(); return { inView: r.top >= 0 && r.bottom <= innerHeight, rows: document.querySelectorAll('.pgne [data-film-del]').length }; });
      ok(v.inView && v.rows === 3, 'Quick settings › Videos: the editor opens at Your videos (paste a link / remove) ' + JSON.stringify(v));
      await qp.close(); }
    // no videos → guests see only the photo
    call('coupleLook', { g: G, coupleKey: ck, layout: 'tpl-nt-' + withCard[0], films: '[]' });
    const pg = await page(); await pg.waitForSelector('iframe.pg-nt-frame', { timeout: 15000 });
    const fr = await (await pg.$('iframe.pg-nt-frame')).contentFrame();
    await fr.waitForFunction(() => document.documentElement.classList.contains('emb-ready'), null, { timeout: 15000 }); await pg.waitForTimeout(300);
    ok(await fr.evaluate(() => [...document.querySelectorAll('#vp .pill-play,#vp .pg-filmtag')].every(x => x.style.display === 'none')), 'no videos: the film card shows no play sign for guests');
    await pg.close();
  } catch (e) { ok(false, 'test crashed: ' + e.message); }
  ok(!errors.length, 'page errors: ' + JSON.stringify(errors.slice(0, 3)));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
});
