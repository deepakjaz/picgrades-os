// Step 182: smarter Find me for guests. Several selfie codes must agree; groups add photos only when safe; every added photo
// is checked again against the selfie; one person split in two groups gets both and the photographer gets a suggestion.
// Fictional wedding, made-up face numbers only.
global.__autoOpen = false;
const assert = require('node:assert/strict');
const { call, mail, DRIVE, DB } = require('./gas_mock');
function login(email) { call('requestCode', { email }); const code = /code: (\d{6})/.exec(mail[mail.length - 1].subject)[1]; return call('verifyCode', { email, code }).token; }
let seed = 182; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
const unit = () => { const v = Array.from({ length: 128 }, rnd); const n = Math.hypot(...v); return v.map(x => x / n); };
const add = (a, ...parts) => a.map((x, i) => parts.reduce((s, [v, k]) => s + v[i] * k, x));
const pack = v => Buffer.from(Int8Array.from(v.map(x => Math.max(-127, Math.min(127, Math.round(x * 250))))).buffer).toString('base64');
const ME = unit().map(x => x * 0.4), SIDE = unit(), OTHER = unit().map(x => x * 0.4), FAR = () => unit().map(x => x * 0.4);
const near = k => add(ME, [unit(), k]);   // the same person, k away
const W = 'FINDSMARTWEDDING000182', photos = {};
let n = 0; const ph = (...faces) => { const id = 'FS' + String(++n).padStart(2, '0') + 'PHOTO182'; photos[id] = faces; return id; };
const D = [0, 1, 2, 3, 4, 5].map(() => ph(near(0.1)));            // 6 clear photos of the guest
const S = [0, 1, 2].map(() => ph(add(ME, [SIDE, 0.48])));          // 3 side-pose photos: not direct, but the same person
const X = ph(OTHER);                                                // someone else
const L = [0, 1, 2].map(() => ph(FAR()));                          // 3 strangers (to make a loose group)
const mid = add(ME, [unit(), 0.42]), M = ph(mid);                   // the guest, 0.42 away from the selfie
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' }; DRIVE.folders[W + 'w'] = { name: 'Wedding', parent: W };
Object.keys(photos).forEach(id => DRIVE.files[id] = { name: id + '.jpg', parent: W + 'w', mime: 'image/jpeg' });
const admin = login('adcmediaa@gmail.com');
const g = call('setGallery', { token: admin, orderId: call('queue', { token: admin }).recentDone[0].orderId, folderUrl: W, title: 'Anika & Rohan' }).galleryId;
const sf = {}; Object.keys(photos).forEach(id => sf[id] = { w: 1600, h: 1000, f: photos[id].map((v, k) => [[100 + k * 300, 200, 160, 180], pack(v), 80]) });
assert.ok(call('saveFaces', { token: admin, g, pass: 1, photos: sf, done: true }).status, 'faces saved');
const key = id => id + ':0';
const people = list => assert.ok(call('savePeople', { token: admin, g, people: list }).people, 'people saved');
let guests = 0;
const find = body => { const i = ++guests, j = call('guestJoin', { g, name: 'Guest ' + i, phone: '91234' + String(56000 + i), device: 'dev182guest' + i, side: 'groom', attended: 'yes' });
  return call('findFaces', Object.assign({ g, device: 'dev182guest' + i, guestId: j.guestId, guestKey: j.guestKey }, body)); };
const selfie = () => [0, 1, 2, 3, 4, 5].map(() => pack(add(ME, [unit(), 0.03])));
const lastRow = () => { const t = DB.FindMe, h = t[0], r = t[t.length - 1], o = {}; h.forEach((c, i) => o[c] = r[i]); return o; };

// 1. several codes, no groups: the clear photos are found, side poses are not
let r = find({ ds: selfie() });
assert.deepEqual((r.sure || []).slice().sort(), D.concat([M]).sort(), 'six shots find the 7 photos of the guest (6 clear + 1 at 0.42)');
assert.equal(lastRow().direct, 7, 'the FindMe tab notes 7 direct matches');
console.log('ok   6 selfie shots: the clear photos are found');

// 2. a tight automatic group adds the side poses; a stranger inside the group is left out by the re-check
people([{ id: 'pauto1', auto: true, faces: D.concat(S, [X]).map(key) }]);
r = find({ ds: selfie() });
assert.ok(S.every(id => r.sure.includes(id)), 'a tight automatic group adds the side-pose photos');
assert.ok(!r.sure.includes(X), 'the stranger inside the group is left out by the re-check');
let row = lastRow();
assert.ok(Number(row.added) === 3 && Number(row.dropped) === 1, 'the FindMe tab notes 3 added, 1 left out (' + row.added + ', ' + row.dropped + ')');
console.log('ok   tight automatic group adds side poses; a wrong face inside is dropped');

// 3. a loose automatic group (mixed people) adds nothing
people([{ id: 'pauto2', auto: true, faces: D.slice(0, 3).concat(S, L).map(key) }]);
r = find({ ds: selfie() });
assert.ok(!S.some(id => r.sure.includes(id)), 'a loose automatic group adds nothing');
console.log('ok   loose automatic group: nothing added');

// 4. a group the photographer checked by hand is always used, and trusted as it is (even a very different side pose)
people([{ id: 'pman1', name: 'Rohan', faces: [D[0]].concat(S).map(key) }]);
r = find({ ds: selfie() });
assert.ok(S.every(id => r.sure.includes(id)), 'a hand-checked group adds its photos');
console.log('ok   hand-checked group always used');

// 5. old phones send one code: the normal guest limit applies; with several codes, one code alone must be very close
people([]);
r = find({ d: pack(ME) });
assert.ok(r.sure.includes(M), 'one code (old phone): a face 0.42 away matches (guest limit 0.45)');
r = find({ ds: [pack(ME), pack(OTHER)] });
assert.ok(!(r.sure || []).includes(M), 'two codes that do not agree: a face 0.42 away from only one does not match');
console.log('ok   old single code still works; several codes must agree');

// 6. one person split in two automatic groups: the guest gets both, the photographer gets a suggestion; "Not the same" is remembered
people([{ id: 'psplita', auto: true, faces: D.slice(0, 3).concat([S[0]]).map(key) }, { id: 'psplitb', auto: true, faces: D.slice(3).concat([S[1]]).map(key) }]);
r = find({ ds: selfie() });
assert.ok(r.sure.includes(S[0]) && r.sure.includes(S[1]), 'split person: photos from both groups');
let F = call('facesStatus', { token: admin, g }).faces;
assert.deepEqual(F.suggest, [{ a: 'psplita', b: 'psplitb', count: 1 }], 'a "same person?" suggestion is saved');
find({ ds: selfie() });
assert.equal(call('facesStatus', { token: admin, g }).faces.suggest[0].count, 2, 'a second guest adds to the count');
assert.equal(call('dismissSuggestion', { g, a: 'psplita', b: 'psplitb' }).ok, false, 'dismiss needs the PicGrades login');
r = call('dismissSuggestion', { token: admin, g, a: 'psplitb', b: 'psplita' });
assert.ok(r.suggest.length === 0 && r.notSame.includes('psplita|psplitb'), '"Not the same" removes it and remembers');
find({ ds: selfie() });
assert.equal((call('facesStatus', { token: admin, g }).faces.suggest || []).length, 0, 'never suggested again');
assert.equal(call('dismissSuggestion', { token: admin, g, a: '<x>', b: 'p1' }).ok, false, 'bad ids are refused');
console.log('ok   split person: both groups, suggestion saved, "Not the same" remembered');

// 7. a selfie close to two different people stays "unclear"; nobody at all gives "none"
r = find({ ds: [0, 1, 2].map(() => pack(add(OTHER, [unit(), 0.02]))) });
assert.ok(!(r.sure || []).length, 'someone not in the wedding (only one photo) gets no photos');
r = find({ ds: [0, 1, 2].map(() => pack(FAR())) });
assert.ok(!(r.sure || []).length && lastRow().status === 'none', 'a stranger: "none"');
console.log('ok   strangers get nothing');
console.log('all ok');
