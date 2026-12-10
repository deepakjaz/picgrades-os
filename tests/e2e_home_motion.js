// Browser test (step 179): first-visit home guide and the Motion / Calm intro switch.
//   · Calm is saved, typed text is immediate and videos wait for a tap.
//   · Motion starts with scattered cards, plays the intro once and keeps its final title on scroll.
//   · fits a 390 × 844 phone; no page errors.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, DB } = require('./gas_mock');
const root = path.join(__dirname, '..');
DB.Settings.push(['editPriceAI', '2.5', 'offer season']); DB.Settings.push(['supportEmail', 'hello@picgrades.com', 'test']);
const srv = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api') { let b = ''; req.on('data', d => b += d); req.on('end', () => { const p = JSON.parse(b); res.end(JSON.stringify(call(p.action, p))); }); return; }
  if (req.url === '/app/config.js') { res.end("window.PG_CONFIG={apiUrl:'/api'}"); return; }
  let u = req.url.split('?')[0]; if (u.endsWith('/')) u += 'index.html';
  const f = path.join(root, u);
  fs.readFile(f, (e, d) => { if (e) { res.statusCode = 404; res.end(); } else { res.setHeader('Content-Type', f.endsWith('.html') ? 'text/html' : f.endsWith('.css') ? 'text/css' : f.endsWith('.png') ? 'image/png' : 'text/javascript'); res.end(d); } });
}).listen(8994, async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let bad = 0;
  const check = (ok, msg) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + msg); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage(); pg.on('pageerror', e => errors.push(e.message));
  if (!process.env.PG_FONTS) await pg.route('**fonts.g**', r => r.abort());
  await pg.goto('http://localhost:8994/'); await pg.waitForTimeout(1200);

  check(await pg.locator('.pgg-card.is-open').count() === 1, 'first visit: the guide card is shown');
  await pg.locator('.pgg-btn-calm').click();
  check(await pg.locator('html').getAttribute('data-motion') === 'calm', 'Make it calm sets data-motion="calm" on html');
  check((await pg.locator('#intro-collect-title .typed-target').textContent()).trim() === 'Now alive in one app.', 'Calm: intro title is shown in full');
  const calmVideos = await pg.evaluate(() => {
    const videos = Array.from(document.querySelectorAll('video.reel-video'));
    return { count: videos.length, allPaused: videos.length > 0 && videos.every(v => v.paused),
      playButtons: document.querySelectorAll('.pg-calm-play-btn.is-paused').length };
  });
  check(calmVideos.count > 0 && calmVideos.allPaused && calmVideos.playButtons > 0,
    'Calm: videos are paused behind a visible ▶ Play button');

  await pg.reload(); await pg.waitForTimeout(900);
  check(await pg.locator('html').getAttribute('data-motion') === 'calm', 'reload: Calm preference is kept');
  check(await pg.locator('.pgg-card').count() === 0, 'reload: first-time guide does not show again');

  await pg.locator('.pg-motion-btn:visible').first().click();
  check(await pg.locator('html').getAttribute('data-motion') === 'motion', 'Motion switch changes data-motion to motion');
  const scatter = await pg.evaluate(() => {
    const section = document.getElementById('intro-collect');
    section.classList.remove('pg-intro-flying', 'pg-intro-glowing');
    const cards = Array.from(section.querySelectorAll('.intro-scatter-card'));
    const rects = cards.map(card => card.getBoundingClientRect());
    const xs = rects.map(r => Math.round(r.left));
    const ys = rects.map(r => Math.round(r.top));
    return { count: cards.length, unique: new Set(xs.map((x, i) => x + ':' + ys[i])).size,
      spreadX: Math.max(...xs) - Math.min(...xs), spreadY: Math.max(...ys) - Math.min(...ys) };
  });
  check(scatter.count >= 2 && scatter.unique > 1 && (scatter.spreadX > 20 || scatter.spreadY > 20),
    'Motion: intro cards start scattered, not stacked at one position');
  await pg.evaluate(() => document.getElementById('intro-collect').classList.add('pg-intro-flying'));
  await pg.waitForTimeout(2000);
  check((await pg.locator('#intro-collect-title .typed-target').textContent()).trim() === 'Now alive in one app.',
    'Motion: intro title reaches "Now alive in one app." after 2 seconds');
  await pg.evaluate(() => window.scrollTo(0, (window.scrollY || 0) + 12));
  await pg.waitForTimeout(250);
  check((await pg.locator('#intro-collect-title .typed-target').textContent()).trim() === 'Now alive in one app.',
    'Motion: small scroll does not retype or reset the intro title');
  check(await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
    '390px phone: page is not wider than the screen');

  console.log('page errors:', JSON.stringify(errors)); check(errors.length === 0, 'no page errors');
  await ctx.close(); await b.close(); srv.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
});
