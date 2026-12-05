// Step 156: refresh and delete a gallery — from admin and the Control Panel, also for weddings made directly (no order).
// Delete removes only PicGrades' copy (photo list, face data); the wedding's Drive folder and photos are never touched.
const { call, mail, DRIVE, DB } = require('./gas_mock');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error('FAIL', m); } else console.log('ok  ', m); };
function login(email) { call('requestCode', { email }); const code = /code: (\d{6})/.exec(mail[mail.length - 1].subject)[1]; return call('verifyCode', { email, code }).token; }
const folder = (id, n) => { DRIVE.folders[id] = { name: id, access: 'ANYONE_WITH_LINK' }; DRIVE.folders[id + 'w'] = { name: 'Wedding', parent: id }; for (let i = 0; i < n; i++) DRIVE.files[id + 'p' + i] = { name: 'p' + i + '.jpg', parent: id + 'w', mime: 'image/jpeg' }; return 'https://drive.google.com/drive/folders/' + id; };
const A = folder('STEP156FOLDERA000001', 6), B = folder('STEP156FOLDERB000001', 4);
const admin = login('adcmediaa@gmail.com');
const row = gid => { const H = DB.Galleries[0]; const r = DB.Galleries.slice(1).find(x => x[H.indexOf('galleryId')] === gid); return r && Object.fromEntries(H.map((h, i) => [h, r[i]])); };

// a wedding made directly for a client (no order)
const w = call('adminMakeWedding', { token: admin, email: 'riya156@example.com', name: 'Riya Shah', title: 'Riya & Karan', eventDate: '2026-12-20', folderUrl: A });
ok(w.ok && w.photoCount === 6, 'admin makes a wedding directly');
let q = call('queue', { token: admin });
const item = (q.weddings || []).find(x => x.galleryId === w.galleryId);
ok(item && /STEP156FOLDERA/.test(item.folderUrl), 'admin sees it with its Drive folder link');

// the photo list is lost (e.g. the Drive account was suspended): the gallery breaks, Refresh mends it
const man = row(w.galleryId).manifestFileId;
delete DRIVE.files[man]; call('publishGallery', { token: admin, g: w.galleryId, publish: true });
const broken = call('getGallery', { g: w.galleryId });
ok(broken.ok === false, 'with the photo list gone the gallery cannot open');
let r = call('refreshGallery', { token: admin, g: w.galleryId });
ok(r.ok && r.photoCount === 6 && row(w.galleryId).manifestFileId !== man, 'Refresh photos writes a new photo list ' + JSON.stringify({ ok: r.ok, e: r.error }));
ok(call('getGallery', { g: w.galleryId }).ok, 'and the gallery opens again');
r = call('refreshGallery', { token: admin, g: w.galleryId, folderUrl: B });
ok(r.ok && r.photoCount === 4 && /STEP156FOLDERB/.test(row(w.galleryId).folderUrl), 'Refresh with a new folder link reads the new folder');

// the client who owns it may refresh too; another client may not
const riya = login('riya156@example.com');
ok(call('refreshGallery', { token: riya, g: w.galleryId }).ok, 'the wedding\'s own client can refresh it');
call('signUp', { email: 'other156@example.com', name: 'Other One', kind: 'couple' });
const other = login('other156@example.com');
ok(call('refreshGallery', { token: other, g: w.galleryId }).ok === false, 'another client cannot refresh it');
ok(call('deleteGallery', { token: other, g: w.galleryId, confirm: 'Riya & Karan' }).ok === false, 'another client cannot delete it');
ok(call('deleteGallery', { g: w.galleryId, confirm: 'Riya & Karan' }).ok === false, 'nobody signed out can delete it');

// the folder link comes to the Control Panel only for the studio / PicGrades
ok(/STEP156FOLDERB/.test(call('getGallery', { g: w.galleryId, token: admin }).gallery.folderUrl || ''), 'the Control Panel gets the folder link (staff)');
ok(!call('getGallery', { g: w.galleryId }).gallery.folderUrl, 'guests never get the folder link');

// delete: the name must be typed
ok(/Type the wedding name/.test(call('deleteGallery', { token: admin, g: w.galleryId, confirm: 'riya' }).error), 'a wrong name does not delete');
const files = Object.keys(DRIVE.files).filter(k => k.indexOf('STEP156FOLDERB') === 0).length;
r = call('deleteGallery', { token: admin, g: w.galleryId, confirm: '  riya & KARAN ' });
ok(r.ok, 'the typed name (any case) deletes it');
ok(call('getGallery', { g: w.galleryId }).ok === false, 'the deleted gallery no longer opens');
ok(!(call('queue', { token: admin }).weddings || []).some(x => x.galleryId === w.galleryId), 'it leaves the admin list');
ok(!(call('myWeddings', { token: riya }).weddings || []).some(x => x.galleryId === w.galleryId), 'and the client\'s own list');
ok(Object.keys(DRIVE.files).filter(k => k.indexOf('STEP156FOLDERB') === 0).length === files && DRIVE.folders.STEP156FOLDERB000001, 'the Drive folder and its photos are untouched');
ok(call('refreshGallery', { token: admin, g: w.galleryId }).ok === false, 'a deleted gallery cannot be refreshed');

// a gallery made from an order: delete frees the order to make a new gallery
q = call('queue', { token: admin });
const o = q.recentDone[0];
const g1 = call('setGallery', { token: admin, orderId: o.orderId, folderUrl: A, title: 'Order wedding' });
ok(g1.ok, 'a gallery from an order');
q = call('queue', { token: admin });
const ord = q.recentDone.find(x => x.orderId === o.orderId);
ok(ord.galleryId === g1.galleryId && ord.galleryTitle === 'Order wedding', 'the order shows its gallery and its name');
ok(call('deleteGallery', { token: admin, g: g1.galleryId, confirm: 'Order wedding' }).ok, 'delete it');
ok(!call('queue', { token: admin }).recentDone.find(x => x.orderId === o.orderId).galleryId, 'the order has no gallery now');
const g2 = call('setGallery', { token: admin, orderId: o.orderId, folderUrl: A, title: 'Order wedding' });
ok(g2.ok && g2.galleryId !== g1.galleryId, 'and a new gallery can be made for that order');
if (fails) { console.error(fails + ' FAILED'); process.exit(1); }
