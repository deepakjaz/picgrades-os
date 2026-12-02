// 30 Nov browser check: the 14 new templates run inside the real gallery (PicGrades only), filled with this wedding's names, events and photos; buttons reach the app; page errors: [].
// (was: Step 123 browser check: Cinema Chapters on a phone opens as a screen-size CARD (Deepak's Test C) — the card fits the
//   screen with a 10 px edge, no page zoom, the photo stays inside the card while a circle opens (GSAP, self-hosted), nothing
//   slides sideways, every opening part keeps its label; the laptop keeps its wide design; page errors: [].
const http = require('http'); const fs = require('fs'); const path = require('path');
const { call, mail, DRIVE } = require('./gas_mock');
const root = path.join(__dirname, '..'), FX = path.join(__dirname, 'fixtures'), files = fs.readdirSync(FX).filter(f => f.endsWith('.jpg'));
const W = 'NEWTEMPLATESWEDDING000130';
DRIVE.folders[W] = { name: W, access: 'ANYONE_WITH_LINK' };
[['NEWTEMPLATESHALDI00000130', 'Haldi'], ['NEWTEMPLATESWEDDING0000130', 'Wedding']].forEach(([id, n], k) => { DRIVE.folders[id] = { name: n, parent: W }; for (let i = 0; i < 6; i++) DRIVE.files['IS' + k + i] = { name: 'p' + i + '.jpg', parent: id, mime: 'image/jpeg' }; });
function login(email) { call('requestCode', { email }); const code = /code: (\d{6})/.exec(mail[mail.length - 1].subject)[1]; return call('verifyCode', { email, code }).token; }
const admin = login('adcmediaa@gmail.com');
const G = call('setGallery', { token: admin, orderId: call('queue', { token: admin }).recentDone[0].orderId, folderUrl: W, title: 'Anika & Rohan', eventDate: '2026-12-14' }).galleryId;
const ck = call('facesStatus', { token: admin, g: G }).gallery.coupleKey;
const bytesOf = (id) => { const n = parseInt(String(id).replace(/\D/g, ''), 10) || 0; return fs.readFileSync(path.join(FX, files[n % files.length])); };
global.__fetchBytes = bytesOf;

const srv = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api') { let b = ''; req.on('data', d => b += d); req.on('end', () => { const p = JSON.parse(b); res.end(JSON.stringify(call(p.action, p))); }); return; }
  if (req.url === '/app/config.js') { res.end("window.PG_CONFIG={apiUrl:'/api'}"); return; }
  let u = req.url.split('?')[0]; if (/^\/(g|c|ph|pg)\/[a-z0-9]+(\/[A-Za-z0-9_-]+)?$/.test(u)) u = '/app/gallery.html';
  fs.readFile(path.join(root, u), (e, d) => { if (e) { res.statusCode = 404; res.end(); } else { res.setHeader('Content-Type', u.endsWith('.html') ? 'text/html' : u.endsWith('.css') ? 'text/css' : u.endsWith('.json') ? 'application/json' : u.endsWith('.webp') ? 'image/webp' : 'text/javascript'); res.end(d); } });
}).listen(8961, '127.0.0.1', async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const errors = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const open = async (w, h, id) => {
    call('coupleLook', { g: G, coupleKey: ck, layout: id });
    const pg = await b.newPage({ viewport: { width: w, height: h } }); pg.on('pageerror', e => errors.push(id + ': ' + e.message));
    await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });
    await pg.route('**fonts.g**', r => r.abort());
    await pg.goto('http://127.0.0.1:8961/g/' + G); await pg.waitForSelector('.pss [data-stage]', { timeout: 15000 }); await pg.waitForTimeout(600);
    return pg;
  };
  const parts = pg => pg.evaluate(() => ({ l: [...new Set([...document.querySelectorAll('.pss [data-l], .pss-ov [data-l]')].map(x => x.dataset.l.replace(/ · .*/, ' · *')))], s: [...new Set([...document.querySelectorAll('.pss [data-slot]')].map(x => x.dataset.slot).filter(k => !/^e\d/.test(k)))] }));
  try {
    const L = JSON.parse(fs.readFileSync(path.join(root, 'app/themes/layouts.json'), 'utf8')).layouts;
    const nt = L.filter(l => /^nt-/.test(l.story || ''));
    ok(nt.length === 14 && nt.every(l => l.group === 'story'), '14 new templates are in layouts.json, visible to everyone (Stories)');
    ok(L.filter(l => /^c\di?$/.test(l.story || '')).every(l => l.group === 'old'), 'the old story templates (c1–c5) are hidden');
    for (const id of ['v1r', 'v9r', 'g5', 'w1']) {
      for (const [w, h] of [[390, 844], [1280, 800]]) {
        call('coupleLook', { g: G, coupleKey: ck, layout: 'tpl-nt-' + id });
        const pg = await b.newPage({ viewport: { width: w, height: h } }); pg.on('pageerror', e => errors.push(id + ': ' + e.message));
        await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });
        await pg.route('**fonts.g**', r => r.abort());
        await pg.goto('http://127.0.0.1:8961/g/' + G);
        await pg.waitForSelector('iframe.pg-nt-frame', { timeout: 15000 });
        const fr = await (await pg.$('iframe.pg-nt-frame')).contentFrame();
        await fr.waitForFunction(() => document.documentElement.classList.contains('emb') && typeof S !== 'undefined' && /Anika/.test(S.names) && EVN.indexOf('Haldi') > -1, null, { timeout: 15000 });
        await pg.waitForTimeout(800);
        if (process.env.SHOT) await pg.screenshot({ path: '/tmp/nt_' + id + '_' + w + '.jpg', type: 'jpeg', quality: 55 });
        const r = await fr.evaluate(() => ({ t: TPL[S.t].id, ev: EVN.slice(), real: Object.values(PH).filter(u => /lh3\.googleusercontent/.test(String(u))).length, txt: document.getElementById('vp').innerText }));
        ok(r.t === id, w + ' ' + id + ': the right template opens');
        ok(r.ev.join() === 'Haldi,Wedding' && r.real > 10, w + ' ' + id + ': filled with this wedding\'s events and photos (' + r.ev.join() + ', ' + r.real + ' photos)');
        ok(/Haldi/.test(r.txt), w + ' ' + id + ': the events show on the page');
        await fr.evaluate(() => { const v = document.getElementById('vp'); v.scrollTop = v.scrollHeight; v.dispatchEvent(new Event('scroll')); });
        await pg.waitForTimeout(500);
        await pg.close();
      }
    }
    // 1 Dec: phones of any width — the 390 design is scaled to the screen, nothing spills right; no demo before the data;
    // Colour Splash: only the opening photo holds the finger, event photos let the page scroll; the Words list arrives
    for (const [id, w] of [['v8r', 360], ['g1', 430], ['g7', 375]]) {
      call('coupleLook', { g: G, coupleKey: ck, layout: 'tpl-nt-' + id });
      const pg = await b.newPage({ viewport: { width: w, height: 800 } }); pg.on('pageerror', e => errors.push(id + ' ' + w + ': ' + e.message));
      await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });
      await pg.route('**fonts.g**', r => r.abort());
      await pg.goto('http://127.0.0.1:8961/g/' + G); await pg.waitForSelector('iframe.pg-nt-frame', { timeout: 15000 });
      const fr = await (await pg.$('iframe.pg-nt-frame')).contentFrame();
      await fr.waitForFunction(() => document.documentElement.classList.contains('emb-ready'), null, { timeout: 15000 }); await pg.waitForTimeout(700);
      const r = await fr.evaluate(() => { const sc = document.getElementById('screen'), b = sc.getBoundingClientRect(); return { w: b.width, iw: innerWidth, sw: document.documentElement.scrollWidth, demo: /Anika & Rohan · Baby|Little Moments/.test(document.body.innerText) }; });
      ok(Math.abs(r.w - r.iw) < 2 && r.sw <= r.iw + 1, w + ' ' + id + ': the page fits the phone width (' + Math.round(r.w) + ' / ' + r.iw + ')');
      const app = await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
      ok(app, w + ' ' + id + ': the app itself is not wider than the screen');
      if (id === 'g7') {
        const t = await fr.evaluate(() => ({ open: getComputedStyle(document.querySelector('.g7-hero .g7-wrap')).touchAction, ev: [...document.querySelectorAll('.g7-ev-page .g7-wrap')].map(x => getComputedStyle(x).touchAction) }));
        ok(t.open === 'none' && t.ev.length && t.ev.every(x => x === 'pan-y'), 'Colour Splash: the opening photo holds still while painting, event photos let the page scroll (' + t.open + ' / ' + t.ev.join() + ')');
      }
      await pg.close();
    }
    { const pg = await b.newPage({ viewport: { width: 390, height: 844 } }); pg.on('pageerror', e => errors.push('words: ' + e.message));
      await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });
      await pg.goto('http://127.0.0.1:8961/g/' + G); await pg.waitForSelector('iframe.pg-nt-frame', { timeout: 15000 });
      const n = await pg.evaluate(() => new Promise(res => { const box = document.createElement('div'); document.body.appendChild(box); const sc = document.createElement('div'); sc.style.height = '600px';
        const D = PGLayout.storyData(); const live = PGTune.mount('nt-g5', box, D, () => {}, { scroller: sc, tune: { texts: {} }, onWords: () => { if (live && live.texts().length && live.slots().length > 3) res({ words: live.texts().length, slots: live.slots().length }); } }); setTimeout(() => res({ words: live.texts().length, slots: live.slots().length }), 12000); }));
      ok(n.words > 5 && n.slots > 3, 'Try your photos + Words: the template sends every word (' + n.words + ') and every photo on the page (' + n.slots + ' spots)');
      ok(await pg.evaluate(() => !!window.PGDashboard && !PGDashboard.allowed()), 'the Dashboard is there, and a guest cannot open it');
      const fz = await pg.evaluate(() => new Promise(res => { const box = document.createElement('div'); document.body.appendChild(box); const sc = document.createElement('div'); sc.style.height = '600px';
        const live = PGTune.mount('nt-v7r', box, PGLayout.storyData(), () => {}, { scroller: sc, tune: { frame: { hero: { fx: 12, fy: 88, z: 2 } } } });
        const t0 = Date.now(), chk = () => { try { const fr = box.querySelector('iframe'), d = fr.contentDocument, n = fr.contentWindow.pgSpot && d.querySelector('#vp img[data-ph="' + fr.contentWindow.pgSpot('hero') + '"]');
          if (n && n.style.transform) return res({ pos: n.style.objectPosition, tr: n.style.transform, box: !!live.boxOf('hero'), can: PGTune.canFrame('nt-v7r') }); } catch (e) {} if (Date.now() - t0 > 12000) return res({}); setTimeout(chk, 300); }; chk(); }));
      ok(fz.pos === '12% 88%' && fz.tr === 'scale(2)' && fz.box && fz.can, 'Move & zoom works on the new templates (' + JSON.stringify(fz) + ')');
      const slotAudit = await pg.evaluate(async () => {
        const ids = ['v1r','v7r','v8r','v9r','g1','g2','g3','g4','g5','g6','g7','w1','w2','w3'], out = [];
        for (const id of ids) {
          const box = document.createElement('div'); box.style.cssText = 'width:390px;height:600px;position:relative'; document.body.appendChild(box);
          const data = { names:'Anika & Rohan', cover:['IS00'], pool:['IS00','IS01','IS02'], events:[{name:'Haldi',featured:['IS01'],photos:['IS01']},{name:'Wedding',featured:['IS02'],photos:['IS02']}] };
          const live = PGTune.mount('nt-'+id, box, data, () => {}, { scroller:box });
          const fr = box.querySelector('iframe');
          await new Promise((resolve,reject) => { const start=Date.now(); const tick=()=>{try{if(fr.contentDocument.documentElement.classList.contains('emb-ready'))return resolve();}catch(e){} if(Date.now()-start>12000)return reject(new Error(id+' template did not become ready'));setTimeout(tick,100)};tick(); });
          await new Promise(resolve=>setTimeout(resolve,150));
          const slots = live.slots().map(s=>s.k);
          const hero = fr.contentWindow.pgSpot('hero');
          const reserved = [hero,...Array.from({length:12},(_,i)=>200+i)].map(n=>'p'+n);
          out.push({id,slots,duplicates:slots.filter((k,i)=>slots.indexOf(k)!==i),reserved:slots.filter(k=>reserved.includes(k))});
          live.destroy(); box.remove();
        }
        return out;
      });
      ok(slotAudit.length === 14 && slotAudit.every(x => !x.duplicates.length && !x.reserved.length),
        'all 14 templates expose unique photo slots; opening/event positions are not repeated in Photos (' + JSON.stringify(slotAudit) + ')');
      const co = await pg.evaluate(() => new Promise(res => { const box = document.createElement('div'); document.body.appendChild(box); const sc = document.createElement('div'); sc.style.height = '600px';
        PGTune.mount('nt-g5', box, PGLayout.storyData(), () => {}, { scroller: sc, tune: { colors: { light: { bg: '#123456' } } } });
        const t0 = Date.now(), chk = () => { try { const d = box.querySelector('iframe').contentDocument, v = d.getElementById('screen').style.getPropertyValue('--bg').trim(); if (v) return res({ v, list: PGTune.colors('nt-g5', false).map(c => c.k).join(','), theme: (PGLayout.list().find(l => l.story === 'nt-g5') || {}).theme }); } catch (e) {} if (Date.now() - t0 > 12000) return res({}); setTimeout(chk, 300); }; chk(); }));
      ok(co.v === '#123456' && /bg/.test(co.list) && /acc/.test(co.list) && co.theme === 'nt-g5', 'Colours: the couple can change them, the template shows them, and it brings its own app theme (' + JSON.stringify(co) + ')');
      await pg.close(); }
    // the layout preview / Try your photos mount through PGTune → PGStoryStudio.mount
    { const pg = await b.newPage({ viewport: { width: 390, height: 844 } }); pg.on('pageerror', e => errors.push('preview: ' + e.message));
      await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });
      await pg.goto('http://127.0.0.1:8961/g/' + G); await pg.waitForSelector('iframe.pg-nt-frame', { timeout: 15000 });
      const n = await pg.evaluate(() => { const box = document.createElement('div'); box.style.height = '600px'; document.body.appendChild(box); const sc = document.createElement('div'); sc.style.height = '600px';
        const live = PGTune.mount('nt-v9r', box, { names: 'Anika & Rohan', events: [{ name: 'Haldi' }] }, () => {}, { scroller: sc }); return !!(live && box.querySelector('iframe.pg-nt-frame')); });
      ok(n, 'the layout preview (PGTune.mount) draws a new template');
      ok(await pg.evaluate(() => PGStoryStudio.info('nt-v1r').name === 'Haveli · Silk Thread'), 'the preview knows the template name');
      await pg.close(); }
    // Logo and Find me positioning: verify the More settings reach the real embedded template.
    { const pg = await b.newPage({ viewport: { width: 390, height: 844 } }); pg.on('pageerror', e => errors.push('More: ' + e.message));
      await pg.route('https://lh3.googleusercontent.com/**', r => { const i = (r.request().url().match(/\/d\/([^=?]+)/) || [])[1]; r.fulfill({ contentType: 'image/jpeg', body: bytesOf(i) }); });
      await pg.goto('http://127.0.0.1:8961/g/' + G); await pg.waitForSelector('iframe.pg-nt-frame', { timeout: 15000 });
      await pg.evaluate(() => {
        const box = document.createElement('div'); box.style.cssText = 'width:390px;height:600px;position:relative'; document.body.appendChild(box);
        const data = { names: 'Anika & Rohan', cover: ['IS00'], pool: ['IS00'], events: [{ name: 'Haldi', featured: ['IS00'], photos: ['IS00'] }] };
        box.id = 'pgMoreBox';
        PGTune.mount('nt-v1r', box, data, () => {}, { scroller: box, tune: { header: { logo: 'center', findme: 'left' } } });
      });
      // the page already has its own template frame: use the one inside our test box
      await pg.waitForSelector('#pgMoreBox iframe', { timeout: 15000 });
      const fr = await (await pg.$('#pgMoreBox iframe')).contentFrame();
      await fr.waitForFunction(() => document.documentElement.classList.contains('emb-ready'), null, { timeout: 15000 });
      const r = await fr.evaluate(() => {
        const root = document.getElementById('screen').getBoundingClientRect(), mid = root.left + root.width / 2;
        const x = k => { const el = [...document.querySelectorAll('[data-header-item="' + k + '"]')].find(e => e.getBoundingClientRect().width > 0); if (!el) return null; const b = el.getBoundingClientRect(); return b.left + b.width / 2; };
        return { logo: x('logo'), findme: x('findme'), menu: x('menu'), width: root.width, mid };
      });
      ok(r.width > 0 && r.logo != null && r.findme != null && r.menu != null, 'More: the embedded template renders Logo and Find me (' + JSON.stringify(r) + ')');
      ok(Math.abs(r.logo-r.mid)<8 && r.findme<r.mid && r.menu>r.mid, 'More: Logo is centred and Find me is on the left (' + JSON.stringify(r) + ')');
      await pg.close(); }
  } catch (e) { ok(false, 'crashed: ' + e.message); }
  console.log('page errors: ' + JSON.stringify(errors)); ok(errors.length === 0, 'no page errors');
  await b.close(); srv.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
});
