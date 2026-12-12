// iPhone-smooth Story Hubs (c1m–c5m): Darbar Invitation, Tide Journey, Cloud Pages, Haldi Splash, Cinema Chapters.
// Rebuilt with pure CSS scroll-driven animations (@supports (animation-timeline: view())) and a single one-shot
// IntersectionObserver fallback for older iOS Safari. Zero scroll listeners, zero rAF loops, zero layout thrashing,
// zero zoom, and transform/opacity-only composited motion.
(function pgStoryMotion() {
  'use strict';

  const FONTS = 'https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,wght@0,400;0,500;1,400&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Instrument+Serif:ital@0;1&family=Jost:wght@400;500;600;700&family=Marcellus&family=Parisienne&family=Pinyon+Script&display=swap';
  const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const slug = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

  let S = { names: '', date: '' }, STU = '', R = null, OV = '';
  const MOM = [89, 97, 15, 49, 16, 60, 2, 87, 90, 48, 82, 38];
  const CR = [['r', 'Reel', 'to the beat'], ['p', 'Post', 'snaps to a frame'], ['m', 'Add a moment', 'photos → a little film']];
  const ov = x => { OV += x; return ''; };
  const keyOf = n => (typeof n === 'string' ? n : 's' + n);
  function urlOf(k, w) {
    const id = R ? R.photo(k) : '';
    return id ? (window.pgImg ? pgImg(id, w) : 'https://lh3.googleusercontent.com/d/' + id + '=w' + w) : BLANK;
  }
  const p = (n, w) => urlOf(keyOf(n), w || 1200);
  const img = (n, cls = 'cover', st = '') => {
    const k = keyOf(n);
    return `<img src="${urlOf(k, /kb/.test(cls) ? 1400 : 700)}" class="${cls}" style="${st}" alt="" data-slot="${k}" loading="lazy" decoding="async" draggable="false">`;
  };
  const L = (name, html, tag = 'div', attrs = '') => (name === 'Photographer credit' && !STU ? '' : `<${tag} data-l="${name}" ${attrs}>${html}</${tag}>`);
  const nm = () => S.names.split('&amp;').map(s => s.trim());
  const evs = () => (R ? R.events : []);
  const film = () => '';

  function parts(type, n = 14) {
    let h = '';
    const RN = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < n; i++) {
      const c = type === 'neon' ? ['#FFD54A', '#FF3D8B', '#5CE1FF', '#FF9A3D'][i % 4] : '#FFE2A0';
      h += `<i class="pgm-tw" style="left:${RN(2, 96).toFixed(1)}%;top:${RN(2, 95).toFixed(1)}%;width:${RN(2, 5).toFixed(1)}px;height:${RN(2, 5).toFixed(1)}px;background:${c};animation-delay:${RN(-2, 0).toFixed(2)}s"></i>`;
    }
    return h;
  }

  function pv(kind, size, rad = '50%') {
    const s = `width:${size}px;height:${size}px;border-radius:${rad}`;
    if (kind === 'm') return `<div class="pgm-lp pgm-sm" style="${s}">${img(MOM[0], '')}${img(MOM[1], '')}${img(MOM[2], '')}</div>`;
    if (kind === 'r') return `<div class="pgm-lp pgm-beat" style="${s}">${img(MOM[3])}<div class="pgm-bars"><b></b><b></b><b></b><b></b></div></div>`;
    return `<div class="pgm-lp pgm-snap" style="${s};background:#0002"><div>${img(MOM[4], '')}</div></div>`;
  }

  const noteOf = i => (R && R.notes[i]) || null;
  const Q = i => { const n = noteOf(i); return n ? '“' + esc(String(n.text).slice(0, 140)) + '”' : '“Write the first blessing for the couple.”'; };
  const QA = (i, up) => { const n = noteOf(i); if (!n || !n.name) return ''; const t = '— ' + esc(n.name); return up ? t.toUpperCase() : t; };
  const QL = () => {
    const l = (R ? R.notes : []).slice(0, 2).map(n => esc(String(n.text).slice(0, 140)) + (n.name ? ' — ' + esc(n.name) : ''));
    return l.length ? l : ['Write the first blessing for the couple.'];
  };

  const blob = (cx, cy, r, seed, k = 9, j = 0.28) => {
    let s = seed * 9301;
    const R0 = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const pts = [];
    for (let i = 0; i < k; i++) {
      const a = 2 * Math.PI * i / k;
      const rr = r * (1 + (R0() * 2 - 1) * j);
      pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
    }
    let d = '';
    for (let i = 0; i < k; i++) {
      const a = pts[i], b = pts[(i + 1) % k], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      d += i ? `Q${a[0].toFixed(1)},${a[1].toFixed(1)} ${m[0].toFixed(1)},${m[1].toFixed(1)} ` : `M${m[0].toFixed(1)},${m[1].toFixed(1)} `;
    }
    const a = pts[0], m = [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2];
    return d + `Q${a[0].toFixed(1)},${a[1].toFixed(1)} ${m[0].toFixed(1)},${m[1].toFixed(1)}Z`;
  };

  const ARCH = "path('M0,420 V104 Q0,20 115,0 Q230,20 230,104 V420Z')";

  // ==================== C1M: DARBAR INVITATION ====================
  const C1M = {
    id: 'c1m',
    name: 'Darbar Invitation · Smooth',
    venue: 'Palace / haveli / fort',
    fd: 'Pinyon Script',
    fb: 'Jost',
    hub: 'palace',
    pal: { bg: '#F6EEE2', ink: '#2A1712', acc: '#B08A3E', card: '#FFFDF8', acc2: '#6B1B26', nav: '#6B1B26', navInk: '#F6EEE2', navOn: '#6B1B26', hdrInk: '#6B1B26', glass: '#F6EEE2cc' },
    dpal: { bg: '#1D1210', ink: '#F3E6D2', acc: '#C9A24E', card: '#2A1A16', acc2: '#B8434F', nav: '#2A1410', navInk: '#F3E6D2', navOn: '#2A1410', hdrInk: '#F3E6D2', glass: '#2A1A16cc' },
    motion: [
      ['Names in gold', 'on load', 'Only the names show; carved doors are closed inside the jharokha.'],
      ['Doors open, camera goes through the arch', 'view-timeline', 'Doors swing open in 3D, then the arch scales smoothly on the GPU.'],
      ['Invitation unfolds', 'in view once', 'Each event fold rotates into place once when observed.'],
      ['Wax seal Create', 'tap', 'Seal breaks open into three live previews.']
    ],
    render() {
      const E = evs();
      const J = 'background-image:repeating-linear-gradient(45deg,color-mix(in srgb,var(--acc) 18%,transparent) 0 1px,transparent 1px 18px),repeating-linear-gradient(-45deg,color-mix(in srgb,var(--acc) 18%,transparent) 0 1px,transparent 1px 18px)';
      return `
      <section data-stage class="c1m-runway" data-observe="in-view">
        <div class="c1m-sticky">
          ${L('Jali pattern', '', 'div', `style="position:absolute;inset:0;${J}"`)}
          ${L('Couple names', `<div style="font:400 58px/1 'Pinyon Script';color:var(--acc2)">${nm()[0]}</div><div style="font:italic 22px 'Cormorant Garamond';color:var(--acc);margin:4px 0">&amp;</div><div style="font:400 58px/1 'Pinyon Script';color:var(--acc2)">${nm()[1] || ''}</div>`, 'div', 'class="c1m-names"')}
          <div class="c1m-arch-slot">
            <div data-l="Jharokha arch (zooms)" class="c1m-arch">
              ${L('Cover photo', img(58, 'cover kb'), 'div', 'style="position:absolute;inset:0"')}
              ${L('Left door', `<div style="position:absolute;inset:24px 16px;border:1px solid #fff3;border-radius:60px 60px 0 0"></div><i style="position:absolute;right:10px;top:50%;width:9px;height:9px;border-radius:50%;background:var(--acc)"></i>`, 'div', 'class="c1m-dl"')}
              ${L('Right door', `<div style="position:absolute;inset:24px 16px;border:1px solid #fff3;border-radius:60px 60px 0 0"></div><i style="position:absolute;left:10px;top:50%;width:9px;height:9px;border-radius:50%;background:var(--acc)"></i>`, 'div', 'class="c1m-dr"')}
            </div>
            ${L('Arch outline', `<svg width="230" height="420" style="overflow:visible"><path d="M1,420 V104 Q1,20 115,1 Q229,20 229,104 V420" fill="none" stroke="currentColor" stroke-width="3"/></svg>`, 'div', 'class="c1m-outline"')}
          </div>
          <div class="c1m-shade" data-l="Maroon shade"></div>
          ${L('Film title (after reveal)', `<div style="font:400 44px 'Pinyon Script';color:#F6EEE2">${S.names}</div><div style="font:500 10px Jost;letter-spacing:3px;color:#E9CF8E;margin-top:4px">${S.date.toUpperCase()}</div>`, 'div', 'class="c1m-title"')}
          ${L('Hint', 'SCROLL TO ENTER ↓', 'div', 'class="c1m-hint"')}
        </div>
      </section>
      <section data-events data-l="Invitation card" class="c1m-card" style="${J}">
        <div style="position:absolute;inset:8px;border:1px solid color-mix(in srgb,var(--acc) 60%,transparent);pointer-events:none"></div>
        <div data-l="Invitation line" style="text-align:center;font:italic 15px 'Cormorant Garamond';margin-bottom:10px">together with their families request your presence at</div>
        ${E.map((e, i) => `<div class="c1m-fold" data-observe="in" data-l="Event · ${e.n}" onclick="PGM.ev(this,${e.i})" style="transition-delay:${Math.min(i, 5) * 0.08}s">
          <div style="width:58px;height:74px;flex:none;clip-path:path('M0,74 V26 Q0,6 29,0 Q58,6 58,26 V74Z')">${img(e.ph)}</div>
          <div><div style="font:600 25px 'Cormorant Garamond';color:var(--acc2)">The ${e.n}</div><div style="font:500 10px Jost;letter-spacing:2px;opacity:.75">${e.t.toUpperCase()}</div></div>
        </div>`).join('')}
      </section>
      <section data-l="Create · wax seal" class="c1m-seal-sec">
        <div style="font:italic 15px 'Cormorant Garamond';opacity:.8">for guests and the couple</div>
        <div class="c1m-seal" onclick="this.parentNode.classList.toggle('open')" data-l="Wax seal">
          <div><div style="font:italic 14px 'Cormorant Garamond'">Add your</div><div style="font:30px 'Pinyon Script';color:#E9CF8E;line-height:.9">moment</div><div style="font:9px Jost;letter-spacing:2px;margin-top:4px;opacity:.8">TAP TO BREAK</div></div>
        </div>
        ${CR.map((x, i) => `<button type="button" data-l="Create · ${x[1]}" class="c1m-sealpv" onclick="PGM.a(this,'${x[0]}')" style="--dx:${[-116, 0, 116][i]}px;--dy:${[60, 118, 60][i]}px;transition-delay:${i * 0.07}s">${pv(x[0], 76, '14px')}<b style="font-size:11.5px">${x[1]}</b></button>`).join('')}
      </section>
      ${L('Blessing card', `<div style="font:italic 16px 'Cormorant Garamond'">${Q(0)}</div><div style="font-size:10px;opacity:.6;margin-top:4px">${QA(0)}</div><div style="font:600 11px Jost;color:var(--acc2);margin-top:10px">Leave a blessing</div>`, 'div', 'style="margin:0 18px;background:var(--card);border:1px solid var(--acc);padding:16px;cursor:pointer" onclick="PGM.a(this,\'notes\')"')}
      ${L('Photographer credit', `Photographed by ${STU}`, 'div', 'style="text-align:center;font:italic 14px \'Cormorant Garamond\';opacity:.7;padding:24px 0 110px"')}
      `;
    }
  };

  // ==================== C2M: TIDE JOURNEY ====================
  const C2M = {
    id: 'c2m',
    name: 'Tide Journey · Smooth',
    venue: 'Beach destination',
    fd: 'Marcellus',
    fb: 'Jost',
    hub: 'home',
    pal: { bg: '#EEE3D0', ink: '#123F4A', acc: '#123F4A', acc2: '#E07A5F', card: '#FFFFFF', nav: '#FFFFFF', navInk: '#123F4A', navOn: '#fff', hdrInk: '#fff', sea: '#123F4A', glass: '#ffffff22' },
    dpal: { bg: '#0B2229', ink: '#E7F1EF', acc: '#7FC4C4', acc2: '#E07A5F', card: '#123039', nav: '#123039', navInk: '#E7F1EF', navOn: '#0B2229', hdrInk: '#fff', sea: '#07181D', glass: '#ffffff22' },
    motion: [
      ['The sea covers everything', 'on load', 'Four wave layers cover the stage while names float on the water.'],
      ['Tide goes out', 'view-timeline', 'Each wave layer translates down on the GPU at its own speed, uncovering the photo.'],
      ['Walk along the shore', 'swipe sideways', 'Events sit on a sideways snap path with shell dots.'],
      ['Message in a bottle', 'tap', 'Tap the bottle and three live previews float out.']
    ],
    render() {
      const E = evs();
      const wave = (topPct, c, op, id) => `<svg data-l="Wave layer ${id}" class="c2m-wave c2m-w${id}" viewBox="0 0 390 900" preserveAspectRatio="none" style="top:${topPct}%"><path d="M0,30 C60,0 130,60 195,30 C260,0 330,60 390,30 V900 H0Z" fill="${c}" opacity="${op}"/></svg>`;
      return `
      <section data-stage class="c2m-runway" data-observe="in-view">
        <div class="c2m-sticky">
          ${L('Cover photo', img(17, 'cover kb'), 'div', 'style="position:absolute;inset:0"')}
          ${wave(-5, '#1F5A66', 0.95, 1)}
          ${wave(18, '#2A6A78', 0.95, 2)}
          ${wave(39, '#235F6C', 0.97, 3)}
          ${wave(61, '#123F4A', 1, 4)}
          ${L('Couple names', `<div style="font:clamp(42px,13vw,56px)/1 Marcellus">${nm()[0]}</div><div style="font:clamp(30px,9vw,40px) Marcellus;opacity:.85">&amp; ${nm()[1] || ''}</div><div style="font:500 11px Jost;letter-spacing:4px;margin-top:10px;opacity:.8">${S.date.toUpperCase()}</div>`, 'div', 'class="c2m-names"')}
          <div class="c2m-end">
            ${L('Foam line', `<svg viewBox="0 0 390 40" width="100%" height="40" preserveAspectRatio="none"><path d="M0,20 C60,0 130,40 195,20 C260,0 330,40 390,20 V40H0Z" fill="#fff" opacity=".9"/></svg>`, 'div', 'class="pgm-bob" style="position:absolute;bottom:0;left:0;right:0"')}
            ${film('top:100px;left:20px')}
            ${L('Film title', `<div style="font:34px Marcellus">${S.names}</div><div style="font-size:12px;opacity:.85">Three days by the sea</div><div onclick="PGM.go(this)" style="pointer-events:auto;display:inline-block;margin-top:12px;background:#fff;color:#123F4A;padding:9px 18px;border-radius:20px;font:600 12px Jost;cursor:pointer">Begin the journey →</div>`, 'div', 'style="position:absolute;left:24px;bottom:120px;color:#fff"')}
          </div>
        </div>
      </section>
      <section data-events data-l="Shore (sideways journey)" style="padding:30px 0 10px;position:relative">
        <div style="text-align:center;font:26px Marcellus">Along the shore</div>
        ${L('Shell progress dots', E.map((_, i) => `<i style="display:inline-block;width:${i ? 7 : 10}px;height:${i ? 7 : 10}px;border-radius:50%;margin:0 4px;background:${i ? '#c8b99c' : 'var(--acc)'}"></i>`).join(''), 'div', 'class="c2m-dots" style="text-align:center;margin:10px 0"')}
        <div onscroll="PGM.c2(this)" style="display:flex;gap:18px;overflow-x:auto;scroll-snap-type:x mandatory;padding:10px 15vw 20px;scrollbar-width:none">
          ${E.map((e, i) => `<div data-l="Event · ${e.n}" style="flex:none;width:min(270px,70vw);scroll-snap-align:center;cursor:pointer" onclick="PGM.ev(this,${e.i})"><div style="height:330px;border-radius:20px;overflow:hidden;transform:rotate(${i % 2 ? 2 : -2}deg)">${img(e.ph)}</div><div style="font:26px Marcellus;margin-top:14px">${e.n}</div><div style="font:500 11px Jost;letter-spacing:2px;opacity:.7">${e.t.toUpperCase()}</div></div>`).join('')}
        </div>
        ${L('Footprints', `<svg viewBox="0 0 390 40" width="100%" height="40">${Array.from({ length: 9 }).map((_, i) => `<ellipse cx="${30 + i * 42}" cy="${20 + (i % 2 ? 8 : -6)}" rx="5" ry="9" fill="#c8b99c" transform="rotate(70 ${30 + i * 42} ${20 + (i % 2 ? 8 : -6)})"/>`).join('')}</svg>`)}
      </section>
      <section data-l="Create · bottle" class="c2m-bottle-sec">
        <div style="font:28px Marcellus">Send a moment</div><div style="font-size:12px;opacity:.7">guests and the couple · tap the bottle</div>
        <div class="pgm-bob" data-l="Bottle" onclick="this.parentNode.classList.toggle('open')" style="cursor:pointer;margin:26px auto 0;width:150px;position:relative;z-index:2"><svg width="150" height="80" viewBox="0 0 150 80"><g transform="rotate(-16 75 40)"><rect x="18" y="16" width="100" height="52" rx="25" fill="#cfe7e4" stroke="#123F4A" stroke-width="1.5"/><rect x="114" y="31" width="26" height="22" rx="4" fill="#b98c5a"/></g></svg></div>
        ${L('Waves', `<svg viewBox="0 0 390 80" width="100%" height="80" preserveAspectRatio="none" style="position:absolute;left:0;right:0;top:230px"><path d="M0,30 C60,0 130,60 195,30 C260,0 330,60 390,30 V80H0Z" fill="#9CC7CB"/></svg>`)}
        ${CR.map((x, i) => `<button type="button" data-l="Create · ${x[1]}" class="c2m-pv" onclick="PGM.a(this,'${x[0]}')" style="--dx:${[-116, 0, 116][i]}px;transition-delay:${i * 0.1}s">${pv(x[0], 80, '16px')}<b style="font-size:11.5px">${x[1]}</b></button>`).join('')}
      </section>
      ${L('Photographer credit', `Photographed by ${STU}`, 'div', 'style="text-align:center;font:13px Marcellus;opacity:.7;padding:24px 0 110px"')}
      `;
    }
  };

  // ==================== C3M: CLOUD PAGES ====================
  const C3M = {
    id: 'c3m',
    name: 'Cloud Pages · Smooth',
    venue: 'Mountain destination',
    fd: 'Instrument Serif',
    fb: 'Jost',
    hub: 'home',
    pal: { bg: '#EEF0EB', ink: '#1E3A2C', acc: '#C9A36B', acc2: '#5D6C70', card: '#FFFFFF', nav: '#1E3A2C', navInk: '#EEF0EB', navOn: '#1E3A2C', hdrInk: '#1E3A2C', glass: '#ffffff99' },
    dpal: { bg: '#101814', ink: '#E6ECE6', acc: '#C9A36B', acc2: '#8A9A9E', card: '#18241D', nav: '#0B120E', navInk: '#E6ECE6', navOn: '#0B120E', hdrInk: '#fff', glass: '#00000044' },
    motion: [
      ['Inside the clouds', 'on load', 'Clouds float over the valley while the date sits centered.'],
      ['Clouds part, photo rises', 'view-timeline', 'Clouds slide left/right via translateX while the photo rises smoothly on translateY without animating clip-path.'],
      ['Story pages', 'scroll', 'Each event is a full-screen page with progress bars at the top.'],
      ['Drawer from the valley', 'tap the tab', 'A drawer slides up with three live previews.']
    ],
    render() {
      const E = evs();
      const cl = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + r}" cy="${y + 10}" r="${r * 0.8}" fill="#fff"/><circle cx="${x - r}" cy="${y + 14}" r="${r * 0.7}" fill="#fff"/>`;
      return `
      <section data-stage class="c3m-runway" data-observe="in-view">
        <div class="c3m-sticky">
          ${L('Mountains (far)', `<svg viewBox="0 0 390 844" width="100%" height="100%" preserveAspectRatio="none"><path d="M0,560 L80,470 L150,520 L230,410 L310,500 L390,450 V844 H0Z" fill="#5D6C70" opacity=".55"/></svg>`, 'div', 'class="c3m-m1"')}
          ${L('Mountains (near)', `<svg viewBox="0 0 390 844" width="100%" height="100%" preserveAspectRatio="none"><path d="M0,640 L110,560 L200,620 L290,560 L390,610 V844 H0Z" fill="#1E3A2C"/></svg>`, 'div', 'class="c3m-m2"')}
          ${L('Cover photo (in mountain)', `${img(1, 'cover kb')}<svg class="c3m-ridge" viewBox="0 0 390 70" preserveAspectRatio="none"><path d="M0,0 H390 V18 L312,48 L230,10 L148,54 L78,24 L0,52 Z" fill="#dce4e7"/></svg>`, 'div', 'class="c3m-frame"')}
          ${L('Clouds', `<svg viewBox="0 0 390 844" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><g class="c3m-cl">${cl(80, 220, 82)}${cl(140, 470, 102)}${cl(60, 680, 96)}</g><g class="c3m-cr">${cl(300, 300, 98)}${cl(330, 560, 88)}${cl(250, 760, 104)}</g></svg>`, 'div', 'class="c3m-clouds"')}
          ${L('Couple names', `<div style="font:clamp(50px,15vw,66px)/1 'Instrument Serif'">${nm()[0]}</div><div style="font:italic clamp(38px,11vw,50px) 'Instrument Serif'">&amp; ${nm()[1] || ''}</div>`, 'div', 'class="c3m-names"')}
          ${L('Date', S.date.toUpperCase(), 'div', 'class="c3m-date"')}
        </div>
      </section>
      <div data-events></div>
      ${E.map((e, i) => `<section data-l="Event · ${e.n}" class="c3m-page" data-observe="in">${img(e.ph, 'cover kb')}
        <div style="position:absolute;inset:0;background:linear-gradient(transparent 45%,#000c)"></div>
        <div data-l="Progress bars" style="position:absolute;top:20px;left:16px;right:16px;display:flex;gap:4px">${E.map((_, k) => `<i style="flex:1;height:3px;border-radius:2px;background:#fff;opacity:${k <= i ? 1 : 0.35}"></i>`).join('')}</div>
        <div style="position:absolute;left:24px;bottom:290px;font:600 10px Jost;letter-spacing:3px;color:#E9CF8E">PAGE ${i + 1}</div>
        <div class="pgm-rise" style="position:absolute;left:22px;bottom:220px;font:clamp(44px,13vw,60px) 'Instrument Serif'">${e.n}</div>
        <div data-l="Peek photos" style="position:absolute;left:24px;right:24px;bottom:146px;display:flex;gap:8px">${[0, 1, 2, 3].map(k => `<div class="pgm-rise" style="width:min(60px,15vw);height:56px;border-radius:8px;overflow:hidden;transition-delay:${0.12 + k * 0.06}s">${img('e' + i + 'h' + (k + 1))}</div>`).join('')}<div onclick="PGM.ev(this,${e.i})" style="width:min(60px,15vw);height:56px;border-radius:8px;border:1px solid #fff;display:grid;place-items:center;font:600 12px Jost;cursor:pointer">Open</div></div>
      </section>`).join('')}
      <section data-l="Notes page" class="c3m-notes" data-observe="in">
        <div style="font:44px 'Instrument Serif'">Words for us</div>
        ${QL().map(q => `<div class="pgm-rise" style="font:italic 20px 'Instrument Serif';margin:22px 0;border-left:2px solid var(--acc);padding-left:14px">${q}</div>`).join('')}
        <div style="font-size:11px;opacity:.6;margin-top:40px">Photographed by ${STU}</div>
      </section>
      ${ov(L('Drawer tab', '↑ Make something', 'div', 'class="c3m-tab" onclick="PGM.c3dr(this)"'))}
      ${ov(`<div data-c3dr data-l="Create drawer" class="c3m-drawer">
        <div onclick="this.parentNode.classList.remove('open')" style="width:50px;height:5px;border-radius:3px;background:#5D6C7066;margin:0 auto 18px;cursor:pointer"></div>
        <div style="font:34px 'Instrument Serif'">Make something</div><div style="font-size:12px;opacity:.7">from this wedding · guests and the couple</div>
        <div style="display:flex;justify-content:space-between;gap:10px;margin-top:26px">${CR.map(x => `<button type="button" data-l="Create · ${x[1]}" onclick="PGM.a(this,'${x[0]}')" style="background:none;border:0;cursor:pointer;color:var(--ink);display:flex;flex-direction:column;align-items:flex-start;gap:7px">${pv(x[0], 92, '14px')}<b style="font-size:12.5px">${x[1]}</b><small style="opacity:.65;margin-top:-6px">${x[2]}</small></button>`).join('')}</div>
      </div>`)}
      `;
    }
  };

  // ==================== C4M: HALDI SPLASH ====================
  const C4M = {
    id: 'c4m',
    name: 'Haldi Splash · Smooth',
    venue: 'Farmhouse / garden day wedding',
    fd: 'Parisienne',
    fb: 'Jost',
    hub: 'flower',
    pal: { bg: '#F3EEE3', ink: '#2E2A22', acc: '#C0643B', acc2: '#55623A', card: '#FFFFFF', nav: '#55623A', navInk: '#F3EEE3', navOn: '#fff', hdrInk: '#55623A', glass: '#F3EEE3cc' },
    dpal: { bg: '#1D1B14', ink: '#F0E9DA', acc: '#E07A4E', acc2: '#9BAA72', card: '#2A271E', nav: '#2A271E', navInk: '#F0E9DA', navOn: '#1D1B14', hdrInk: '#F0E9DA', glass: '#2A271Ecc' },
    motion: [
      ['Names in script', 'on load', 'Script names fade and rise gently; colour drops float in the garden.'],
      ['Colour splashes open the photo', 'view-timeline', 'Turmeric, gulaal and leaf-green splashes scale up on the GPU to reveal the portrait.'],
      ['Collage settles', 'in view once', 'Scattered prints glide into place once when observed.'],
      ['Peel a sticker', 'tap', 'Each Create option is a sticker with a live preview; tap to peel.']
    ],
    render() {
      const E = evs();
      const S3 = [[31, 35, 140, 1, '#E8B931'], [72, 50, 150, 2, '#E46E8C'], [38, 66, 120, 3, '#55623A']];
      return `
      <section data-stage class="c4m-runway" data-observe="in-view">
        <div class="c4m-sticky">
          ${L('Colour drops', [[15, 24, 8, '#E8B931'], [82, 31, 6, '#E46E8C'], [23, 73, 7, '#55623A'], [77, 81, 9, '#E8B931'], [51, 18, 5, '#E46E8C']].map(([xp, yp, r, c]) => `<svg style="position:absolute;left:${xp}%;top:${yp}%" width="${r * 4}" height="${r * 4}" class="pgm-bob"><path d="${blob(r * 2, r * 2, r, xp * 3)}" fill="${c}"/></svg>`).join(''))}
          <div data-l="Splash reveal (photo in splashes)" class="c4m-photo-reveal">
            ${img(26, 'cover kb')}
          </div>
          ${S3.map(([xp, yp, r, s, c], i) => `<svg class="c4m-splash c4m-sp${i + 1}" viewBox="0 0 320 320" style="left:calc(${xp}% - 160px);top:calc(${yp}% - 160px)"><path d="${blob(160, 160, r, s)}" fill="${c}" opacity=".34"/><path d="${blob(160, 160, r * 1.04, s)}" fill="none" stroke="${c}" stroke-width="10" opacity=".82"/></svg>`).join('')}
          ${L('Couple names (handwritten)', `<div class="c4m-hand" style="font:clamp(56px,16vw,72px)/1.1 Parisienne;color:var(--acc)">${nm()[0]}</div><div class="c4m-hand" style="font:clamp(42px,12vw,54px)/1.1 Parisienne;color:var(--acc2);animation-delay:.35s">&amp; ${nm()[1] || ''}</div><div style="font:600 10px Jost;letter-spacing:3px;color:var(--acc2);margin-top:10px">A DAY IN THE GARDEN · ${S.date.toUpperCase()}</div>`, 'div', 'class="c4m-names"')}
        </div>
      </section>
      <section data-l="Collage" class="c4m-collage" data-observe="in">
        ${[[28, 5, 2, -6], [86, 56, 0, 5], [29, 8, 67, 4], [9, 54, 70, -5]].map(([n, xp, yp, r], i) => `<div data-l="Collage print ${i + 1}" class="c4m-scat" style="--r:${r}deg;--sx:${[-70, 70, -64, 80][i]}px;--sy:${[-48, -64, 48, 56][i]}px;left:${xp}%;top:${yp}%;transition-delay:${i * 0.08}s">${img(n, 'cover', 'height:185px')}</div>`).join('')}
        <div data-l="Cover photo (splash window)" class="c4m-window" style="clip-path:path('${blob(110, 140, 125, 7, 11, 0.15)}')">${img(26, 'cover kb')}</div>
        ${film('top:410px;left:136px;z-index:3')}
      </section>
      <section data-events data-l="Sticker events" style="padding:10px 16px 20px" data-observe="in">
        <div style="font:44px Parisienne;color:var(--acc2);margin-left:6px">Our days</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:10px">${E.map((e, i) => {
          const c = ['#E8B931', '#55623A', '#E46E8C', '#C0643B', '#55623A'][i % 5];
          return `<div data-l="Event · ${e.n}" class="pgm-rise pgm-bob" onclick="PGM.ev(this,${e.i})" style="animation-delay:${i * 0.3}s;transition-delay:${(i % 2) * 0.1}s;transform:rotate(${i % 2 ? 4 : -4}deg);background:#fff;border:3px solid ${c};border-radius:16px;padding:8px;position:relative;cursor:pointer"><i style="position:absolute;top:-10px;left:50px;width:60px;height:18px;background:${c};opacity:.6;transform:rotate(-8deg)"></i><div style="height:130px;border-radius:10px;overflow:hidden">${img(e.ph)}</div><div style="text-align:center;font:26px Parisienne;color:${c}">${e.n}</div></div>`;
        }).join('')}</div>
      </section>
      <section data-l="Create · sticker sheet" style="margin:10px 16px;background:var(--card);border:1px solid #e5dccb;border-radius:18px;padding:16px">
        <div style="font:36px Parisienne;color:var(--acc2)">Make something</div><div style="font-size:11px;opacity:.6">guests and the couple · tap a sticker to peel it</div>
        <div style="display:flex;justify-content:space-around;gap:8px;margin-top:14px">${CR.map(x => `<button type="button" data-l="Create · ${x[1]}" class="c4m-peel" onclick="this.classList.toggle('pl');PGM.a(this,'${x[0]}')">${pv(x[0], 78, '12px')}<b style="font-size:11.5px">${x[1]}</b><i class="corner"></i></button>`).join('')}</div>
      </section>
      ${L('Photographer credit', `Photographed by ${STU}`, 'div', 'style="text-align:center;font:22px Parisienne;color:var(--acc2);padding:20px 0 110px"')}
      `;
    }
  };

  // ==================== C5M: CINEMA CHAPTERS ====================
  const C5M = {
    id: 'c5m',
    name: 'Cinema Chapters · Smooth',
    venue: '5-star ballroom · party plot · reception',
    fd: 'Bodoni Moda',
    fb: 'Jost',
    hub: 'chand',
    pal: { bg: '#0F0E0D', ink: '#F4EDE2', acc: '#D8C197', acc2: '#C98B7A', card: '#1C1A18', nav: '#24211E', navInk: '#D8C197', navOn: '#0F0E0D', hdrInk: '#D8C197', glass: '#ffffff10' },
    dpal: { bg: '#000', ink: '#F4EDE2', acc: '#D8C197', acc2: '#C98B7A', card: '#141210', nav: '#1a1816', navInk: '#D8C197', navOn: '#000', hdrInk: '#D8C197', glass: '#ffffff10' },
    motion: [
      ['One spotlight in the dark', 'on load', 'A warm spotlight glows behind the names while gold dust twinkles.'],
      ['Iris opens', 'view-timeline', 'A circular window (border-radius: 50%; overflow: hidden) and gold ring scale smoothly on the GPU.'],
      ['Letterbox', 'view-timeline', 'Top and bottom black bars slide in via translateY while opening credits fade up.'],
      ['Chapters', 'in view once', 'Roman-numeral title cards and a continuously scrolling film strip.'],
      ['Clapperboard Create', 'tap', 'The clapper arm snaps shut and opens the three live previews.']
    ],
    render() {
      const E = evs(), RN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
      return `
      <section data-stage class="c5m-runway" data-observe="in-view">
        <div class="c5m-sticky">
          ${L('Spotlight', '', 'div', 'class="c5m-spot"')}
          ${L('Gold dust', parts('glow', 22), 'div', 'style="position:absolute;inset:0;pointer-events:none"')}
          <div data-l="Cover photo (iris)" class="c5m-iris">
            <div class="c5m-iris-photo">${img(83, 'cover kb')}</div>
          </div>
          ${L('Iris ring', '<div class="c5m-ring"></div>', 'div', 'class="c5m-ring-host"')}
          ${L('Couple names', `<div style="font:500 clamp(28px,9vw,40px) Bodoni Moda;letter-spacing:8px">${nm()[0].toUpperCase()}</div><div style="font:italic 18px Bodoni Moda;color:#D8C197">&amp;</div><div style="font:500 clamp(28px,9vw,40px) Bodoni Moda;letter-spacing:8px">${(nm()[1] || '').toUpperCase()}</div><div style="font:600 9px Jost;letter-spacing:4px;color:#D8C197;margin-top:14px">A FILM IN ${E.length} CHAPTER${E.length > 1 ? 'S' : ''}</div>`, 'div', 'class="c5m-names"')}
          ${L('Letterbox top', '', 'div', 'class="c5m-bar c5m-bar-top"')}
          ${L('Letterbox bottom', '', 'div', 'class="c5m-bar c5m-bar-bot"')}
          ${L('Opening credits', `<div style="font:italic 30px Bodoni Moda;color:#F4EDE2">${S.names}</div><div style="font:500 9px Jost;letter-spacing:3px;color:#D8C197;margin-top:6px">${S.date.toUpperCase()}</div>`, 'div', 'class="c5m-credits"')}
        </div>
      </section>
      <div data-events></div>
      ${E.map((e, i) => `<section data-l="Event · ${e.n}" class="c5m-chap" data-observe="in">
        <div class="pgm-rise" style="font:600 11px Jost;letter-spacing:6px;color:#D8C197">CHAPTER</div>
        <div class="pgm-rise" style="font:clamp(76px,24vw,110px)/1 Bodoni Moda;color:#D8C197;transition-delay:.08s">${RN[i % RN.length]}</div>
        <div class="pgm-rise" style="font:italic clamp(34px,11vw,46px) Bodoni Moda;transition-delay:.16s">${e.n}</div>
        <div class="pgm-rise" style="font-size:11px;color:#D8C197;opacity:.8;transition-delay:.22s">${e.t}</div>
        <div data-l="Film strip (moving)" style="margin-top:34px;background:#211E1B;padding:14px 0;overflow:hidden;position:relative;border-top:6px dashed #000;border-bottom:6px dashed #000;cursor:pointer" onclick="PGM.ev(this,${e.i})"><div class="pgm-strip" style="display:flex;gap:8px;width:max-content;animation-duration:${18 + (i % 6)}s">${[...Array(2)].map(() => [0, 1, 2, 3, 4].map(k => `<div style="width:100px;height:130px">${img(k ? 'e' + i + 'h' + k : e.ph)}</div>`).join('')).join('')}</div></div>
      </section>`).join('')}
      <section data-l="Create · clapperboard" class="c5m-clap-sec">
        <div onclick="this.parentNode.classList.toggle('open')" style="cursor:pointer;width:170px;margin:0 auto;position:relative" data-l="Clapperboard">
          <div class="c5m-arm"></div>
          <div style="height:90px;background:#211E1B;border:1px solid #D8C197;border-radius:4px;display:grid;place-items:center;font:italic 22px Bodoni Moda">Your cut</div>
        </div>
        <div style="font-size:11px;color:#D8C197;margin-top:10px">guests and the couple · tap the board</div>
        <div class="c5m-cpv">${CR.map(x => `<button type="button" data-l="Create · ${x[1]}" onclick="PGM.a(this,'${x[0]}')" style="background:none;border:0;cursor:pointer;color:#F4EDE2;display:flex;flex-direction:column;align-items:center;gap:6px">${pv(x[0], 86, '6px')}<b style="font-size:11.5px">${x[1]}</b></button>`).join('')}</div>
        <div data-l="Toast note" style="margin:26px 20px 0;border:1px solid #D8C197;padding:16px;cursor:pointer" onclick="PGM.a(this,'notes')"><div style="font:italic 16px Bodoni Moda">${Q(0)}</div><div style="font-size:10px;color:#D8C197;margin-top:4px">${QA(0)}</div><div style="font:600 10px Jost;letter-spacing:2px;color:#C98B7A;margin-top:10px">RAISE A TOAST · LEAVE A NOTE</div></div>
        <div style="font:500 9px Jost;letter-spacing:3px;color:#D8C197;padding:28px 0 100px">PHOTOGRAPHED BY ${STU.toUpperCase()}</div>
      </section>
      `;
    }
  };

  const T = { c1m: C1M, c2m: C2M, c3m: C3M, c4m: C4M, c5m: C5M };
  const COLOR_NAMES = { bg: 'Background', ink: 'Text', acc: 'Accent', acc2: 'Second accent', card: 'Cards', sea: 'Sea' };

  function palOf(kind, dark, tune) {
    const t = T[kind], base = Object.assign({}, dark ? t.dpal : t.pal);
    const own = ((tune || {}).colors || {})[dark ? 'dark' : 'light'] || {};
    Object.keys(own).forEach(k => { if (k in COLOR_NAMES && k in base && /^#[0-9a-f]{3,8}$/i.test(own[k])) base[k] = own[k]; });
    return base;
  }

  function paint(el, pal) {
    Object.keys(pal).forEach(k => el.style.setProperty('--' + k, pal[k]));
    el.style.setProperty('--fd', "'" + (el._fd || 'Cormorant Garamond') + "',serif");
  }

  function ensureFonts() {
    if (document.getElementById('pgmFonts')) return;
    const l = document.createElement('link');
    l.id = 'pgmFonts';
    l.rel = 'stylesheet';
    l.href = FONTS;
    document.head.appendChild(l);
  }

  // Rule 6: global kill-switch on backdrop-filter while any c1m–c5m story is active
  let motionHtmlCount = 0;
  function acquireGlobalMotionStyle() {
    motionHtmlCount++;
    document.documentElement.classList.add('pg-motion-on');
    if (document.getElementById('pgmGlobalCss')) return;
    const st = document.createElement('style');
    st.id = 'pgmGlobalCss';
    st.textContent = 'html.pg-motion-on.pg-motion-on *,html.pg-motion-on.pg-motion-on *::before,html.pg-motion-on.pg-motion-on *::after{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}';
    (document.head || document.documentElement).appendChild(st);
  }
  function releaseGlobalMotionStyle() {
    motionHtmlCount = Math.max(0, motionHtmlCount - 1);
    if (motionHtmlCount === 0) {
      document.documentElement.classList.remove('pg-motion-on');
      const st = document.getElementById('pgmGlobalCss');
      if (st) st.remove();
    }
  }

  const CSS = `
/* Root container: fluid width, native page scroll, svh/lvh only, transform & opacity only */
.pgm{position:relative;z-index:1;width:100%;max-width:480px;margin:0 auto;background:var(--bg);color:var(--ink);font:13px/1.45 Jost,system-ui,sans-serif;overflow-x:clip;isolation:isolate;-webkit-tap-highlight-color:transparent}
:is(.pgm,.pgm-ov) *,:is(.pgm,.pgm-ov) *::before,:is(.pgm,.pgm-ov) *::after{box-sizing:border-box}
.pgm button{font:inherit;color:inherit}
:is(.pgm,.pgm-ov) .cover{width:100%;height:100%;object-fit:cover;display:block}
.pgm .kb{animation:pgm-kb 12s ease-in-out infinite;will-change:transform}
@keyframes pgm-kb{50%{transform:scale(1.08) translate3d(-1.5%,-1%,0)}}

/* Live Create previews (transform & opacity only) */
:is(.pgm,.pgm-ov) .pgm-lp{position:relative;overflow:hidden}
:is(.pgm,.pgm-ov) .pgm-lp.pgm-sm img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;will-change:transform,opacity}
:is(.pgm,.pgm-ov) .pgm-lp.pgm-sm img:nth-child(1){animation:pgm-f1 1.2s steps(1) infinite}
:is(.pgm,.pgm-ov) .pgm-lp.pgm-sm img:nth-child(2){animation:pgm-f2 1.2s steps(1) infinite}
:is(.pgm,.pgm-ov) .pgm-lp.pgm-sm img:nth-child(3){animation:pgm-f3 1.2s steps(1) infinite}
@keyframes pgm-f1{0%{opacity:1;transform:rotate(-4deg)}33%,100%{opacity:0}}
@keyframes pgm-f2{0%,32%{opacity:0}33%{opacity:1;transform:rotate(3deg)}66%,100%{opacity:0}}
@keyframes pgm-f3{0%,65%{opacity:0}66%{opacity:1;transform:rotate(-2deg)}100%{opacity:0}}
:is(.pgm,.pgm-ov) .pgm-lp.pgm-beat img{animation:pgm-beat .6s cubic-bezier(.34,1.56,.64,1) infinite;will-change:transform}
@keyframes pgm-beat{25%{transform:scale(1.1)}50%{transform:scale(.96)}75%{transform:scale(1.07)}}
:is(.pgm,.pgm-ov) .pgm-lp .pgm-bars{position:absolute;left:4px;right:4px;bottom:3px;display:flex;gap:2px;align-items:flex-end;height:12px}
:is(.pgm,.pgm-ov) .pgm-lp .pgm-bars b{flex:1;height:10px;background:#fff;border-radius:1px;transform-origin:bottom;animation:pgm-bar .6s ease-in-out infinite alternate;will-change:transform}
:is(.pgm,.pgm-ov) .pgm-lp .pgm-bars b:nth-child(2){animation-delay:.15s}
:is(.pgm,.pgm-ov) .pgm-lp .pgm-bars b:nth-child(3){animation-delay:.3s}
:is(.pgm,.pgm-ov) .pgm-lp .pgm-bars b:nth-child(4){animation-delay:.45s}
@keyframes pgm-bar{from{transform:scaleY(.3)}to{transform:scaleY(1)}}
:is(.pgm,.pgm-ov) .pgm-lp.pgm-snap>div{position:absolute;inset:4px;background:#fff;padding:2px;border-radius:4px;animation:pgm-snap 1.8s cubic-bezier(.22,1,.36,1) infinite;will-change:transform,opacity}
@keyframes pgm-snap{0%,100%{transform:scale(1.25) rotate(8deg);opacity:.7}35%,80%{transform:none;opacity:1}}
:is(.pgm,.pgm-ov) .pgm-lp.pgm-snap img{width:100%;height:100%;object-fit:cover;border-radius:2px}

.pgm .pgm-tw{position:absolute;border-radius:50%;animation:pgm-tw 1.6s ease-in-out infinite;pointer-events:none;will-change:transform,opacity}
@keyframes pgm-tw{50%{opacity:.25;transform:scale(.6)}}
.pgm .pgm-bob{animation:pgm-bob 3.4s ease-in-out infinite;will-change:transform}
@keyframes pgm-bob{50%{transform:translateY(-6px) rotate(1deg)}}
.pgm .pgm-rise{opacity:0;transform:translateY(26px);transition:opacity .65s ease,transform .75s cubic-bezier(.16,1,.3,1);will-change:transform,opacity}
.pgm .in .pgm-rise{opacity:1;transform:translateY(0)}

.pgm [onclick],.pgm-ov [onclick]{cursor:pointer}
.pgm-ov{position:fixed;inset:0;pointer-events:none;z-index:70}
.pgm-ov.in-frame{position:absolute}
.pgm-still *,.pgm-still *::before,.pgm-still *::after{animation:none!important;transition:none!important}
.pgm-still .pgm-rise{opacity:1;transform:none}
.pgm-bd{display:none}
@media (min-width:600px){
  .pgm-wide .pgm-bd{display:block;position:fixed;inset:0;z-index:0;background-size:cover;background-position:center;opacity:.26;transform:scale(1.06)}
  .pgm-wide .pgm{box-shadow:0 0 0 1px #ffffff22,0 30px 60px #0008}
}
.pgm [data-slot].pss-pick{outline:3px solid #ff4d8d;outline-offset:-3px;cursor:copy}
.pgm-hide{display:none!important}

/* ==================== C1M: DARBAR INVITATION ==================== */
.c1m-runway{height:220svh;position:relative;view-timeline-name:--c1m-tl;view-timeline-axis:block}
.c1m-sticky{position:sticky;top:0;height:100svh;overflow:hidden;clip-path:inset(0)}
.c1m-names{position:absolute;top:12svh;left:0;right:0;text-align:center;z-index:3;pointer-events:none;will-change:transform,opacity}
.c1m-arch-slot{position:absolute;left:50%;top:38svh;width:230px;height:420px;margin-left:-115px}
.c1m-arch{position:absolute;inset:0;clip-path:${ARCH};transform-origin:50% 35%;will-change:transform}
.c1m-outline{position:absolute;inset:0;color:var(--acc);transform-origin:115px 147px;pointer-events:none;will-change:transform,opacity}
.c1m-dl{position:absolute;inset:0 50% 0 0;background:linear-gradient(90deg,#4a0f18,var(--acc2));border-right:1px solid var(--acc);transform-origin:0 50%;will-change:transform}
.c1m-dr{position:absolute;inset:0 0 0 50%;background:linear-gradient(270deg,#4a0f18,var(--acc2));border-left:1px solid var(--acc);transform-origin:100% 50%;will-change:transform}
.c1m-shade{position:absolute;inset:auto 0 0 0;height:36svh;background:linear-gradient(transparent,#3a0a12dd);opacity:0;z-index:3;pointer-events:none;will-change:opacity}
.c1m-title{position:absolute;left:0;right:0;bottom:14svh;text-align:center;opacity:0;z-index:4;pointer-events:none;transform:translateY(14px);will-change:transform,opacity}
.c1m-hint{position:absolute;bottom:13svh;left:0;right:0;text-align:center;font:600 10px Jost;letter-spacing:3px;color:var(--acc2);pointer-events:none;will-change:opacity}

@supports (animation-timeline: view()) {
  .c1m-dl{animation:c1m-door-l linear both;animation-timeline:--c1m-tl;animation-range:contain 0% contain 100%}
  .c1m-dr{animation:c1m-door-r linear both;animation-timeline:--c1m-tl;animation-range:contain 0% contain 100%}
  .c1m-arch{animation:c1m-arch-zoom linear both;animation-timeline:--c1m-tl;animation-range:contain 0% contain 100%}
  .c1m-outline{animation:c1m-outline-zoom linear both;animation-timeline:--c1m-tl;animation-range:contain 0% contain 100%}
  .c1m-names{animation:c1m-names-fade linear both;animation-timeline:--c1m-tl;animation-range:contain 0% contain 100%}
  .c1m-hint{animation:c1m-hint-fade linear both;animation-timeline:--c1m-tl;animation-range:contain 0% contain 100%}
  .c1m-shade{animation:c1m-shade-in linear both;animation-timeline:--c1m-tl;animation-range:contain 0% contain 100%}
  .c1m-title{animation:c1m-title-in linear both;animation-timeline:--c1m-tl;animation-range:contain 0% contain 100%}
}
@keyframes c1m-door-l{0%{transform:perspective(600px) rotateY(0deg)}42%,100%{transform:perspective(600px) rotateY(-102deg)}}
@keyframes c1m-door-r{0%{transform:perspective(600px) rotateY(0deg)}42%,100%{transform:perspective(600px) rotateY(102deg)}}
@keyframes c1m-arch-zoom{0%,38%{transform:translateY(0) scale(1)}100%{transform:translateY(-24svh) scale(3.6)}}
@keyframes c1m-outline-zoom{0%,38%{transform:translateY(0) scale(1);opacity:1}85%,100%{transform:translateY(-24svh) scale(3.6);opacity:0}}
@keyframes c1m-names-fade{0%,28%{opacity:1;transform:translateY(0)}68%,100%{opacity:0;transform:translateY(-64px)}}
@keyframes c1m-hint-fade{0%{opacity:1}32%,100%{opacity:0}}
@keyframes c1m-shade-in{0%,62%{opacity:0}92%,100%{opacity:1}}
@keyframes c1m-title-in{0%,72%{opacity:0;transform:translateY(14px)}96%,100%{opacity:1;transform:translateY(0)}}

.pgm-no-tl .c1m-runway.in-view .c1m-dl{transition:transform .9s cubic-bezier(.16,1,.3,1);transform:perspective(600px) rotateY(-102deg)}
.pgm-no-tl .c1m-runway.in-view .c1m-dr{transition:transform .9s cubic-bezier(.16,1,.3,1);transform:perspective(600px) rotateY(102deg)}
.pgm-no-tl .c1m-runway.in-view .c1m-arch{transition:transform 1.1s cubic-bezier(.16,1,.3,1) .35s;transform:translateY(-24svh) scale(3.6)}
.pgm-no-tl .c1m-runway.in-view .c1m-outline{transition:transform 1.1s cubic-bezier(.16,1,.3,1) .35s,opacity .6s ease .5s;transform:translateY(-24svh) scale(3.6);opacity:0}
.pgm-no-tl .c1m-runway.in-view .c1m-names{transition:opacity .6s ease .3s,transform .7s ease .3s;opacity:0;transform:translateY(-64px)}
.pgm-no-tl .c1m-runway.in-view .c1m-hint{transition:opacity .4s ease;opacity:0}
.pgm-no-tl .c1m-runway.in-view .c1m-shade{transition:opacity .7s ease .65s;opacity:1}
.pgm-no-tl .c1m-runway.in-view .c1m-title{transition:opacity .7s ease .75s,transform .7s ease .75s;opacity:1;transform:translateY(0)}

.c1m-card{margin:20px 18px;background:var(--card);border:1px solid var(--acc);padding:22px 18px;position:relative}
.c1m-fold{display:flex;gap:14px;align-items:center;padding:12px 4px;border-top:1px solid color-mix(in srgb,var(--acc) 40%,transparent);cursor:pointer;transform-origin:top;transform:perspective(700px) rotateX(-70deg);opacity:.15;transition:transform .7s cubic-bezier(.2,.8,.2,1),opacity .7s ease;will-change:transform,opacity}
.c1m-fold.in{transform:perspective(700px) rotateX(0deg);opacity:1}
.c1m-seal-sec{text-align:center;padding:26px 0 10px;position:relative;height:330px}
.c1m-seal{cursor:pointer;margin:12px auto 0;width:118px;height:118px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#9a2a38,var(--acc2) 60%,#3d0a12);display:grid;place-items:center;color:#F6EEE2;box-shadow:0 10px 24px #6B1B2666,inset 0 0 0 7px #ffffff14;position:relative;z-index:2;transition:transform .4s cubic-bezier(.16,1,.3,1);will-change:transform}
.c1m-sealpv{position:absolute;left:50%;top:110px;margin-left:-38px;background:none;border:0;cursor:pointer;color:var(--ink);opacity:0;transform:scale(.3);transition:transform .5s cubic-bezier(.34,1.56,.64,1),opacity .35s ease;display:flex;flex-direction:column;align-items:center;gap:4px;will-change:transform,opacity}
.c1m-seal-sec.open .c1m-sealpv{opacity:1;transform:translate(var(--dx),var(--dy)) scale(1)}
.c1m-seal-sec.open .c1m-seal{transform:scale(.7) translateY(-30px)}

/* ==================== C2M: TIDE JOURNEY ==================== */
.c2m-runway{height:210svh;position:relative;view-timeline-name:--c2m-tl;view-timeline-axis:block}
.c2m-sticky{position:sticky;top:0;height:100svh;overflow:hidden;clip-path:inset(0);background:var(--sea)}
.c2m-wave{position:absolute;left:-2%;width:104%;height:110svh;pointer-events:none;will-change:transform}
.c2m-names{position:absolute;top:38svh;left:0;right:0;text-align:center;color:#fff;z-index:3;pointer-events:none;will-change:transform,opacity}
.c2m-end{opacity:0;position:absolute;inset:0;z-index:4;pointer-events:none;will-change:opacity}

@supports (animation-timeline: view()) {
  .c2m-w1{animation:c2m-wave1 linear both;animation-timeline:--c2m-tl;animation-range:contain 0% contain 100%}
  .c2m-w2{animation:c2m-wave2 linear both;animation-timeline:--c2m-tl;animation-range:contain 0% contain 100%}
  .c2m-w3{animation:c2m-wave3 linear both;animation-timeline:--c2m-tl;animation-range:contain 0% contain 100%}
  .c2m-w4{animation:c2m-wave4 linear both;animation-timeline:--c2m-tl;animation-range:contain 0% contain 100%}
  .c2m-names{animation:c2m-names-sink linear both;animation-timeline:--c2m-tl;animation-range:contain 0% contain 100%}
  .c2m-end{animation:c2m-end-in linear both;animation-timeline:--c2m-tl;animation-range:contain 0% contain 100%}
}
@keyframes c2m-wave1{from{transform:translateY(0)}to{transform:translateY(56svh)}}
@keyframes c2m-wave2{from{transform:translateY(0)}to{transform:translateY(74svh)}}
@keyframes c2m-wave3{from{transform:translateY(0)}to{transform:translateY(92svh)}}
@keyframes c2m-wave4{from{transform:translateY(0)}to{transform:translateY(112svh)}}
@keyframes c2m-names-sink{0%{opacity:1;transform:translateY(0)}74%,100%{opacity:0;transform:translateY(30svh)}}
@keyframes c2m-end-in{0%,68%{opacity:0}96%,100%{opacity:1}}

.pgm-no-tl .c2m-runway.in-view .c2m-w1{transition:transform 1s cubic-bezier(.16,1,.3,1);transform:translateY(56svh)}
.pgm-no-tl .c2m-runway.in-view .c2m-w2{transition:transform 1.05s cubic-bezier(.16,1,.3,1) .06s;transform:translateY(74svh)}
.pgm-no-tl .c2m-runway.in-view .c2m-w3{transition:transform 1.1s cubic-bezier(.16,1,.3,1) .12s;transform:translateY(92svh)}
.pgm-no-tl .c2m-runway.in-view .c2m-w4{transition:transform 1.15s cubic-bezier(.16,1,.3,1) .18s;transform:translateY(112svh)}
.pgm-no-tl .c2m-runway.in-view .c2m-names{transition:opacity .7s ease .15s,transform .9s ease .15s;opacity:0;transform:translateY(30svh)}
.pgm-no-tl .c2m-runway.in-view .c2m-end{transition:opacity .7s ease .55s;opacity:1}

.c2m-bottle-sec{background:linear-gradient(#EAF1F0,#BFD9DB);margin-top:10px;padding:30px 0 40px;text-align:center;position:relative;color:#123F4A;height:420px;overflow:hidden}
.c2m-pv{position:absolute;left:50%;top:170px;margin-left:-40px;background:none;border:0;cursor:pointer;color:#123F4A;opacity:0;transform:scale(.2);transition:transform .6s cubic-bezier(.34,1.56,.64,1),opacity .4s ease;display:flex;flex-direction:column;align-items:center;gap:5px;will-change:transform,opacity}
.c2m-bottle-sec.open .c2m-pv{opacity:1;transform:translate(var(--dx),110px) scale(1)}

/* ==================== C3M: CLOUD PAGES ==================== */
.c3m-runway{height:220svh;position:relative;view-timeline-name:--c3m-tl;view-timeline-axis:block}
.c3m-sticky{position:sticky;top:0;height:100svh;overflow:hidden;clip-path:inset(0);background:linear-gradient(#DCE6EA,#EEF0EB)}
.c3m-m1,.c3m-m2{position:absolute;inset:0;pointer-events:none;will-change:transform}
.c3m-frame{position:absolute;inset:0;transform:translateY(100%);will-change:transform}
.c3m-ridge{position:absolute;left:0;right:0;top:-1px;width:100%;height:70px;pointer-events:none}
.c3m-clouds{position:absolute;inset:0;pointer-events:none}
.c3m-cl,.c3m-cr{will-change:transform}
.c3m-names{position:absolute;top:35svh;left:0;right:0;text-align:center;color:#1E3A2C;opacity:0;transform:translateY(54px);pointer-events:none;will-change:transform,opacity}
.c3m-date{position:absolute;top:49svh;left:0;right:0;text-align:center;font:600 12px Jost;letter-spacing:4px;color:#5D6C70;pointer-events:none;will-change:opacity}

@supports (animation-timeline: view()) {
  .c3m-cl{animation:c3m-cloud-l linear both;animation-timeline:--c3m-tl;animation-range:contain 0% contain 100%}
  .c3m-cr{animation:c3m-cloud-r linear both;animation-timeline:--c3m-tl;animation-range:contain 0% contain 100%}
  .c3m-date{animation:c3m-date-fade linear both;animation-timeline:--c3m-tl;animation-range:contain 0% contain 100%}
  .c3m-names{animation:c3m-names-rise linear both;animation-timeline:--c3m-tl;animation-range:contain 0% contain 100%}
  .c3m-m1{animation:c3m-m1-par linear both;animation-timeline:--c3m-tl;animation-range:contain 0% contain 100%}
  .c3m-m2{animation:c3m-m2-par linear both;animation-timeline:--c3m-tl;animation-range:contain 0% contain 100%}
  .c3m-frame{animation:c3m-frame-rise linear both;animation-timeline:--c3m-tl;animation-range:contain 0% contain 100%}
}
@keyframes c3m-cloud-l{from{transform:translateX(0)}to{transform:translateX(-115%)}}
@keyframes c3m-cloud-r{from{transform:translateX(0)}to{transform:translateX(115%)}}
@keyframes c3m-date-fade{0%{opacity:1}34%,100%{opacity:0}}
@keyframes c3m-names-rise{0%{opacity:0;transform:translateY(54px)}38%,72%{opacity:1;transform:translateY(0)}96%,100%{opacity:0;transform:translateY(-24px)}}
@keyframes c3m-m1-par{from{transform:translateY(0)}to{transform:translateY(42px)}}
@keyframes c3m-m2-par{from{transform:translateY(0)}to{transform:translateY(92px)}}
@keyframes c3m-frame-rise{0%,42%{transform:translateY(100%)}96%,100%{transform:translateY(0%)}}

.pgm-no-tl .c3m-runway.in-view .c3m-cl{transition:transform 1.1s cubic-bezier(.16,1,.3,1);transform:translateX(-115%)}
.pgm-no-tl .c3m-runway.in-view .c3m-cr{transition:transform 1.1s cubic-bezier(.16,1,.3,1);transform:translateX(115%)}
.pgm-no-tl .c3m-runway.in-view .c3m-date{transition:opacity .45s ease;opacity:0}
.pgm-no-tl .c3m-runway.in-view .c3m-names{transition:opacity .65s ease .2s,transform .7s ease .2s;opacity:1;transform:translateY(0)}
.pgm-no-tl .c3m-runway.in-view .c3m-m1{transition:transform 1s ease;transform:translateY(42px)}
.pgm-no-tl .c3m-runway.in-view .c3m-m2{transition:transform 1s ease;transform:translateY(92px)}
.pgm-no-tl .c3m-runway.in-view .c3m-frame{transition:transform 1s cubic-bezier(.16,1,.3,1) .35s;transform:translateY(0%)}

.c3m-page{height:100svh;position:relative;color:#fff;overflow:hidden}
.c3m-notes{min-height:62svh;padding:120px 26px 140px}
.c3m-tab{pointer-events:auto;position:fixed;bottom:84px;left:50%;transform:translateX(-50%);z-index:41;background:var(--card);color:var(--ink);padding:8px 18px;border-radius:18px 18px 0 0;font:600 12px Jost;cursor:pointer;box-shadow:0 -4px 14px #0002}
.pgm-ov.in-frame .c3m-tab,.pgm-ov.in-frame .c3m-drawer{position:absolute}
.c3m-drawer{pointer-events:auto;position:fixed;left:0;right:0;bottom:0;height:470px;z-index:45;background:var(--bg);color:var(--ink);font:13px/1.45 Jost,system-ui,sans-serif;border-radius:28px 28px 0 0;padding:16px 22px;transform:translateY(100%);transition:transform .5s cubic-bezier(.2,.9,.2,1);box-shadow:0 -10px 40px #0004;will-change:transform}
.c3m-drawer.open{transform:translateY(0)}

/* ==================== C4M: HALDI SPLASH ==================== */
.c4m-runway{height:210svh;position:relative;view-timeline-name:--c4m-tl;view-timeline-axis:block}
.c4m-sticky{position:sticky;top:0;height:100svh;overflow:hidden;clip-path:inset(0)}
.c4m-photo-reveal{position:absolute;inset:0;opacity:0;transform:scale(1.06);will-change:transform,opacity}
.c4m-splash{position:absolute;width:320px;height:320px;transform:scale(0);transform-origin:50% 50%;pointer-events:none;will-change:transform,opacity}
.c4m-names{position:absolute;top:38svh;left:0;right:0;text-align:center;z-index:3;pointer-events:none;will-change:transform,opacity}
.c4m-hand{display:inline-block;opacity:0;transform:translateY(14px);animation:c4m-hand-in .9s cubic-bezier(.16,1,.3,1) forwards;will-change:transform,opacity}
@keyframes c4m-hand-in{to{opacity:1;transform:translateY(0)}}

@supports (animation-timeline: view()) {
  .c4m-sp1{animation:c4m-sp1 linear both;animation-timeline:--c4m-tl;animation-range:contain 0% contain 100%}
  .c4m-sp2{animation:c4m-sp2 linear both;animation-timeline:--c4m-tl;animation-range:contain 0% contain 100%}
  .c4m-sp3{animation:c4m-sp3 linear both;animation-timeline:--c4m-tl;animation-range:contain 0% contain 100%}
  .c4m-photo-reveal{animation:c4m-photo-in linear both;animation-timeline:--c4m-tl;animation-range:contain 0% contain 100%}
  .c4m-names{animation:c4m-names-up linear both;animation-timeline:--c4m-tl;animation-range:contain 0% contain 100%}
}
@keyframes c4m-sp1{0%{transform:scale(0);opacity:1}55%{transform:scale(1.45);opacity:.95}95%,100%{transform:scale(2.8);opacity:0}}
@keyframes c4m-sp2{0%,10%{transform:scale(0);opacity:1}65%{transform:scale(1.45);opacity:.95}98%,100%{transform:scale(2.8);opacity:0}}
@keyframes c4m-sp3{0%,20%{transform:scale(0);opacity:1}75%{transform:scale(1.45);opacity:.95}100%{transform:scale(2.8);opacity:0}}
@keyframes c4m-photo-in{0%,18%{opacity:0;transform:scale(1.06)}76%,100%{opacity:1;transform:scale(1)}}
@keyframes c4m-names-up{0%,16%{opacity:1;transform:translateY(0)}74%,100%{opacity:0;transform:translateY(-110px)}}

.pgm-no-tl .c4m-runway.in-view .c4m-sp1{transition:transform .9s cubic-bezier(.16,1,.3,1),opacity .5s ease .65s;transform:scale(2.8);opacity:0}
.pgm-no-tl .c4m-runway.in-view .c4m-sp2{transition:transform .9s cubic-bezier(.16,1,.3,1) .1s,opacity .5s ease .75s;transform:scale(2.8);opacity:0}
.pgm-no-tl .c4m-runway.in-view .c4m-sp3{transition:transform .9s cubic-bezier(.16,1,.3,1) .2s,opacity .5s ease .85s;transform:scale(2.8);opacity:0}
.pgm-no-tl .c4m-runway.in-view .c4m-photo-reveal{transition:opacity .8s ease .25s,transform 1s cubic-bezier(.16,1,.3,1) .25s;opacity:1;transform:scale(1)}
.pgm-no-tl .c4m-runway.in-view .c4m-names{transition:opacity .65s ease .2s,transform .75s ease .2s;opacity:0;transform:translateY(-110px)}

.c4m-collage{position:relative;height:620px;margin-top:-12svh}
.c4m-scat{position:absolute;width:41%;max-width:168px;padding:6px 6px 24px;background:#fff;box-shadow:0 8px 20px #0002;transform:translate(var(--sx),var(--sy)) rotate(calc(var(--r) * 3));transition:transform .95s cubic-bezier(.34,1.3,.64,1);will-change:transform}
.c4m-collage.in .c4m-scat{transform:translate(0,0) rotate(var(--r))}
.c4m-window{position:absolute;left:50%;top:170px;width:220px;height:280px;margin-left:-110px;z-index:2}
.c4m-peel{background:#fff;border:2px dashed var(--acc);border-radius:16px;padding:6px 6px 8px;cursor:pointer;color:var(--ink);display:flex;flex-direction:column;align-items:center;gap:4px;transition:transform .4s cubic-bezier(.16,1,.3,1);position:relative;will-change:transform}
.c4m-peel .corner{position:absolute;right:-2px;bottom:-2px;width:18px;height:18px;background:linear-gradient(135deg,transparent 50%,#e9dcc6 50%);border-radius:0 0 14px 0}
.c4m-peel.pl{transform:rotate(-6deg) translateY(-8px)}

/* ==================== C5M: CINEMA CHAPTERS ==================== */
.c5m-runway{height:215svh;position:relative;view-timeline-name:--c5m-tl;view-timeline-axis:block}
.c5m-sticky{position:sticky;top:0;height:100svh;overflow:hidden;clip-path:inset(0);background:#000}
.c5m-spot{position:absolute;left:50%;top:50%;width:340px;height:340px;margin:-170px 0 0 -170px;border-radius:50%;background:radial-gradient(#D8C19766,transparent 70%);pointer-events:none;will-change:opacity}
.c5m-iris{position:absolute;left:50%;top:50%;width:120lvh;height:120lvh;margin:-60lvh 0 0 -60lvh;border-radius:50%;overflow:hidden;transform:scale(.001);will-change:transform}
.c5m-iris-photo{position:absolute;inset:0}   /* step 184: the photo fills the round window, so it opens like an iris */
.c5m-ring-host{position:absolute;left:50%;top:50%;width:120lvh;height:120lvh;margin:-60lvh 0 0 -60lvh;pointer-events:none;will-change:opacity}
.c5m-ring{width:100%;height:100%;border-radius:50%;border:2px solid #D8C19788;transform:scale(.001);will-change:transform}
.c5m-names{position:absolute;top:38svh;left:0;right:0;text-align:center;color:#F4EDE2;pointer-events:none;will-change:opacity}
.c5m-bar{position:absolute;left:0;right:0;height:16svh;background:#000;z-index:3;pointer-events:none;will-change:transform}
.c5m-bar-top{top:0;transform:translateY(-101%)}
.c5m-bar-bot{bottom:0;transform:translateY(101%)}
.c5m-credits{position:absolute;bottom:18svh;left:0;right:0;text-align:center;z-index:4;opacity:0;pointer-events:none;will-change:opacity}

@supports (animation-timeline: view()) {
  .c5m-iris{animation:c5m-iris-open linear both;animation-timeline:--c5m-tl;animation-range:contain 0% contain 100%}
  .c5m-ring{animation:c5m-iris-open linear both;animation-timeline:--c5m-tl;animation-range:contain 0% contain 100%}
  .c5m-ring-host{animation:c5m-ring-fade linear both;animation-timeline:--c5m-tl;animation-range:contain 0% contain 100%}
  .c5m-names{animation:c5m-names-out linear both;animation-timeline:--c5m-tl;animation-range:contain 0% contain 100%}
  .c5m-spot{animation:c5m-spot-out linear both;animation-timeline:--c5m-tl;animation-range:contain 0% contain 100%}
  .c5m-bar-top{animation:c5m-bar-top-in linear both;animation-timeline:--c5m-tl;animation-range:contain 0% contain 100%}
  .c5m-bar-bot{animation:c5m-bar-bot-in linear both;animation-timeline:--c5m-tl;animation-range:contain 0% contain 100%}
  .c5m-credits{animation:c5m-credits-in linear both;animation-timeline:--c5m-tl;animation-range:contain 0% contain 100%}
}
@keyframes c5m-iris-open{0%{transform:scale(.001)}82%,100%{transform:scale(1)}}
@keyframes c5m-ring-fade{0%,76%{opacity:1}92%,100%{opacity:0}}
@keyframes c5m-names-out{0%{opacity:1}54%,100%{opacity:0}}
@keyframes c5m-spot-out{0%{opacity:1}74%,100%{opacity:0}}
@keyframes c5m-bar-top-in{0%,72%{transform:translateY(-101%)}94%,100%{transform:translateY(0%)}}
@keyframes c5m-bar-bot-in{0%,72%{transform:translateY(101%)}94%,100%{transform:translateY(0%)}}
@keyframes c5m-credits-in{0%,82%{opacity:0}98%,100%{opacity:1}}

.pgm-no-tl .c5m-runway.in-view .c5m-iris{transition:transform 1.1s cubic-bezier(.16,1,.3,1);transform:scale(1)}
.pgm-no-tl .c5m-runway.in-view .c5m-ring{transition:transform 1.1s cubic-bezier(.16,1,.3,1);transform:scale(1)}
.pgm-no-tl .c5m-runway.in-view .c5m-ring-host{transition:opacity .45s ease .85s;opacity:0}
.pgm-no-tl .c5m-runway.in-view .c5m-names{transition:opacity .55s ease;opacity:0}
.pgm-no-tl .c5m-runway.in-view .c5m-spot{transition:opacity .65s ease;opacity:0}
.pgm-no-tl .c5m-runway.in-view .c5m-bar-top{transition:transform .55s cubic-bezier(.16,1,.3,1) .75s;transform:translateY(0%)}
.pgm-no-tl .c5m-runway.in-view .c5m-bar-bot{transition:transform .55s cubic-bezier(.16,1,.3,1) .75s;transform:translateY(0%)}
.pgm-no-tl .c5m-runway.in-view .c5m-credits{transition:opacity .55s ease .95s;opacity:1}

.c5m-chap{padding:80px 0 40px;text-align:center;background:#000;color:#F4EDE2}
.pgm-strip{animation:pgm-strip linear infinite;will-change:transform}
@keyframes pgm-strip{to{transform:translateX(-50%)}}
.c5m-clap-sec{background:#000;color:#F4EDE2;text-align:center;padding:40px 0 30px}
.c5m-arm{height:34px;background:repeating-linear-gradient(110deg,#D8C197 0 18px,#0F0E0D 18px 34px);border-radius:4px;transform-origin:0 100%;transform:rotate(-22deg);transition:transform .25s ease;will-change:transform}
.c5m-clap-sec.open .c5m-arm{transform:rotate(0deg)}
.c5m-cpv{display:flex;justify-content:center;gap:16px;margin-top:20px;opacity:0;transform:translateY(-12px) scale(.92);pointer-events:none;transition:transform .45s cubic-bezier(.16,1,.3,1),opacity .35s ease;will-change:transform,opacity}
.c5m-clap-sec.open .c5m-cpv{opacity:1;transform:translateY(0) scale(1);pointer-events:auto}

@media (prefers-reduced-motion:reduce){
  .pgm *,.pgm *::before,.pgm *::after{animation:none!important;transition:none!important}
  .pgm .pgm-rise,.c1m-fold,.c4m-hand{opacity:1!important;transform:none!important}
  .c4m-scat{transform:rotate(var(--r))!important}
}
`;

  function ensureCss() {
    if (document.getElementById('pgmCss')) return;
    const s = document.createElement('style');
    s.id = 'pgmCss';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function photoSource(data, tune) {
    const seen = {}, pool = [];
    const add = id => { if (id && !seen[id]) { seen[id] = 1; pool.push(id); } };
    (data.cover || []).forEach(add);
    if (data.couple) { add(data.couple.bride); add(data.couple.groom); }
    (data.pool || []).forEach(add);
    const events = data.events || [];
    const hlOnly = !!data.demo && events.some(e => (e.featured || []).length);
    events.forEach(e => (e.featured || []).slice(0, hlOnly ? 40 : 4).forEach(add));
    if (!hlOnly) {
      for (let k = 0; k < 6; k++) {
        events.forEach(e => {
          const ph = (e.photos || [])[k] || (e.teaser || [])[k];
          if (ph) add(ph.id || ph);
        });
      }
    }
    const own = Object.assign({}, (tune || {}).photos || {}), given = {};
    let next = 0;
    return k => {
      if (own[k]) return own[k];
      if (given[k] != null) return given[k];
      const eh = /^e(\d+)h(\d+)$/.exec(k);
      if (eh) {
        const e = events[+eh[1]], n = +eh[2];
        const hl = (e && e.featured) || [], ph = (e && (e.photos || e.teaser)) || [];
        const id = hl[n] || (hlOnly ? hl[n % (hl.length || 1)] : ((ph[n] || {}).id || ph[n] || hl[n % (hl.length || 1)]));
        if (id) return (given[k] = id);
      }
      const m = /^e(\d+)$/.exec(k);
      if (m) {
        const e = events[+m[1]];
        const id = e && (((e.featured || [])[0]) || (hlOnly ? '' : ((e.photos || [])[0] || {}).id || ((e.teaser || [])[0] || {}).id));
        if (id) return (given[k] = id);
      }
      return (given[k] = pool.length ? pool[next++ % pool.length] : '');
    };
  }

  // step 185: iPhone test switches — ?motion=fallback | noclip | svh (comma list; ?motion=off clears). Kept for this tab only.
  const TESTS = (() => {
    let v = '';
    try { const q = new URLSearchParams(location.search).get('motion'); if (q != null) { v = q === 'off' ? '' : q; v ? sessionStorage.setItem('pg_motion_test', v) : sessionStorage.removeItem('pg_motion_test'); } else v = sessionStorage.getItem('pg_motion_test') || ''; } catch (e) {}
    const set = {}; String(v).toLowerCase().split(',').forEach(x => { x = x.trim(); if (/^(fallback|noclip|svh)$/.test(x)) set[x] = true; });
    return set;
  })();
  // fallback: every scroll-linked part plays once by itself (one class from the IntersectionObserver), nothing is tied to the scroll
  const SCROLL_PARTS = '.c1m-dl,.c1m-dr,.c1m-arch,.c1m-outline,.c1m-names,.c1m-hint,.c1m-shade,.c1m-title,.c2m-w1,.c2m-w2,.c2m-w3,.c2m-w4,.c2m-names,.c2m-end,.c3m-cl,.c3m-cr,.c3m-date,.c3m-names,.c3m-m1,.c3m-m2,.c3m-frame,.c4m-sp1,.c4m-sp2,.c4m-sp3,.c4m-photo-reveal,.c4m-names,.c5m-iris,.c5m-ring,.c5m-ring-host,.c5m-names,.c5m-spot,.c5m-bar-top,.c5m-bar-bot,.c5m-credits';
  const TEST_CSS = '.pgm-t-fallback :is(' + SCROLL_PARTS + '){animation:none!important}' +
    '.pgm-t-noclip [class*="-sticky"]{clip-path:none!important}' +
    '.pgm-t-svh .c5m-iris,.pgm-t-svh .c5m-ring-host{width:120svh!important;height:120svh!important;margin:-60svh 0 0 -60svh!important}' +
    '.pgm-t-tag{position:fixed;left:8px;top:calc(env(safe-area-inset-top,0px) + 64px);z-index:2147483000;background:#c00;color:#fff;font:700 11px/1 system-ui,sans-serif;padding:6px 8px;border-radius:6px;pointer-events:none}';

  const INST = new WeakMap();

  function mount(kind, box, data, act, opts) {
    const t = T[kind];
    if (!t) throw new Error('No motion template ' + kind);
    opts = opts || {};
    const tune = opts.tune || {};
    ensureFonts();
    ensureCss();
    acquireGlobalMotionStyle();

    const scroller = opts.scroller || null;
    const notes = (data.notes || []).filter(n => n && n.text);
    R = {
      photo: photoSource(data, tune),
      notes,
      events: (data.events || []).map((e, i) => ({ n: esc(e.name), t: '', ph: 'e' + i, i, name: e.name }))
    };
    if (!R.events.length) R.events = [{ n: 'Our wedding', t: '', ph: 'e0', i: 0, name: '' }];
    S = {
      names: esc(tune.names || data.names || ''),
      date: esc(tune.date != null && tune.date !== '' ? tune.date : [data.date, data.place].filter(Boolean).join(' · '))
    };
    STU = esc(data.studio && data.studio !== 'Your photographer' && !(window.GALLERY && GALLERY.credit === false) ? data.studio : '');
    OV = '';

    let html;
    try { html = t.render(); } finally { R = Object.assign({}, R); }
    const photoFn = R.photo, events = R.events;

    const supportsScrollTimeline = !!(window.CSS && typeof window.CSS.supports === 'function' && window.CSS.supports('animation-timeline: view()'));   // step 184 fix: the style text below is also called CSS, so ask window.CSS

    const root = document.createElement('div');
    const tests = Object.keys(TESTS);
    root.className = 'pgm pgm-' + kind + (supportsScrollTimeline && !TESTS.fallback ? '' : ' pgm-no-tl') + tests.map(t => ' pgm-t-' + t).join('');
    let tag = null;
    if (tests.length) {   // step 185: show which test is on, so screen recordings say it
      if (!document.getElementById('pgmTestCss')) { const st = document.createElement('style'); st.id = 'pgmTestCss'; st.textContent = TEST_CSS; document.head.appendChild(st); }
      tag = document.createElement('div'); tag.className = 'pgm-t-tag'; tag.textContent = 'Test: ' + tests.join(' + '); document.body.appendChild(tag);
    }
    root.innerHTML = html;
    root._fd = t.fd;

    const ovEl = document.createElement('div');
    ovEl.className = 'pgm-ov' + (scroller ? ' in-frame' : '');
    ovEl.innerHTML = OV;

    const bd = document.createElement('div');
    bd.className = 'pgm-bd';

    box.classList.add('pss-box');
    box.classList.toggle('pgm-wide', !scroller);
    box.append(bd, root);
    (opts.ovHost || box).appendChild(ovEl);

    if (!STU) root.querySelectorAll('[data-l="Photographer credit"]').forEach(x => x.remove());

    const hide = new Set((tune.hide || []).map(String));
    const layers = () => [...root.querySelectorAll('[data-l]'), ...ovEl.querySelectorAll('[data-l]')];
    const applyHide = () => layers().forEach(x => x.classList.toggle('pgm-hide', hide.has(slug(x.dataset.l))));
    applyHide();

    const frames = tune.frame || {};
    if (window.PGFrame && Object.keys(frames).length) {
      [...root.querySelectorAll('img[data-slot]'), ...ovEl.querySelectorAll('img[data-slot]')].forEach(x => {
        if (frames[x.dataset.slot]) PGFrame.apply(x, frames[x.dataset.slot]);
      });
    }

    if (tune.motion === 'off' || opts.still || window.pgCalm) {
      root.classList.add('pgm-still', 'pgm-no-tl');
      ovEl.classList.add('pgm-still');
      root.querySelectorAll('[data-observe]').forEach(el => {
        const cls = el.getAttribute('data-observe');
        if (cls) el.classList.add(cls);
      });
    }

    const isDark = () => (opts.dark != null ? !!opts.dark : document.documentElement.getAttribute('data-tkg-theme') === 'dark');
    const recolour = () => {
      const pal = palOf(kind, isDark(), tune);
      paint(root, pal);
      paint(ovEl, pal);
    };
    recolour();
    const mo = opts.dark == null ? new MutationObserver(recolour) : null;
    if (mo) mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tkg-theme'] });

    const cover = photoFn('s58') || photoFn('e0');
    if (cover && window.pgImg) bd.style.backgroundImage = 'url("' + pgImg(cover, 800) + '")';

    // Rule 2: ONE IntersectionObserver adds a class once, and CSS does the rest (zero scroll listeners)
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const cls = entry.target.getAttribute('data-observe');
        if (cls) entry.target.classList.add(cls);
        io.unobserve(entry.target);
      }
    }, { root: scroller || null, threshold: 0.18 });

    root.querySelectorAll('[data-observe]').forEach(el => io.observe(el));

    const pickCap = e => {
      if (!opts.pick) return;
      const s = e.target.closest && e.target.closest('[data-slot]');
      if (!s) return;
      e.preventDefault();
      e.stopPropagation();
      opts.pick(s.dataset.slot, s);
    };
    root.addEventListener('click', pickCap, true);

    function depthOf(x) {
      let d = 0, n = x.parentElement;
      while (n && n !== root && n !== ovEl) {
        if (n.dataset && n.dataset.l) d++;
        n = n.parentElement;
      }
      return d;
    }

    const inst = {
      kind,
      root,
      ov: ovEl,
      act: act || (() => {}),
      events,
      photo: photoFn,
      slots() {
        const out = [], seen = {};
        root.querySelectorAll('[data-slot]').forEach(x => {
          const k = x.dataset.slot;
          if (seen[k]) return;
          seen[k] = 1;
          const l = x.closest('[data-l]');
          out.push({ k, label: l ? l.dataset.l : 'Photo', id: photoFn(k) });
        });
        return out;
      },
      layers() {
        return layers()
          .filter((x, i, a) => a.findIndex(y => y.dataset.l === x.dataset.l) === i)
          .map(x => ({ key: slug(x.dataset.l), name: x.dataset.l, depth: depthOf(x) }));
      },
      refresh() {},
      destroy() {
        io.disconnect();
        if (mo) mo.disconnect();
        root.removeEventListener('click', pickCap, true);
        bd.remove();
        root.remove();
        ovEl.remove();
        box.classList.remove('pgm-wide');
        if (tag) tag.remove();
        releaseGlobalMotionStyle();
      }
    };

    INST.set(root, inst);
    INST.set(ovEl, inst);
    return inst;
  }

  const instOf = el => {
    const r = el && el.closest && el.closest('.pgm, .pgm-ov');
    return r ? INST.get(r) : null;
  };
  const ACT = { r: 'reel', p: 'post', m: 'memory', moments: 'moments', notes: 'notes' };

  window.PGM = {
    ev(el, i) {
      const I = instOf(el);
      if (!I) return;
      const e = I.events[i];
      if (e && e.name) I.act('event', e.name);
    },
    a(el, k) {
      const I = instOf(el);
      if (I) I.act(ACT[k] || k);
    },
    go(el) {
      const I = instOf(el);
      if (!I) return;
      const e = I.root.querySelector('[data-events]');
      if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    c2(el) {
      const cardW = el.firstElementChild ? el.firstElementChild.offsetWidth + 18 : 288;
      const i = Math.round(el.scrollLeft / Math.max(1, cardW));
      const dots = el.parentNode && el.parentNode.querySelectorAll('.c2m-dots i');
      if (!dots) return;
      dots.forEach((d, k) => {
        d.style.background = k === i ? 'var(--acc)' : '#c8b99c';
        d.style.width = d.style.height = (k === i ? 10 : 7) + 'px';
      });
    },
    c3dr(el) {
      const I = instOf(el);
      const dr = I && I.ov.querySelector('[data-c3dr]');
      if (dr) dr.classList.toggle('open');
    }
  };

  const mods = {};
  Object.keys(T).forEach(kind => {
    let live = null;
    mods[kind] = {
      render(box, data, act, opts) {
        if (live) live.destroy();
        live = mount(kind, box, data, act, opts);
        return live;
      },
      destroy() {
        if (live) live.destroy();
        live = null;
      }
    };
  });

  window.PGStoryMotion = {
    kinds: ['c1m', 'c2m', 'c3m', 'c4m', 'c5m'],
    mods,
    mount,
    COLOR_NAMES,
    info: kind => (T[kind] ? { id: kind, name: T[kind].name, venue: T[kind].venue, pal: T[kind].pal, dpal: T[kind].dpal, fd: T[kind].fd, motion: T[kind].motion } : null),
    colors: (kind, dark) => {
      const p = T[kind] && (dark ? T[kind].dpal : T[kind].pal);
      return p ? Object.keys(COLOR_NAMES).filter(k => k in p).map(k => ({ k, name: COLOR_NAMES[k], value: p[k] })) : [];
    }
  };
})();

