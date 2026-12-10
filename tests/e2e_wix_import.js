// Step 157 browser check: Admin › Order queue › Import from Wix — choose the file, see the preview, press Import.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail, DB } = require('./gas_mock');
const root = path.join(__dirname, '..');
const codeOf = email => { const m = mail.slice().reverse().find(x => x.to === email && /code: (\d{6})/.test(x.subject)); return m && /code: (\d{6})/.exec(m.subject)[1]; };
call('requestCode', { email: 'adcmediaa@gmail.com' });
const admin = call('verifyCode', { email: 'adcmediaa@gmail.com', code: codeOf('adcmediaa@gmail.com') }).token;
const file = '/tmp/wix-import-157.json';
fs.writeFileSync(file, JSON.stringify({ kind: 'picgrades-wix-import', pulledAt: '2026-12-06 00:00', companies: [{ companyName: 'Browser Import Films', packageType: 'CUSTOM', currency: 'INR', perImageRate: 6, cullingRate: 0, totalQuota: 150, usedQuota: 20, totalImagesCulled: 0, creditsEnabled: false, credits: 0, wixId: 'wixb157' }],
  orders: [{ wixId: 'wixob157', placedAt: '2026-12-05 10:00:00', deliveryDue: '2026-12-09 10:00:00', hours: 96, status: 'Under Review', companyName: 'Browser Import Films', email: 'bif157@example.com', fullName: 'B I', catalogName: 'Teaser 157', numberOfImages: 20, quotaUsed: 20, source: 'wix' }], users: [] }));
const srv = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api') { let b = ''; req.on('data', d => b += d); req.on('end', () => { const p = JSON.parse(b); res.end(JSON.stringify(call(p.action, p))); }); return; }
  if (req.url === '/app/config.js') { res.end("window.PG_CONFIG={apiUrl:'/api'}"); return; }
  const f = path.join(root, req.url.split('?')[0]);
  fs.readFile(f, (e, d) => { if (e) { res.statusCode = 404; res.end(); } else { res.setHeader('Content-Type', f.endsWith('.html') ? 'text/html' : 'text/javascript'); res.end(d); } });
}).listen(8976, async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let bad = 0;
  const check = (ok, msg) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + msg); };
  try {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript(t => localStorage.setItem('pg_token', t), admin);
    const pg = await ctx.newPage(); pg.on('pageerror', e => errors.push(e.message)); await pg.route('**fonts.g**', r => r.abort());
    await pg.goto('http://localhost:8976/app/admin.html'); await pg.waitForTimeout(1200); await pg.click('[data-tab=more]:visible');   // step 176: Wix import is under More
    await pg.setInputFiles('#wixFile', file);
    await pg.waitForFunction(() => /Preview/.test(document.getElementById('wixOut').textContent), null, { timeout: 10000 });
    const prev = await pg.textContent('#wixOut');
    check(/Browser Import Films/.test(prev) && /Teaser 157/.test(prev) && !(await pg.isDisabled('#wixGo')), 'the preview lists the new company and order');
    check(!DB.Orders.slice(1).some(r => r.includes('wixob157')), 'nothing is saved before Import');
    pg.once('dialog', d => d.accept());
    await pg.click('#wixGo');
    await pg.waitForFunction(() => /Imported/.test(document.getElementById('wixOut').textContent), null, { timeout: 10000 });
    check(DB.Orders.slice(1).some(r => r.includes('wixob157')), 'Import saves the Wix order');
    await pg.click('[data-tab=orders]:visible');   // step 176: open orders are in the Orders tab
    await pg.waitForFunction(() => /Teaser 157/.test(document.getElementById('qOpen').textContent), null, { timeout: 10000 }).catch(() => {});
    check(/Teaser 157/.test(await pg.textContent('#qOpen')), 'the imported order shows in Open orders');
    await pg.screenshot({ path: '/tmp/s157_import.png', fullPage: false });
  } catch (e) { bad++; console.error(e); }
  console.log('page errors: ' + JSON.stringify(errors));
  if (errors.length) bad++;
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
});
