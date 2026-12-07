// Step 158 browser check of the template pass: Royal Fort sandstone + whole arch on a laptop + the scroll photos
// (painted first, then the real photo); colours follow the Look layers (incl. Bands & scrolls); an opening played by
// scrolling holds the first screen still; wide screens keep the sections framed; Wedding Wheel / Water / Deck show
// photos only first and an events section that opens events. Fictional wedding.
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail, DRIVE } = require('./gas_mock');
const root = path.join(__dirname, '..'), FX = path.join(__dirname, 'fixtures'), files = fs.readdirSync(FX).filter(f => f.endsWith('.jpg'));
const W = 'TEMPLATEPASSWEDDING0158';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
[['Haldi', 'TPA'], ['Wedding', 'TPB']].forEach(([n, k]) => { DRIVE.folders[k + '00000000000158'] = { name: n, parent: W }; for (let i = 0; i < 6; i++) DRIVE.files[k + i] = { name: n + i + '.jpg', parent: k + '00000000000158', mime: 'image/jpeg' }; });
function login(email) { call('requestCode', { email }); const code = /code: (\d{6})/.exec(mail[mail.length - 1].subject)[1]; return call('verifyCode', { email, code }).token; }
const admin = login('adcmediaa@gmail.com');
const G = call('setGallery', { token: admin, orderId: call('queue', { token: admin }).recentDone[0].orderId, folderUrl: W, title: 'Anika & Rohan', eventDate: '2026-12-14' }).galleryId;
const ck = call('facesStatus', { token: admin, g: G }).gallery.coupleKey;
call('publishGallery', { token: admin, g: G, publish: true }); call('guestPhotos', { g: G, coupleKey: ck, mode: 'open' });
const bytesOf = (id) => { const n = parseInt(String(id).replace(/\D/g, ''), 10) || 0; return fs.readFileSync(path.join(FX, files[n % files.length])); };
global.__fetchBytes = bytesOf;
const srv = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api') { let b = ''; req.on('data', d => b += d); req.on('end', () => { const p = JSON.parse(b); res.end(JSON.stringify(call(p.action, p))); }); return; }
  if (req.url === '/app/config.js') { res.end("window.PG_CONFIG={apiUrl:'/api'}"); return; }
  let u = req.url.split('?')[0]; if (/^\/(g|c|ph|pg)\/[a-z0-9]+(\/[A-Za-z0-9_-]+)?$/.test(u)) u = '/app/gallery.html';
  fs.readFile(path.join(root, u), (e, d) => { if (e) { res.statusCode = 404; res.end(); } else { res.setHeader('Content-Type', u.endsWith('.html') ? 'text/html' : u.endsWith('.css') ? 'text/css' : u.endsWith('.json') ? 'application/json' : u.endsWith('.webp') ? 'image/webp' : 'text/javascript'); res.end(d); } });
}).listen(8975, '127.0.0.1', async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const open = async (id, w, h, colors) => {
    if (colors) { const custom = { base: 'tpl-nt-' + id, story: { kind: 'nt-' + id, colors: { light: colors } }, blocks: [] }; call('coupleLook', { g: G, coupleKey: ck, layout: 'custom', custom: JSON.stringify(custom), version: JSON.stringify({ id: 'tpl-nt-' + id, custom }) }); }
    else call('coupleLook', { g: G, coupleKey: ck, layout: 'tpl-nt-' + id });
    const pg = await b.newPage({ viewport: { width: w, height: h } }); pg.on('pageerror', e => errors.push(id + ': ' + e.message));
    await pg.addInitScript(() => { window.__msgs = []; window.addEventListener('message', e => { try { window.__msgs.push(JSON.stringify(e.data)); } catch (x) {} }); });
    await pg.route('https://lh3.googleusercontent.com/**', r => r.fulfill({ contentType: 'image/jpeg', body: bytesOf(1) })); await pg.route('**fonts.g**', r => r.abort());
    await pg.goto('http://127.0.0.1:8975/g/' + G); await pg.waitForSelector('iframe.pg-nt-frame', { timeout: 15000 });
    const fr = await (await pg.$('iframe.pg-nt-frame')).contentFrame();
    await fr.waitForFunction(() => document.documentElement.classList.contains('emb-ready'), null, { timeout: 15000 }); await pg.waitForTimeout(900);
    return { pg, fr };
  };
  try {
    // Royal Fort: sandstone, a whole arch on a laptop, the scroll band follows Bands & scrolls
    let { pg, fr } = await open('v8r', 1600, 1000);
    const fort = await fr.evaluate(() => { const vh = document.querySelector('#vp [data-hero] #vh'), cs = getComputedStyle(vh), pc = getComputedStyle(document.querySelector('.v8-parch')), band = { src: pc.borderImageSource, op: pc.opacity, inside: !!document.querySelector('.v8-parch .v8-grid .v8-ph') };
      return { bg: getComputedStyle(document.getElementById('screen')).getPropertyValue('--bg').trim(), r: cs.borderTopLeftRadius, top: vh.getBoundingClientRect().top, band }; });
    ok(/F1E2C8/i.test(fort.bg) && !/0C1430/i.test(fort.bg), 'Royal Fort is sandstone, not blue (' + fort.bg + ')');
    const app = await pg.evaluate(() => { const c = getComputedStyle(document.documentElement); return { bg: c.getPropertyValue('--bg-cream').trim(), glass: c.getPropertyValue('--pg-glass').trim() }; });
    ok(/F1E2C8/i.test(app.bg) && !/16, 26, 58|12, 20, 48/.test(app.glass), 'the app around it (nav bar, panels) is sandstone too, not navy ' + JSON.stringify(app));
    ok(parseFloat(fort.r) >= 26 && fort.top > 30, 'on a laptop the photo sits in a whole arch frame (top is not cut) ' + JSON.stringify(fort));
    ok(/d6213f5ae1b8/.test(fort.band.src) && fort.band.op === '1' && fort.band.inside, 'the scroll is the real scroll picture (rollers, border), not faded, and the photos sit inside it ' + JSON.stringify(fort.band));
    await fr.evaluate(() => { const a = document.querySelector('.v8-scroll'); a.scrollIntoView(); a.firstElementChild.click(); });
    await pg.waitForTimeout(1300);
    const early = await fr.evaluate(() => { const r = document.querySelector('.v8-scroll .v8-real'); return getComputedStyle(r).maskSize || getComputedStyle(r).webkitMaskSize; });
    await pg.waitForTimeout(3600);
    const late = await fr.evaluate(() => { const r = document.querySelector('.v8-scroll .v8-real'); return { m: getComputedStyle(r).maskSize || getComputedStyle(r).webkitMaskSize, fr: document.querySelectorAll('.v8-scroll.is-unrolled .v8-fr').length, paint: getComputedStyle(document.querySelector('.v8-paint img')).filter }; });
    ok(/^0%/.test(early) && /^400%/.test(late.m) && late.fr >= 2 && /url/.test(late.paint), 'opening a scroll: photos in small frames show painted first, then the splash opens the real photo ' + JSON.stringify({ early, late }));
    await pg.close();
    // colours follow the Look layers, also the fixed ones; a dark band follows Bands & scrolls
    ({ pg, fr } = await open('v8r', 1600, 1000, { card: '#336699' }));
    const frame = await fr.evaluate(() => getComputedStyle(document.querySelector('#vp [data-hero]')).backgroundColor);
    ok(/srgb 0\.1[6-9] 0\.3[4-8] 0\.5[2-6]|4[4-8],\s*9[0-4],\s*13[6-9]/.test(frame), 'Royal Fort: Cards & frames also changes the colour around the arch photo (' + frame + ')');
    await pg.close();
    ({ pg, fr } = await open('g1', 1600, 1000, { bg: '#2f6b3a', band: '#123456' }));
    const g1 = await fr.evaluate(() => { const all = [...document.querySelectorAll('#vp *')].map(e => getComputedStyle(e).backgroundColor); return { green: all.filter(c => c === 'rgb(47, 107, 58)').length, band: all.filter(c => c === 'rgb(18, 52, 86)').length, navy: all.filter(c => c === 'rgb(18, 21, 28)').length }; });
    const nav = await pg.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--pg-glass').trim());
    ok(/47,\s*107,\s*58/.test(nav), 'the couple\'s colours also reach the nav bar (' + nav + ')');
    ok(g1.green > 0 && g1.band > 0 && g1.navy === 0, 'Heritage Courtyard: Background and Bands & scrolls change every part (no fixed navy left) ' + JSON.stringify(g1));
    await pg.close();
    // an opening played by scrolling holds the first screen still until it is complete
    ({ pg, fr } = await open('g5', 1600, 1000));
    const hold = await fr.evaluate(async () => { const vp = document.getElementById('vp'), h = document.querySelector('.pin-wrap > section'), at = async y => { vp.scrollTop = y; await new Promise(r => setTimeout(r, 120)); return Math.round(h.getBoundingClientRect().top - vp.getBoundingClientRect().top); };
      return [await at(0), await at(140), await at(280), await at(600)]; });
    ok(hold[0] === 0 && hold[1] === 0 && hold[2] === 0 && hold[3] < -200, 'Window Light: the photo stays still while the shutters open, then scrolls ' + JSON.stringify(hold));
    await pg.close();
    // a wide (27") screen keeps the sections framed; Wedding Wheel shows photos only first and opens events below
    ({ pg, fr } = await open('w1', 2560, 1400));
    const w1 = await fr.evaluate(() => ({ meta: [...document.querySelectorAll('#w1stage .w-ev-meta')].filter(e => e.getBoundingClientRect().width).length,
      cards: document.querySelectorAll('.w-evs .w-ev-card').length, guests: Math.round(document.querySelector('.w-guest-grid').closest('section').getBoundingClientRect().width), hero: Math.round(document.getElementById('w1stage').getBoundingClientRect().width) }));
    ok(w1.meta === 0 && w1.cards === 2, 'Wedding Wheel: no event names on the first screen; an events section with the 2 events ' + JSON.stringify(w1));
    ok(w1.hero > 2400, 'on a 27" screen the first screen fills it ' + JSON.stringify(w1));
    await pg.close();
    ({ pg, fr } = await open('g7', 1900, 1000));
    const g7 = await fr.evaluate(() => [...document.querySelectorAll('#vp > section')].slice(0, 3).map(x => Math.round(x.getBoundingClientRect().width)));
    ok(g7.every(w => w >= 1880), 'step 166: Colour Splash sections fill a wide screen again, with no side padding ' + JSON.stringify(g7));
    await pg.close();
    ({ pg, fr } = await open('w1', 2560, 1400));
    await fr.evaluate(() => [...document.querySelectorAll('.w-evs .w-ev-card')].find(x => /Wedding/.test(x.textContent)).click()); await pg.waitForTimeout(500);
    ok((await pg.evaluate(() => window.__msgs.join('\n'))).includes('"a":"event","x":"Wedding"'), 'tapping an event opens it');
    await pg.close();
    for (const id of ['w2', 'w3']) {
      ({ pg, fr } = await open(id, 390, 844));
      const r = await fr.evaluate(i => ({ meta: [...document.querySelectorAll('#' + i + 'stage .w-ev-meta, #w2sub')].filter(e => e.getBoundingClientRect().width && !e.querySelector('button') && /Haldi|Wedding/.test(e.textContent)).length, cards: document.querySelectorAll('.w-evs .w-ev-card').length }), id);
      ok(r.meta === 0 && r.cards === 2, id + ': photos only first, events in their own section ' + JSON.stringify(r));
      if (id === 'w2') { const st = await fr.$('#w2stage'); const bx = await st.boundingBox(); await fr.evaluate(() => { const s = document.getElementById('w2stage'), r = s.getBoundingClientRect(); s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + 150, clientY: r.top + 300 })); });
        ok(await fr.evaluate(() => document.querySelectorAll('#w2stage .w2-bub').length) > 0, 'Touch the Water: a tap sends up small bubbles'); }
      await pg.close();
    }
  } catch (e) { ok(false, 'crashed: ' + e.message); }
  ok(!errors.length, 'page errors: ' + JSON.stringify(errors.slice(0, 3)));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
});
