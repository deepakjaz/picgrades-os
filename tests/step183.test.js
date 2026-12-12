// Step 183: staff, the couple and the photographer get the same smart Find me as guests (a stranger no longer gets
// someone else's whole group); guests have 3 searches in total, "Not me? Search again" replaces the old result,
// and the couple or PicGrades can reset a guest. Fictional wedding, made-up face numbers only.
global.__autoOpen = false;
const assert = require('node:assert/strict');
const { call, mail, DRIVE, DB } = require('./gas_mock');
function login(email) { call('requestCode', { email }); const code = /code: (\d{6})/.exec(mail[mail.length - 1].subject)[1]; return call('verifyCode', { email, code }).token; }
let seed = 183; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
const unit = () => { const v = Array.from({ length: 128 }, rnd); const n = Math.hypot(...v); return v.map(x => x / n); };
const add = (a, ...parts) => a.map((x, i) => parts.reduce((s, [v, k]) => s + v[i] * k, x));
const pack = v => Buffer.from(Int8Array.from(v.map(x => Math.max(-127, Math.min(127, Math.round(x * 250))))).buffer).toString('base64');
const ME = unit().map(x => x * 0.4), PRIYA = unit().map(x => x * 0.4);
const W = 'SAMERULESWEDDING000183', photos = {};
let n = 0; const ph = v => { const id = 'SR' + String(++n).padStart(2, '0') + 'PHOTO183'; photos[id] = v; return id; };
const MINE = [0, 1, 2, 3].map(() => ph(add(ME, [unit(), 0.1])));
const HERS = [0, 1, 2, 3, 4, 5].map(() => ph(add(PRIYA, [unit(), 0.1])));
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' }; DRIVE.folders[W + 'w'] = { name: 'Wedding', parent: W };
Object.keys(photos).forEach(id => DRIVE.files[id] = { name: id + '.jpg', parent: W + 'w', mime: 'image/jpeg' });
const admin = login('adcmediaa@gmail.com');
const g = call('setGallery', { token: admin, orderId: call('queue', { token: admin }).recentDone[0].orderId, folderUrl: W, title: 'Anika & Rohan' }).galleryId;
const sf = {}; Object.keys(photos).forEach(id => sf[id] = { w: 1600, h: 1000, f: [[[100, 200, 160, 180], pack(photos[id]), 80]] });
call('saveFaces', { token: admin, g, pass: 1, photos: sf, done: true });
call('savePeople', { token: admin, g, people: [{ id: 'ppriya', auto: true, faces: HERS.map(id => id + ':0') }, { id: 'pme', auto: true, faces: MINE.map(id => id + ':0') }] });
const rows = () => (DB.FindMe || [[]]).length - 1;

// 1. the bug Deepak saw: a stranger searching while logged in got someone else's whole group
const stranger = add(PRIYA, [unit(), 0.48]);   // looks a bit like Priya, but is not her
let before = rows(), r = call('findFaces', { token: admin, g, device: 'staffdevice183', ds: [pack(stranger)], d: pack(stranger) });
assert.deepEqual(r.sure, [], 'staff: a stranger gets nothing (no one else\'s group)');
assert.deepEqual(r.maybe || [], [], 'staff: no loose "maybe" photos either');
r = call('findFaces', { token: admin, g, device: 'staffdevice183', ds: [0, 1, 2].map(() => pack(add(ME, [unit(), 0.03]))) });
assert.deepEqual(r.sure.slice().sort(), MINE.slice().sort(), 'staff: a real guest finds exactly their photos');
assert.equal(rows(), before, 'staff searches are not logged and do not count');
console.log('ok   staff / couple use the same smart rules: no stranger\'s group, no loose maybes, not logged');

// 2. a guest: 3 searches in total; the saved result comes back; "Not me? Search again" replaces it
const j = call('guestJoin', { g, name: 'Guest One', phone: '9123456183', device: 'dev183guest1', side: 'groom', attended: 'yes' });
const gb = extra => Object.assign({ g, device: 'dev183guest1', guestId: j.guestId, guestKey: j.guestKey }, extra);
const selfie = () => [0, 1, 2, 3, 4, 5].map(() => pack(add(ME, [unit(), 0.03])));
r = call('findFaces', gb({ ds: selfie() }));
assert.equal(r.sure.length, 4, 'search 1 finds the guest');
assert.equal(r.left, 2, 'search 1: 2 searches left');
r = call('findFaces', gb({ ds: selfie() }));
assert.ok(r.again && r.sure.length === 4 && r.left === 2, 'the same phone gets its saved result back (it does not count)');
r = call('findFaces', gb({ ds: selfie(), again: true }));
assert.equal(r.left, 1, '"Search again" uses search 2');
const mine = DB.FindMe.slice(1).filter(x => x[DB.FindMe[0].indexOf('guestId')] === j.guestId).map(x => x[DB.FindMe[0].indexOf('status')]);
assert.deepEqual(mine, ['replaced', 'ok'], 'the old result is replaced, not added to');
r = call('findFaces', gb({ ds: [0, 1, 2].map(() => pack(unit().map(x => x * 0.4))), again: true }));
assert.equal(r.left, 0, 'search 3 (a miss) leaves 0');
r = call('findFaces', gb({ ds: selfie(), again: true }));
assert.ok(r.limit && r.canAsk && !r.sure.length, 'search 4 is refused: ask the couple or the photographer');
console.log('ok   guests: 3 searches in total; saved result restored; search again replaces; 4th refused');

// 3. the couple / PicGrades see the guest (with tries) and can reset them
let L = call('foundList', { token: admin, g }).guests.find(x => x.guestId === j.guestId);
assert.ok(L && L.tries === 3 && L.left === 0, 'Found with Find me shows 3 of 3 searches used');
assert.equal(call('resetFind', { g, guestId: j.guestId }).ok, false, 'reset needs the couple or PicGrades');
assert.equal(call('resetFind', { token: admin, g, guestId: j.guestId }).left, 3, 'PicGrades resets the guest');
assert.equal(call('myFind', gb({})).found, null, 'after a reset the old result is cleared');
r = call('findFaces', gb({ ds: selfie() }));
assert.ok(r.sure.length === 4 && r.left === 2, 'after a reset the guest searches again (3 new searches)');
console.log('ok   couple / PicGrades see tries and can reset a guest');
console.log('all ok');
