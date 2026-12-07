// Step 160: five-page studio dashboard navigation, mobile layout and profile save.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { call, mail } = require('./gas_mock');
const root = path.join(__dirname, '..');
const requests = [];
const email = 'user17@example.com';
const codeOf = e => {
  const m = mail.slice().reverse().find(x => x.to === e && /code: (\d{6})/.test(x.subject));
  return m && /code: (\d{6})/.exec(m.subject)[1];
};
call('requestCode', { email });
const loginToken = call('verifyCode', { email, code: codeOf(email) }).token;
const srv = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api') {
    let b = '';
    req.on('data', d => b += d);
    req.on('end', () => {
      const p = JSON.parse(b);
      requests.push(p);
      try { res.end(JSON.stringify(call(p.action, p))); }
      catch (e) { res.end(JSON.stringify({ ok: false, error: e.message })); }
    });
    return;
  }
  if (req.url === '/app/config.js') { res.end("window.PG_CONFIG={apiUrl:'/api'}"); return; }
  let u = req.url.split('?')[0];
  if (u.endsWith('/')) u += 'index.html';
  fs.readFile(path.join(root, u), (e, d) => {
    if (e) { res.statusCode = 404; res.end(); }
    else { res.setHeader('Content-Type', u.endsWith('.html') ? 'text/html' : 'text/javascript'); res.end(d); }
  });
}).listen(8890, async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const errors = [];
  let bad = 0;
  const check = (ok, msg) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + msg); };
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**fonts.g**', r => r.abort());
  await page.context().addInitScript(t => localStorage.setItem('pg_token', t), loginToken);
  await page.goto('http://localhost:8890/app/');
  await page.waitForSelector('#v-dash:not(.hidden)');
  await page.waitForTimeout(700);

  check(await page.locator('#page-home').isVisible(), 'login opens Home');
  check(await page.locator('#balanceCard').isVisible() && await page.locator('#amountDueCard').isVisible() &&
    await page.locator('#latestWeddings').isVisible() && await page.locator('#latestOrders').isVisible(),
    'Home shows Balance, Amount due, Latest weddings and Latest orders');

  const homeSummary = await page.evaluate(() => ({
    weddingRows: document.querySelectorAll('#latestWeddings .latest-summary-row').length,
    orderRows: document.querySelectorAll('#latestOrders .latest-summary-row').length,
    fullCards: document.querySelectorAll('#page-home .wcard, #page-home .order').length,
    nestedActions: Array.from(document.querySelectorAll('#page-home .latest-summary-row')).some(row => row.querySelector('button, a'))
  }));
  check(homeSummary.weddingRows <= 3 && homeSummary.orderRows <= 3,
    'Home shows no more than three compact wedding and order summary rows');
  check(homeSummary.fullCards === 0 && !homeSummary.nestedActions,
    'Home has no full wedding/order cards or action controls');

  for (const p of ['weddings', 'orders', 'billing', 'profile']) {
    await page.locator('#dock [data-go="' + p + '"]').click();
    await page.waitForTimeout(100);
    check(await page.locator('#page-' + p).isVisible() && await page.evaluate(p => location.hash === '#' + p, p),
      p + ' menu opens the right page and updates the hash');
  }
  await page.goBack();
  await page.waitForTimeout(100);
  check(await page.locator('#page-billing').isVisible() && await page.evaluate(() => location.hash === '#billing'),
    'browser Back returns to the previous dashboard page');

  await page.locator('#dock [data-go="profile"]').click();
  await page.fill('#profileCity', 'Surat');
  await page.fill('#profileCountry', 'India');
  await page.click('#profileSave');
  await page.waitForSelector('#profileSaved:not(.hidden)');
  const sent = requests.filter(x => x.action === 'setProfile').pop();
  check(!!sent && sent.city === 'Surat' && sent.country === 'India',
    'Studio profile Save sends setProfile with the entered city and country');

  await page.locator('#dock [data-go="home"]').click();
  await page.waitForTimeout(100);
  const mobile = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    bar: (() => { const r = document.getElementById('dock').getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom <= innerHeight; })()
  }));
  check(mobile.bar, 'five-item bottom navigation is visible on a phone');
  check(mobile.width <= 390, '390 px layout has no sideways scrolling (scrollWidth <= 390)');

  console.log('page errors:', JSON.stringify(errors));
  check(errors.length === 0, 'no page errors');
  await browser.close();
  srv.close();
  console.log(bad ? bad + ' FAILED' : 'all passed');
  process.exit(bad ? 1 : 0);
});
