// Step 156 browser check: Refresh photos and Delete gallery — on the admin page (weddings made directly) and in the
// Control Panel › Drive folder (studio / PicGrades). Delete needs the wedding name typed; the Drive folder stays.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail, DRIVE } = require('./gas_mock');
const root = path.join(__dirname, '..'), FX = path.join(__dirname, 'fixtures');
const mk = (W, n) => { DRIVE.folders[W] = { name: 'T', access: 'ANYONE_WITH_LINK' }; DRIVE.folders[W + 'w'] = { name: 'Wedding', parent: W }; for (let i = 0; i < n; i++) DRIVE.files[W + 'f' + i] = { name: i + '.jpg', parent: W + 'w', mime: 'image/jpeg' }; return 'https://drive.google.com/drive/folders/' + W; };
const A = mk('REFRESHDELETEA00156', 4), B = mk('REFRESHDELETEB00156', 7), C = mk('REFRESHDELETEC00156', 3);
global.__fetchBytes = () => fs.readFileSync(path.join(FX, 'sample1.jpg'));
const codeOf = email => { const m = mail.slice().reverse().find(x => x.to === email && /code: (\d{6})/.test(x.subject)); return m && /code: (\d{6})/.exec(m.subject)[1]; };
call('requestCode', { email: 'adcmediaa@gmail.com' });
const admin = call('verifyCode', { email: 'adcmediaa@gmail.com', code: codeOf('adcmediaa@gmail.com') }).token;
const w1 = call('adminMakeWedding', { token: admin, email: 'neha156@example.com', name: 'Neha Rao', title: 'Neha & Arjun', folderUrl: A });
const w2 = call('adminMakeWedding', { token: admin, email: 'tara156@example.com', name: 'Tara Sen', title: 'Tara & Vikram', folderUrl: C });
const srv = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api') { let b = ''; req.on('data', d => b += d); req.on('end', () => { const p = JSON.parse(b); res.end(JSON.stringify(call(p.action, p))); }); return; }
  if (req.url === '/app/config.js') { res.end("window.PG_CONFIG={apiUrl:'/api'}"); return; }
  let u = req.url.split('?')[0]; if (/^\/(g|c|ph|pg)\/[a-z0-9]+(\/[A-Za-z0-9_-]+)?$/.test(u)) u = '/app/gallery.html';
  const f = path.join(root, u);
  fs.readFile(f, (e, d) => { if (e) { res.statusCode = 404; res.end(); } else { res.setHeader('Content-Type', f.endsWith('.html') ? 'text/html' : f.endsWith('.css') ? 'text/css' : f.endsWith('.json') ? 'application/json' : f.endsWith('.webp') ? 'image/webp' : 'text/javascript'); res.end(d); } });
}).listen(8977, async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let bad = 0;
  const check = (ok, msg) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + msg); };
  async function open(url, w) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 } });
    await ctx.addInitScript(t => localStorage.setItem('pg_token', t), admin);
    const pg = await ctx.newPage(); pg.on('pageerror', e => errors.push(url + ': ' + e.message)); await pg.route('**fonts.g**', r => r.abort());
    await pg.route('https://lh3.googleusercontent.com/**', r => r.fulfill({ contentType: 'image/jpeg', body: fs.readFileSync(path.join(FX, 'sample1.jpg')) }));
    await pg.goto('http://localhost:8977' + url); await pg.waitForTimeout(1500); return pg;
  }
  try {
    // admin: a direct wedding has its folder link, Refresh photos and Delete gallery
    let pg = await open('/app/admin.html', 1280); await pg.click('[data-tab=galleries]:visible');   // step 176: weddings live in the Galleries tab
    await pg.waitForFunction(() => [...document.querySelectorAll('#qWed .qitem')].some(x => /Neha & Arjun/.test(x.textContent)), null, { timeout: 15000 });
    const item = () => pg.locator('#qWed .qitem', { hasText: 'Neha & Arjun' });
    check(/REFRESHDELETEA/.test(await item().locator('input').inputValue()), 'admin: the wedding shows its Drive folder link');
    await item().locator('input').fill(B); await item().getByText('Refresh photos').click();
    await pg.waitForFunction(() => /Refreshed: 7 photos/.test(document.getElementById('toast').textContent), null, { timeout: 15000 });
    check(true, 'admin: Refresh photos reads the new folder (7 photos)');
    pg.once('dialog', d => d.accept('wrong name'));
    await pg.locator('#qWed .qitem', { hasText: 'Neha & Arjun' }).getByText('Delete gallery').click();
    await pg.waitForFunction(() => /Type the wedding name/.test(document.getElementById('toast').textContent));
    check(true, 'admin: a wrong name does not delete');
    pg.once('dialog', d => d.accept('Neha & Arjun'));
    await pg.locator('#qWed .qitem', { hasText: 'Neha & Arjun' }).getByText('Delete gallery').click();
    await pg.waitForFunction(() => /Deleted: Neha & Arjun/.test(document.getElementById('toast').textContent));
    await pg.waitForTimeout(800);
    check(!(await pg.evaluate(() => /Neha & Arjun/.test(document.getElementById('qWed').textContent))), 'admin: after Delete it leaves the list');
    check(call('getGallery', { g: w1.galleryId }).ok === false && !!DRIVE.folders.REFRESHDELETEB00156 && DRIVE.files.REFRESHDELETEB00156f0, 'the gallery is gone; the Drive folder and photos stay');
    await pg.context().close();
    // Control Panel › Drive folder (PicGrades view), phone
    call('publishGallery', { token: admin, g: w2.galleryId, publish: true });
    pg = await open('/pg/' + w2.galleryId, 390);
    await pg.waitForFunction(() => window.PGControl && PGControl.role() === 'picgrades', null, { timeout: 15000 });
    await pg.evaluate(() => PGControl.go('wedding')); await pg.waitForSelector('.pgw-refresh');
    check(/REFRESHDELETEC/.test(await pg.locator('.pgcp-pane input[name=folder]').inputValue()), 'Control Panel: Drive folder shows the folder link');
    check(await pg.locator('.pgw-delete').isDisabled(), 'Control Panel: Delete stays off until the name is typed');
    await pg.screenshot({ path: '/tmp/s156_panel.png' });
    await pg.locator('.pgw-del input').fill('tara & vikram');
    check(!(await pg.locator('.pgw-delete').isDisabled()), 'Control Panel: typing the name turns Delete on');
    await pg.locator('.pgw-delete').click();
    await pg.waitForSelector('.pgw-gone', { timeout: 15000 });
    check(call('getGallery', { g: w2.galleryId }).ok === false, 'Control Panel: the gallery is deleted');
    await pg.context().close();
  } catch (e) { bad++; console.error(e); }
  console.log('page errors: ' + JSON.stringify(errors));
  if (errors.length) bad++;
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
});
