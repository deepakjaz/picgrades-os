// Step 146: the bride's and the groom's varmala portraits (Story & highlights) find the couple's photos by face —
// no tagging needed. A guest before Find me never gets photos it may not see. Fictional wedding, made-up face numbers.
global.__autoOpen = false;
const assert = require('node:assert/strict');
const { call, mail, DRIVE } = require('./gas_mock');
function login(email) { call('requestCode', { email }); const code = /code: (\d{6})/.exec(mail[mail.length - 1].subject)[1]; return call('verifyCode', { email, code }).token; }
const W = 'COUPLEFACESWEDDING000146';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' }; DRIVE.folders[W + 'ev'] = { name: 'Wedding', parent: W };
for (let i = 0; i < 8; i++) DRIVE.files['CF' + i + 'PHOTO146'] = { name: 'p' + i + '.jpg', parent: W + 'ev', mime: 'image/jpeg' };
const admin = login('adcmediaa@gmail.com');
const g = call('setGallery', { token: admin, orderId: call('queue', { token: admin }).recentDone[0].orderId, folderUrl: W, title: 'Anika & Rohan', eventDate: '2026-12-14' }).galleryId;
const ck = call('facesStatus', { token: admin, g }).gallery.coupleKey;
// three made-up people: A (bride), B (groom), C (a guest); a little noise per photo
const vec = (seed, noise) => { const b = new Int8Array(128); for (let i = 0; i < 128; i++) b[i] = Math.max(-127, Math.min(127, Math.round(Math.sin(seed * 13 + i * 0.7) * 40 + (noise || 0) * Math.cos(i)))); return Buffer.from(b.buffer).toString('base64'); };
const face = (seed, size, n) => [[100, 100, size, size], vec(seed, n)];
const photos = {
  CF0PHOTO146: { w: 1600, h: 1067, f: [face(1, 300, 0), face(3, 80, 1)] },   // bride's portrait (big face A)
  CF1PHOTO146: { w: 1600, h: 1067, f: [face(2, 320, 0)] },                   // groom's portrait
  CF2PHOTO146: { w: 1600, h: 1067, f: [face(1, 150, 2), face(2, 140, 2)] },  // both
  CF3PHOTO146: { w: 1600, h: 1067, f: [face(1, 120, 3)] },                   // bride
  CF4PHOTO146: { w: 1600, h: 1067, f: [face(3, 200, 0)] },                   // a guest only
  CF5PHOTO146: { w: 1600, h: 1067, f: [] }
};
assert.ok(call('saveFaces', { token: admin, g, pass: 1, done: true, photos }).status, 'faces saved');
const r = call('storyPicks', { g, coupleKey: ck, picks: { bride: 'CF0PHOTO146', groom: 'CF1PHOTO146' } });
const cp = r.couplePhotos;
assert.ok(cp, 'choosing the varmala portraits finds the couple at once');
assert.deepEqual(cp.bride.slice().sort(), ['CF0PHOTO146', 'CF2PHOTO146', 'CF3PHOTO146'], 'bride found in her photos: ' + JSON.stringify(cp.bride));
assert.deepEqual(cp.groom.slice().sort(), ['CF1PHOTO146', 'CF2PHOTO146'], 'groom found: ' + JSON.stringify(cp.groom));
assert.deepEqual(cp.both, ['CF2PHOTO146'], 'the photo with both');
assert.ok(cp.bride.indexOf('CF4PHOTO146') < 0 && cp.groom.indexOf('CF4PHOTO146') < 0, 'a guest\'s photo is not taken for the couple');
assert.deepEqual(call('getGallery', { g, coupleKey: ck }).gallery.couplePhotos.both, ['CF2PHOTO146'], 'kept for the wedding');
// a guest before Find me (photos only after Find me): only photos it may see
call('setGuestPhotos', { g, coupleKey: ck, mode: 'findme' });
const guestCp = call('getGallery', { g }).gallery.couplePhotos || {};
const guestSees = (call('getGallery', { g }).gallery.pool || []).map(x => x.id).concat(['CF0PHOTO146', 'CF1PHOTO146']);   // the two portraits are open
assert.ok([].concat(guestCp.bride || [], guestCp.groom || [], guestCp.both || []).every(id => guestSees.indexOf(id) > -1), 'a guest before Find me gets only photos it may see: ' + JSON.stringify(guestCp));
console.log('all step 146 checks passed');
