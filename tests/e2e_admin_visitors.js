// Step 176 browser check: the Admin is tabs + sheets (bottom bar on phone, side bar on laptop) and has a Visitors tab
// that shows the home-page ad journey. Uses made-up visits only.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail } = require('./gas_mock');
const root = path.join(__dirname, '..');
const codeOf = email => { const m = mail.slice().reverse().find(x => x.to === email && /code: (\d{6})/.test(x.subject)); return m && /code: (\d{6})/.exec(m.subject)[1]; };
call('requestCode', { email: 'adcmediaa@gmail.com' });
const admin = call('verifyCode', { email: 'adcmediaa@gmail.com', code: codeOf('adcmediaa@gmail.com') }).token;
[['v1', { utm_source: 'instagram', utm_campaign: 'dec_launch', utm_content: 'reel1', city: 'Surat', coupleSignup: 1, demoClicks: 1, slides: 'intro-collect,slide-hero,slide-galleries-app,slide-templates,slide-final-cta', furthestSlide: 'slide-final-cta', seconds: 140 }],
 ['v2', { utm_source: 'instagram', utm_campaign: 'dec_launch', utm_content: 'reel2', city: 'Mumbai', whatsapp: 1, slides: 'intro-collect,slide-hero,slide-reels-app', furthestSlide: 'slide-reels-app', seconds: 60 }],
 ['v3', { device: 'laptop', slides: 'intro-collect,slide-hero', furthestSlide: 'slide-hero', seconds: 12 }]]
  .forEach(([id, d]) => call('homeJourney', { data: Object.assign({ visitId: id, visitorId: 'p' + id, device: 'phone' }, d) }));
const srv = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api') { let b = ''; req.on('data', d => b += d); req.on('end', () => { const p = JSON.parse(b); res.end(JSON.stringify(call(p.action, p))); }); return; }
  if (req.url === '/app/config.js') { res.end("window.PG_CONFIG={apiUrl:'/api'}"); return; }
  const f = path.join(root, req.url.split('?')[0]);
  fs.readFile(f, (e, d) => { if (e) { res.statusCode = 404; res.end(); } else { res.setHeader('Content-Type', f.endsWith('.html') ? 'text/html' : f.endsWith('.png') ? 'image/png' : 'text/javascript'); res.end(d); } });
}).listen(8991, async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let bad = 0;
  const check = (ok, msg) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + msg); };
  try {
    for (const [w, h] of [[390, 844], [1280, 900]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 500, hasTouch: w < 500 });
      await ctx.addInitScript(t => { localStorage.setItem('pg_token', t); localStorage.removeItem('pg_admin_tab'); }, admin);
      const pg = await ctx.newPage(); pg.on('pageerror', e => errors.push(w + ': ' + e.message)); await pg.route('**fonts.g**', r => r.abort());
      await pg.goto('http://localhost:8991/app/admin.html'); await pg.waitForSelector('#v-today:not(.hidden)');
      check(w < 700 ? await pg.isVisible('#tabbar') && !(await pg.isVisible('#sidebar')) : await pg.isVisible('#sidebar') && !(await pg.isVisible('#tabbar')), w + ' px: ' + (w < 700 ? 'bottom tab bar' : 'side bar'));
      if (w < 700) { await pg.click('#mobileMoreTabBtn'); await pg.click('[data-more-pick=visitors]'); } else await pg.click('#sidebar [data-tab=visitors]');
      await pg.waitForFunction(() => document.querySelectorAll('#visFunnel .hbar-item').length === 7);
      const t = await pg.textContent('#visTiles');
      check(/Visits\s*3/.test(t) && /Sign-up taps\s*1/.test(t), w + ' px: visits and sign-up taps');
      check(/instagram/.test(await pg.textContent('#visSources')) && /Surat/.test(await pg.textContent('#visCities')) && /Final sign-up/.test(await pg.textContent('#visDropOff')), w + ' px: ads, cities and where people stop');
      check(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' px: nothing wider than the screen');
      await pg.locator('#visRecent button.ios-row').first().click(); await pg.waitForSelector('#sheet-visitor:not(.hidden)');
      check(/Source/.test(await pg.textContent('#visDetailBody')), w + ' px: a visit opens its details');
      await pg.goBack(); await pg.waitForTimeout(300);
      check(!(await pg.isVisible('#sheet-visitor')), w + ' px: Back closes the sheet');
      await pg.screenshot({ path: '/tmp/s176_admin_' + w + '.png', fullPage: false });
      await ctx.close();
    }
  } catch (e) { bad++; console.error(e); }
  console.log('page errors:', JSON.stringify(errors)); check(errors.length === 0, 'no page errors');
  await b.close(); srv.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
});
