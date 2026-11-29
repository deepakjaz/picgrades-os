// Step 117: photo-time groups can be joined — same name joins them, "All in one" makes one event,
// renaming apart splits them again, and guests never see the editor data.
const { call, mail, DRIVE } = require('./gas_mock');
let fails = 0;
const assert = (c, m) => { if (!c) { fails++; console.error('FAIL', m); } else console.log('ok  ', m); };
function login(email) {
  call('requestCode', { email });
  const code = /code: (\d{6})/.exec(mail[mail.length - 1].subject)[1];
  return call('verifyCode', { email, code }).token;
}
const at = (id, time, parent) => { DRIVE.files[id] = { name: id + '.jpg', parent, mime: 'image/jpeg', time }; };
const W = 'STEP117WEDDING00000001';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
for (let i = 0; i < 6; i++) {
  at('m' + i, '2026:11:20 09:' + String(i * 10).padStart(2, '0') + ':00', W);
  at('e' + i, '2026:11:20 17:' + String(i * 10).padStart(2, '0') + ':00', W);
  at('n' + i, '2026:11:21 10:' + String(i * 10).padStart(2, '0') + ':00', W);
}
const admin = login('adcmediaa@gmail.com');
const order = call('queue', { token: admin }).recentDone[0];
const made = call('setGallery', { token: admin, orderId: order.orderId, folderUrl: W, title: 'Anika & Rohan' });
const coupleKey = call('facesStatus', { token: admin, g: made.galleryId }).gallery.coupleKey;
let m = call('getGallery', { g: made.galleryId, coupleKey }).gallery;
const tg = m.timeGroups.map(g => g.key);
assert(tg.length === 3, 'three photo-time groups to start');
const timeEvents = ev => ev.filter(e => e.timeGroupKey || e.timeGroupKeys);
assert(timeEvents(m.events).length === 3, 'three separate events before joining');

// Same name joins (case does not matter); the joined event keeps every photo.
let s = call('nameTimeGroups', { g: made.galleryId, coupleKey, names: JSON.stringify({ [tg[0]]: 'Wedding', [tg[1]]: 'wedding', [tg[2]]: 'Reception' }) });
let te = timeEvents(s.events);
assert(te.length === 2, 'two groups with the same name become one event');
const wed = te.find(e => e.name === 'Wedding');
assert(wed && wed.photos.length === 12 && wed.timeGroupKeys.length === 2, 'joined event holds both groups\' photos');
assert(s.timeGroups.length === 3, 'the editor still lists all three groups, so they can be split again');
m = call('getGallery', { g: made.galleryId, coupleKey }).gallery;
assert(timeEvents(m.events).length === 2, 'joining survives a reload');

// Renaming apart splits them again.
s = call('nameTimeGroups', { g: made.galleryId, coupleKey, names: JSON.stringify({ [tg[1]]: 'Sangeet' }) });
assert(timeEvents(s.events).length === 3, 'renaming a group apart splits it out again');

// All in one.
s = call('nameTimeGroups', { g: made.galleryId, coupleKey, names: JSON.stringify({ _all: 'Our wedding' }) });
te = timeEvents(s.events);
assert(te.length === 1 && te[0].name === 'Our wedding' && te[0].photos.length === 18, '"All in one" makes a single event with every photo');
assert(s.timeAll === 'Our wedding', 'save returns the All-in-one name');
m = call('getGallery', { g: made.galleryId, coupleKey }).gallery;
assert(m.timeAll === 'Our wedding' && timeEvents(m.events).length === 1, 'All in one survives a reload');
const guest = call('getGallery', { g: made.galleryId }).gallery;
assert(!guest.timeAll && guest.timeGroups.length === 0, 'guests get no editor data');
assert(timeEvents(guest.events).length === 1, 'guests see the single joined event');
s = call('nameTimeGroups', { g: made.galleryId, coupleKey, names: JSON.stringify({ _all: '<b>x</b>' + 'A'.repeat(60) }) });
assert(s.timeAll === ('x' + 'A'.repeat(60)).slice(0, 40), 'All-in-one name is cleaned and capped at 40');

// Turning All in one off restores the saved names.
s = call('nameTimeGroups', { g: made.galleryId, coupleKey, names: JSON.stringify({ _all: '' }) });
assert(s.timeAll === '' && timeEvents(s.events).length === 3, 'turning All in one off brings back the named groups');
const denied = call('nameTimeGroups', { g: made.galleryId, names: JSON.stringify({ _all: 'Guest' }) });
assert(denied.ok === false, 'a guest cannot switch on All in one');
call('setGallery', { token: admin, orderId: order.orderId, folderUrl: W, title: 'Anika & Rohan' });
s = call('nameTimeGroups', { g: made.galleryId, coupleKey, names: JSON.stringify({ [tg[2]]: 'Wedding', [tg[0]]: 'Wedding' }) });
assert(timeEvents(s.events).length === 2, 'joining still works after a rescan');
process.exit(fails ? 1 : 0);
