// Step 157: Import from Wix — preview changes nothing; import adds new orders / companies / logins and updates old ones
// (status, LR link, quota); importing the same file again changes nothing; admins only.
const { call, mail, DB } = require('./gas_mock');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error('FAIL', m); } else console.log('ok  ', m); };
function login(email) { call('requestCode', { email }); const code = /code: (\d{6})/.exec(mail[mail.length - 1].subject)[1]; return call('verifyCode', { email, code }).token; }
const admin = login('adcmediaa@gmail.com');
const rows = t => { const H = DB[t][0]; return DB[t].slice(1).map(r => Object.fromEntries(H.map((h, i) => [h, r[i]]))); };
const co0 = rows('Companies')[0], ord0 = rows('Orders')[0];
const data = { kind: 'picgrades-wix-import', pulledAt: '2026-12-06 00:00',
  companies: [
    { companyName: co0.companyName, totalQuota: (+co0.totalQuota || 0) + 500, usedQuota: co0.usedQuota, perImageRate: co0.perImageRate, cullingRate: co0.cullingRate, packageType: co0.packageType, currency: co0.currency, totalImagesCulled: co0.totalImagesCulled, creditsEnabled: String(co0.creditsEnabled).toUpperCase() === 'TRUE', credits: co0.credits },
    { companyName: 'Seven Mantra Test Films', adminEmail: 'smt157@example.com', packageType: 'CUSTOM', currency: 'INR', perImageRate: 6, cullingRate: 0, totalQuota: 150, usedQuota: 121, totalImagesCulled: 0, creditsEnabled: false, credits: 0, wixId: 'wixco157' }],
  orders: [
    { wixId: 'wixord157a', placedAt: '2026-12-05 16:32:38', deliveryDue: '2026-12-09 16:32:38', hours: 96, status: 'Under Review', companyName: 'Seven Mantra Test Films', email: 'smt157@example.com', fullName: 'Test Person', catalogName: 'ROHAN', numberOfImages: 74, cullingImages: 0, editingOptions: 'Retouching', quotaUsed: 74, source: 'wix' }]
    .concat(ord0.wixId ? [{ wixId: ord0.wixId, status: 'Order Completed', lrFilesLink: 'https://drive.google.com/file/d/LR157/view', completedAt: '2026-12-05 20:50:00', companyName: ord0.companyName, catalogName: ord0.catalogName }] : []),
  users: [{ email: 'smt157@example.com', name: 'Test Person', companyName: 'Seven Mantra Test Films', role: 'client', status: 'Active', joinedAt: '2026-12-04 12:01:29' }] };
const before = { o: DB.Orders.length, c: DB.Companies.length, u: DB.Users.length };
let r = call('wixImport', { token: admin, data, apply: false });
ok(r.counts && r.counts.orders >= 1 && r.counts.companies === 2 && r.counts.users === 1, 'preview lists the changes ' + JSON.stringify(r.counts));
ok(r.companies.some(x => x.change === 'update' && /totalQuota/.test(x.diff.join())), 'preview shows the quota change old → new');
ok(DB.Orders.length === before.o && DB.Companies.length === before.c && DB.Users.length === before.u, 'preview writes nothing');
r = call('wixImport', { token: admin, data, apply: true });
ok(r.applied, 'import applies');
ok(rows('Orders').some(o => o.wixId === 'wixord157a' && /^PG\d{5}$/.test(o.orderId) && o.source === 'wix'), 'the new Wix order is added with a PicGrades order number');
ok(rows('Companies').some(c => c.companyName === 'Seven Mantra Test Films' && +c.totalQuota === 150 && +c.usedQuota === 121), 'the new company is added with its quota');
ok(+rows('Companies').find(c => c.companyName === co0.companyName).totalQuota === (+co0.totalQuota || 0) + 500, 'the old company takes the Wix quota');
if (ord0.wixId) ok(/LR157/.test(rows('Orders').find(o => o.wixId === ord0.wixId).lrFilesLink), 'an old order takes Wix\'s status and LR link');
ok(rows('Users').some(u => u.email === 'smt157@example.com'), 'the new login is added');
r = call('wixImport', { token: admin, data, apply: false });
ok(r.counts.orders === 0 && r.counts.companies === 0 && r.counts.users === 0, 'the same file again: nothing to change ' + JSON.stringify(r.counts));
ok(call('wixImport', { token: admin, data: { kind: 'x' } }).ok === false, 'a wrong file is refused');
const client = login('smt157@example.com');
ok(call('wixImport', { token: client, data }).ok === false, 'clients cannot import');
if (fails) { console.error(fails + ' FAILED'); process.exit(1); }
