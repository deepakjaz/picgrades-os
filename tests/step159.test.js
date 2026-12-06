// Step 159: the new-wedding setup walkthrough (backend). City / country at sign-up and in the profile; each wedding keeps its
// setup ticks; the owner lists a Draft wedding's photos and chooses the 15 before publishing; strangers get nothing.
global.__autoOpen = false;
const { call, mail, DRIVE, DB } = require('./gas_mock');
let fails = 0; const assert = (c, m) => { if (!c) { fails++; console.error('FAIL', m); } else console.log('ok  ', m); };
const codeOf = email => { const m = mail.slice().reverse().find(x => x.to === email && /code: (\d{6})/.test(x.subject)); return m && /code: (\d{6})/.exec(m.subject)[1]; };
const W = 'SETUPWALKTHROUGH159W'; DRIVE.folders[W] = { name: 'Anika_Rohan_Wedding', access: 'ANYONE_WITH_LINK' };
['Haldi', 'Sangeet'].forEach((ev, k) => { DRIVE.folders[W + k] = { name: ev, parent: W }; for (let i = 0; i < 10; i++) DRIVE.files['ST' + k + i] = { name: ev + i + '.jpg', parent: W + k, mime: 'image/jpeg' }; });
const sign = (email, extra) => { call('signUp', Object.assign({ email, name: 'Anika Rao', kind: 'photographer', studio: 'Studio ' + email.slice(0, 4), ms: 9000 }, extra)); return call('verifyCode', { email, code: codeOf(email) }).token; };

// 1. city / country at sign-up, in me, and changed later
const tok = sign('anika@example.com', { city: ' Surat ', country: 'India<b>' });
let me = call('me', { token: tok });
assert(me.user.city === 'Surat' && me.user.country === 'India', 'sign-up keeps the city and country (cleaned): ' + JSON.stringify([me.user.city, me.user.country]));
call('setProfile', { token: tok, city: 'Mumbai', country: 'India' });
me = call('me', { token: tok });
assert(me.user.city === 'Mumbai', 'setProfile changes the city');
const old = sign('noloc@example.com');
assert(call('me', { token: old }).user.city === '', 'sign-up without a city still works');

// 2. a new wedding is a Draft with empty setup ticks
const w = call('createWedding', { token: tok, title: 'Anika & Rohan', eventDate: '2027-01-20', folderUrl: 'https://drive.google.com/drive/folders/' + W });
assert(w.galleryId && w.status === 'Draft' && JSON.stringify(w.setup) === '{}' && w.picks === 0 && w.layout === '', 'the wedding card has setup {}, picks 0, no template yet');

// 3. the owner lists the Draft's photos
const ph = call('weddingPhotos', { token: tok, g: w.galleryId });
assert(ph.ok && ph.photos.length === 20 && ph.photos[0].id && ph.photos[0].event, 'the owner lists the Draft wedding photos (' + (ph.photos || []).length + ')');
const stranger = sign('other@example.com');
assert(call('weddingPhotos', { token: stranger, g: w.galleryId }).ok === false, 'another account cannot list them');

// 4. the 15 photos are saved while still a Draft (owner only)
const ids = ph.photos.slice(0, 15).map(x => x.id);
const sp = call('storyPicks', { token: tok, g: w.galleryId, picks: { wh: ids } });
assert(sp.ok !== false, 'the owner saves 15 picks on a Draft: ' + (sp.error || 'ok'));
const sp2 = call('storyPicks', { token: stranger, g: w.galleryId, picks: { wh: ids } });
assert(sp2.ok === false, 'another account cannot save picks on that Draft');
assert(call('storyPicks', { g: w.galleryId, picks: { wh: ids } }).ok === false, 'no one without a login can save picks on a Draft');

// 5. setup ticks merge, bad keys are dropped, card shows them
let s = call('weddingSetup', { token: tok, g: w.galleryId, setup: { picks: true, template: 'v8r', hack: '<x>' } });
s = call('weddingSetup', { token: tok, g: w.galleryId, setup: { editing: 'later', tour: true, skipped: ['tour', 'nope'] } });
assert(s.ok && s.setup.picks === true && s.setup.template === 'v8r' && s.setup.editing === 'later' && s.setup.tour === true && !('hack' in s.setup) && JSON.stringify(s.setup.skipped) === '["tour"]', 'setup ticks merge and unknown keys are dropped: ' + JSON.stringify(s.setup));
assert(call('weddingSetup', { token: stranger, g: w.galleryId, setup: { tour: true } }).ok === false, 'another account cannot change the setup ticks');
const card = call('myWeddings', { token: tok }).weddings.find(x => x.galleryId === w.galleryId);
assert(card.picks === 15 && card.setup.template === 'v8r' && card.guestLink && card.coupleLink, 'the dashboard card shows 15 picks, the setup ticks, and still all its links');

console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);
