// Step 117 browser check: join two photo-time groups, then All in one; Events shows one event.
const http = require('http'), fs = require('fs'), path = require('path');
const { call, mail, DRIVE } = require('./gas_mock');
const root = path.join(__dirname, '..'), FX = path.join(__dirname, 'fixtures');
const photos = fs.readdirSync(FX).filter(f => /\.jpg$/i.test(f));
const W = 'STEP117BROWSERWEDDING01';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
function add(id, time) { const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(time); DRIVE.files[id] = { name: id + '.jpg', parent: W, mime: 'image/jpeg', time: m ? m[1] + ':' + m[2] + ':' + m[3] + ' ' + m[4] + ':' + m[5] + ':00' : '' }; }
for (let i = 0; i < 6; i++) add('B117A' + i, '2026-11-20 09:' + String(i * 10).padStart(2, '0'));
for (let i = 0; i < 6; i++) add('B117B' + i, '2026-11-20 17:' + String(i * 10).padStart(2, '0'));
function login(email) {
  call('requestCode', { email });
  const code = /code: (\d{6})/.exec(mail[mail.length - 1].subject)[1];
  return call('verifyCode', { email, code }).token;
}
const admin = login('adcmediaa@gmail.com');
const order = call('queue', { token: admin }).recentDone[0];
const made = call('setGallery', { token: admin, orderId: order.orderId, folderUrl: W, title: 'Anika & Rohan' });
const galleryId = made.galleryId, coupleKey = call('facesStatus', { token: admin, g: galleryId }).gallery.coupleKey;
const bytesOf = id => fs.readFileSync(path.join(FX, photos[(parseInt(String(id).replace(/\D/g, ''), 10) || 0) % photos.length]));
global.__fetchBytes = bytesOf;

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api') {
    let body = ''; req.on('data', d => body += d); req.on('end', () => {
      const p = JSON.parse(body); res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(call(p.action, p)));
    }); return;
  }
  if (req.url === '/app/config.js') { res.setHeader('Content-Type', 'text/javascript'); res.end("window.PG_CONFIG={apiUrl:'/api'}"); return; }
  let u = req.url.split('?')[0];
  if (/^\/(g|c|ph|pg)\/[a-z0-9]+(\/[A-Za-z0-9_-]+)?$/i.test(u)) u = '/app/gallery.html';
  const file = path.join(root, u.replace(/^\/+/, ''));
  fs.readFile(file, (err, data) => {
    if (err) { res.statusCode = 404; res.end('Not found'); return; }
    const ext = path.extname(file);
    res.setHeader('Content-Type', ({ '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.json':'application/json' })[ext] || 'application/octet-stream');
    res.end(data);
  });
});
server.listen(8940, async () => {
  const { chromium } = require('playwright'), browser = await chromium.launch();
  const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const timeEvents = () => page.evaluate(() => GALLERY.events.filter(e => e.timeGroupKey || e.timeGroupKeys).map(e => e.name + ':' + e.photos.length));
  let page;
  try {
    page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    page.on('pageerror', e => errors.push(e.message));
    await page.route('https://lh3.googleusercontent.com/**', r => {
      const id = (r.request().url().match(/\/d\/([^=?]+)/) || [,''])[1];
      r.fulfill({ contentType: 'image/jpeg', body: bytesOf(id) });
    });
    await page.goto('http://localhost:8940/g/' + galleryId + '?couple=' + coupleKey);
    await page.waitForSelector('#pgBoot.hide', { state: 'attached' });
    await page.waitForFunction(() => window.PGControl && PGControl.role() === 'couple', null, { timeout: 10000 });
    await page.evaluate(() => PGControl.open('timeGroups'));
    await page.waitForSelector('.pg-t1-pane .pg-t1-card');
    const cards = page.locator('.pg-t1-card');
    ok(!(await cards.nth(0).locator('.pg-t1-join').isVisible()) && await cards.nth(1).locator('.pg-t1-join').isVisible(), 'only the second group shows "Join with the one above"');
    const jb = await cards.nth(1).locator('.pg-t1-join').boundingBox();
    ok(jb && jb.height >= 44, 'join button is a 44 px tap target');
    await cards.nth(0).locator('input[data-time-name]').fill('Wedding');
    await cards.nth(1).locator('.pg-t1-join').click();
    ok(await cards.nth(1).locator('input[data-time-name]').inputValue() === 'Wedding', 'join copies the name of the group above');
    ok(await cards.nth(1).evaluate(c => c.classList.contains('pg-t1-joined')) && /✓/.test(await cards.nth(1).locator('.pg-t1-join').textContent()), 'joined card is marked');
    await page.screenshot({ path: '/tmp/step117_join.png' });
    await page.locator('.pg-t1-save').click();
    await page.waitForFunction(() => GALLERY.events.filter(e => e.timeGroupKeys).length === 1, null, { timeout: 10000 });
    ok(JSON.stringify(await timeEvents()) === '["Wedding:12"]', 'saving makes one Wedding event with all 12 photos');

    await page.locator('.pg-t1-allon').check();
    ok(await page.locator('.pg-t1-save').textContent() === 'Save names', 'a change after saving puts the button back to "Save names"');
    ok(await page.locator('.pg-t1-allinput').isVisible() && await page.locator('.pg-t1-allinput').inputValue() === 'Our wedding', 'All in one shows its name box, filled with "Our wedding"');
    ok(!(await cards.nth(0).locator('input[data-time-name]').isVisible()), 'per-group names are hidden while All in one is on');
    await page.screenshot({ path: '/tmp/step117_all.png' });
    await page.locator('.pg-t1-save').click();
    await page.waitForFunction(() => GALLERY.timeAll === 'Our wedding', null, { timeout: 10000 });
    ok(JSON.stringify(await timeEvents()) === '["Our wedding:12"]', 'All in one saves as a single event');
    await page.locator('.pg-t1-allon').uncheck();
    await page.locator('.pg-t1-save').click();
    await page.waitForFunction(() => !GALLERY.timeAll, null, { timeout: 10000 });
    ok(JSON.stringify(await timeEvents()) === '["Wedding:12"]', 'turning All in one off brings back the named groups');
    console.log('page errors: ' + JSON.stringify(errors));
    if (errors.length) fails++;
  } catch (e) {
    fails++; console.error('FAIL browser check threw:', e && e.stack || e);
    console.log('page errors: ' + JSON.stringify(errors));
  } finally {
    await browser.close(); server.close(() => process.exit(fails ? 1 : 0));
  }
});
