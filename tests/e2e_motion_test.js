// Browser test (step 184): the iPhone motion test layouts (63-story-motion.js) inside the real app.
// Each of the 5 (Darbar, Tide, Cloud Pages, Haldi, Cinema · Motion test) must: scroll the page itself (no scroll box),
// keep its opening scene pinned while you scroll, move its effect with the scroll (declared to the browser, no scroll code),
// turn the app's blur off while it is on (pg-motion-on) and back on when you leave, and appear only in the PicGrades-only group.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail, DRIVE } = require('./gas_mock');
const root = path.join(__dirname, '..'), FX = path.join(__dirname, 'fixtures'), files = fs.readdirSync(FX).filter(f => f.endsWith('.jpg'));
const W = 'MOTIONWEDDING0000184';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
[['mH', 'Haldi'], ['mS', 'Sangeet'], ['mW', 'Wedding']].forEach(([id, n], k) => { DRIVE.folders[id] = { name: n, parent: W }; for (let i = 0; i < 8; i++) DRIVE.files['MO' + k + i] = { name: n + i + '.jpg', parent: id, mime: 'image/jpeg' }; });
function login(email) { call('requestCode', { email }); const code = /code: (\d{6})/.exec(mail[mail.length - 1].subject)[1]; return call('verifyCode', { email, code }).token; }
const admin = login('adcmediaa@gmail.com');
const pub = call('setGallery', { token: admin, orderId: call('queue', { token: admin }).recentDone[0].orderId, folderUrl: W, title: 'Ashish & Muskan', eventDate: '2027-01-24' });
const bytesOf = id => { const n = parseInt(String(id).replace(/\D/g, ''), 10) || 0; return fs.readFileSync(path.join(FX, files[n % files.length])); };
global.__fetchBytes = bytesOf;
const srv = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api') { let b = ''; req.on('data', d => b += d); req.on('end', () => { const p = JSON.parse(b); res.end(JSON.stringify(call(p.action, p))); }); return; }
  if (req.url === '/app/config.js') { res.end("window.PG_CONFIG={apiUrl:'/api'}"); return; }
  let u = req.url.split('?')[0]; if (/^\/(g|c|ph|pg)\/[a-z0-9]+(\/[A-Za-z0-9_-]+)?$/.test(u)) u = '/app/gallery.html';
  fs.readFile(path.join(root, u), (e, d) => { if (e) { res.statusCode = 404; res.end(); } else { res.setHeader('Content-Type', u.endsWith('.html') ? 'text/html' : u.endsWith('.css') ? 'text/css' : u.endsWith('.json') ? 'application/json' : 'text/javascript'); res.end(d); } });
}).listen(8941, async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let bad = 0;
  const check = (ok, msg) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + msg); };
  const L = JSON.parse(fs.readFileSync(path.join(root, 'app/themes/layouts.json'), 'utf8')); const list = Array.isArray(L) ? L : L.layouts;
  const FX1 = { c1m: '.c1m-dl', c2m: '.c2m-w4', c3m: '.c3m-cl', c4m: '.c4m-sp1', c5m: '.c5m-iris' };
  for (const k of Object.keys(FX1)) {
    const l = list.find(x => x.story === k);
    check(!!l && l.group === 'old', k + ': listed only in the PicGrades-only group');
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const pg = await ctx.newPage();
    pg.on('pageerror', e => errors.push(k + ': ' + e.message));
    await pg.route('https://lh3.googleusercontent.com/**', r => { const pid = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1] || ''; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(pid) }); });
    await pg.route('**fonts.g**', r => r.abort());
    await pg.goto('http://localhost:8941/g/' + pub.galleryId + '?layout=tpl-' + k); await pg.waitForSelector('#pgBoot.hide', { state: 'attached' });
    await pg.waitForSelector('.pgm [data-stage]', { timeout: 15000 }); await pg.waitForTimeout(600);
    const info = await pg.evaluate(() => ({ on: document.documentElement.classList.contains('pg-motion-on'),
      boxes: [...document.querySelectorAll('body *')].filter(x => { const c = getComputedStyle(x); return /(auto|scroll)/.test(c.overflowY) && x.scrollHeight > x.clientHeight + 5 && x.closest('.pgm'); }).length }));
    check(info.on, k + ': the app blur is off while it is on screen');
    check(info.boxes === 0, k + ': the page itself scrolls (no scroll box)');
    const top = await pg.evaluate(() => document.querySelector('.pgm [data-stage]').getBoundingClientRect().top + scrollY);
    const at = async y => { await pg.evaluate(v => scrollTo(0, v), top + y); await pg.waitForTimeout(250); return pg.evaluate(s => ({ tr: getComputedStyle(document.querySelector(s)).transform, pin: Math.round(document.querySelector('.pgm [data-stage] > div').getBoundingClientRect().top) }), FX1[k]); };
    const a = await at(0), m = await at(500);
    check(a.pin === 0 && m.pin === 0, k + ': the opening scene stays pinned while scrolling');
    check(a.tr !== m.tr, k + ': the effect moves with the scroll');
    // an event opens its page (the story stops): the app blur comes back; back on the Hub the layout draws again
    await pg.evaluate(() => { window.scrollTo(0, 0); const t = document.querySelector('.pgm [onclick^="PGM.ev"]'); if (t) t.click(); }); await pg.waitForTimeout(800);
    const left = await pg.evaluate(() => ({ story: !!document.querySelector('.pgm'), on: document.documentElement.classList.contains('pg-motion-on'), view: document.body.dataset.view }));
    check(left.view !== 'hub' && !left.story && !left.on, k + ': an event opens, the layout stops and the app blur comes back (' + left.view + ')');
    await pg.evaluate(() => switchViewFromNav('hub')); await pg.waitForTimeout(800);
    check(await pg.evaluate(() => !!document.querySelector('.pgm') && document.documentElement.classList.contains('pg-motion-on')), k + ': back on the Hub it draws again');
    await ctx.close();
  }
  // step 185: the iPhone test switches (?motion=fallback | noclip | svh), each shown in a red tag; ?motion=off clears them
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const pg = await ctx.newPage();
    pg.on('pageerror', e => errors.push('switches: ' + e.message));
    await pg.route('https://lh3.googleusercontent.com/**', r => { const pid = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1] || ''; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(pid) }); });
    await pg.route('**fonts.g**', r => r.abort());
    const open = async q => { await pg.goto('http://localhost:8941/g/' + pub.galleryId + '?layout=tpl-c5m' + q); await pg.waitForSelector('#pgBoot.hide', { state: 'attached' }); await pg.waitForSelector('.pgm [data-stage]', { timeout: 15000 }); await pg.waitForTimeout(500); };
    const look = () => pg.evaluate(() => { const r = document.querySelector('.pgm'), iris = document.querySelector('.c5m-iris'), tag = document.querySelector('.pgm-t-tag');
      return { cls: r.className, anim: getComputedStyle(iris).animationName, w: iris.offsetWidth, cssw: getComputedStyle(iris).width, clip: getComputedStyle(document.querySelector('.c5m-sticky')).clipPath, tag: tag ? tag.textContent : '', vh: innerHeight }; });
    await open('&motion=fallback'); let L = await look();
    check(/pgm-no-tl/.test(L.cls) && L.anim === 'none' && L.tag === 'Test: fallback', 'fallback: nothing is tied to the scroll, the red tag says "Test: fallback"');
    await pg.evaluate(() => { const st = document.querySelector('.pgm [data-stage]'); scrollTo(0, st.getBoundingClientRect().top + scrollY + 200); }); await pg.waitForTimeout(1600);
    check(await pg.evaluate(() => getComputedStyle(document.querySelector('.c5m-iris')).transform === 'matrix(1, 0, 0, 1, 0, 0)'), 'fallback: the iris opens by itself once the scene is reached');
    await open('&motion=noclip'); L = await look();
    check(L.clip === 'none' && L.anim !== 'none' && !/pgm-no-tl/.test(L.cls) && L.tag === 'Test: noclip', 'noclip: the pinned scene has no clipping, the scroll effect still runs');
    await open('&motion=svh'); L = await look();
    check(/pgm-t-svh/.test(L.cls) && Math.abs(L.w - L.vh * 1.2) <= 2 && L.tag === 'Test: svh', 'svh: the iris uses one screen unit, the tag says "Test: svh"');
    await open(''); L = await look();
    check(L.tag === 'Test: svh', 'a switch stays on for the tab (no need to add it to every link)');
    await open('&motion=off'); L = await look();
    check(!L.tag && !/pgm-t-/.test(L.cls) && L.anim !== 'none', '?motion=off clears the switches');
    await ctx.close();
  }
  // PicGrades sees the 5 in Control Panel › Hub layout, in their own open group (couples and photographers never do)
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const pg = await ctx.newPage();
    pg.on('pageerror', e => errors.push('panel: ' + e.message));
    await pg.route('https://lh3.googleusercontent.com/**', r => { const pid = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1] || ''; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(pid) }); });
    await pg.route('**fonts.g**', r => r.abort());
    await pg.addInitScript(t => localStorage.setItem('pg_token', t), admin);
    await pg.goto('http://localhost:8941/pg/' + pub.galleryId); await pg.waitForSelector('#pgBoot.hide', { state: 'attached' });
    await pg.waitForFunction(() => window.PGControl && PGControl.role() === 'picgrades', null, { timeout: 10000 });
    await pg.click('.tkg-nav-item[data-nav=studio]'); await pg.waitForSelector('.pgcp-sheet'); await pg.waitForTimeout(300);
    await pg.evaluate(() => PGControl.go('layout')); await pg.waitForSelector('.pgcp-layouts'); await pg.waitForTimeout(500);
    const g = await pg.evaluate(() => { const d = [...document.querySelectorAll('.pgcp-lgroup')].find(x => /iPhone motion test/.test(x.textContent)); return d ? { open: d.tagName !== 'DETAILS', ids: [...d.querySelectorAll('.pgcp-layout')].map(x => x.dataset.layout) } : null; });
    check(!!g && g.open && ['c1m', 'c2m', 'c3m', 'c4m', 'c5m'].every(k => g.ids.indexOf('tpl-' + k) > -1), 'PicGrades: Hub layout shows the open "iPhone motion test" group with all 5 (' + (g ? g.ids.join(', ') : 'none') + ')');
    await ctx.close();
  }
  console.log('page errors: ' + JSON.stringify(errors));
  await b.close(); srv.close(); process.exit(bad || errors.length ? 1 : 0);
});
