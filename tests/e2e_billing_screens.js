// Step 167: admin payment form and studio Billing page.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { call, mail, DB } = require('./gas_mock');
const root = path.join(__dirname, '..');
const requests = [];
const adminEmail = 'adcmediaa@gmail.com';
const studioEmail = 'user16@example.com';
const codeOf = email => {
  const m = mail.slice().reverse().find(x => x.to === email && /code: (\d{6})/.test(x.subject));
  return m && /code: (\d{6})/.exec(m.subject)[1];
};
function login(email) {
  call('requestCode', { email });
  return call('verifyCode', { email, code: codeOf(email) }).token;
}
DB.Settings.push(['bizGstin', '24TESTGSTIN', 'step 171: GST needs a GSTIN']);
const adminToken = login(adminEmail);
const studioToken = login(studioEmail);

// Ensure the current backend has added its billing/order columns before adding test orders.
call('adminCompany', { token: adminToken, companyName: 'Studio 15' });
function addOrder(orderId, catalogName, placedAt) {
  const header = DB.Orders[0];
  const row = header.map(() => '');
  const values = {
    orderId, placedAt, deliveryDue: '2026-12-05 12:00:00', hours: 96, status: 'Under Review',
    companyName: 'Studio 15', email: studioEmail, fullName: 'Client 14', mobile: '',
    catalogName, numberOfImages: 250, cullingImages: 0, editingOptions: 'Human Touch',
    bwPercent: '0', creditsRedeemed: 0, quotaUsed: 250, perImageRate: 6, cullingRate: 0.5,
    lrFilesLink: '', completedAt: '', source: 'test', wixId: '', paidAt: ''
  };
  Object.keys(values).forEach(k => { const i = header.indexOf(k); if (i >= 0) row[i] = values[k]; });
  DB.Orders.push(row);
}
addOrder('BILL167ORDER', 'Billing Test Order', '2026-12-01 12:00:00');
addOrder('BILL167UNPAID', 'Unpaid Not Overdue', '2026-12-02 12:00:00');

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
    else {
      res.setHeader('Content-Type', u.endsWith('.html') ? 'text/html' : u.endsWith('.css') ? 'text/css' : 'text/javascript');
      res.end(d);
    }
  });
}).listen(8922, async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const errors = [];
  let bad = 0;
  const check = (ok, msg) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + msg); };
  async function open(url, token, viewport) {
    const context = await browser.newContext({ viewport });
    await context.addInitScript(t => localStorage.setItem('pg_token', t), token);
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(url + ': ' + e.message));
    await page.route('**fonts.g**', r => r.abort());
    await page.goto('http://localhost:8922' + url);
    return { page, context };
  }
  try {
    // Admin: invoice + GST, then an order-linked payment.
    const admin = await open('/app/admin.html', adminToken, { width: 1280, height: 900 });
    const ap = admin.page;
    await ap.click('[data-tab=studios]:visible'); await ap.waitForSelector('#v-studios:not(.hidden)');   // step 176: Studios tab
    await ap.fill('#filter', 'Studio 15');
    await ap.locator('#studios button').first().click();
    await ap.waitForFunction(() => document.getElementById('sName').textContent === 'Studio 15');
    await ap.waitForSelector('#pOrder option[value="BILL167ORDER"]', { state: 'attached' });

    await ap.click('#openPaySheetBtn');   // step 176: Record payment opens as a sheet
    await ap.fill('#pAmt', '1200');
    await ap.check('#pInvoice');
    check(await ap.locator('#pBillTo').isVisible() && await ap.locator('#pGstLine').isVisible(),
      'invoice selection shows Bill to fields and the GST option');
    await ap.check('#pGst');
    check((await ap.locator('#payPreview').textContent()).includes('GST 18%: ₹216 · Total ₹1,416'),
      'GST preview calculates 18% and the total');
    await ap.fill('#pClientAddress', 'Surat, Gujarat');
    await ap.fill('#pClientGstin', '24ABCDE1234F1Z5');
    await ap.fill('#pClientState', 'Gujarat');
    await ap.fill('#pClientCountry', 'India');
    await ap.locator('#payForm button[type=submit]').click();
    await ap.waitForFunction(() => document.getElementById('toast').textContent.includes('ADCM/2026-27/001'));
    check((await ap.locator('#toast').textContent()).includes('ADCM/2026-27/001'),
      'admin toast shows invoice number ADCM/2026-27/001');
    const invoiceLink = ap.locator('#sPays a[href^="/app/invoice.html?id="]').filter({ hasText: 'ADCM/2026-27/001' });
    await invoiceLink.waitFor();
    const invoiceHref = await invoiceLink.getAttribute('href');
    check(!!invoiceHref && invoiceHref.includes(encodeURIComponent(DB.Payments[DB.Payments.length - 1][DB.Payments[0].indexOf('paymentId')])),
      'Payments table has the invoice number linked to its printable bill');
    const invoiceRequest = requests.filter(x => x.action === 'recordPayment').pop();
    check(invoiceRequest.invoice === true && invoiceRequest.gst === true &&
      invoiceRequest.clientState === 'Gujarat' && invoiceRequest.clientCountry === 'India',
      'recordPayment receives the exact invoice, GST and client fields');

    const beforeOrder = call('adminCompany', { token: adminToken, companyName: 'Studio 15' }).company.balance;
    await ap.click('#openPaySheetBtn');
    await ap.selectOption('#pOrder', 'BILL167ORDER');
    check(await ap.locator('#payForm button[type=submit]').textContent() === 'Save payment · mark order paid',
      'choosing an order changes the submit button');
    check((await ap.locator('#payPreview').textContent()).includes('This order will be marked paid. No images are added.'),
      'order preview explains that no images are added');
    await ap.fill('#pAmt', '600');
    await ap.locator('#payForm button[type=submit]').click();
    await ap.waitForFunction(() => document.getElementById('toast').textContent.includes('order marked paid'));
    check((await ap.locator('#toast').textContent()).includes('order marked paid'),
      'order payment success says order marked paid');
    const afterOrder = call('adminCompany', { token: adminToken, companyName: 'Studio 15' }).company.balance;
    check(beforeOrder === afterOrder, 'order-linked payment does not change the studio image balance');
    const orderPayment = DB.Payments.slice(1).map(row => Object.fromEntries(DB.Payments[0].map((k, i) => [k, row[i]]))).find(p => p.orderId === 'BILL167ORDER');
    check(!!orderPayment && Number(orderPayment.imagesAdded) === 0, 'order-linked payment adds zero images');

    // Studio: both payments appear with working Open links; unpaid-but-not-overdue order is not flagged.
    const studio = await open('/app/', studioToken, { width: 390, height: 844 });
    const sp = studio.page;
    await sp.waitForSelector('#v-dash:not(.hidden)');
    await sp.locator('#dock [data-go="billing"]').click();
    await sp.waitForSelector('#billsList a[href^="/app/invoice.html?id="]');
    check(await sp.locator('#billsList .latest-row').count() === 2,
      'Billing lists both payments');
    check(await sp.locator('#billsList a[href^="/app/invoice.html?id="]').count() === 2 && await sp.locator('#billsList a[href^="https://wa.me/"]').count() === 2,
      'both bill rows have an Open link and a WhatsApp link');
    const me = call('me', { token: studioToken });
    const unpaid = (me.orders || []).find(o => o.orderId === 'BILL167UNPAID');
    check(!!unpaid && unpaid.paid === false && unpaid.overdue === false,
      'backend marks the test order paid=false and overdue=false');
    await sp.locator('#dock [data-go="orders"]').click();
    const unpaidCard = sp.locator('#orders [data-order-id="BILL167UNPAID"]');
    await unpaidCard.waitFor();
    check(!(await unpaidCard.textContent()).includes('OVERDUE') &&
      await unpaidCard.locator('.p-overdue').count() === 0,
      'an order with overdue=false and paid=false does not show OVERDUE');
    await admin.context.close();
    await studio.context.close();
  } catch (e) {
    bad++;
    console.error(e);
  }
  console.log('page errors:', JSON.stringify(errors));
  check(errors.length === 0, 'no page errors');
  await browser.close();
  srv.close();
  process.exit(bad ? 1 : 0);
});
