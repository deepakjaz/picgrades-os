// Browser test (step 173): the setup walkthrough's template step as a small studio (list, live frame, Look, Use).
// Starts like e2e_signup (sign up, create a wedding), then works on step 2.
//   · /app/?signup → couple → name, email → code → straight to "Create your wedding gallery"
//   · wedding name, date, Drive folder, functions → a Draft with its collections; the dashboard lists it (no editing balance)
//   · her couple link opens the Draft; the ☰ menu offers "Create your own wedding gallery"; the admin queue shows it
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail, DRIVE, DB } = require('./gas_mock');
const root = path.join(__dirname, '..'), FX = path.join(__dirname, 'fixtures'), files = fs.readdirSync(FX).filter(f => f.endsWith('.jpg'));
const W = 'STUDIOE2EWEDDING00173';
DRIVE.folders[W] = { name: 'Riya_Arjun', access: 'ANYONE_WITH_LINK' };
['Haldi', 'Sangeet', 'Wedding'].forEach((ev, k) => { DRIVE.folders[W + k] = { name: ev, parent: W }; for (let i = 0; i < 4; i++) DRIVE.files['SE' + k + i] = { name: ev + i + '.jpg', parent: W + k, mime: 'image/jpeg' }; });
const bytesOf = (id) => { const n = parseInt(String(id).replace(/\D/g, ''), 10) || 0; return fs.readFileSync(path.join(FX, files[n % files.length])); };
global.__fetchBytes = bytesOf;
const codeOf = email => { const m = mail.slice().reverse().find(x => x.to === email && /code: (\d{6})/.test(x.subject)); return m && /code: (\d{6})/.exec(m.subject)[1]; };
const srv = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api') { let b = ''; req.on('data', d => b += d); req.on('end', () => { const p = JSON.parse(b); res.end(JSON.stringify(call(p.action, p))); }); return; }
  if (req.url === '/app/config.js') { res.end("window.PG_CONFIG={apiUrl:'/api'}"); return; }
  let u = req.url.split('?')[0]; if (/^\/(g|c|ph|pg)\/[a-z0-9]+(\/[A-Za-z0-9_-]+)?$/.test(u)) u = '/app/gallery.html'; if (u.endsWith('/')) u += 'index.html';
  fs.readFile(path.join(root, u), (e, d) => { if (e) { res.statusCode = 404; res.end(); } else { res.setHeader('Content-Type', u.endsWith('.html') ? 'text/html' : u.endsWith('.css') ? 'text/css' : u.endsWith('.json') ? 'application/json' : 'text/javascript'); res.end(d); } });
}).listen(8877, async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let bad = 0;
  const check = (ok, msg) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + msg); };
  const SHOTS = process.env.PG_SHOTS; const shot = async (pg, n) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: true }); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage(); pg.on('pageerror', e => errors.push(e.message)); await pg.route('**fonts.g**', r => r.abort());

  // 1. sign up (the wedding app's ☰ menu opens /app/?signup)
  await pg.goto('http://localhost:8877/app/?signup'); await pg.waitForTimeout(600);
  check(await pg.locator('#signupForm').isVisible() && await pg.getAttribute('#tabSignup', 'aria-selected') === 'true', '/app/?signup opens "Create your wedding gallery"');
  await pg.fill('#suName', 'Anika Rao'); await pg.fill('#suEmail', 'anika173@example.com'); await pg.fill('#suPhone', '9876543210');
  await shot(pg, '1-signup');
  // step 119: a form sent within 2.5 s of opening is treated as a bot, so wait as a person would; the bot-only field stays out of sight
  check(await pg.evaluate(() => document.getElementById('suWebsite').getBoundingClientRect().right < 0) && !(await pg.locator('#suInviteBox').isVisible()), 'the bot-only field and the invite box are not shown');
  await pg.waitForTimeout(2600);
  await pg.click('#suBtn'); await pg.waitForTimeout(600);
  check(await pg.locator('#step2').isVisible() && await pg.inputValue('#email') === 'anika173@example.com', 'after sign up: the code box, with her email filled in');
  await pg.fill('#code', codeOf('anika173@example.com')); await pg.click('#loginBtn'); await pg.waitForTimeout(1200);
  check(await pg.locator('#v-wedding').isVisible(), 'a new account goes straight to "Create your wedding gallery"');
  check(await pg.locator('#wFuncs input:checked').count() === 9, 'all 9 functions ticked by default');

  // 2. create the wedding
  await pg.fill('#wTitle', 'Anika & Rohan'); await pg.fill('#wDate', '2026-12-12'); await pg.fill('#wFolder', 'https://drive.google.com/drive/folders/' + W);
  await pg.uncheck('#wFuncs input[data-k="reel"]');
  await shot(pg, '2-create');
  await pg.click('#wBtn'); await pg.waitForSelector('#wDone:not(.hidden)', { timeout: 15000 });
  const done = await pg.locator('#wDone').innerText();
  check(/ready as a Draft/i.test(done) && /12 photos in 3 collections/.test(done) && /Haldi — 4 photos/.test(done) && /Read the faces now/.test(done) && /within 24 hours/.test(done), 'result: Draft, 12 photos in 3 collections, "Read faces now" (or we do it within 24 hours)');
  await shot(pg, '3-done');
  const couple = await pg.getAttribute('#wDone a:has-text("Open my wedding app")', 'href');
  check(await pg.getAttribute('#wDone a:has-text("Read faces now")', 'href') === '/app/faces.html?g=' + DB.Galleries.slice(1).find(g => g[DB.Galleries[0].indexOf('title')] === 'Anika & Rohan')[DB.Galleries[0].indexOf('galleryId')], '"Read faces now" opens the face page for this wedding');
  check(/\/c\/[a-z0-9]+\/[A-Za-z0-9_-]+$/.test(couple), '"Open my wedding app" is her couple link');
  const row = DB.Galleries.slice(1).find(g => g[DB.Galleries[0].indexOf('title')] === 'Anika & Rohan');
  check(JSON.parse(row[DB.Galleries[0].indexOf('features')]).reel === 'off', 'Reel Edits saved as off');

  // 3. the walkthrough opens; skip to step 2
  await pg.waitForSelector('.pgsu-overlay', { timeout: 8000 });
  await pg.click('.pgsu-overlay .pgsu-foot-right button:has-text("Next")'); await pg.waitForTimeout(400);
  await pg.waitForSelector('.pgts-root', { timeout: 8000 });
  check(await pg.locator('.pgts-root .pgts-chip').count() === 14, 'phone: one swipe row with the 14 templates');
  check(await pg.locator('.pgts-root .pgdv-root iframe').count() === 1, 'phone: the live app is shown in the device frame');
  const src0 = await pg.getAttribute('.pgts-root iframe', 'src');
  check(/pgpreview=1&layout=tpl-nt-v1r&ntdark=0/.test(src0 || ''), 'the preview starts on the first template, in Light');
  await shot(pg, 's1-phone');
  // pick a template: the frame shows it (one reload, not many)
  await pg.click('.pgts-chip:has-text("Royal Fort")'); await pg.click('.pgts-chip:has-text("Vineyard Estate")'); await pg.waitForTimeout(700);
  check(/layout=tpl-nt-v7r/.test(await pg.getAttribute('.pgts-root iframe', 'src')), 'tapping a template shows it in the frame');
  // Look sheet: Dark + a colour, stays open while choosing
  await pg.click('.pgts-bottom-bar .pgts-pill:has-text("Look")'); await pg.waitForSelector('.pgts-sheet');
  await pg.click('.pgts-sheet .pgts-pill:has-text("Dark")'); await pg.waitForTimeout(100);
  check(await pg.locator('.pgts-sheet').count() === 1, 'the Look sheet stays open after choosing Dark');
  await pg.click('.pgts-sheet .pgts-swatch[aria-label="Rose"]'); await pg.waitForTimeout(100);
  check(await pg.locator('.pgts-sheet .pgts-swatch[aria-label="Rose"].is-selected').count() === 1, 'Rose is chosen in the sheet');
  await shot(pg, 's2-phone-look');
  await pg.click('.pgts-sheet-done'); await pg.waitForTimeout(700);
  const src1 = await pg.getAttribute('.pgts-root iframe', 'src');
  check(/ntdark=1/.test(src1) && /ntacc=%23C86D70/i.test(src1), 'the preview shows Dark and the Rose colour');
  const gid = DB.Galleries.slice(1).find(g => g[DB.Galleries[0].indexOf('title')] === 'Anika & Rohan')[DB.Galleries[0].indexOf('galleryId')];
  const rowOf = () => DB.Galleries.slice(1).find(g => g[DB.Galleries[0].indexOf('galleryId')] === gid), col = k => rowOf()[DB.Galleries[0].indexOf(k)];
  check(!/tpl-nt-v7r|custom/.test(String(col('layout') || '')), 'nothing is saved while trying');
  // the preview app really gets Dark and the colour (opened directly: in the test the couple link points at another host)
  { const u = new URL(src1, 'http://localhost:8877'); const pv = await ctx.newPage(); pv.on('pageerror', e => errors.push('preview: ' + e.message));
    await pv.route('**fonts.g**', r => r.abort()); await pv.route('https://lh3.googleusercontent.com/**', r => r.fulfill({ contentType: 'image/jpeg', body: bytesOf('1') }));
    await pv.goto('http://localhost:8877' + u.pathname + u.search + u.hash); await pv.waitForSelector('#pgStory', { timeout: 20000 }).catch(() => {}); await pv.waitForTimeout(2500);
    check(await pv.evaluate(() => document.documentElement.getAttribute('data-tkg-theme')) === 'dark', 'the preview app is in Dark');
    check(await pv.locator('#pgStory iframe').count() === 1, 'the preview app shows the template');
    if (SHOTS) await pv.screenshot({ path: path.join(SHOTS, 's2b-preview-dark-rose.png') });
    await pv.close(); }
  // Use this template
  await pg.click('.pgts-bottom-bar .pgts-use-btn'); await pg.waitForSelector('.pgts-use-btn.is-inuse', { timeout: 8000 });
  check(col('layout') === 'custom' && JSON.parse(col('custom')).base === 'tpl-nt-v7r' && JSON.parse(col('custom')).story.colors.light.acc === '#C86D70', 'Use saves Vineyard Estate with the Rose colour');
  check(/"template":"v7r"/.test(String(col('setup'))), 'the setup checklist knows the template');
  await shot(pg, 's3-phone-saved');
  // Original colour = the plain template
  await pg.click('.pgts-chip:has-text("The Letter")'); await pg.waitForTimeout(400);
  await pg.click('.pgts-bottom-bar .pgts-use-btn'); await pg.waitForSelector('.pgts-use-btn.is-inuse', { timeout: 8000 });
  check(col('layout') === 'tpl-nt-g4', 'Original colour saves the plain template');
  // Esc closes the Look sheet first, not the walkthrough
  await pg.click('.pgts-bottom-bar .pgts-pill:has-text("Look")'); await pg.waitForSelector('.pgts-sheet'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
  check(await pg.locator('.pgts-sheet').count() === 0 && await pg.locator('.pgsu-overlay').count() === 1, 'Esc closes the Look sheet, the walkthrough stays');

  // 4. laptop: three columns
  await pg.setViewportSize({ width: 1440, height: 900 }); await pg.waitForTimeout(900);
  check(await pg.locator('.pgts-root.is-wide').count() === 1 && await pg.locator('.pgts-list .pgts-tpl-item').count() === 14, 'laptop: list on the left with 14 templates');
  check(await pg.locator('.pgts-controls-panel .pgts-pill:has-text("Dark")').count() === 1 && await pg.locator('.pgts-controls-panel .pgts-swatch').count() === 7, 'laptop: Look and 7 colours on the right');
  check(await pg.locator('.pgts-tpl-item.is-selected:has-text("The Letter") .pgts-inuse-tag').count() === 1, 'laptop: The Letter is marked In use');
  await pg.click('.pgts-tpl-item:has-text("Grand Ballroom")'); await pg.waitForTimeout(700);
  check(/layout=tpl-nt-v9r/.test(await pg.getAttribute('.pgts-root iframe', 'src')), 'laptop: clicking a template shows it');
  await pg.click('.pgdv-pill:has-text("Laptop")').catch(() => {}); await pg.waitForTimeout(1500);
  await shot(pg, 's4-laptop');
  const off = await pg.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check(!off, 'no sideways scrolling');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
  check(await pg.locator('.pgsu-overlay').count() === 0 && await pg.locator('.pgts-root').count() === 0, 'closing the walkthrough removes the studio');

  console.log('page errors:', JSON.stringify(errors)); if (errors.length) bad++;
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
});
