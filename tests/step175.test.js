// Step 175: home page visitor journey — one row per visit in "Home Journey", updated by Visit ID, values cleaned.
global.__autoOpen = false;
const { call, DB } = require('./gas_mock');
let fails = 0;
const assert = (c, m) => { if (!c) { fails++; console.error('FAIL', m); } else console.log('ok  ', m); };
const base = { visitId: 'vst_test_1', visitorId: 'v_1', returning: false, utm_source: 'instagram', utm_campaign: 'dec', slidesSeen: 3, slides: 'a,b,c', seconds: 12, demoClicks: 0 };
let r = call('homeJourney', { data: base });
assert(r.ok, 'public action works without login');
const rows = () => DB['Home Journey'] || [];
assert(rows().length === 2 && rows()[0][0] === 'Time' && rows()[1][1] === 'vst_test_1', 'creates the tab with headers and one row');
r = call('homeJourney', { data: Object.assign({}, base, { city: 'Surat', cityMethod: 'button', slidesSeen: 7, demoClicks: 1 }) });
assert(rows().length === 2 && rows()[1][14] === 'Surat' && rows()[1][17] === 7 && rows()[1][21] === 1, 'same visit updates the same row');
call('homeJourney', { data: Object.assign({}, base, { visitId: 'vst_test_2', utm_campaign: '=HYPERLINK("x")', seconds: -5 }) });
assert(rows().length === 3 && rows()[2][6].charAt(0) === "'" && rows()[2][20] === 0, 'formulas are neutralised and numbers kept in range');
assert(call('homeJourney', { data: { visitId: '' } }).ok === false, 'a visit without an id is refused');
call('homeJourney', { data: Object.assign({}, base, { visitId: 'vst_test_3', whatsapp: 2, instagram: 1 }) });
assert(rows()[0][28] === 'WhatsApp' && rows()[3][28] === 2 && rows()[3][29] === 1, 'WhatsApp and Instagram taps are saved');
if (fails) { console.error(fails + ' failed'); process.exit(1); } console.log('all ok');
