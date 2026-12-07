// Step 164: billing backend — invoice numbering, GST, order payments, invoice access and studio billing data.
global.__autoOpen = false;
const { call, mail, DB } = require('./gas_mock');
let fails = 0;
const assert = (c, m) => { if (!c) { fails++; console.error('FAIL', m); } else console.log('ok  ', m); };
const row = (table, obj) => { const head = DB[table][0]; DB[table].push(head.map(k => obj[k] === undefined ? '' : obj[k])); };
['city', 'country'].forEach(k => { if (DB.Users[0].indexOf(k) < 0) DB.Users[0].push(k); });
const setSetting = (key, value) => {
  const at = DB.Settings.findIndex(r => r[0] === key);
  if (at < 0) DB.Settings.push([key, value, 'step 164 test']);
  else DB.Settings[at][1] = value;
};
const tokenFor = (email, name, companyName, role, city, country) => {
  row('Users', { email, name, companyName, role, profession: 'Photographer', city, country, status: 'Active', joinedAt: '2026-12-01 10:00:00' });
  const token = 'STEP164-' + role + '-' + email;
  row('Sessions', { token, email, type: 'session', codeHash: '', createdAt: '2026-12-01 10:00:00', expiresAt: '2030-01-01 00:00:00', used: 0 });
  return token;
};

setSetting('bizState', 'Gujarat');
setSetting('invoicePrefix', 'ADCM');
setSetting('bizName', 'AD Creative Mediaa');
setSetting('bizGstin', '24TESTGSTIN');
setSetting('bizAddress', 'Surat, Gujarat');
setSetting('bizEmail', 'billing@picgrades.com');
setSetting('bizPhone', '+91 00000 00000');
setSetting('bankName', 'Test Bank');
setSetting('bankAccountName', 'AD Creative Mediaa');
setSetting('bankAccount', '0000000000');
setSetting('bankIfsc', 'TEST0000001');
setSetting('bankUpi', 'adcreative@upi');
setSetting('signatureFileId', 'TEST_SIGNATURE_FILE');
setSetting('bizPan', 'PAN_MUST_NOT_LEAK');

const admin = tokenFor('admin-step164@example.com', 'Admin', 'PicGrades', 'admin', 'Surat', 'India');
const owner = tokenFor('owner-step164@example.com', 'Studio Owner', 'Studio Alpha', 'client', 'Surat', 'India');
const other = tokenFor('other-step164@example.com', 'Other Owner', 'Studio Beta', 'client', 'Mumbai', 'India');

const baseDate = '2026-12-07';
const first = call('recordPayment', {
  token: admin, companyName: 'Studio Alpha', amount: 1800, rate: 6, method: 'UPI',
  date: baseDate, invoice: true, gst: true, clientState: 'Gujarat', sendReceipt: false
});
assert(first.payment && first.payment.invoiceNo === 'ADCM/2026-27/001', 'Gujarat invoice gets the first financial-year number: ' + JSON.stringify(first));
if (first.payment) {
  assert(first.payment.gstType === 'cgst-sgst' && first.payment.taxable === 1800 && first.payment.gstAmount === 324 && first.payment.total === 2124, 'Gujarat GST is 18% and split as CGST + SGST');
  assert(first.payment.imagesAdded === 300 && first.payment.clientName === 'Studio Alpha' && first.payment.clientAddress === 'Surat' && first.payment.clientCountry === 'India', 'prepaid payment adds photos and defaults client details from the account');
}

const second = call('recordPayment', {
  token: admin, companyName: 'Studio Alpha', amount: 600, rate: 6, date: baseDate,
  invoice: true, gst: true, clientState: 'Maharashtra', clientCountry: 'India', sendReceipt: false
});
assert(second.payment.invoiceNo === 'ADCM/2026-27/002' && second.payment.gstType === 'igst', 'invoice numbering continues across studios and other Indian states use IGST');

const outside = call('recordPayment', {
  token: admin, companyName: 'Studio Alpha', amount: 600, rate: 6, date: baseDate,
  invoice: true, gst: true, clientState: 'California', clientCountry: 'United States', sendReceipt: false
});
assert(outside.ok === false && outside.error === 'No GST for clients outside India.', 'GST is refused for clients outside India');

row('Orders', {
  orderId: 'STEP164-ORDER-1', placedAt: '2026-10-01 10:00:00', deliveryDue: '2026-10-05 10:00:00',
  hours: 96, status: 'Order Completed', companyName: 'Studio Alpha', email: 'owner-step164@example.com',
  fullName: 'Studio Owner', catalogName: 'October Wedding', numberOfImages: 100, perImageRate: 6,
  completedAt: '2026-10-06 10:00:00', lrFilesLink: 'https://example.com/files'
});
const orderPayment = call('recordPayment', {
  token: admin, companyName: 'Studio Alpha', orderId: 'STEP164-ORDER-1', amount: 600, rate: 6,
  date: baseDate, invoice: true, gst: true, clientState: 'Gujarat', clientCountry: 'India', sendReceipt: false
});
assert(orderPayment.payment && orderPayment.payment.imagesAdded === 0 && orderPayment.payment.orderId === 'STEP164-ORDER-1', 'an order payment adds zero prepaid photos');
const paidOrder = DB.Orders.find(r => r[0] === 'STEP164-ORDER-1');
assert(paidOrder[DB.Orders[0].indexOf('paidAt')], 'an order payment writes paidAt on that order');

const ownerInvoice = call('invoiceGet', { token: owner, paymentId: orderPayment.payment.paymentId });
assert(ownerInvoice.invoice && ownerInvoice.invoice.lines[0].text === 'October Wedding — 100 photos', 'the studio owner can open their order invoice');
assert(ownerInvoice.invoice.lines[0].qty === 100 && ownerInvoice.invoice.lines[0].rate === 6, 'the order invoice line uses the order photo count and rate');
assert(ownerInvoice.business.bizName === 'AD Creative Mediaa' && ownerInvoice.signatureUrl === 'https://lh3.googleusercontent.com/d/TEST_SIGNATURE_FILE=w600', 'invoiceGet returns business, bank settings and the signature URL');
assert(!JSON.stringify(ownerInvoice).includes('PAN_MUST_NOT_LEAK') && !JSON.stringify(ownerInvoice).toLowerCase().includes('"pan"'), 'invoiceGet never exposes PAN');

const denied = call('invoiceGet', { token: other, paymentId: orderPayment.payment.paymentId });
assert(denied.ok === false && denied.error === 'Not your bill.', 'another studio cannot open the invoice');

row('Orders', {
  orderId: 'STEP164-ORDER-2', placedAt: '2026-09-01 10:00:00', deliveryDue: '2026-09-05 10:00:00',
  hours: 96, status: 'Order Completed', companyName: 'Studio Alpha', email: 'owner-step164@example.com',
  fullName: 'Studio Owner', catalogName: 'September Wedding', numberOfImages: 50, perImageRate: 6,
  completedAt: '2026-09-06 10:00:00', lrFilesLink: 'https://example.com/files'
});
const me = call('me', { token: owner });
const paid = me.orders.find(o => o.orderId === 'STEP164-ORDER-1');
const overdue = me.orders.find(o => o.orderId === 'STEP164-ORDER-2');
assert(paid && paid.paid === true && paid.overdue === false, 'me marks a paid order and does not mark it overdue');
assert(overdue && overdue.paid === false && overdue.overdue === true, 'me marks an unpaid delivered order overdue after 30 days when the balance is negative');
assert(Array.isArray(me.payments) && me.payments.length >= 3 && me.payments.every(p => !Object.prototype.hasOwnProperty.call(p, 'recordedBy')), 'me returns this studio’s recent payments without recordedBy');

// step 171: no GST without a GSTIN; each bill keeps the business details it was made with
{
  setSetting('bizGstin', '');
  const r = call('recordPayment', { token: admin, companyName: 'Studio Alpha', amount: 1000, rate: 8, invoice: true, gst: true, clientState: 'Gujarat', sendReceipt: false });
  assert(r.ok === false && /GSTIN is empty/.test(r.error), 'GST is refused while the GSTIN in Settings is empty');
  setSetting('bankName', 'Old Bank');
  const plain = call('recordPayment', { token: admin, companyName: 'Studio Alpha', amount: 1000, rate: 8, invoice: true, gst: false, sendReceipt: false });
  assert(plain.payment && plain.payment.gstType === '', 'a plain invoice still works without a GSTIN');
  setSetting('bankName', 'New Bank'); setSetting('bizName', 'New Company');
  const inv = call('invoiceGet', { token: admin, paymentId: plain.payment.paymentId });
  assert(inv.business.bankName === 'Old Bank' && inv.business.bizName === 'AD Creative Mediaa', 'an old bill keeps the details it was made with');
  assert(!('business' in inv.invoice), 'the saved details are not repeated inside the invoice row');
}

console.log(fails ? fails + ' failed' : 'all passed');
process.exit(fails ? 1 : 0);
