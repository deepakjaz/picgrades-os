// Step 144: big photos (over 2048 px or 2 MB) are found when the folder is read; Prepare on server then starts by itself,
// and the couple sees how far it is (Publish warns). Small photos: nothing starts. Fictional wedding.
global.__autoOpen = false;
const assert = require('node:assert/strict');
const { call, mail, DRIVE } = require('./gas_mock');
function login(email) { call('requestCode', { email }); const code = /code: (\d{6})/.exec(mail[mail.length - 1].subject)[1]; return call('verifyCode', { email, code }).token; }
const admin = login('adcmediaa@gmail.com');
function wedding(tag, files) {
  const W = 'BIGPHOTOS' + tag + '0000000144';
  DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' }; DRIVE.folders[W + 'ev'] = { name: 'Wedding', parent: W };
  files.forEach((f, i) => { DRIVE.files['BIG' + tag + 'PHOTO00000' + i] = Object.assign({ name: 'p' + i + '.jpg', parent: W + 'ev', mime: 'image/jpeg', bytes: [255, 216, 255, 217] }, f); });
  const orders = call('queue', { token: admin }).recentDone;
  const g = call('setGallery', { token: admin, orderId: orders[tag === 'S' ? 1 : 0].orderId, folderUrl: W, title: 'Anika & Rohan', eventDate: '2026-12-14' }).galleryId;
  return { g, ck: call('facesStatus', { token: admin, g }).gallery.coupleKey };
}
// big: one photo 4000 px wide, one 3 MB, one small
const B = wedding('B', [{ width: 4000, height: 2667 }, { width: 1600, size: 3 * 1024 * 1024 }, { width: 1600, size: 400000 }]);
const gb = call('getGallery', { g: B.g, coupleKey: B.ck }).gallery;
assert.ok(gb.prep && gb.prep.big === 2, 'two big photos are found (over 2048 px / over 2 MB): ' + JSON.stringify(gb.prep));
assert.ok(gb.prep.running === true && gb.prep.done === 0 && gb.prep.total === 3, 'Prepare on server started by itself');
assert.ok(!call('getGallery', { g: B.g }).gallery.prep, 'guests never get the prepare numbers');
// small photos: nothing starts
const S = wedding('S', [{ width: 2048, size: 900000 }, { width: 1200, size: 300000 }]);
const gs = call('getGallery', { g: S.g, coupleKey: S.ck }).gallery;
assert.ok(gs.prep.big === 0 && gs.prep.running === false, 'small photos (2048 px or less, under 2 MB): nothing starts ' + JSON.stringify(gs.prep));
console.log('all step 144 checks passed');
