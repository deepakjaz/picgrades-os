// Step 124: browser preparation, 2048px / 300 DPI output, web-map image use, and guest download routing.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { call, mail, DRIVE } = require('./gas_mock');
const root = path.join(__dirname, '..');
const W = 'PREPAREPHOTOSE2EWEDDING000001';
const PHOTO = 'PREP124E2EPHOTO0000000001';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
DRIVE.folders[W + 'event'] = { name: 'Ceremony', parent: W };
DRIVE.files[PHOTO] = { name: 'large-test.jpg', parent: W + 'event', mime: 'image/jpeg', bytes: [255, 216, 255, 217] };

function login(email) {
  call('requestCode', { email });
  const code = /code: (\d{6})/.exec(mail[mail.length - 1].subject)[1];
  return call('verifyCode', { email, code }).token;
}
const admin = login('adcmediaa@gmail.com');
const made = call('setGallery', {
  token: admin,
  orderId: call('queue', { token: admin }).recentDone[0].orderId,
  folderUrl: W,
  title: 'Anika & Rohan',
  eventDate: '2026-12-14'
});
const galleryId = made.galleryId;
const coupleKey = call('facesStatus', { token: admin, g: galleryId }).gallery.coupleKey;

const srv = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try { const p = JSON.parse(body); res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(call(p.action, p))); }
      catch (e) { res.statusCode = 400; res.end(JSON.stringify({ ok: false, error: e.message })); }
    });
    return;
  }
  if (req.method === 'POST' && req.url === '/seed') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      const p = JSON.parse(body);
      DRIVE.files[PHOTO].bytes = Array.from(Buffer.from(p.data, 'base64'));
      res.end('ok');
    });
    return;
  }
  if (req.method === 'GET' && req.url.startsWith('/file?id=')) {
    const id = new URL(req.url, 'http://localhost').searchParams.get('id');
    const f = DRIVE.files[id];
    if (!f) { res.statusCode = 404; return res.end(); }
    res.setHeader('Content-Type', f.mime || 'image/jpeg');
    return res.end(Buffer.from(f.bytes || []));
  }
  if (req.url === '/app/config.js') { res.end("window.PG_CONFIG={apiUrl:'/api'}"); return; }
  let url = req.url.split('?')[0];
  if (/^\/(g|c|ph|pg)\/[a-z0-9]+(\/[A-Za-z0-9_-]+)?$/.test(url)) url = '/app/gallery.html';
  fs.readFile(path.join(root, url), (err, data) => {
    if (err) { res.statusCode = 404; return res.end(); }
    res.setHeader('Content-Type', url.endsWith('.html') ? 'text/html' : url.endsWith('.css') ? 'text/css' : url.endsWith('.json') ? 'application/json' : 'text/javascript');
    res.end(data);
  });
});

srv.listen(8952, async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const errors = [];
  let failures = 0;
  const ok = (condition, label) => {
    console.log((condition ? 'ok   ' : 'FAIL ') + label);
    if (!condition) failures++;
  };
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 860 }, acceptDownloads: true });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await require('./fonts_local').install(page);
    await page.goto('http://localhost:8952/app/gallery.html?g=' + encodeURIComponent(galleryId) + '&couple=' + encodeURIComponent(coupleKey));
    await page.waitForSelector('#pgBoot.hide', { state: 'attached' });
    await page.waitForFunction(() => window.PGControl && PGControl.role() === 'couple', null, { timeout: 15000 });

    // Create a 6000x4000 JPEG with distinct top/bottom bands, then place it into the test Drive original.
    const base64 = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 6000; canvas.height = 4000;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#e02020'; ctx.fillRect(0, 0, 6000, 2000);
      ctx.fillStyle = '#2040e0'; ctx.fillRect(0, 2000, 6000, 2000);
      return canvas.toDataURL('image/jpeg', 0.94).split(',')[1];
    });
    const seed = await page.request.post('http://localhost:8952/seed', { data: { data: base64 } });
    ok(seed.ok(), 'large test JPEG seeded as the wedding original');
    const originalBytes = Buffer.from(DRIVE.files[PHOTO].bytes);

    await page.evaluate(() => { PGControl.open(); PGControl.go('prep'); });
    await page.waitForSelector('.pg-prep-card');
    await page.click('.pg-prep-btn:not(.pg-prep-btn-secondary)');
    await page.waitForFunction(() => {
      const s = document.querySelector('.pg-prep-status');
      return s && /1 of 1 photos ready/.test(s.textContent);
    }, null, { timeout: 120000 });

    const status = call('prepStatus', { g: galleryId, coupleKey });
    const webId = status && status.done === 1 ? JSON.parse(
      Object.values(DRIVE.files).find(f => f.name === 'picgrades-web-map.json').content
    )[PHOTO] : '';
    const webFile = DRIVE.files[webId];
    ok(!!webFile && webFile.parent !== W + 'event', 'web copy was created separately from the original');
    ok(Buffer.from(DRIVE.files[PHOTO].bytes).equals(Buffer.from(base64, 'base64')), 'original file bytes were not changed');

    const dimensions = await page.evaluate(async id => {
      const response = await fetch('/file?id=' + encodeURIComponent(id));
      const bitmap = await createImageBitmap(await response.blob());
      const canvas = document.createElement('canvas'); canvas.width = bitmap.width; canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d'); ctx.drawImage(bitmap, 0, 0);
      const top = Array.from(ctx.getImageData(100, 100, 1, 1).data);
      const bottom = Array.from(ctx.getImageData(100, bitmap.height - 100, 1, 1).data);
      bitmap.close();
      return { width: canvas.width, height: canvas.height, top, bottom };
    }, webId);
    ok(dimensions.width === 2048 && dimensions.height === 1365, 'web JPEG is 2048x1365 with no upscaling');
    ok(dimensions.top[0] > dimensions.top[2] && dimensions.bottom[2] > dimensions.bottom[0], 'top and bottom image orientation is preserved');

    const bytes = Buffer.from(webFile.bytes);
    let jfif = -1;
    for (let i = 2; i + 17 < bytes.length; i++) {
      if (bytes[i] === 0xff && bytes[i + 1] === 0xe0 && bytes.toString('ascii', i + 4, i + 9) === 'JFIF\0') { jfif = i; break; }
    }
    ok(jfif >= 0 && bytes[jfif + 11] === 1 && bytes.readUInt16BE(jfif + 12) === 300 && bytes.readUInt16BE(jfif + 14) === 300, 'web JPEG contains 300 DPI JFIF density');

    await page.evaluate(async () => { const r = await pgApi('getGallery'); GALLERY.webMap = r.gallery.webMap || {}; });
    ok(await page.evaluate(id => pgImg(id, 2048).includes(GALLERY.webMap[id]), PHOTO), 'gallery image URL resolves to the web copy');

    const guest = await context.newPage();
    guest.on('pageerror', error => errors.push(error.message));
    let downloadedId = '', downloadedUrl = '';
    await guest.route('https://lh3.googleusercontent.com/**', async route => {
      const reqUrl = route.request().url(), reqId = (reqUrl.match(/\/d\/([^=?]+)/) || [])[1] || '';
      if (/=(d|s2048)$/.test(reqUrl) || !downloadedUrl) { downloadedUrl = reqUrl; downloadedId = reqId; }   // thumbnails (=w…) load too; keep the download request
      const f = DRIVE.files[reqId];
      if (!f) return route.abort();
      await route.fulfill({ status: 200, contentType: 'image/jpeg', headers: { 'Access-Control-Allow-Origin': '*' }, body: Buffer.from(f.bytes || []) });
    });
    await guest.goto('http://localhost:8952/g/' + galleryId);
    await guest.waitForSelector('#pgBoot.hide', { state: 'attached' });
    await guest.waitForFunction(() => typeof GALLERY !== 'undefined' && GALLERY.webMap, null, { timeout: 15000 });
    // guests may download only photos they are allowed (24-rules.js): use an invite link with downloads on, as a real guest would
    await guest.evaluate(() => { GALLERY.invite = Object.assign({}, GALLERY.invite, { download: 'on' }); });
    const [download] = await Promise.all([
      guest.waitForEvent('download', { timeout: 20000 }),
      guest.evaluate(id => pgDownload({ id, ceremony: 'Ceremony', n: 1 }), PHOTO)
    ]);
    ok(downloadedId === webId, 'guest Download requests the web copy, not the original');
    ok(downloadedUrl.endsWith('=d'), 'guest Download asks Drive for the file bytes, not a resized image');
    ok(!!download.suggestedFilename(), 'guest download creates a JPEG file');
    const guestBytes = fs.readFileSync(await download.path());
    ok(guestBytes.length === webFile.bytes.length && guestBytes.equals(Buffer.from(webFile.bytes)), 'guest download bytes exactly match the saved web copy');
    ok(guestBytes.readUInt16BE(jfif + 12) === 300 && guestBytes.readUInt16BE(jfif + 14) === 300, 'downloaded web copy retains its 300 DPI JFIF tag');

    // Step 144: without a web copy yet, a guest still gets a web photo — Google's own 2048 px copy, never the original file.
    downloadedId = ''; downloadedUrl = '';
    const [fallbackDownload] = await Promise.all([
      guest.waitForEvent('download', { timeout: 20000 }),
      guest.evaluate(id => { delete GALLERY.webMap[id]; return pgDownload({ id, ceremony: 'Ceremony', n: 1 }); }, PHOTO)
    ]);
    const fallbackBytes = fs.readFileSync(await fallbackDownload.path());
    ok(downloadedId === PHOTO && downloadedUrl.endsWith('=s2048') && fallbackBytes.length > 0, 'guest without a web copy gets Google\'s 2048 px copy, not the original file');
    downloadedId = ''; downloadedUrl = '';
    await Promise.all([guest.waitForEvent('download', { timeout: 20000 }), guest.evaluate(id => pgDownload({ id, ceremony: 'Ceremony', n: 1 }, true), PHOTO)]);
    ok(!downloadedUrl.endsWith('=d'), 'a guest asking for Full size still gets the web photo (Full is only for the couple / photographer)');

    // Privileged original action also downloads the true Drive original, untouched.
    let originalId = '', originalUrl = '';
    await page.route('https://lh3.googleusercontent.com/**', async route => {
      originalUrl = route.request().url();
      originalId = new URL(originalUrl).pathname.split('/d/')[1].split('=')[0];
      const f = DRIVE.files[originalId];
      if (!f) return route.abort();
      await route.fulfill({ status: 200, contentType: 'image/jpeg', headers: { 'Access-Control-Allow-Origin': '*' }, body: Buffer.from(f.bytes || []) });
    });
    const [originalDownload] = await Promise.all([
      page.waitForEvent('download', { timeout: 20000 }),
      page.evaluate(id => pgDownload({ id, ceremony: 'Ceremony', n: 1 }, true), PHOTO)
    ]);
    const originalDownloadBytes = fs.readFileSync(await originalDownload.path());
    ok(originalId === PHOTO && originalUrl.endsWith('=d'), 'Download original requests the original Drive file');
    ok(originalDownloadBytes.equals(originalBytes), 'Download original preserves original bytes exactly');
    await guest.close();
    await context.close();
  } catch (error) {
    failures++;
    console.error('FAIL e2e exception:', error && error.stack || error);
  } finally {
    console.log('page errors: ' + JSON.stringify(errors));
    if (errors.length) failures++;
    await browser.close();
    srv.close();
    process.exitCode = failures ? 1 : 0;
  }
});
