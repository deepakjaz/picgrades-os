// Browser test (step 145): Moments — the couple chooses the moments (Select → Add to Moments, Control Panel › Story › Moments, “Choose”),
// the grid shows 3 in a row on a phone, a one-time tip shows the grid; guests see the chosen moments. Fictional wedding.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail, DRIVE } = require('./gas_mock');
const root = path.join(__dirname, '..'), FX = path.join(__dirname, 'fixtures'), files = fs.readdirSync(FX).filter(f => f.endsWith('.jpg'));
const W = 'MOMENTSPICKWEDDING0145';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
[['MOMENTSPICKHALDI00145', 'Haldi'], ['MOMENTSPICKWEDEV00145', 'Wedding']].forEach(([id, n], k) => { DRIVE.folders[id] = { name: n, parent: W }; for (let i = 0; i < 6; i++) DRIVE.files['MK' + k + i] = { name: 'p' + i + '.jpg', parent: id, mime: 'image/jpeg' }; });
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
}).listen(8977, '127.0.0.1', async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const open = async (q) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), pg = await ctx.newPage(); pg.on('pageerror', e => errors.push(e.message));
    await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });
    await pg.route('**fonts.g**', r => r.abort());
    await pg.goto('http://127.0.0.1:8977/g/' + G + (q || '')); await pg.waitForFunction(() => typeof pgOpenEvent === 'function' && typeof GALLERY !== 'undefined' && GALLERY && (GALLERY.events || []).length && window.PGControl, null, { timeout: 20000 });
    return pg;
  };
  try {
    const story = () => call('getGallery', { g: G, coupleKey: ck }).gallery.story || {};
    // ---- the couple picks 3 moments from an event (Select → Add to Moments) ----
    const cp = await open('?couple=' + ck);
    await cp.evaluate(() => pgOpenEvent(GALLERY.events[1].name)); await cp.waitForSelector('#view-event .pgx-cell');
    await cp.click('.pgsel-btn'); for (const i of [2, 0, 1]) await cp.click('#view-event .pgx-cell[data-i="' + i + '"]');
    ok(/Add to Moments/.test(await cp.textContent('.pgsel-bar')), 'the Select bar offers “Add to Moments”');
    await cp.click('.pgsel-acts [data-a="rm"]'); await cp.waitForFunction(() => !(window.PGStoryPicks && PGStoryPicks.saving()), null, { timeout: 8000 }); await cp.waitForTimeout(300);
    const want = await cp.evaluate(() => [2, 0, 1].map(i => GALLERY.events[1].photos[i].id));
    ok(JSON.stringify(story().rm) === JSON.stringify(want), '3 moments saved for the wedding, in the order picked ' + JSON.stringify(story().rm));
    await cp.waitForTimeout(600); await cp.evaluate(() => switchViewFromNav('moments')); await cp.waitForSelector('#pgmFeed .pgm-item');
    const feed1 = await cp.evaluate(() => [...document.querySelectorAll('#pgmFeed .pgm-item')].slice(0, 4).map(x => x.dataset.pid));
    ok(JSON.stringify(feed1.slice(0, 3)) === JSON.stringify(want), 'Moments opens with the chosen moments ' + JSON.stringify(feed1) + ' ' + JSON.stringify(await cp.evaluate(() => ROOT_SET.map(m => m.id))));
    ok(await cp.isVisible('.pgx-mchoose'), 'the couple sees “Choose” in Moments');
    await cp.waitForSelector('.pgx-mtip', { timeout: 3000 }); if (process.env.SHOT) await cp.screenshot({ path: '/tmp/m_tip.jpg', type: 'jpeg', quality: 55 }); ok(true, 'the first time, a tip shows that Moments is also a grid');
    await cp.click('.pgx-togrid'); await cp.waitForTimeout(400);
    if (process.env.SHOT) await cp.screenshot({ path: '/tmp/m_grid.jpg', type: 'jpeg', quality: 55 });
    ok(await cp.evaluate(() => getComputedStyle(document.querySelector('.pgx-mgrid .pgx-grid')).getPropertyValue('--c').trim() === '3'), 'the Moments grid shows 3 in a row on a phone');
    await cp.click('.pgx-mgrid .pgx-cell[data-i="1"]'); await cp.waitForTimeout(300);
    await cp.evaluate(() => switchViewFromNav('hub')); await cp.evaluate(() => switchViewFromNav('moments')); await cp.waitForTimeout(400);
    ok(!(await cp.$('.pgx-mtip')), 'the tip shows only once');
    // Choose → the picker opens right in Moments (step 158); remove one there and Done
    // step 169: Choose shows your current moments first; change one from its own collection, remove one, Save
    await cp.click('.pgx-mchoose'); await cp.waitForSelector('.pgmp-sheet', { timeout: 8000 });
    ok(/3 of 10/.test(await cp.textContent('.pgmp-sub')) && (await cp.$$('.pgmp-tile')).length === 3, 'Choose shows the 3 current moments first (3 of 10)');
    ok(await cp.evaluate(w => document.querySelector('.pgmp-tile img').src.includes(w), want[0]), 'in their order');
    if (process.env.SHOT) await cp.screenshot({ path: '/tmp/m_list.jpg', type: 'jpeg', quality: 60 });
    await cp.click('.pgmp-tile:nth-child(3) .pgmp-tile-main'); await cp.waitForSelector('.pgmp-acc', { timeout: 4000 });
    const acc = await cp.evaluate(() => ({ open: document.querySelectorAll('.pgmp-acc-panel').length, all: document.querySelectorAll('.pgmp-acc').length, now: document.querySelectorAll('.pgmp-pick-cell.is-now').length }));
    ok(acc.open === 1 && acc.all >= 1 && acc.now === 1, 'changing one opens only its own collection, with that photo marked Now ' + JSON.stringify(acc));
    if (process.env.SHOT) await cp.screenshot({ path: '/tmp/m_pick.jpg', type: 'jpeg', quality: 60 });
    await cp.click('.pgmp-back-btn'); await cp.waitForSelector('.pgmp-tile');
    await cp.click('.pgmp-tile:nth-child(1) .pgmp-remove-btn'); await cp.click('.pgmp-save-btn');
    await cp.waitForFunction(() => !document.querySelector('.pgmp-sheet') && !(window.PGStoryPicks && PGStoryPicks.saving()), null, { timeout: 8000 }); await cp.waitForTimeout(300);
    ok(story().rm.length === 2 && story().rm[0] === want[1], 'a moment can be removed there, and Done saves');
    await cp.close();
    // ---- a guest (photos only after Find me) still sees the chosen moments ----
    call('coupleLook', { g: G, coupleKey: ck });   // no change; guests below
    const gp = await open(''); await gp.evaluate(() => switchViewFromNav('moments')); await gp.waitForSelector('#pgmFeed .pgm-item', { timeout: 8000 });
    ok(JSON.stringify(await gp.evaluate(() => [...document.querySelectorAll('#pgmFeed .pgm-item')].slice(0, 2).map(x => x.dataset.pid))) === JSON.stringify(want.slice(1)), 'guests see the chosen moments in Moments');
    ok(!(await gp.isVisible('.pgx-mchoose')), 'guests do not see “Choose”');
    await gp.close();
  } catch (e) { ok(false, 'test crashed: ' + e.message); }
  ok(!errors.length, 'page errors: ' + JSON.stringify(errors.slice(0, 3)));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
});
