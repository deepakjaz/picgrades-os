// Step 124: Prepare photos — role and manifest checks, web-copy storage, map, and resumable server work.
global.__autoOpen = false;
const assert = require('node:assert/strict');
const { call, mail, DRIVE } = require('./gas_mock');

function login(email) {
  call('requestCode', { email });
  const code = /code: (\d{6})/.exec(mail[mail.length - 1].subject)[1];
  return call('verifyCode', { email, code }).token;
}

const W = 'PREPAREPHOTOSWEDDING00000001';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
DRIVE.folders[W + 'event'] = { name: 'Ceremony', parent: W };
const IDS = ['PREP124PHOTO0000000001', 'PREP124PHOTO0000000002', 'PREP124PHOTO0000000003', 'PREP124PHOTO0000000004'];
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
const coupleStatus = call('prepStatus', { g, coupleKey: ck });
assert.equal(coupleStatus.total, 4, 'couple can read prep status: ' + JSON.stringify(coupleStatus));
assert.equal(call('prepGet', { g, coupleKey: ck, photoId: 'NOTINTHISWEDDING00000001' }).ok, false, 'prepGet refuses ids outside this manifest');
assert.equal(call('prepPut', { g, coupleKey: ck, photoId: 'NOTINTHISWEDDING00000001', data: Buffer.from([255,216,255,217]).toString('base64') }).ok, false, 'prepPut refuses ids outside this manifest');

const originalBefore = DRIVE.files[IDS[0]].bytes.slice();
const jpg = Buffer.from([255, 216, 255, 217]).toString('base64');
global.__queueAfterLockRelease(function () {
  global.__prepSaveWebCopyBytes(
    global.__findGallery(g),
    IDS[1],
    'photo-2.jpg',
    [255, 216, 255, 217]
  );
});
const put = call('prepPut', { g, coupleKey: ck, photoId: IDS[0], fileName: 'photo-1.jpg', data: jpg });
assert.equal(put.ok, true, 'valid manifest photo saves');
const webId1 = put.webId;
const webMapAfterQueuedSaves = JSON.parse(Object.values(DRIVE.files).find(f => f.name === 'picgrades-web-map.json').content);
assert.ok(webMapAfterQueuedSaves[IDS[0]] === webId1 && webMapAfterQueuedSaves[IDS[1]], 'two saves queued on the same script lock both survive in the map');
assert.equal(global.__lockState(), false, 'map lock is always released');
const webFolder = Object.keys(DRIVE.folders).find(id => DRIVE.folders[id].name === 'PicGrades web (2048)' && DRIVE.folders[id].parent === W);
assert.ok(webFolder, 'web copies are saved in the wedding sub-folder');
const webFile = DRIVE.files[put.webId];
assert.equal(webFile.parent, webFolder, 'web copy belongs to the sub-folder');
assert.deepEqual(DRIVE.files[IDS[0]].bytes, originalBefore, 'original bytes remain unchanged');
assert.equal(DRIVE.files[IDS[0]].sharing, undefined, 'original sharing is not changed');
const mapFile = Object.values(DRIVE.files).find(f => f.parent === webFolder && f.name === 'picgrades-web-map.json');
assert.ok(mapFile, 'web map file is created in the sub-folder');
assert.equal(JSON.parse(mapFile.content)[IDS[0]], put.webId, 'web map links original id to web id');
assert.equal(JSON.parse(mapFile.content)[IDS[1]], webMapAfterQueuedSaves[IDS[1]], 'queued second save is present in the persisted map');
const outsideId = 'PREP124OUTSIDECOPY00000001';
DRIVE.files[outsideId] = { name: 'not-a-web-copy.jpg', parent: W + 'event', mime: 'image/jpeg', bytes: [255, 216, 255, 217] };
mapFile.content = JSON.stringify(Object.assign({}, JSON.parse(mapFile.content), { [IDS[0]]: outsideId }));
global.__prepSaveWebCopyBytes(global.__findGallery(g), IDS[0], 'photo-1-replaced.jpg', [255, 216, 255, 217]);
assert.equal(DRIVE.files[outsideId].trashed, undefined, 'an old mapped file outside the web-copy folder is never trashed');
const hugeSkipped = Array.from({ length: 500 }, (_, i) => 'skipped-photo-' + i + '-with-a-long-name.jpg');
global.__prepSaveServerStates({ [g]: { running: true, skipped: hugeSkipped, skippedCount: hugeSkipped.length } });
const compactState = global.__prepLoadServerStates()[g];
assert.equal(compactState.skipped.length, 20, 'server state retains only the first 20 skipped names');
assert.equal(compactState.skippedCount, 500, 'server state retains the total skipped count');
assert.ok(global.__prepStateRaw().length < 9000, 'script property remains under the 9 KB per-value limit');
global.__prepSaveServerStates({});
assert.equal(call('prepStatus', { g, coupleKey: ck }).done, 2, 'status counts both saved web copies');

const completionMailStart = mail.length;
call('requestCode', { email: 'adcmediaa@gmail.com' });
const lockedRouteCode = /code: (\d{6})/.exec(mail[mail.length - 1].subject)[1];
let lockedRouteResult = null;
const start = call('prepServerStart', { g, coupleKey: ck });
assert.equal(start.ok, true, 'server mode starts');
assert.equal(ScriptApp.getProjectTriggers().length, 1, 'one five-minute worker trigger is installed');
global.__setLockHeld(true);
global.__prepServerRun();
assert.equal(global.__prepLoadServerStates()[g].running, true, 'overlapping worker exits when the script lock is already held');
global.__setLockHeld(false);
global.__fetchContentType = 'text/html';
global.__fetchBytes = () => Buffer.from('<html>not a photo</html>');
global.__urlHook = url => {
  if (String(url).indexOf('lh3.googleusercontent.com/d/') > -1) {
    assert.equal(global.__lockState(), false, 'server worker does not hold the global script lock during photo processing');
    assert.ok(global.__CACHE['prep:running'], 'cache running flag is set while worker processes photos');
    lockedRouteResult = call('verifyCode', { email: 'adcmediaa@gmail.com', code: lockedRouteCode });
    assert.ok(lockedRouteResult.token, 'locked route (verifyCode) succeeds while server worker is running');
    global.__clock += 5 * 60 * 1000;
    global.__urlHook = null;
  }
  return null;
};
global.__prepServerRun();
const failedStatus = call('prepStatus', { g, coupleKey: ck });
assert.equal(failedStatus.skippedCount, 1, 'HTML returned with HTTP 200 is retried then recorded as skipped');
assert.deepEqual(failedStatus.skipped, ['photo-3.jpg'], 'status shows the failed photo name');
assert.equal(failedStatus.server.running, true, 'a failed photo keeps the background job active for a later retry');
assert.equal(ScriptApp.getProjectTriggers().length, 1, 'trigger remains while a failed photo is pending');
global.__fetchContentType = 'image/jpeg';
let signatureAttempts = 0;
global.__fetchBytes = () => (++signatureAttempts === 1 ? Buffer.from('<html>bad JPEG signature</html>') : [255, 216, 255, 217]);
global.__prepServerRun();
assert.equal(signatureAttempts, 2, 'server retries once when the response is labelled image/jpeg but is not a JPEG');
assert.equal(global.__prepLoadServerStates()[g], undefined, 'completed galleries are removed from the shared worker state');
const completedStatus = call('prepStatus', { g, coupleKey: ck });
assert.equal(completedStatus.done, 3, 'server resumes and completes the remaining valid photos');
assert.equal(completedStatus.skippedCount, 1, 'finished gallery retains its skipped-photo count in the web map');
assert.deepEqual(completedStatus.skipped, ['photo-3.jpg'], 'finished gallery retains its first skipped names outside Script Properties');
assert.equal(ScriptApp.getProjectTriggers().length, 0, 'worker trigger is removed when no galleries remain');
assert.equal(global.__CACHE['prep:running'], undefined, 'worker running flag is cleared after completion');
assert.equal(mail.slice(completionMailStart).filter(m => /^Web photos ready/.test(m.subject)).length, 1, 'one completion email is sent through the shared email helper');   // login-code emails sent in between are not counted
console.log('Step 124 backend checks complete.');
