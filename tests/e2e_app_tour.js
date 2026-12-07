// Browser test (step 170): the app tour in parts — welcome card (Show me / No thanks), the Hub part on a phone and on a laptop
// (the spotlight sits on the real nav button), "Show me around" in the ☰ menu, the Control Panel part for the couple. Fictional wedding.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail, DRIVE } = require('./gas_mock');
const root = path.join(__dirname, '..'), FX = path.join(__dirname, 'fixtures'), files = fs.readdirSync(FX).filter(f => f.endsWith('.jpg'));
const W = 'APPTOURWEDDING0000170';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
[['APPTOURHALDI00000170', 'Haldi'], ['APPTOURWEDEV0000170', 'Wedding']].forEach(([id, n], k) => { DRIVE.folders[id] = { name: n, parent: W }; for (let i = 0; i < 6; i++) DRIVE.files['AT' + k + i] = { name: 'p' + i + '.jpg', parent: id, mime: 'image/jpeg' }; });
function login(email) { call('requestCode', { email }); const code = /code: (\d{6})/.exec(mail[mail.length - 1].subject)[1]; return call('verifyCode', { email, code }).token; }
const admin = login('adcmediaa@gmail.com');
const G = call('setGallery', { token: admin, orderId: call('queue', { token: admin }).recentDone[0].orderId, folderUrl: W, title: 'Anika & Rohan', eventDate: '2026-12-14' }).galleryId;
const ck = call('facesStatus', { token: admin, g: G }).gallery.coupleKey;
const bytesOf = (id) => { const n = parseInt(String(id).replace(/\D/g, ''), 10) || 0; return fs.readFileSync(path.join(FX, files[n % files.length])); };
global.__fetchBytes = bytesOf;
const SHOTS = process.env.SHOTS || '';

const srv = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api') { let b = ''; req.on('data', d => b += d); req.on('end', () => { const p = JSON.parse(b); res.end(JSON.stringify(call(p.action, p))); }); return; }
  if (req.url === '/app/config.js') { res.end("window.PG_CONFIG={apiUrl:'/api'}"); return; }
  let u = req.url.split('?')[0]; if (/^\/(g|c|ph|pg)\/[a-z0-9]+(\/[A-Za-z0-9_-]+)?$/.test(u)) u = '/app/gallery.html';
  fs.readFile(path.join(root, u), (e, d) => { if (e) { res.statusCode = 404; res.end(); } else { res.setHeader('Content-Type', u.endsWith('.html') ? 'text/html' : u.endsWith('.css') ? 'text/css' : u.endsWith('.json') ? 'application/json' : u.endsWith('.webp') ? 'image/webp' : 'text/javascript'); res.end(d); } });
}).listen(8978, '127.0.0.1', async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const open = async (q, laptop, tourOn = true) => {
    const ctx = await b.newContext(laptop ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    if (tourOn) await ctx.addInitScript(() => { window.__pgTourTest = true; });
    const pg = await ctx.newPage(); pg.on('pageerror', e => errors.push(e.message));
    await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });
    await pg.route('**fonts.g**', r => r.abort());
    await pg.goto('http://127.0.0.1:8978/g/' + G + (q || '')); await pg.waitForFunction(() => typeof GALLERY !== 'undefined' && (GALLERY.events || []).length && window.PGAppTour, null, { timeout: 20000 });
    return pg;
  };
  const shot = (pg, n) => SHOTS ? pg.screenshot({ path: path.join(SHOTS, n + '.png') }) : null;
  // the spotlight hole sits on the element (within a few px)
  const holeOn = (pg, sel) => pg.evaluate((sel) => {
    const h = document.querySelector('.pgat-hole'), t = [...document.querySelectorAll(sel)].find(e => e.getClientRects().length);
    if (!h || !t) return false; const a = h.getBoundingClientRect(), r = t.getBoundingClientRect();
    return a.left <= r.left + 2 && a.right >= r.right - 2 && a.top <= r.top + 2 && a.bottom >= r.bottom - 2;
  }, sel);
  try {
    // ---- automated browsers without the test flag: no tour at all ----
    const quiet = await open('', false, false); await quiet.waitForTimeout(2500);
    ok(!(await quiet.$('.pgat-welcome-wrap, .pgat-layer')), 'no tour in other automated tests');
    await quiet.context().close();

    // ---- guest on a phone: welcome card → Show me → Hub part with the spotlight on the nav ----
    const g = await open('');
    await g.waitForSelector('.pgat-welcome-wrap', { timeout: 8000 });
    ok(/30-second tour/.test(await g.textContent('.pgat-welcome')), 'the welcome card asks about a short tour');
    await shot(g, '1-welcome-phone');
    await g.click('.pgat-welcome .pgat-btn-primary');
    await g.waitForSelector('.pgat-bubble', { timeout: 5000 });
    ok(await holeOn(g, '#globalNav [data-nav="hub"]'), 'phone: the first step lights up the Hub button in the bottom bar');
    await shot(g, '2-hub-tour-phone');
    let n = 0; while (await g.$('.pgat-bubble') && n++ < 12) { await g.click('.pgat-bubble .pgat-btn-primary'); await g.waitForTimeout(250); }
    ok(!(await g.$('.pgat-layer')), 'the Hub part ends after the last step');
    const st = await g.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('pg_tour_')).map(k => localStorage[k]).join(''));
    ok(/hub/.test(st), 'the Hub part is remembered as seen');
    // reload: no welcome card again
    await g.reload(); await g.waitForFunction(() => window.PGAppTour); await g.waitForTimeout(2500);
    ok(!(await g.$('.pgat-welcome-wrap')), 'the welcome card shows only once');
    // ☰ → Show me around runs it again
    await g.click('#pgMenuBtn'); await g.waitForTimeout(300);
    const item = g.locator('text=Show me around').first();
    ok(await item.count() > 0, 'the ☰ menu has “Show me around”');
    await item.click(); await g.waitForSelector('.pgat-bubble', { timeout: 5000 });
    ok(true, '“Show me around” starts the tour of the screen you are on');
    await g.keyboard.press('Escape'); await g.waitForTimeout(200);
    await g.context().close();

    // ---- laptop: the spotlight is on the top-bar button, not floating ----
    const l = await open('', true);
    await l.waitForSelector('.pgat-welcome-wrap', { timeout: 8000 }); await l.click('.pgat-welcome .pgat-btn-primary');
    await l.waitForSelector('.pgat-bubble', { timeout: 5000 });
    ok(await holeOn(l, '.pg-topnav [data-go="hub"]'), 'laptop: the first step lights up the Hub button in the top bar');
    await shot(l, '3-hub-tour-laptop');
    await l.context().close();

    // ---- couple: No thanks, then opening the Control Panel runs the panel part once ----
    const c = await open('?couple=' + ck);
    await c.waitForSelector('.pgat-welcome-wrap', { timeout: 8000 }); await c.click('.pgat-welcome .pgat-btn:not(.pgat-btn-primary)');
    await c.waitForTimeout(300);
    ok(!(await c.$('.pgat-welcome-wrap')), '“No thanks” closes the card');
    await c.evaluate(() => PGControl.open ? PGControl.open() : document.querySelector('[data-go="settings"], #pgCtrlBtn').click());
    await c.waitForSelector('.pgat-bubble', { timeout: 6000 });
    ok(await holeOn(c, '.pgcp-item[data-tab="layout"]'), 'Control Panel: the first step lights up Layout, above the panel');
    ok(await c.evaluate(() => { const r = document.querySelector('.pgat-bubble').getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + 10); return !!(e && e.closest('.pgat-bubble')); }), 'the tour bubble sits on top of the Control Panel');
    await shot(c, '4-panel-tour-phone');
    await c.context().close();
  } catch (e) { ok(false, 'threw: ' + e.message); }
  console.log('page errors:', JSON.stringify(errors)); if (errors.length) fails++;
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
});
