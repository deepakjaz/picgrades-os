// Step 116: Install — a couple's or photographer's own copy of PicGrades starts from an EMPTY Sheet.
// PicGrades menu → Install makes the tabs and settings, their own account (client) and PicGrades' (staff, for support),
// adds PicGrades as an editor (the backup), turns on the nightly clean-up and sends a test email. Running it twice adds nothing.
// Then the couple signs in with an email code and makes their wedding — all inside their own Sheet.
const fs = require('fs'), os = require('os'), path = require('path');
const empty = path.join(os.tmpdir(), 'pg_empty_db_116.json'); fs.writeFileSync(empty, '{}'); process.env.DB = empty;
global.__autoOpen = false;
const { call, mail, DRIVE } = require('./gas_mock');
let fails = 0; const assert = (c, m) => { if (!c) { fails++; console.error('FAIL', m); } else console.log('ok  ', m); };
global.Session.getEffectiveUser = () => ({ getEmail: () => 'riya.arjun@gmail.com' });

assert(global.__health().ok === false, 'an empty copy: tabs are missing before Install');
const r = global.__install({ email: 'Riya.Arjun@gmail.com', name: 'Riya <b>& Arjun', kind: 'couple' });
assert(r.ok && r.health.ok, 'after Install every tab is there: ' + r.steps.join(' | '));
// sign in as the couple (their own email code, sent from their own Gmail)
call('requestCode', { email: 'riya.arjun@gmail.com' });
const m = /code: (\d{6})/.exec(mail[mail.length - 1].subject);
assert(!!m, 'the couple gets a login code');
const tok = m && call('verifyCode', { email: 'riya.arjun@gmail.com', code: m[1] }).token;
assert(!!tok, 'the couple signs in to their own PicGrades');
assert(mail.some(x => /installed/i.test(x.subject) && /riya\.arjun/.test(x.to)), 'a test email went to the couple');
assert((global.__editors || []).indexOf('adcmediaa@gmail.com') > -1, 'PicGrades is an editor of their Sheet (backup)');
assert(global.ScriptApp.getProjectTriggers().filter(x => x.getHandlerFunction() === 'nightlyCleanup').length === 1, 'the nightly clean-up is on');
// PicGrades can sign in too (staff), for support
call('requestCode', { email: 'adcmediaa@gmail.com' }); const sm = /code: (\d{6})/.exec(mail[mail.length - 1].subject);
const st = sm && call('verifyCode', { email: 'adcmediaa@gmail.com', code: sm[1] }).token;
assert(!!st && call('queue', { token: st }).ok !== false, 'PicGrades signs in as staff for support');
// the couple makes their wedding (trial) in their own Sheet
const W = 'RIYAARJUNOWNDRIVE00116'; DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' }; DRIVE.folders[W + 'h'] = { name: 'Haldi', parent: W };
for (let i = 0; i < 4; i++) DRIVE.files['RA16' + i] = { name: 'h' + i + '.jpg', parent: W + 'h', mime: 'image/jpeg' };
const w = call('createWedding', { token: tok, folderUrl: W, title: 'Riya & Arjun' });
assert(w && w.galleryId, 'the couple makes their wedding in their own Sheet: ' + JSON.stringify(w).slice(0, 120));
// twice = nothing new
const before = JSON.stringify(global.__health().rows);
global.__install({ email: 'riya.arjun@gmail.com', name: 'Riya & Arjun', kind: 'couple' });
const rows = global.__health().rows, b = JSON.parse(before);
assert(rows.Users === b.Users && rows.Companies === b.Companies && rows.Settings === b.Settings, 'Install twice adds nothing (users ' + rows.Users + ', settings ' + rows.Settings + ')');
assert(global.ScriptApp.getProjectTriggers().filter(x => x.getHandlerFunction() === 'nightlyCleanup').length === 1, '…and still one nightly clean-up');

// ---- publishing itself and registering the address (the short setup) ----
{
  const res = (code, obj) => ({ getResponseCode: () => code, getContentText: () => JSON.stringify(obj) });
  let apiOn = false, deploys = 0, put = 0;
  global.ScriptApp.getScriptId = () => 'SCRIPTID0116';
  global.__urlHook = (url, o) => {
    if (url.indexOf('script.googleapis.com') > -1) {
      if (!apiOn) return res(403, { error: { message: 'Apps Script API has not been used in project … enable it at script.google.com/home/usersettings' } });
      if (/\/versions$/.test(url)) return res(200, { versionNumber: 3 });
      if (/\/deployments$/.test(url)) { deploys++; return res(200, { deploymentId: 'DEP1', entryPoints: [{ entryPointType: 'WEB_APP', webApp: { url: 'https://script.google.com/macros/s/AKfycbRIYAARJUNOWN0116xyz/exec' } }] }); }
      if (/\/deployments\/DEP1$/.test(url)) { put++; return res(200, { deploymentId: 'DEP1', entryPoints: [{ entryPointType: 'WEB_APP', webApp: { url: 'https://script.google.com/macros/s/AKfycbRIYAARJUNOWN0116xyz/exec' } }] }); }
    }
    if (/script\.google\.com\/macros\/s\/.*\/exec$/.test(url) && o && o.payload) { const b = JSON.parse(o.payload); return res(200, call(b.action, b)); }   // PicGrades' own backend (same mock)
    return null;
  };
  let r1 = global.__install({ email: 'riya.arjun@gmail.com', name: 'Riya & Arjun', kind: 'couple', address: '', publish: true });
  assert(r1.needApi === true, 'Apps Script API off: Install asks for the one switch');
  apiOn = true;
  r1 = global.__install({ email: 'riya.arjun@gmail.com', name: 'Riya & Arjun', kind: 'couple', address: '', publish: true });
  assert(r1.ok && r1.site === 'riya-arjun.picgrades.in' && deploys === 1, 'no address typed → their names: ' + r1.site + ' · ' + r1.steps.slice(-2).join(' | '));
  const r2 = global.__install({ email: 'riya.arjun@gmail.com', name: 'Riya & Arjun', kind: 'couple', address: 'other', publish: true });
  assert(r2.site === 'riya-arjun.picgrades.in' && put === 1 && deploys === 1, 'Install again (after an update) republishes the same link and keeps the address');
  // another couple wants the same address → a free one is picked
  const reg = n => call('registerSite', { address: 'riya-arjun', name: 'Riya & Arjun', email: 'other' + n + '@gmail.com', kind: 'couple', url: 'https://script.google.com/macros/s/AKfycbOTHERCOUPLE' + n + 'abcdefghij/exec' });
  const o1 = reg(1); assert(o1.address === 'riya-arjun-2' && o1.changed === true, 'taken → riya-arjun-2 (' + o1.address + ')');
  const typed = call('registerSite', { address: 'Studio Lumière!', name: 'Lumiere Studio', email: 'lum@gmail.com', kind: 'photographer', url: 'https://script.google.com/macros/s/AKfycbLUMIERESTUDIO0116abc/exec' });
  assert(typed.address === 'studio-lumiere', 'what they type is cleaned into an address (' + typed.address + ')');
  assert(call('registerSite', { address: 'www', name: 'x', email: 'w@gmail.com', url: 'https://script.google.com/macros/s/AKfycbWWWWWWWWWWWWWWWWWW0/exec' }).address !== 'www', 'reserved words are never given');
  assert(call('registerSite', { address: 'evil', name: 'x', email: 'e@gmail.com', url: 'https://evil.example.com/exec' }).ok === false, 'only a Google web app link is accepted');
  // the website asks for an address
  const js = global.__doGet({ parameter: { action: 'site', a: 'riya-arjun' } }).s;
  assert(/AKfycbRIYAARJUNOWN0116xyz/.test(js) && /pg_site_riya-arjun/.test(js), 'the address lookup gives the page its own backend');
  assert(/"home"/.test(global.__doGet({ parameter: { action: 'site', a: 'nobody-here' } }).s), 'an unknown address stays on PicGrades\' own backend');
  // on their own backend, their address opens their wedding
  const rh = call('resolveHost', { host: 'riya-arjun.picgrades.in' });
  assert(rh.galleryId === w.galleryId, 'their address opens their wedding (' + JSON.stringify(rh) + ')');
  global.__urlHook = null;
}
// the website: a client's domain uses their own backend; any other domain uses PicGrades' own
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'app', 'config.js'), 'utf8').replace("var PG_SITES = {", "var PG_SITES = { 'riya-arjun.picgrades.in': 'https://script.google.com/macros/s/RIYA/exec',");
  const run = host => { const w = {}; new Function('window', 'location', src)(w, { hostname: host }); return w.PG_CONFIG.apiUrl; };
  const def = run('picgrades-os.vercel.app');
  if (!(run('riya-arjun.picgrades.in') === 'https://script.google.com/macros/s/RIYA/exec' && run('WWW.Riya-Arjun.picgrades.in') === 'https://script.google.com/macros/s/RIYA/exec' && /AKfycbz/.test(def))) { console.error('FAIL the website picks the client\'s own backend by domain'); process.exit(1); }
  console.log('ok   the website picks the client\'s own backend by domain (others use PicGrades\')');
}
console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
