// Step 119: sign-up spam guards (A + C) — invite code, bot traps, hourly limit, daily email budget,
// and the account is made only once the email code is right.
const { call, mail, DB } = require('./gas_mock');
let fails = 0;
const assert = (c, m) => { if (!c) { fails++; console.error('FAIL', m); } else console.log('ok  ', m); };
const codeOf = e => { const m = mail.slice().reverse().find(x => x.to === e && /code: (\d{6})/.test(x.subject)); return m && /code: (\d{6})/.exec(m.subject)[1]; };
const userOf = e => DB.Users.slice(1).find(u => u[0] === e);
const mailsTo = e => mail.filter(m => m.to === e).length;
DB.Settings.push(['adminNotifyEmail', 'team@picgrades.com', 'test']);

// C. bots: a filled hidden field or a form sent in under 2.5 s gets the normal answer but nothing happens
let r = call('signUp', { email: 'bot1@example.com', name: 'Bot One', kind: 'couple', website: 'http://spam.example' });
assert(r.sent && !userOf('bot1@example.com') && !mailsTo('bot1@example.com'), 'hidden "website" field filled → normal answer, no account, no email');
r = call('signUp', { email: 'bot2@example.com', name: 'Bot Two', kind: 'couple', ms: 400 });
assert(r.sent && !mailsTo('bot2@example.com'), 'form sent in 0.4 s → treated as a bot, no email');

// C. the account waits for the code
r = call('signUp', { email: 'meera@example.com', name: 'Meera', kind: 'couple', ms: 9000 });
assert(r.sent && codeOf('meera@example.com') && !userOf('meera@example.com'), 'a real sign-up gets a code, but no account yet');
assert(!mail.some(m => /New sign-up: Meera/.test(m.subject)), 'PicGrades is not emailed before the code is used');
const wrong = call('verifyCode', { email: 'meera@example.com', code: '000000' });
assert(wrong.ok === false && !userOf('meera@example.com'), 'a wrong code makes nothing');
const ok = call('verifyCode', { email: 'meera@example.com', code: codeOf('meera@example.com') });
assert(ok.token && userOf('meera@example.com'), 'the right code makes the account and signs her in');
assert(mail.some(m => /New sign-up: Meera \(couple\)/.test(m.subject)), 'PicGrades is emailed once the account is real');
assert(call('verifyCode', { email: 'stranger@example.com', code: '123456' }).ok === false && !userOf('stranger@example.com'), 'a code for an email that never signed up makes nothing');
const html = call('signUp', { email: 'tag@example.com', name: '<b>Tag</b> Name', kind: 'couple' });
call('verifyCode', { email: 'tag@example.com', code: codeOf('tag@example.com') });
assert(html.sent && userOf('tag@example.com') && !/</.test(JSON.stringify(userOf('tag@example.com'))), 'HTML in the name is removed');

// A. invite code
DB.Settings.push(['signupCode', 'SHUBH26, vivah', 'test']);
r = call('signUp', { email: 'noinvite@example.com', name: 'No Invite', kind: 'couple' });
assert(r.ok === false && r.needInvite && /invite code/.test(r.error) && !mailsTo('noinvite@example.com'), 'with an invite code set, sign-up without it is refused (and asks for it)');
r = call('signUp', { email: 'noinvite@example.com', name: 'No Invite', kind: 'couple', invite: 'guess' });
assert(r.ok === false && /not right/.test(r.error), 'a wrong invite code is refused');
r = call('signUp', { email: 'invited@example.com', name: 'Invited', kind: 'couple', invite: ' Vivah ' });
assert(r.sent && codeOf('invited@example.com'), 'a right invite code works (any of the list, any case)');
r = call('signUp', { email: 'meera@example.com', name: 'Meera', kind: 'couple', invite: 'shubh26' });
assert(r.sent && DB.Users.filter(u => u[0] === 'meera@example.com').length === 1, 'signing up again with an existing email only sends a login code');
DB.Settings.splice(DB.Settings.findIndex(x => x[0] === 'signupCode'), 1);

// C. hourly limit
DB.Settings.push(['signupsPerHour', 3, 'test']);
let last;
for (let i = 0; i < 4; i++) last = call('signUp', { email: 'many' + i + '@example.com', name: 'Many ' + i, kind: 'couple' });
assert(last.ok === false && /in an hour/.test(last.error) && !mailsTo('many3@example.com'), 'more sign-ups than signupsPerHour in one hour are refused');

// C. daily email budget: sign-ups stop when fewer than 20 emails are left, so login codes keep working
const MA = global.MailApp; MA.getRemainingDailyQuota = () => 12;
r = call('signUp', { email: 'late@example.com', name: 'Late', kind: 'couple' });
assert(r.ok === false && /tomorrow/.test(r.error) && !mailsTo('late@example.com'), 'with under 20 emails left today, new sign-ups wait for tomorrow');
call('requestCode', { email: 'meera@example.com' });
assert(mailsTo('meera@example.com') >= 3, 'existing users still get login codes');
delete MA.getRemainingDailyQuota;

// step 119b: Gmail refuses → the person is told, not "a code is on its way"; the install step has PicGrades' real address
const send = MA.sendEmail; MA.sendEmail = () => { throw new Error('Service invoked too many times for one day: email.'); };
r = call('requestCode', { email: 'meera@example.com' });
assert(r.ok === false && /could not send/.test(r.error), 'when the code email fails, the person is told');
MA.sendEmail = send;
const src = require('fs').readFileSync(require('path').join(__dirname, '../apps-script/Code.gs'), 'utf8');
assert(!/macros\/s\/…/.test(src) && /var PG_HOME_API = 'https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}\/exec'/.test(src), 'the install step has a real PicGrades backend address (no placeholder)');
process.exit(fails ? 1 : 0);
