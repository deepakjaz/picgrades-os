// Browser test (step 179): gesture-triggered home intro and instant text/video controls.
//   · The first downward gesture plays the intro while the page stays at the top.
//   · A second gesture scrolls normally; returning to the top scatters the cards again.
//   · Every video has Pause/Play and the page fits a 390 × 844 phone.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, DB } = require('./gas_mock');
const root = path.join(__dirname, '..');
DB.Settings.push(['editPriceAI', '2.5', 'offer season']); DB.Settings.push(['supportEmail', 'hello@picgrades.com', 'test']);
const srv = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api') { let b = ''; req.on('data', d => b += d); req.on('end', () => { const p = JSON.parse(b); res.end(JSON.stringify(call(p.action, p))); }); return; }
  if (req.url === '/app/config.js') { res.end("window.PG_CONFIG={apiUrl:'/api'}"); return; }
  let u = req.url.split('?')[0]; if (u.endsWith('/')) u += 'index.html';
  const f = path.join(root, u);
  fs.readFile(f, (e, d) => { if (e) { res.statusCode = 404; res.end(); } else { res.setHeader('Content-Type', f.endsWith('.html') ? 'text/html' : f.endsWith('.css') ? 'text/css' : f.endsWith('.png') ? 'image/png' : f.endsWith('.mp4') ? 'video/mp4' : 'text/javascript'); res.end(d); } });
}).listen(8994, async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let bad = 0;
  const check = (ok, msg) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + msg); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage(); pg.on('pageerror', e => errors.push(e.message));
  if (!process.env.PG_FONTS) await pg.route('**fonts.g**', r => r.abort());
  await pg.goto('http://localhost:8994/'); await pg.waitForTimeout(350);

  const instantTitles = await pg.evaluate(() => {
    const hosts = Array.from(document.querySelectorAll('.opening-story-slide .typewriter-heading[data-full-text]'));
    return {
      count: hosts.length,
      allFull: hosts.length > 0 && hosts.every(host => {
        const target = host.querySelector('.typed-target');
        return target && target.textContent.trim() === host.getAttribute('data-full-text').trim();
      }),
      noCursors: Array.from(document.querySelectorAll('.type-cursor, .guide-cursor')).every(el => getComputedStyle(el).display === 'none')
    };
  });
  check(instantTitles.count > 0 && instantTitles.allFull && instantTitles.noCursors,
    'opening titles and guide cursors show immediately, without typing');

  check(await pg.locator('.pg-motion-btn, .pgg-card, .pg-intro-replay').count() === 0 &&
    await pg.locator('html[data-motion]').count() === 0,
    'Motion/Calm switch, first-time guide and replay button are absent');
  check(await pg.locator('.pg-nav-start-short:visible').textContent() === 'Start free' &&
    await pg.locator('.pg-nav-start-full:visible').count() === 0,
    '390px top bar shows Start free');

  const initialCards = await pg.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('#intro-collect .intro-scatter-card'));
    const positions = cards.map(card => {
      const r = card.getBoundingClientRect();
      return Math.round(r.left) + ':' + Math.round(r.top);
    });
    return { count: cards.length, unique: new Set(positions).size };
  });
  check(initialCards.count >= 2 && initialCards.unique > 1, 'intro cards begin scattered');

  await pg.mouse.wheel(0, 600);
  await pg.waitForTimeout(300);
  const duringFly = await pg.evaluate(() => ({
    scrollY: window.scrollY,
    held: document.documentElement.classList.contains('pg-intro-hold'),
    flying: document.getElementById('intro-collect').classList.contains('pg-intro-flying')
  }));
  check(duringFly.held && duringFly.flying && duringFly.scrollY <= 1,
    'first downward wheel gesture plays the fly-in and holds the page at the top');

  await pg.waitForTimeout(1250);
  const afterFly = await pg.evaluate(() => ({
    scrollY: window.scrollY,
    held: document.documentElement.classList.contains('pg-intro-hold'),
    title: document.querySelector('#intro-collect-title .typed-target')?.textContent.trim()
  }));
  check(!afterFly.held && afterFly.scrollY <= 1 && afterFly.title === 'Now alive in one app.',
    'the 1.4-second fly-in ends at the top with the final intro title');

  await pg.mouse.wheel(0, 650);
  await pg.waitForTimeout(650);
  check(await pg.evaluate(() => window.scrollY > 10),
    'second downward gesture scrolls to the next slide normally');

  await pg.evaluate(() => {
    document.documentElement.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
  });
  await pg.waitForTimeout(700);
  const returned = await pg.evaluate(() => {
    const section = document.getElementById('intro-collect');
    const cards = Array.from(section.querySelectorAll('.intro-scatter-card'));
    const positions = cards.map(card => {
      const r = card.getBoundingClientRect();
      return Math.round(r.left) + ':' + Math.round(r.top);
    });
    return {
      atTop: window.scrollY <= 1,
      flying: section.classList.contains('pg-intro-flying'),
      glowing: section.classList.contains('pg-intro-glowing'),
      title: document.querySelector('#intro-collect-title .typed-target')?.textContent.trim(),
      count: cards.length,
      unique: new Set(positions).size
    };
  });
  check(returned.atTop && !returned.flying && !returned.glowing &&
    returned.title === 'Every memory scattered.' && returned.count >= 2 && returned.unique > 1,
    'returning to the top re-scatters the intro cards');

  const videoControls = await pg.evaluate(() => {
    const videos = Array.from(document.querySelectorAll('video'));
    const buttons = Array.from(document.querySelectorAll('.pg-vid-toggle'));
    return {
      videos: videos.length,
      buttons: buttons.length,
      labelsValid: buttons.every(button => ['Play video', 'Pause video'].includes(button.getAttribute('aria-label'))),
      allButtonsHaveTargets: buttons.every(button => button.dataset.pgVideoFor)
    };
  });
  check(videoControls.videos > 0 && videoControls.buttons === videoControls.videos &&
    videoControls.labelsValid && videoControls.allButtonsHaveTargets,
    'every video has its own Pause/Play button');

  check(await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
    '390px phone: nothing is wider than the screen');

  console.log('page errors:', JSON.stringify(errors)); check(errors.length === 0, 'no page errors');
  await ctx.close(); await b.close(); srv.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
});
