// Step 180: older gallery manifests use the couple title and event date saved in the Sheet.
const { call, mail, DRIVE, DB } = require('./gas_mock');
let fails = 0;
const assert = (c, m) => { if (!c) { fails++; console.error('FAIL', m); } else console.log('ok  ', m); };
function login(email) {
  call('requestCode', { email });
  const code = /code: (\d{6})/.exec(mail[mail.length - 1].subject)[1];
  return call('verifyCode', { email, code }).token;
}

const W = 'STEP180OLDMANIFEST0001';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
DRIVE.folders[W + 'e'] = { name: 'Wedding', parent: W };
for (let i = 0; i < 6; i++) {
  DRIVE.files['S180P' + i] = { name: 'photo' + i + '.jpg', parent: W + 'e', mime: 'image/jpeg' };
}

const admin = login('adcmediaa@gmail.com');
const order = call('queue', { token: admin }).recentDone[0].orderId;
const made = call('setGallery', {
  token: admin, orderId: order, folderUrl: W,
  title: 'Riya & Arjun', eventDate: '2026-12-18'
});
assert(!!made.galleryId, 'test gallery is created');
const headers = DB.Galleries[0];
const row = DB.Galleries.slice(1).map(r => Object.fromEntries(headers.map((h, i) => [h, r[i]])))
  .find(g => g.galleryId === made.galleryId);
const manifest = JSON.parse(DRIVE.files[row.manifestFileId].content);
delete manifest.title;
delete manifest.eventDate;
assert(!Object.prototype.hasOwnProperty.call(manifest, 'title') && !Object.prototype.hasOwnProperty.call(manifest, 'eventDate'),
  'fixture manifest has no couple title or event date');
DRIVE.files[row.manifestFileId].content = JSON.stringify(manifest);

const result = call('getGallery', { g: made.galleryId });
assert(result.gallery && result.gallery.title === 'Riya & Arjun',
  'getGallery returns the Sheet couple title when the Drive manifest has no title');
assert(result.gallery.eventDate === '2026-12-18',
  'getGallery returns the Sheet event date when the Drive manifest has no event date');

if (fails) { console.error(fails + ' failed'); process.exit(1); }
console.log('all ok');
