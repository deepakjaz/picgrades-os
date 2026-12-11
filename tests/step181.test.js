// Step 181: smarter face reading. Backend: a quality score per face, Read again resets the server (people kept, old boxes kept),
// automatic groups are saved without touching hand edits, bigger people lists. Front end (faces-core.js in node):
// fast order-independent grouping, two faces in one photo never join, weak faces, remapping names after Read again.
// Fictional wedding, made-up face numbers only.
global.__autoOpen = false;
const assert = require('node:assert/strict');
const { call, mail, DRIVE } = require('./gas_mock');
function login(email) { call('requestCode', { email }); const code = /code: (\d{6})/.exec(mail[mail.length - 1].subject)[1]; return call('verifyCode', { email, code }).token; }
const W = 'READSMARTWEDDING000181';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' }; DRIVE.folders[W + 'ev'] = { name: 'Wedding', parent: W };
for (let i = 0; i < 6; i++) DRIVE.files['RS' + i + 'PHOTO181'] = { name: 'p' + i + '.jpg', parent: W + 'ev', mime: 'image/jpeg' };
const admin = login('adcmediaa@gmail.com');
const g = call('setGallery', { token: admin, orderId: call('queue', { token: admin }).recentDone[0].orderId, folderUrl: W, title: 'Anika & Rohan' }).galleryId;
const vec = (seed) => { const b = new Int8Array(128); for (let i = 0; i < 128; i++) b[i] = Math.round(Math.sin(seed * 13 + i * 0.7) * 40); return Buffer.from(b.buffer).toString('base64'); };
const ids = [0, 1, 2, 3, 4, 5].map(i => 'RS' + i + 'PHOTO181');

// 1. quality score: new [box, code, q] and old [box, code] are both accepted; a wrong score is refused
let r = call('saveFaces', { token: admin, g, pass: 1, photos: { [ids[0]]: { w: 1600, h: 1000, f: [[[100, 100, 200, 200], vec(1), 88], [[500, 100, 150, 150], vec(2)]] } } });
assert.ok(r.status, 'faces with and without a quality score are saved');
assert.equal(call('saveFaces', { token: admin, g, pass: 1, photos: { [ids[1]]: { w: 1600, h: 1000, f: [[[100, 100, 200, 200], vec(1), 105]] } } }).ok, false, 'a quality over 100 is refused');
assert.equal(call('saveFaces', { token: admin, g, pass: 1, photos: { [ids[1]]: { w: 1600, h: 1000, f: [[[100, 100, 200, 200], vec(1), -1]] } } }).ok, false, 'a negative quality is refused');
let F = call('facesStatus', { token: admin, g }).faces;
assert.equal(F.photos[ids[0]].f[0][2], 88, 'the quality score is kept');
assert.equal(F.photos[ids[0]].f[1].length, 2, 'an old face without a score stays as it was');
console.log('ok   quality score saved; old faces still accepted; wrong scores refused');

// 2. hand edits and automatic groups
call('saveFaces', { token: admin, g, pass: 2, done: true, photos: { [ids[1]]: { w: 1600, h: 1000, f: [[[100, 100, 200, 200], vec(1), 70]] }, [ids[2]]: { w: 1600, h: 1000, f: [[[300, 100, 200, 200], vec(3), 70]] } } });
assert.ok(call('savePeople', { token: admin, g, people: [{ id: 'pmanual1', name: 'Bride', role: 'bride', faces: [ids[0] + ':0', ids[1] + ':0'] }] }).people, 'a hand-made person is saved');
r = call('savePeople', { token: admin, g, people: [{ id: 'pauto1', auto: true, faces: [ids[2] + ':0'] }, { id: 'pauto2', auto: true, faces: [ids[0] + ':1'] }] });
const man = r.people.find(p => p.id === 'pmanual1');
assert.ok(man && man.name === 'Bride' && man.role === 'bride', 'saving only automatic groups keeps the hand-made person, name and role');
assert.ok(r.people.find(p => p.id === 'pauto1').auto === true, 'automatic groups are marked auto');
const many = Array.from({ length: 600 }, (_, i) => ({ id: 'pa' + i, auto: true, faces: [ids[i % 3] + ':0'] }));
assert.ok(call('savePeople', { token: admin, g, people: many }).people, '600 people are allowed');
console.log('ok   automatic groups never overwrite hand edits; 600 people allowed');

// 3. Find me uses groups: a hand-checked group wins over an automatic one; hidden people and taken-out faces never count
global.__faces181 = null;
call('savePeople', { token: admin, g, people: [
  { id: 'pmanual1', name: 'Bride', faces: [ids[0] + ':0', ids[1] + ':0'] },
  { id: 'pauto9', auto: true, faces: [ids[0] + ':0', ids[0] + ':1'] },
  { id: 'phid', hide: true, faces: [ids[2] + ':0'] },
  { id: 'pout', faces: [ids[0] + ':1', ids[1] + ':0'], out: [ids[1] + ':0'] }
] });
F = call('facesStatus', { token: admin, g }).faces;
const gs = require('fs').readFileSync(require('path').join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8');
const personPhotos_ = new Function(gs.slice(gs.indexOf('function personPhotos_('), gs.indexOf('\n}\n', gs.indexOf('function personPhotos_(')) + 2) + '; return personPhotos_;')();
assert.deepEqual(personPhotos_(F, ids[0] + ':0').sort(), [ids[0], ids[1]].sort(), 'the hand-checked group is used, not the automatic one');
assert.deepEqual(personPhotos_(F, ids[2] + ':0'), [], 'a hidden person gives nothing');
assert.deepEqual(personPhotos_(F, ids[0] + ':1'), [ids[0]], 'a taken-out face is left out');
console.log('ok   Find me groups: hand-checked first, hidden people and taken-out faces skipped');

// 4. Read again: reset clears pass and photos, keeps people, keeps the old boxes until the new groups are saved
r = call('saveFaces', { token: admin, g, pass: 1, reset: true, photos: { [ids[3]]: { w: 1600, h: 1000, f: [[[100, 100, 200, 200], vec(4), 60]] } } });
F = call('facesStatus', { token: admin, g }).faces;
assert.deepEqual(Object.keys(F.photos), [ids[3]], 'reset: only the newly read photo is left');
assert.deepEqual(Object.keys(F.pass), [ids[3]], 'reset: pass markers start again, so pause and reload carry on correctly');
assert.ok(F.people && F.people.length === 4, 'reset: people are kept');
assert.ok(F.prevBoxes && F.prevBoxes[ids[0]] && F.prevBoxes[ids[0]].f[0][0].length === 4, 'reset: the old face boxes are kept for moving names');
call('saveFaces', { token: admin, g, pass: 1, reset: true, photos: {} });
assert.ok(call('facesStatus', { token: admin, g }).faces.prevBoxes[ids[0]], 'a second reset does not overwrite the first old boxes');
call('savePeople', { token: admin, g, people: [{ id: 'pauto1', auto: true, faces: [ids[3] + ':0'] }] });
assert.equal(call('facesStatus', { token: admin, g }).faces.prevBoxes, undefined, 'old boxes are dropped once the new groups are saved');
console.log('ok   Read again: server reset keeps people and old boxes; old boxes dropped after saving');

// 5. front end grouping (faces-core.js in node)
global.window = {}; global.btoa = s => Buffer.from(s, 'binary').toString('base64'); global.atob = s => Buffer.from(s, 'base64').toString('binary');
require('../app/faces-core.js'); const P = window.PGFaces;
let seed = 181; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
const gauss = () => { let u = 0; while (!u) u = rnd() + 0.5; return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * (rnd() + 0.5)); };
const people = 3000, base = [];
for (let p = 0; p < people; p++) { const v = Array.from({ length: 128 }, gauss), n = Math.hypot(...v); base.push(v.map(x => x / n * 0.8)); }
const flat = [];
for (let i = 0; i < 6000; i++) {
  const t = i < 3000 ? i : Math.floor(rnd() * 200 + 100.5);   // 3,000 one-photo guests + 3,000 faces of about 200 people
  flat.push({ pid: 'ph' + i, k: 0, key: 'ph' + i + ':0', box: [100, 100, 100, 100], d: Float32Array.from(base[t].map(x => x + gauss() * 0.022)), q: i % 9 ? 70 : 20, w: 1000, h: 1000, t });
}
let t0 = Date.now(); const res = P.makeGroupsWithUnclear(flat); const ms = Date.now() - t0;
assert.ok(ms < 5000, '6,000 faces group in under 5 s (took ' + ms + ' ms)');
assert.equal(res.groups.filter(c => new Set(c.faces.map(f => f.t)).size > 1).length, 0, 'no group mixes two people');
const sig = r2 => r2.groups.map(c => c.faces.map(f => f.key).sort().join(',')).sort().join('|');
const shuffled = flat.slice().sort(() => rnd());
assert.equal(sig(P.makeGroupsWithUnclear(shuffled)), sig(res), 'the same groups whatever the photo order');
t0 = Date.now(); P.peopleWithUnclear(flat, [{ id: 'px1', name: 'X', faces: ['ph5:0'] }], 1, res); assert.ok(Date.now() - t0 < 1000, 'name / join / hide re-use the grouping (no re-grouping)');
console.log('ok   6,000 faces grouped in ' + ms + ' ms, no mixed groups, order does not matter');

const same = Float32Array.from(base[5]);
const two = [{ pid: 'A', k: 0, key: 'A:0', box: [0, 0, 100, 100], d: same, q: 80, w: 1, h: 1 }, { pid: 'A', k: 1, key: 'A:1', box: [300, 0, 100, 100], d: same, q: 80, w: 1, h: 1 }];
assert.equal(P.makeGroupsWithUnclear(two).groups.length, 2, 'two faces in one photo never join');
const grp = [0, 1, 2, 3].map(i => ({ pid: 'G' + i, k: 0, key: 'G' + i + ':0', box: [0, 0, 100, 100], d: Float32Array.from(base[7].map(x => x + gauss() * 0.01)), q: 80, w: 1, h: 1 }));
const near = { pid: 'W1', k: 0, key: 'W1:0', box: [0, 0, 100, 100], d: Float32Array.from(base[7].map(x => x + gauss() * 0.015)), q: 20, w: 1, h: 1 };
const far = { pid: 'W2', k: 0, key: 'W2:0', box: [0, 0, 100, 100], d: Float32Array.from(base[8]), q: 20, w: 1, h: 1 };
const wr = P.makeGroupsWithUnclear(grp.concat([near, far]));
assert.ok(wr.groups.some(c => c.faces.some(f => f.key === 'W1:0')) && wr.unclear.some(f => f.key === 'W2:0') && wr.groups.length === 1, 'a weak face close to a person joins; a far weak face goes to Unclear and never starts a person');
console.log('ok   same-photo faces stay apart; weak faces attach or go to Unclear');

const oldP = { ph1: { f: [[[100, 100, 200, 200]], [[600, 100, 200, 200]]] } };
const newP = { ph1: { f: [[[610, 105, 195, 200], 'x', 70], [[102, 98, 200, 204], 'y', 80]] } };
const moved = P.remapPeople([{ id: 'pm', name: 'Bride', role: 'bride', hide: false, faces: ['ph1:0'], out: ['ph1:1'] }, { id: 'pz', faces: ['ph9:0'] }], oldP, newP);
assert.deepEqual(moved[0].faces, ['ph1:1'], 'Read again: the name moves to the same face under its new number');
assert.deepEqual(moved[0].out, ['ph1:0'], 'Read again: a taken-out face moves too');
assert.ok(moved[0].name === 'Bride' && moved[0].role === 'bride', 'Read again: name and role kept');
assert.equal(moved.length, 1, 'a face with no match in the new reading is dropped');
assert.deepEqual(P.remapPeople([{ id: 'pq', faces: ['ph1:0'] }], oldP, { ph1: { f: [[[400, 400, 100, 100], 'z', 70]] } }), [], 'no overlap (IoU < 0.5): dropped');
console.log('ok   Read again moves names to the right new face');
console.log('all ok');
