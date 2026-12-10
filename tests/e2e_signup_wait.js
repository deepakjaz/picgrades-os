// Step 177 browser check: sign-up and login show they are working when the backend is slow (Apps Script waking up),
// never look frozen, and someone already logged in who opens the sign-up link lands on their dashboard.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail } = require('./gas_mock');
const root = path.join(__dirname, '..');
const codeOf = email => { const m = mail.slice().reverse().find(x => x.to === email && /code: (\d{6})/.test(x.subject)); return m && /code: (\d{6})/.exec(m.subject)[1]; };
let delay = 0;
const srv = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api') { let b = ''; req.on('data', d => b += d); req.on('end', () => { const p = JSON.parse(b); const out = JSON.stringify(call(p.action, p)); setTimeout(() => res.end(out), p.action === 'signUp' ? delay : 0); }); return; }
  if (req.url === '/app/config.js') { res.end("window.PG_CONFIG={apiUrl:'/api'}"); return; }
  const f = path.join(root, req.url.split('?')[0].replace(/\/$/, '/index.html'));
  fs.readFile(f, (e, d) => { if (e) { res.statusCode = 404; res.end(); } else { res.setHeader('Content-Type', f.endsWith('.html') ? 'text/html' : f.endsWith('.css') ? 'text/css' : 'text/javascript'); res.end(d); } });
}).listen(8993, async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let bad = 0;
  const check = (ok, msg) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + msg); };
  try {
    // 1. a new couple, with a backend that takes 11 seconds
    delay = 11000;
    let ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    let pg = await ctx.newPage(); pg.on('pageerror', e => errors.push(e.message)); await pg.route('**fonts.g**', r => r.abort());
    await pg.goto('http://localhost:8993/app/?signup&kind=couple'); await pg.waitForTimeout(3000);
    await pg.fill('#suName', 'Slow Couple'); await pg.fill('#suEmail', 'slow177@example.com');
    await pg.click('#suBtn'); await pg.waitForTimeout(500);
    check(/Creating your account/.test(await pg.textContent('#suBtn')) && await pg.isDisabled('#suBtn'), 'the button says it is creating the account and cannot be tapped twice');
    await pg.waitForTimeout(8500);
    check(/Still working/.test(await pg.textContent('#suWait')) && await pg.isVisible('#suWait'), 'after 8 s a note says it can take up to 30 seconds');
    await pg.waitForSelector('#step2:not(.hidden)', { timeout: 15000 });
    check(!(await pg.isVisible('#suWait')), 'when the code is sent the note goes and the code box shows');
    await pg.fill('#code', codeOf('slow177@example.com')); await pg.click('#loginBtn');
    await pg.waitForFunction(() => !document.getElementById('v-login') || document.getElementById('v-login').classList.contains('hidden'), null, { timeout: 15000 });
    check(true, 'the code logs the new couple in');
    // 2. the same (now logged-in) phone taps "We are the couple" on the home page again
    delay = 0;
    await pg.goto('http://localhost:8993/app/?signup&kind=couple'); await pg.waitForTimeout(3000);
    check(await pg.evaluate(() => document.getElementById('v-login').classList.contains('hidden')) && /already logged in as Slow Couple/.test(await pg.textContent('#toast')), 'already logged in: the dashboard opens and says so, not the sign-up form');
    await ctx.close();
  } catch (e) { bad++; console.error(e); }
  console.log('page errors:', JSON.stringify(errors)); check(errors.length === 0, 'no page errors');
  await b.close(); srv.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
});
