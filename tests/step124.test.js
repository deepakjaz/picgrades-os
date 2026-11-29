// Step 124: Prepare photos — role and manifest checks, web-copy storage, map, and resumable server work.
global.__autoOpen = false;
const assert = require('node:assert/strict');
const { call, mail, DRIVE } = require('./gas_mock');

function login(email) {
  call('requestCode', { email });
  const code = /code: (\\d{6})/.exec(mail[mail.length - 1].subject)[1];
  return call('verifyCode', { email, code }).token;
}

const W = 'PREPAREPHOTOSWEDDING00000001';
DRIVE.folders[W] = { name: W, access: 'PRIVATE' };
DRIVE.folders[W + 'event'] = { name: 'Ceremony', parent: W };
const IDS = ['PREP124PHOTO0000000001', 'PREP124PHOTO0000000002', 'PREP124PHOTO0000000003'];
IDS.forEach((id, i) => {
  DRIVE.files[id] = { name: 'photo-' + (i + 1) + '.jpg', parent: W + 'event', mime: 'image/jpeg', bytes: [255, 216, 255, 217] };
});
const admin = login('adcmediaa@gmail.com');
const made = call('setGallery', {
  token: admin,
  orderId: call('queue', { token: admin }).recentDone[0].orderId,
  folderUrl: W,
  title: 'Anika & Rohan',
  eventDate: '2026-12-14'
});
const g = made.galleryId;
const ck = call('facesStatus', { token: admin, g }).gallery.coupleKey;
const guest = call('prepStatus', { g });
assert.equal(guest.ok, false, 'guests are refused');
assert.equal(call('prepStatus', { g, coupleKey: ck }).total, 3, 'couple can read prep status');
assert.equal(call('prepGet', { g, coupleKey: ck, photoId: 'NOTINTHISWEDDING00000001' }).ok, false, 'prepGet refuses ids outside this manifest');
assert.equal(call('prepPut', { g, coupleKey: ck, photoId: 'NOTINTHISWEDDING00000001', data: Buffer.from([255,216,255,217]).toString('base64') }).ok, false, 'prepPut refuses ids outside this manifest');

const originalBefore = DRIVE.files[IDS[0]].bytes.slice();
const jpg = Buffer.from([255, 216, 255, 217]).toString('base64');
const put = call('prepPut', { g, coupleKey: ck, photoId: IDS[0], fileName: 'photo-1.jpg', data: jpg });
assert.equal(put.ok, true, 'valid manifest photo saves');
const webFolder = Object.keys(DRIVE.folders).find(id => DRIVE.folders[id].name === 'PicGrades web (2048)' && DRIVE.folders[id].parent === W);
assert.ok(webFolder, 'web copies are saved in the wedding sub-folder');
const webFile = DRIVE.files[put.webId];
assert.equal(webFile.parent, webFolder, 'web copy belongs to the sub-folder');
assert.deepEqual(DRIVE.files[IDS[0]].bytes, originalBefore, 'original bytes remain unchanged');
assert.equal(DRIVE.files[IDS[0]].sharing, undefined, 'original sharing is not changed');
const mapFile = Object.values(DRIVE.files).find(f => f.parent === webFolder && f.name === 'picgrades-web-map.json');
assert.ok(mapFile, 'web map file is created in the sub-folder');
assert.equal(JSON.parse(mapFile.content)[IDS[0]], put.webId, 'web map links original id to web id');
assert.equal(call('prepStatus', { g, coupleKey: ck }).done, 1, 'status counts the saved web copy');

const completionMailStart = mail.length;
const start = call('prepServerStart', { g, coupleKey: ck });
assert.equal(start.ok, true, 'server mode starts');
assert.equal(ScriptApp.getProjectTriggers().length, 1, 'one five-minute worker trigger is installed');
global.__urlHook = url => {
  if (String(url).indexOf('lh3.googleusercontent.com/d/') > -1) {
    global.__clock += 5 * 60 * 1000;
    global.__urlHook = null;
  }
  return null;
};
global.__prepServerRun();
assert.equal(global.__prepLoadServerStates()[g].running, true, 'worker leaves unfinished photos running after its time budget');
assert.equal(ScriptApp.getProjectTriggers().length, 1, 'trigger remains while work is pending');
global.__prepServerRun();
assert.equal(global.__prepLoadServerStates()[g].running, false, 'next trigger resumes and completes the remaining photos');
assert.equal(call('prepStatus', { g, coupleKey: ck }).done, 3, 'server resumes until all photos have web copies');
assert.equal(ScriptApp.getProjectTriggers().length, 0, 'worker trigger is removed when no galleries remain');
assert.equal(mail.length - completionMailStart, 1, 'one completion email is sent when all photos are ready');
console.log('Step 124 backend checks complete.');
