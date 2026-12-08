// Step 172: receipts from accounts@, order mails from orders@ (only when switched on); login codes always from the Gmail; any alias problem falls back.
global.__autoOpen = false;
const { call, mail, DB } = require('./gas_mock');
let fails = 0;
const assert = (c, m) => { if (!c) { fails++; console.error('FAIL', m); } else console.log('ok  ', m); };
const setSetting = (key, value) => { const at = DB.Settings.findIndex(r => r[0] === key); if (at < 0) DB.Settings.push([key, value, 'step 172 test']); else DB.Settings[at][1] = value; };
const send = (kind) => { call('noSuchAction172'); const n = mail.length;   // the dummy call clears the settings cache
 const r = __sendEmail('client-172@example.com', 'Test ' + kind + ' ₹', 'Title', ['Line'], kind, 'X'); return { r, m: mail.slice(n) }; };
assert(typeof __sendEmail === 'function', 'sendEmail_ is reachable in the test');

// switch off (default): everything from the Gmail, as before
let t = send('payment');
assert(t.r === 'sent' && t.m.length === 1 && !t.m[0].viaGmail && !t.m[0].replyTo, 'switch off: receipt goes the old way, no reply-to');
assert(/please do not reply/.test(t.m[0].htmlBody), 'switch off and no reply-to: footer says do not reply');

// switch on
setSetting('emailFromAlias', 'on'); setSetting('emailReplyTo', 'support@picgrades.com');
t = send('payment');
assert(t.m.length === 1 && t.m[0].viaGmail && t.m[0].raw.includes('<accounts@picgrades.com>'), 'switch on: receipt is sent from accounts@picgrades.com');
assert(t.m[0].raw.includes('Reply-To: support@picgrades.com') && t.m[0].subject === 'Test payment ₹', 'reply-to is support@ and the subject keeps ₹');
t = send('order-client');
assert(t.m[0].viaGmail && t.m[0].raw.includes('<orders@picgrades.com>'), 'switch on: order mail is sent from orders@picgrades.com');
t = send('login');
assert(t.r === 'sent' && !t.m[0].viaGmail && t.m[0].replyTo === 'support@picgrades.com', 'login codes always come from the Gmail (with reply-to)');
assert(/Just reply/.test(t.m[0].htmlBody), 'with a reply-to the footer invites a reply');

// alias broken (e.g. picgrades.com account suspended): same mail goes out from the Gmail
global.__gmailFail = 'Mail service not enabled';
t = send('payment');
assert(t.r === 'sent' && t.m.length === 1 && !t.m[0].viaGmail, 'alias failure: the receipt still goes out from the Gmail');
const log = DB.EmailLog[DB.EmailLog.length - 1];
assert(String(log[DB.EmailLog[0].indexOf('result')]).includes('alias failed'), 'the email log notes the alias failure');
global.__gmailFail = '';
setSetting('emailAccounts', 'not an email');
t = send('payment');
assert(!t.m[0].viaGmail, 'a bad address in Settings falls back to the Gmail');

// the real login flow still works with the switch on
call('requestCode', { email: 'adcmediaa@gmail.com' });
assert(/code: \d{6}/.test(mail[mail.length - 1].subject) && !mail[mail.length - 1].viaGmail, 'login code email is sent the normal way');

console.log(fails ? fails + ' failed' : 'all passed');
process.exit(fails ? 1 : 0);
