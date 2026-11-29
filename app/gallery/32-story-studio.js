// Story Hubs from the Template Studio (step 76): Claude's Story collection (c1–c5) and Gemini's Minimal collection (g1–g3).
// Each template is one long scrolling page drawn from this wedding's own names, events, photos, notes and photographer.
// The template code below comes from the Template Studio (layers prototype); this file adds the bridge to the app:
// - photos: every picture is a numbered "slot" (s58, e0…). The couple can change any slot to any of their wedding photos
//   (Control Panel › Hub layout › the template › Photos, or tap a photo in the editor). Unchosen slots take the cover photos,
//   event highlights and event photos, in that order.
// - the app keeps its own header, bottom bar and Find me button; the template's demo header and bar are left out.
// - tune (saved per template, step 76): { photos: {slot: id}, colors: {light: {var: hex}, dark: {…}}, hide: [layer keys], motion: 'off', names, date }
// - no demo words: blessings come from the wedding's notes, the credit from the photographer (hidden when there is none).
(function pgStoryStudio() {
  'use strict';
  const FONTS = 'https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,wght@0,400;0,500;1,400&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Instrument+Serif:ital@0;1&family=Jost:wght@400;500;600;700&family=Marcellus&family=Parisienne&family=Pinyon+Script&display=swap';
  const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const slug = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

  // ---- what the template code reads while it draws (set by mount() for each drawing) ----
  let S = { names: '', date: '' }, STU = '', R = null, OV = '';
  const MOM = [89, 97, 15, 49, 16, 60, 2, 87, 90, 48, 82, 38];   // the studio's "moment" photos: slots like any other
  const CR = [['r', 'Reel', 'to the beat'], ['p', 'Post', 'snaps to a frame'], ['m', 'Add a moment', 'photos → a little film']];
  const ov = x => { OV += x; return ''; };
  const keyOf = n => (typeof n === 'string' ? n : 's' + n);
  function urlOf(k, w) { const id = R ? R.photo(k) : ''; return id ? (window.pgImg ? pgImg(id, w) : 'https://lh3.googleusercontent.com/d/' + id + '=w' + w) : BLANK; }
  const p = (n, w) => { const k = keyOf(n); return urlOf(k, w || 1200); };
  const img = (n, cls = 'cover', st = '') => { const k = keyOf(n); return `<img src="${urlOf(k, /kb/.test(cls) ? 1400 : 700)}" class="${cls}" style="${st}" alt="" data-slot="${k}" loading="lazy" decoding="async" draggable="false">`; };
  const L = (name, html, tag = 'div', attrs = '') => (name === 'Photographer credit' && !STU ? '' : `<${tag} data-l="${name}" ${attrs}>${html}</${tag}>`);
  const nm = () => S.names.split('&amp;').map(s => s.trim());
  const evs = () => (R ? R.events : []);
  const film = () => '';   // the studio's "Wedding film · playing" label: there is no film here, the photo moves gently
  function parts(type, n = 14) {
    let h = ''; const RN = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < n; i++) {
      const st = `left:${RN(0, 96)}%;animation-duration:${RN(4, 8)}s;animation-delay:${RN(-8, 0)}s;`;
      if (type === 'petal') h += `<i class="pt" style="${st}width:9px;height:12px;border-radius:80% 0 80% 0;background:${['#F2A400', '#E2581F', '#F6C445'][i % 3]}"></i>`;
      else { const c = type === 'neon' ? ['#FFD54A', '#FF3D8B', '#5CE1FF', '#FF9A3D'][i % 4] : '#FFE2A0'; h += `<i class="tw" style="left:${RN(2, 96)}%;top:${RN(2, 95)}%;width:${RN(2, 5)}px;height:${RN(2, 5)}px;background:${c};box-shadow:0 0 8px ${c};animation-delay:${RN(-2, 0)}s"></i>`; }
    }
    return h;
  }
  // the three live previews of Create (Reel, Post, Add a moment)
  function pv(kind, size, rad = '50%') {
    const s = `width:${size}px;height:${size}px;border-radius:${rad}`;
    if (kind === 'm') return `<div class="lp sm" style="${s}">${img(MOM[0], '')}${img(MOM[1], '')}${img(MOM[2], '')}</div>`;
    if (kind === 'r') return `<div class="lp beat" style="${s}">${img(MOM[3])}<div class="bars"><b></b><b></b><b></b><b></b></div></div>`;
    return `<div class="lp snap" style="${s};background:#0002"><div>${img(MOM[4], '')}</div></div>`;
  }
  // blessings: the wedding's own notes; with none yet, an invitation to write the first one
  const noteOf = i => (R && R.notes[i]) || null;
  const Q = i => { const n = noteOf(i); return n ? '“' + esc(String(n.text).slice(0, 140)) + '”' : '“Write the first blessing for the couple.”'; };
  const QA = (i, up) => { const n = noteOf(i); if (!n || !n.name) return ''; const t = '— ' + esc(n.name); return up ? t.toUpperCase() : t; };
  const QL = () => { const l = (R ? R.notes : []).slice(0, 2).map(n => esc(String(n.text).slice(0, 140)) + (n.name ? ' — ' + esc(n.name) : '')); return l.length ? l : ['Write the first blessing for the couple.']; };

  // ======== templates (from the Template Studio) ========
const ARCH="path('M0,420 V104 Q0,20 115,0 Q230,20 230,104 V420Z')";
const C1={id:'c1',src:'Claude',name:'Darbar Invitation',venue:'Palace / haveli / fort',fd:'Pinyon Script',fb:'Jost',hub:'palace',
 pal:{bg:'#F6EEE2',ink:'#2A1712',acc:'#B08A3E',card:'#FFFDF8',acc2:'#6B1B26',nav:'#6B1B26',navInk:'#F6EEE2',navOn:'#6B1B26',hdrInk:'#6B1B26',glass:'#F6EEE2cc'},
 dpal:{bg:'#1D1210',ink:'#F3E6D2',acc:'#C9A24E',card:'#2A1A16',acc2:'#B8434F',nav:'#2A1410',navInk:'#F3E6D2',navOn:'#2A1410',hdrInk:'#F3E6D2',glass:'#2A1A16cc'},
 motion:[['Names in gold','on load','Only the names show; carved doors are closed inside the jharokha.'],['Doors open, camera goes through the arch','scroll 0→600px','Doors swing open (3D), then the arch grows past the screen edges.'],['Invitation unfolds','in view','Each event is one fold of the card; the line glows gold in the middle.'],['Wax seal Create','tap','Seal breaks open into three live previews. For guests and couple.']],
 render(){const E=evs();const J=`background-image:repeating-linear-gradient(45deg,color-mix(in srgb,var(--acc) 18%,transparent) 0 1px,transparent 1px 18px),repeating-linear-gradient(-45deg,color-mix(in srgb,var(--acc) 18%,transparent) 0 1px,transparent 1px 18px)`;
 return `<section data-stage style="height:${844+1240}px;position:relative"><div style="position:sticky;top:0;height:844px;overflow:hidden">
 ${L('Jali pattern','', 'div',`style="position:absolute;inset:0;${J}"`)}
 ${L('Couple names',`<div style="font:400 60px/1 'Pinyon Script';color:var(--acc2)">${nm()[0]}</div><div style="font:italic 22px 'Cormorant Garamond';color:var(--acc);margin:4px 0">&amp;</div><div style="font:400 60px/1 'Pinyon Script';color:var(--acc2)">${nm()[1]||''}</div>`,'div','id="c1n" style="position:absolute;top:100px;left:0;right:0;text-align:center;z-index:3"')}
 <div data-l="Jharokha arch (zooms)" id="c1a" style="position:absolute;left:80px;top:330px;width:230px;height:420px;clip-path:${ARCH};transform-origin:50% 35%">
  ${L('Cover photo',img(58,'cover kb'),'div','style="position:absolute;inset:0"')}
  ${L('Left door',`<div style="position:absolute;inset:24px 16px;border:1px solid #fff3;border-radius:60px 60px 0 0"></div><i style="position:absolute;right:10px;top:50%;width:9px;height:9px;border-radius:50%;background:var(--acc)"></i>`,'div','id="c1dl" style="position:absolute;inset:0 50% 0 0;background:linear-gradient(90deg,#4a0f18,var(--acc2));border-right:1px solid var(--acc);transform-origin:0 50%"')}
  ${L('Right door',`<div style="position:absolute;inset:24px 16px;border:1px solid #fff3;border-radius:60px 60px 0 0"></div><i style="position:absolute;left:10px;top:50%;width:9px;height:9px;border-radius:50%;background:var(--acc)"></i>`,'div','id="c1dr" style="position:absolute;inset:0 0 0 50%;background:linear-gradient(270deg,#4a0f18,var(--acc2));border-left:1px solid var(--acc);transform-origin:100% 50%"')}
 </div>
 ${L('Arch outline',`<svg width="230" height="420" style="overflow:visible"><path d="M1,420 V104 Q1,20 115,1 Q229,20 229,104 V420" fill="none" stroke="currentColor" stroke-width="3"/></svg>`,'div','id="c1o" style="position:absolute;left:80px;top:330px;color:var(--acc);transform-origin:115px 147px;pointer-events:none"')}
 ${L('Film title (after reveal)',`<div style="font:400 44px 'Pinyon Script';color:#F6EEE2">${S.names}</div><div style="font:500 10px Jost;letter-spacing:3px;color:#E9CF8E;margin-top:4px">${S.date.toUpperCase()}</div>`,'div','id="c1t" style="position:absolute;left:0;right:0;bottom:120px;text-align:center;opacity:0;z-index:4"')}
 <div id="c1s" style="position:absolute;inset:auto 0 0 0;height:300px;background:linear-gradient(transparent,#3a0a12dd);opacity:0;z-index:3" data-l="Maroon shade"></div>
 ${L('Hint',`SCROLL TO ENTER ↓`,'div','id="c1h" style="position:absolute;bottom:110px;left:0;right:0;text-align:center;font:600 10px Jost;letter-spacing:3px;color:var(--acc2);animation:pulse 2s infinite"')}
 </div></section>
 <section data-events data-l="Invitation card" style="margin:20px 18px;background:var(--card);border:1px solid var(--acc);padding:22px 18px;position:relative;${J}">
  <div style="position:absolute;inset:8px;border:1px solid color-mix(in srgb,var(--acc) 60%,transparent);pointer-events:none"></div>
  <div data-l="Invitation line" style="text-align:center;font:italic 15px 'Cormorant Garamond';margin-bottom:10px">together with their families request your presence at</div>
  ${E.map((e,i)=>`<div class="fold" data-l="Event · ${e.n}" onclick="PGSS.ev(this,${e.i})" style="display:flex;gap:14px;align-items:center;padding:12px 4px;border-top:1px solid color-mix(in srgb,var(--acc) 40%,transparent);cursor:pointer;transform-origin:top;transition:transform .7s cubic-bezier(.2,.8,.2,1),opacity .7s,background .6s">
   <div style="width:58px;height:74px;flex:none;clip-path:path('M0,74 V26 Q0,6 29,0 Q58,6 58,26 V74Z')">${img(e.ph)}</div>
   <div><div style="font:600 25px 'Cormorant Garamond';color:var(--acc2)">The ${e.n}</div><div style="font:500 10px Jost;letter-spacing:2px;opacity:.75">${e.t.toUpperCase()}</div></div></div>`).join('')}
 </section>
 <section data-l="Create · wax seal" style="text-align:center;padding:26px 0 10px;position:relative;height:330px">
  <div style="font:italic 15px 'Cormorant Garamond';opacity:.8">for guests and the couple</div>
  <div id="c1seal" onclick="this.parentNode.classList.toggle('open')" data-l="Wax seal" style="cursor:pointer;margin:12px auto 0;width:118px;height:118px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#9a2a38,var(--acc2) 60%,#3d0a12);display:grid;place-items:center;color:#F6EEE2;box-shadow:0 10px 24px #6B1B2666,inset 0 0 0 7px #ffffff14;position:relative;z-index:2;transition:transform .4s"><div><div style="font:italic 14px 'Cormorant Garamond'">Add your</div><div style="font:30px 'Pinyon Script';color:#E9CF8E;line-height:.9">moment</div><div style="font:9px Jost;letter-spacing:2px;margin-top:4px;opacity:.8">TAP TO BREAK</div></div></div>
  ${CR.map((x,i)=>`<button data-l="Create · ${x[1]}" class="sealpv" onclick="PGSS.a(this,'${x[0]}')" style="--dx:${[-120,0,120][i]}px;--dy:${[60,120,60][i]}px;position:absolute;left:50%;top:110px;margin-left:-38px;background:none;border:0;cursor:pointer;color:var(--ink);opacity:0;transform:scale(.3);transition:.5s cubic-bezier(.34,1.56,.64,1) ${i*.07}s;display:flex;flex-direction:column;align-items:center;gap:4px">${pv(x[0],76,'14px')}<b style="font-size:11.5px">${x[1]}</b></button>`).join('')}
 </section>
 <style>.open .sealpv{opacity:1!important;transform:translate(var(--dx),var(--dy))!important}.open #c1seal{transform:scale(.7) translateY(-30px)}.fold:not(.in){transform:perspective(700px) rotateX(-70deg);opacity:.15}.fold.in.mid{background:color-mix(in srgb,var(--acc) 16%,transparent)}</style>
 ${L('Blessing card',`<div style="font:italic 16px 'Cormorant Garamond'">${Q(0)}</div><div style="font-size:10px;opacity:.6;margin-top:4px">${QA(0)}</div><div style="font:600 11px Jost;color:var(--acc2);margin-top:10px">Leave a blessing</div>`,'div','style="margin:0 18px;background:var(--card);border:1px solid var(--acc);padding:16px" onclick="PGSS.a(this,\'notes\')"')}
 ${L('Photographer credit',`Photographed by ${STU}`,'div','style="text-align:center;font:italic 14px \'Cormorant Garamond\';opacity:.7;padding:24px 0 110px"')}
 `},
 scroll(vp){const st=vp.querySelector('[data-stage]');if(!st)return;const p=Math.min(1,vp.scrollTop/1240),a=Math.min(1,p/.4),z=Math.max(0,(p-.4)/.6);
  const q=id=>vp.querySelector('#'+id);q('c1dl').style.transform=`perspective(600px) rotateY(${-a*100}deg)`;q('c1dr').style.transform=`perspective(600px) rotateY(${a*100}deg)`;
  const s=1+z*z*3.4;q('c1a').style.transform=`translateY(${-z*230}px) scale(${s})`;q('c1o').style.transform=`translateY(${-z*230}px) scale(${s})`;q('c1o').style.opacity=1-z;
  q('c1n').style.opacity=1-z*1.6;q('c1n').style.transform=`translateY(${-z*80}px)`;q('c1h').style.opacity=1-a;q('c1t').style.opacity=Math.max(0,(z-.75)*4);q('c1s').style.opacity=Math.max(0,(z-.6)*2.5);
  const mid=vp.clientHeight/2;vp.querySelectorAll('.fold').forEach(f=>{const r=f.getBoundingClientRect(),o=vp.getBoundingClientRect(),y=r.top-o.top;f.classList.toggle('in',y<vp.clientHeight*.9);f.classList.toggle('mid',Math.abs(y+r.height/2-mid)<60)})}};

const C2={id:'c2',src:'Claude',name:'Tide Journey',venue:'Beach destination',fd:'Marcellus',fb:'Jost',hub:'home',
 pal:{bg:'#EEE3D0',ink:'#123F4A',acc:'#123F4A',acc2:'#E07A5F',card:'#FFFFFF',nav:'#FFFFFF',navInk:'#123F4A',navOn:'#fff',hdrInk:'#fff',sea:'#123F4A',glass:'#ffffff22'},
 dpal:{bg:'#0B2229',ink:'#E7F1EF',acc:'#7FC4C4',acc2:'#E07A5F',card:'#123039',nav:'#123039',navInk:'#E7F1EF',navOn:'#0B2229',hdrInk:'#fff',sea:'#07181D',glass:'#ffffff22'},
 motion:[['The sea covers everything','on load','Four wave layers rise and fall; names float on the water.'],['Tide goes out','scroll 0→560px','Each wave layer slides down at its own speed and uncovers the film.'],['Walk along the shore','swipe sideways','Events are stops on a sideways path; footprints + shell dots show where you are.'],['Message in a bottle','tap','The bottle bobs; tap it and three live previews float out.']],
 render(){const E=evs();const wave=(y,c,op,id)=>`<svg data-l="Wave layer ${id}" class="c2w" data-k="${id}" viewBox="0 0 390 900" preserveAspectRatio="none" style="position:absolute;left:-10px;width:410px;top:${y}px;height:900px"><path d="M0,30 C60,0 130,60 195,30 C260,0 330,60 390,30 V900 H0Z" fill="${c}" opacity="${op}"/></svg>`;
 return `<section data-stage style="height:${844+1120}px;position:relative"><div style="position:sticky;top:0;height:844px;overflow:hidden;background:var(--sea)">
 ${L('Cover photo',img(17,'cover kb'),'div','style="position:absolute;inset:0"')}
 ${wave(-40,'#1F5A66',.95,1)}${wave(150,'#2A6A78',.95,2)}${wave(330,'#235F6C',.97,3)}${wave(520,'#123F4A',1,4)}
 ${L('Couple names',`<div style="font:56px/1 Marcellus">${nm()[0]}</div><div style="font:40px Marcellus;opacity:.85">&amp; ${nm()[1]||''}</div><div style="font:500 11px Jost;letter-spacing:4px;margin-top:10px;opacity:.8">${S.date.toUpperCase()}</div>`,'div','id="c2n" style="position:absolute;top:330px;left:0;right:0;text-align:center;color:#fff;z-index:3"')}
 <div id="c2e" style="opacity:0;position:absolute;inset:0;z-index:4;pointer-events:none">
  ${L('Foam line',`<svg viewBox="0 0 390 40" width="390" height="40"><path d="M0,20 C60,0 130,40 195,20 C260,0 330,40 390,20 V40H0Z" fill="#fff" opacity=".9"/></svg>`,'div','class="bob" style="position:absolute;bottom:0;left:0"')}
  ${film('top:100px;left:20px')}
  ${L('Film title',`<div style="font:34px Marcellus">${S.names}</div><div style="font-size:12px;opacity:.85">Three days by the sea</div><div onclick="PGSS.go(this)" style="pointer-events:auto;display:inline-block;margin-top:12px;background:#fff;color:#123F4A;padding:9px 18px;border-radius:20px;font:600 12px Jost;cursor:pointer">Begin the journey →</div>`,'div','style="position:absolute;left:24px;bottom:120px;color:#fff"')}
 </div></div></section>
 <section data-events data-l="Shore (sideways journey)" style="padding:30px 0 10px;position:relative">
  <div style="text-align:center;font:26px Marcellus">Along the shore</div>
  ${L('Shell progress dots',E.map((_,i)=>`<i style="display:inline-block;width:${i?7:10}px;height:${i?7:10}px;border-radius:50%;margin:0 4px;background:${i?'#c8b99c':'var(--acc)'}"></i>`).join(''),'div','id="c2dots" style="text-align:center;margin:10px 0"')}
  <div id="c2t" onscroll="PGSS.c2(this)" style="display:flex;gap:18px;overflow-x:auto;scroll-snap-type:x mandatory;padding:10px 60px 20px;scrollbar-width:none">
   ${E.map((e,i)=>`<div data-l="Event · ${e.n}" style="flex:none;width:270px;scroll-snap-align:center;cursor:pointer" onclick="PGSS.ev(this,${e.i})"><div style="height:330px;border-radius:20px;overflow:hidden;box-shadow:0 14px 30px #0003;transform:rotate(${i%2?2:-2}deg)">${img(e.ph)}</div><div style="font:26px Marcellus;margin-top:14px">${e.n}</div><div style="font:500 11px Jost;letter-spacing:2px;opacity:.7">${e.t.toUpperCase()}</div></div>`).join('')}
  </div>
  ${L('Footprints',`<svg width="390" height="40">${Array.from({length:9}).map((_,i)=>`<ellipse cx="${30+i*42}" cy="${20+(i%2?8:-6)}" rx="5" ry="9" fill="#c8b99c" transform="rotate(70 ${30+i*42} ${20+(i%2?8:-6)})"/>`).join('')}</svg>`)}
 </section>
 <section data-l="Create · bottle" id="c2c" style="background:linear-gradient(#EAF1F0,#BFD9DB);margin-top:10px;padding:30px 0 40px;text-align:center;position:relative;color:#123F4A;height:420px;overflow:hidden">
  <div style="font:28px Marcellus">Send a moment</div><div style="font-size:12px;opacity:.7">guests and the couple · tap the bottle</div>
  <div class="bob" data-l="Bottle" onclick="document.getElementById('c2c').classList.toggle('open')" style="cursor:pointer;margin:26px auto 0;width:150px;position:relative;z-index:2"><svg width="150" height="80" viewBox="0 0 150 80"><g transform="rotate(-16 75 40)"><rect x="18" y="16" width="100" height="52" rx="25" fill="#cfe7e4" stroke="#123F4A" stroke-width="1.5"/><rect x="114" y="31" width="26" height="22" rx="4" fill="#b98c5a"/></g></svg></div>
  ${L('Waves',`<svg viewBox="0 0 390 80" width="390" height="80" style="position:absolute;left:0;top:230px"><path d="M0,30 C60,0 130,60 195,30 C260,0 330,60 390,30 V80H0Z" fill="#9CC7CB"/></svg>`)}
  ${CR.map((x,i)=>`<button data-l="Create · ${x[1]}" class="c2pv" onclick="PGSS.a(this,'${x[0]}')" style="--dx:${[-120,0,120][i]}px;position:absolute;left:50%;top:170px;margin-left:-40px;background:none;border:0;cursor:pointer;color:#123F4A;opacity:0;transform:scale(.2);transition:.6s cubic-bezier(.34,1.56,.64,1) ${i*.1}s;display:flex;flex-direction:column;align-items:center;gap:5px">${pv(x[0],80,'16px')}<b style="font-size:11.5px">${x[1]}</b></button>`).join('')}
 </section><style>#c2c.open .c2pv{opacity:1;transform:translate(var(--dx),110px)}</style>
 ${L('Photographer credit',`Photographed by ${STU}`,'div','style="text-align:center;font:13px Marcellus;opacity:.7;padding:24px 0 110px"')}`},
 scroll(vp){const p=Math.min(1,vp.scrollTop/1120);vp.querySelectorAll('.c2w').forEach(w=>{w.style.transform=`translateY(${p*(320+w.dataset.k*160)}px)`});
  const n=vp.querySelector('#c2n');n.style.transform=`translateY(${p*260}px)`;n.style.opacity=1-p*1.3;vp.querySelector('#c2e').style.opacity=Math.max(0,(p-.7)*3.3)}};
function c2dots(t){const i=Math.round(t.scrollLeft/288);document.querySelectorAll('#c2dots i').forEach((d,k)=>{d.style.background=k===i?'var(--acc)':'#c8b99c';d.style.width=d.style.height=(k===i?10:7)+'px'})}

const C3={id:'c3',src:'Claude',name:'Cloud Pages',venue:'Mountain destination',fd:'Instrument Serif',fb:'Jost',hub:'home',
 pal:{bg:'#EEF0EB',ink:'#1E3A2C',acc:'#C9A36B',acc2:'#5D6C70',card:'#FFFFFF',nav:'#1E3A2C',navInk:'#EEF0EB',navOn:'#1E3A2C',hdrInk:'#1E3A2C',glass:'#ffffff99'},
 dpal:{bg:'#101814',ink:'#E6ECE6',acc:'#C9A36B',acc2:'#8A9A9E',card:'#18241D',nav:'#0B120E',navInk:'#E6ECE6',navOn:'#0B120E',hdrInk:'#fff',glass:'#00000044'},
 motion:[['Inside the clouds','on load','Clouds drift slowly; only the date shows.'],['Clouds part, names rise','scroll 0→600px','Clouds slide left/right, mountains move slower (parallax), names rise from the valley.'],['Story pages','swipe up','Each event is one full-screen page with progress bars at the top (like Instagram stories).'],['Drawer from the valley','tap the tab','A mist-coloured drawer slides up with three live previews.']],
 render(){const E=evs();const cl=(x,y,r,k)=>`<g class="c3c" data-d="${k}"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x+r}" cy="${y+10}" r="${r*.8}" fill="#fff"/><circle cx="${x-r}" cy="${y+14}" r="${r*.7}" fill="#fff"/></g>`;
 return `<section data-stage style="height:${844+1200}px;position:relative"><div style="position:sticky;top:0;height:844px;overflow:hidden;background:linear-gradient(#DCE6EA,#EEF0EB)">
 ${L('Mountains (far)',`<svg width="390" height="844"><path d="M0,560 L80,470 L150,520 L230,410 L310,500 L390,450 V844 H0Z" fill="#5D6C70" opacity=".55"/></svg>`,'div','id="c3m1" style="position:absolute;inset:0"')}
 ${L('Mountains (near)',`<svg width="390" height="844"><path d="M0,640 L110,560 L200,620 L290,560 L390,610 V844 H0Z" fill="#1E3A2C"/></svg>`,'div','id="c3m2" style="position:absolute;inset:0"')}
 ${L('Cover photo (in mountain)',img(1,'cover kb'),'div','id="c3f" style="position:absolute;inset:0;clip-path:polygon(0 100%,0 62%,20% 52%,38% 58%,59% 44%,80% 56%,100% 49%,100% 100%);transform:translateY(100%)"')}
 ${L('Clouds',`<svg width="390" height="844" style="overflow:visible">${cl(80,220,90,-1)}${cl(300,300,110,1)}${cl(140,470,120,-1)}${cl(330,560,100,1)}${cl(60,680,110,-1)}${cl(250,760,120,1)}</svg>`,'div','class="c3drift" style="position:absolute;inset:0"')}
 ${L('Couple names',`<div style="font:66px/1 'Instrument Serif'">${nm()[0]}</div><div style="font:italic 50px 'Instrument Serif'">&amp; ${nm()[1]||''}</div>`,'div','id="c3n" style="position:absolute;top:300px;left:0;right:0;text-align:center;color:#1E3A2C;opacity:0"')}
 ${L('Date',S.date.toUpperCase(),'div','id="c3d" style="position:absolute;top:410px;left:0;right:0;text-align:center;font:600 12px Jost;letter-spacing:4px;color:#5D6C70"')}
 </div></section>
 <div data-events></div>
 ${E.map((e,i)=>`<section data-l="Event · ${e.n}" style="height:844px;position:relative;scroll-snap-align:start;color:#fff;overflow:hidden">${img(e.ph,'cover kb')}
  <div style="position:absolute;inset:0;background:linear-gradient(transparent 45%,#000c)"></div>
  <div data-l="Progress bars" style="position:absolute;top:20px;left:16px;right:16px;display:flex;gap:4px">${E.map((_,k)=>`<i style="flex:1;height:3px;border-radius:2px;background:#fff;opacity:${k<=i?1:.35}"></i>`).join('')}</div>
  <div style="position:absolute;left:24px;bottom:290px;font:600 10px Jost;letter-spacing:3px;color:#E9CF8E">PAGE ${i+1}</div>
  <div class="rise" style="position:absolute;left:22px;bottom:220px;font:60px 'Instrument Serif'">${e.n}</div>
  <div data-l="Peek photos" style="position:absolute;left:24px;bottom:146px;display:flex;gap:8px">${[0,1,2,3].map(k=>`<div class="rise" style="width:60px;height:56px;border-radius:8px;overflow:hidden;transition-delay:${.15+k*.07}s">${img('e'+i+'h'+(k+1))}</div>`).join('')}<div onclick="PGSS.ev(this,${e.i})" style="width:60px;height:56px;border-radius:8px;border:1px solid #fff;display:grid;place-items:center;font:600 12px Jost;cursor:pointer">Open</div></div></section>`).join('')}
 <section data-l="Notes page" style="min-height:500px;padding:120px 26px 140px;scroll-snap-align:start">
  <div style="font:44px 'Instrument Serif'">Words for us</div>
  ${QL().map(q=>`<div class="rise" style="font:italic 20px 'Instrument Serif';margin:22px 0;border-left:2px solid var(--acc);padding-left:14px">${q}</div>`).join('')}
  <div style="font-size:11px;opacity:.6;margin-top:40px">Photographed by ${STU}</div></section>
 ${ov(L('Drawer tab',`↑ Make something`,'div','onclick="document.getElementById(\'c3dr\').classList.add(\'open\')" style="pointer-events:auto;position:absolute;bottom:84px;left:50%;transform:translateX(-50%);z-index:41;background:var(--card);color:var(--ink);padding:8px 18px;border-radius:18px 18px 0 0;font:600 12px Jost;cursor:pointer;box-shadow:0 -4px 14px #0002"'))}
 ${ov(`<div id="c3dr" data-l="Create drawer" style="pointer-events:auto;position:absolute;left:0;right:0;bottom:0;height:470px;z-index:45;background:var(--bg);color:var(--ink);font:13px/1.45 Jost,system-ui,sans-serif;border-radius:28px 28px 0 0;padding:16px 22px;transform:translateY(100%);transition:transform .5s cubic-bezier(.2,.9,.2,1);box-shadow:0 -10px 40px #0004">
  <div onclick="this.parentNode.classList.remove('open')" style="width:50px;height:5px;border-radius:3px;background:#5D6C7066;margin:0 auto 18px;cursor:pointer"></div>
  <div style="font:34px 'Instrument Serif'">Make something</div><div style="font-size:12px;opacity:.7">from this wedding · guests and the couple</div>
  <div style="display:flex;justify-content:space-between;margin-top:26px">${CR.map(x=>`<button data-l="Create · ${x[1]}" onclick="PGSS.a(this,'${x[0]}')" style="background:none;border:0;cursor:pointer;color:var(--ink);display:flex;flex-direction:column;align-items:flex-start;gap:7px">${pv(x[0],100,'14px')}<b style="font-size:12.5px">${x[1]}</b><small style="opacity:.65;margin-top:-6px">${x[2]}</small></button>`).join('')}</div></div>`)}
 <style>#c3dr.open{transform:none!important}.c3drift{animation:drift 9s ease-in-out infinite}@keyframes drift{50%{transform:translateX(10px)}}</style>`},
 scroll(vp){const p=Math.min(1,vp.scrollTop/1200),q=id=>vp.querySelector('#'+id);if(!q('c3n'))return;
  vp.querySelectorAll('.c3c').forEach(c=>c.style.transform=`translateX(${c.dataset.d*p*470}px)`);q('c3d').style.opacity=1-p*3;
  q('c3n').style.opacity=Math.min(1,p*2.5)*(1-Math.max(0,(p-.75)*4));q('c3n').style.transform=`translateY(${(1-Math.min(1,p*2))*60}px)`;
  q('c3m1').style.transform=`translateY(${p*40}px)`;q('c3m2').style.transform=`translateY(${p*90}px)`;q('c3f').style.transform=`translateY(${(1-Math.max(0,(p-.45)/.55))*100}%)`;
  const o=Math.max(0,(p-.8)/.2),y=v=>(v*(1-o)).toFixed(1)+'%';q('c3f').style.clipPath=`polygon(0 100%,0 ${y(62)},20% ${y(52)},38% ${y(58)},59% ${y(44)},80% ${y(56)},100% ${y(49)},100% 100%)`}};   // step 114: the mountain edge flattens smoothly (it snapped)


// step 124: Cloud Pages phone opening as a screen-size card, using the step 123 engine unchanged.
C3.card={
 render(){const cl=(x,y,r,k)=>`<g class="pc3-cloud" data-d="${k}"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x+r}" cy="${y+10}" r="${r*.8}" fill="#fff"/><circle cx="${x-r}" cy="${y+14}" r="${r*.7}" fill="#fff"/></g>`;
 return `<section data-stage class="pcard" style="height:calc(var(--pss-vh,100svh) + 1200px);position:relative"><div class="pcard-pin"><div class="pcard-card">
 ${L('Mountains (far)',`<svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" width="100%" height="100%"><path d="M0,560 L80,470 L150,520 L230,410 L310,500 L390,450 V844 H0Z" fill="#5D6C70" opacity=".55"/></svg>`,'div','id="pc3-m1" class="pc3-far"')}
 ${L('Mountains (near)',`<svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" width="100%" height="100%"><path d="M0,640 L110,560 L200,620 L290,560 L390,610 V844 H0Z" fill="#1E3A2C"/></svg>`,'div','id="pc3-m2" class="pc3-near"')}
 ${L('Cover photo (in mountain)',img(1,'cover'),'div','id="pc3-f" class="pc3-frame"')}
 ${L('Clouds',`<svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">${cl(80,220,90,-1)}${cl(300,300,110,1)}${cl(140,470,120,-1)}${cl(330,560,100,1)}${cl(60,680,110,-1)}${cl(250,760,120,1)}</svg>`,'div','class="pc3-clouds"')}
 ${L('Couple names',`<div>${nm()[0]}</div><div class="pc3-amp">&amp; ${nm()[1]||''}</div>`,'div','id="pc3-n" class="pc3-names"')}
 ${L('Date',S.date.toUpperCase(),'div','id="pc3-d" class="pc3-date"')}
 </div></div></section>
 <style>
 .pcard-pin{position:sticky;top:0;height:var(--pss-vh,100svh);padding:10px;box-sizing:border-box;background:#000}
 .pcard-card{position:relative;width:100%;height:100%;border-radius:18px;overflow:hidden;background:linear-gradient(#DCE6EA,#EEF0EB);isolation:isolate}
 .pc3-far,.pc3-near,.pc3-frame,.pc3-clouds{position:absolute;inset:0;pointer-events:none}
 .pc3-far,.pc3-near,.pc3-clouds{will-change:transform,opacity}
 .pc3-frame{clip-path:inset(58% 0 0 0);will-change:clip-path,transform}
 .pc3-frame img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 45%;display:block}
 .pc3-clouds{z-index:3}
 .pc3-names{position:absolute;z-index:4;top:35%;left:0;right:0;text-align:center;color:#1E3A2C;font:66px/1 'Instrument Serif';opacity:0;transform:translateY(60px);pointer-events:none;text-shadow:0 2px 14px #fff8;will-change:transform,opacity}
 .pc3-amp{font-style:italic;font-size:50px}
 .pc3-date{position:absolute;z-index:4;top:49%;left:0;right:0;text-align:center;font:600 12px Jost;letter-spacing:4px;color:#5D6C70;will-change:transform,opacity}
 .pcard-end .pc3-frame{clip-path:inset(0)}.pcard-end .pc3-names{opacity:0;transform:translateY(-18px)}.pcard-end .pc3-date{opacity:0}.pcard-end .pc3-far{transform:translateY(40px)}.pcard-end .pc3-near{transform:translateY(90px)}.pcard-end .pc3-cloud:nth-child(odd){transform:translateX(-235px)}.pcard-end .pc3-cloud:nth-child(even){transform:translateX(235px)}
 </style>`},
 anim(root,scroller,calm){const q=x=>root.querySelector(x),st=q('[data-stage].pcard');if(!st)return null;
  if(calm){root.classList.add('pcard-end');return null}
  const tl=gsap.timeline({scrollTrigger:{trigger:st,scroller:scroller||window,start:'top top',end:'bottom bottom',scrub:.6}});
  tl.to(q('.pc3-far'),{y:40,duration:1,ease:'none'},0)
   .to(q('.pc3-near'),{y:90,duration:1,ease:'none'},0)
   .fromTo(q('.pc3-frame'),{clipPath:'inset(58% 0 0 0)'},{clipPath:'inset(0% 0 0 0)',duration:.72,ease:'power2.out'},.08)
   .to(q('.pc3-clouds'),{x:0,opacity:.96,duration:.85,ease:'none'},0)
   .to(q('.pc3-clouds svg'),{x:0,duration:.85,ease:'none'},0)
   .to(q('.pc3-cloud'),{x:(i,t)=>Number(t.dataset.d)*235,duration:.85,ease:'none'},0)
   .fromTo(q('.pc3-names'),{opacity:0,y:60},{opacity:1,y:0,duration:.4,ease:'power2.out'},.2)
   .to(q('.pc3-date'),{opacity:0,duration:.3,ease:'none'},.7)
   .to(q('.pc3-names'),{opacity:0,y:-18,duration:.25,ease:'none'},.78);
  return tl}
};

const blob=(cx,cy,r,seed,k=9,j=.28)=>{let s=seed*9301,R=()=>{s=(s*9301+49297)%233280;return s/233280};const pts=[];for(let i=0;i<k;i++){const a=2*Math.PI*i/k,rr=r*(1+(R()*2-1)*j);pts.push([cx+rr*Math.cos(a),cy+rr*Math.sin(a)])}
 let d='';for(let i=0;i<k;i++){const a=pts[i],b=pts[(i+1)%k],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];d+=i?`Q${a[0].toFixed(1)},${a[1].toFixed(1)} ${m[0].toFixed(1)},${m[1].toFixed(1)} `:`M${m[0].toFixed(1)},${m[1].toFixed(1)} `}
 const a=pts[0],m=[(pts[0][0]+pts[1][0])/2,(pts[0][1]+pts[1][1])/2];return d+`Q${a[0].toFixed(1)},${a[1].toFixed(1)} ${m[0].toFixed(1)},${m[1].toFixed(1)}Z`};
const C4={id:'c4',src:'Claude',name:'Haldi Splash',venue:'Farmhouse / garden day wedding',fd:'Parisienne',fb:'Jost',hub:'flower',
 pal:{bg:'#F3EEE3',ink:'#2E2A22',acc:'#C0643B',acc2:'#55623A',card:'#FFFFFF',nav:'#55623A',navInk:'#F3EEE3',navOn:'#fff',hdrInk:'#55623A',glass:'#F3EEE3cc'},
 dpal:{bg:'#1D1B14',ink:'#F0E9DA',acc:'#E07A4E',acc2:'#9BAA72',card:'#2A271E',nav:'#2A271E',navInk:'#F0E9DA',navOn:'#1D1B14',hdrInk:'#F0E9DA',glass:'#2A271Ecc'},
 motion:[['Names written by hand','on load 2s','Script names draw in left-to-right; tiny colour drops fall like powder.'],['Colour splashes open the photo','scroll 0→560px','Turmeric, gulaal and leaf-green splashes grow; the photo is inside them until they join.'],['Collage settles','in view','Scattered prints drift into place; the film plays in a splash-shaped window.'],['Peel a sticker','tap','Each Create option is a sticker with a live preview; tap to peel.']],
 render(){const E=evs(),S3=[[120,300,140,1,'#E8B931'],[280,420,150,2,'#E46E8C'],[150,560,120,3,'#55623A']];
 return `<section data-stage style="height:${844+1120}px;position:relative"><div style="position:sticky;top:0;height:844px;overflow:hidden">
 ${L('Colour drops',[[60,200,8,'#E8B931'],[320,260,6,'#E46E8C'],[90,620,7,'#55623A'],[300,680,9,'#E8B931'],[200,150,5,'#E46E8C']].map(([x,y,r,c])=>`<svg style="position:absolute;left:${x-r*2}px;top:${y-r*2}px" width="${r*4}" height="${r*4}" class="bob"><path d="${blob(r*2,r*2,r,x)}" fill="${c}"/></svg>`).join(''))}
 <svg data-l="Splash reveal (photo in splashes)" width="390" height="844" style="position:absolute;inset:0"><defs><clipPath id="c4clip">${S3.map(([x,y,r,s])=>`<path class="c4b" d="${blob(x,y,r,s)}" style="transform-origin:${x}px ${y}px;transform:scale(0)"/>`).join('')}</clipPath></defs>
  <image href="${p(26)}" width="390" height="844" preserveAspectRatio="xMidYMid slice" clip-path="url(#c4clip)"/>
  ${S3.map(([x,y,r,s,c])=>`<path class="c4b" d="${blob(x,y,r*1.05,s)}" fill="none" stroke="${c}" stroke-width="10" opacity=".75" style="transform-origin:${x}px ${y}px;transform:scale(0)"/>`).join('')}</svg>
 ${L('Couple names (handwritten)',`<div><span class="hand" style="font:72px/1.1 Parisienne;color:var(--acc)">${nm()[0]}</span></div><div><span class="hand" style="font:54px/1.1 Parisienne;color:var(--acc2);animation-delay:.7s">&amp; ${nm()[1]||''}</span></div><div style="font:600 10px Jost;letter-spacing:3px;color:var(--acc2);margin-top:10px">A DAY IN THE GARDEN · ${S.date.toUpperCase()}</div>`,'div','id="c4n" style="position:absolute;top:340px;left:0;right:0;text-align:center"')}
 </div></section>
 <section data-l="Collage" style="position:relative;height:620px;margin-top:-120px">
  ${[[28,20,10,150,190,-6],[86,220,0,150,200,5],[29,30,420,160,180,4],[9,210,440,160,190,-5]].map(([n,x,y,w,h,r],i)=>`<div data-l="Collage print ${i+1}" class="scat" style="--r:${r}deg;--sx:${[-90,90,-80,100][i]}px;--sy:${[-60,-80,60,70][i]}px;position:absolute;left:${x}px;top:${y}px;width:${w+12}px;padding:6px 6px 24px;background:#fff;box-shadow:0 8px 20px #0002">${img(n,'cover','height:'+h+'px')}</div>`).join('')}
  <div data-l="Cover photo (splash window)" style="position:absolute;left:85px;top:170px;width:220px;height:280px;clip-path:path('${blob(110,140,125,7,11,.15)}');z-index:2">${img(26,'cover kb')}</div>
  ${film('top:410px;left:136px;z-index:3')}
 </section>
 <section data-events data-l="Sticker events" style="padding:10px 16px 20px"><div style="font:44px Parisienne;color:var(--acc2);margin-left:6px">Our days</div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:10px">${E.map((e,i)=>{const c=['#E8B931','#55623A','#E46E8C','#C0643B','#55623A'][i%5];return `<div data-l="Event · ${e.n}" class="rise bob" onclick="PGSS.ev(this,${e.i})" style="animation-delay:${i*.3}s;transition-delay:${(i%2)*.1}s;transform:rotate(${i%2?4:-4}deg);background:#fff;border:3px solid ${c};border-radius:16px;padding:8px;position:relative;cursor:pointer"><i style="position:absolute;top:-10px;left:50px;width:60px;height:18px;background:${c};opacity:.6;transform:rotate(-8deg)"></i><div style="height:130px;border-radius:10px;overflow:hidden">${img(e.ph)}</div><div style="text-align:center;font:26px Parisienne;color:${c}">${e.n}</div></div>`}).join('')}</div></section>
 <section data-l="Create · sticker sheet" style="margin:10px 16px;background:var(--card);border:1px solid #e5dccb;border-radius:18px;padding:16px"><div style="font:36px Parisienne;color:var(--acc2)">Make something</div><div style="font-size:11px;opacity:.6">guests and the couple · tap a sticker to peel it</div>
  <div style="display:flex;justify-content:space-around;margin-top:14px">${CR.map(x=>`<button data-l="Create · ${x[1]}" class="peel" onclick="this.classList.toggle('pl');PGSS.a(this,'${x[0]}')" style="background:#fff;border:2px dashed var(--acc);border-radius:16px;padding:6px 6px 8px;cursor:pointer;color:var(--ink);display:flex;flex-direction:column;align-items:center;gap:4px;transition:.4s;position:relative">${pv(x[0],78,'12px')}<b style="font-size:11.5px">${x[1]}</b><i class="corner"></i></button>`).join('')}</div></section>
 <style>.hand{display:inline-block;clip-path:inset(0 100% 0 0);animation:hand 1.6s ease forwards}@keyframes hand{to{clip-path:inset(0 0 0 0)}}
 .scat{transition:transform 1s cubic-bezier(.34,1.3,.64,1);transform:translate(var(--sx),var(--sy)) rotate(calc(var(--r)*3))}.scat.in{transform:rotate(var(--r))}
 .peel .corner{position:absolute;right:-2px;bottom:-2px;width:18px;height:18px;background:linear-gradient(135deg,transparent 50%,#e9dcc6 50%);border-radius:0 0 14px 0}.peel.pl{transform:rotate(-6deg) translateY(-8px);box-shadow:0 12px 20px #0003}</style>
 ${L('Photographer credit',`Photographed by ${STU}`,'div','style="text-align:center;font:22px Parisienne;color:var(--acc2);padding:20px 0 110px"')}`},
 scroll(vp){const p=Math.min(1,vp.scrollTop/1120);vp.querySelectorAll('.c4b').forEach((b,i)=>b.style.transform=`scale(${Math.max(0,p*2.6-(i%3)*.25)})`);
  const n=vp.querySelector('#c4n');if(n){n.style.opacity=1-p*1.6;n.style.transform=`translateY(${-p*120}px)`}
  vp.querySelectorAll('.scat').forEach(s=>{const r=s.getBoundingClientRect(),o=vp.getBoundingClientRect();s.classList.toggle('in',r.top-o.top<vp.clientHeight*.8)})}};

const C5={id:'c5',src:'Claude',name:'Cinema Chapters',venue:'5-star ballroom · party plot · reception',fd:'Bodoni Moda',fb:'Jost',hub:'chand',
 pal:{bg:'#0F0E0D',ink:'#F4EDE2',acc:'#D8C197',acc2:'#C98B7A',card:'#1C1A18',nav:'#24211E',navInk:'#D8C197',navOn:'#0F0E0D',hdrInk:'#D8C197',glass:'#ffffff10'},
 dpal:{bg:'#000',ink:'#F4EDE2',acc:'#D8C197',acc2:'#C98B7A',card:'#141210',nav:'#1a1816',navInk:'#D8C197',navOn:'#000',hdrInk:'#D8C197',glass:'#ffffff10'},
 motion:[['One spotlight in the dark','on load','A warm spotlight fades up; names inside; gold dust floats.'],['Iris opens','scroll 0→560px','The circle of light grows like a camera iris and shows the film.'],['Letterbox','end of reveal','Black bars slide in; credits fade in like a film opening.'],['Chapters','scroll','Each event = full-screen title card (roman numeral) + a film strip that keeps moving.'],['Clapperboard Create','tap','The arm snaps shut and the three live previews open.']],
 render(){const E=evs(),RN=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
 return `<section data-stage style="height:${844+1120}px;position:relative"><div style="position:sticky;top:0;height:844px;overflow:hidden;background:#000">
 ${L('Spotlight','', 'div','id="c5g" style="position:absolute;left:25px;top:250px;width:340px;height:340px;border-radius:50%;background:radial-gradient(#D8C19766,transparent 70%)"')}
 ${L('Gold dust',parts('glow',26),'div','style="position:absolute;inset:0"')}
 ${L('Cover photo (iris)',`<div id="c5fi" style="position:absolute;left:365px;top:138px;width:390px;height:844px;will-change:transform">${img(83,'cover kb')}</div>`,'div','id="c5f" style="position:absolute;left:50%;top:50%;width:1120px;height:1120px;margin:-560px 0 0 -560px;border-radius:50%;overflow:hidden;transform:scale(.001);will-change:transform"')}
 ${L('Iris ring',`<div id="c5r" style="width:1120px;height:1120px;border-radius:50%;border:2px solid #D8C19788;box-sizing:border-box;transform:scale(.001);will-change:transform"></div>`,'div','style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)"')}
 ${L('Couple names',`<div style="font:500 40px Bodoni Moda;letter-spacing:8px">${nm()[0].toUpperCase()}</div><div style="font:italic 18px Bodoni Moda;color:#D8C197">&amp;</div><div style="font:500 40px Bodoni Moda;letter-spacing:8px">${(nm()[1]||'').toUpperCase()}</div><div style="font:600 9px Jost;letter-spacing:4px;color:#D8C197;margin-top:14px">A FILM IN ${E.length} CHAPTER${E.length>1?'S':''}</div>`,'div','id="c5n" style="position:absolute;top:340px;left:0;right:0;text-align:center;color:#F4EDE2"')}
 ${L('Letterbox top','', 'div','id="c5lt" style="position:absolute;top:0;left:0;right:0;height:200px;background:#000;z-index:3;transform:scaleY(0);transform-origin:top;will-change:transform"')}
 ${L('Letterbox bottom','', 'div','id="c5lb" style="position:absolute;bottom:0;left:0;right:0;height:200px;background:#000;z-index:3;transform:scaleY(0);transform-origin:bottom;will-change:transform"')}
 ${L('Opening credits',`<div style="font:italic 30px Bodoni Moda;color:#F4EDE2">${S.names}</div><div style="font:500 9px Jost;letter-spacing:3px;color:#D8C197;margin-top:6px">${S.date.toUpperCase()}</div>`,'div','id="c5t" style="position:absolute;bottom:150px;left:0;right:0;text-align:center;z-index:4;opacity:0"')}
 </div></section>
 <div data-events></div>
 ${E.map((e,i)=>`<section data-l="Event · ${e.n}" style="padding:80px 0 40px;text-align:center;background:#000;color:#F4EDE2">
  <div class="rise" style="font:600 11px Jost;letter-spacing:6px;color:#D8C197">CHAPTER</div><div class="rise" style="font:110px/1 Bodoni Moda;color:#D8C197;transition-delay:.1s">${RN[i]}</div>
  <div class="rise" style="font:italic 46px Bodoni Moda;transition-delay:.2s">${e.n}</div><div class="rise" style="font-size:11px;color:#D8C197;opacity:.8;transition-delay:.25s">${e.t}</div>
  <div data-l="Film strip (moving)" style="margin-top:34px;background:#211E1B;padding:14px 0;overflow:hidden;position:relative;border-top:6px dashed #000;border-bottom:6px dashed #000" onclick="PGSS.ev(this,${e.i})"><div class="pss-strip" style="display:flex;gap:8px;width:max-content;animation-duration:${18+i}s">${[...Array(2)].map(()=>[0,1,2,3,4].map(k=>`<div style="width:100px;height:130px">${img(k?'e'+i+'h'+k:e.ph)}</div>`).join('')).join('')}</div></div></section>`).join('')}
 <section data-l="Create · clapperboard" id="c5c" style="background:#000;color:#F4EDE2;text-align:center;padding:40px 0 30px">
  <div onclick="document.getElementById('c5c').classList.toggle('open')" style="cursor:pointer;width:170px;margin:0 auto;position:relative" data-l="Clapperboard"><div id="c5arm" style="height:34px;background:repeating-linear-gradient(110deg,#D8C197 0 18px,#0F0E0D 18px 34px);border-radius:4px;transform-origin:0 100%;transform:rotate(-22deg);transition:transform .25s"></div><div style="height:90px;background:#211E1B;border:1px solid #D8C197;border-radius:4px;display:grid;place-items:center;font:italic 22px Bodoni Moda">Your cut</div></div>
  <div style="font-size:11px;color:#D8C197;margin-top:10px">guests and the couple · tap the board</div>
  <div class="cpv" style="display:flex;justify-content:center;gap:16px;margin-top:20px">${CR.map(x=>`<button data-l="Create · ${x[1]}" onclick="PGSS.a(this,'${x[0]}')" style="background:none;border:0;cursor:pointer;color:#F4EDE2;display:flex;flex-direction:column;align-items:center;gap:6px">${pv(x[0],86,'6px')}<b style="font-size:11.5px">${x[1]}</b></button>`).join('')}</div>
  <div data-l="Toast note" style="margin:26px 20px 0;border:1px solid #D8C197;padding:16px"><div style="font:italic 16px Bodoni Moda">${Q(0)}</div><div style="font-size:10px;color:#D8C197;margin-top:4px">${QA(0)}</div><div style="font:600 10px Jost;letter-spacing:2px;color:#C98B7A;margin-top:10px">RAISE A TOAST · LEAVE A NOTE</div></div>
  <div style="font:500 9px Jost;letter-spacing:3px;color:#D8C197;padding:28px 0 100px">PHOTOGRAPHED BY ${STU.toUpperCase()}</div></section>
 <style>.pss-strip{animation:pss-strip linear infinite}@keyframes pss-strip{to{transform:translateX(-50%)}}.cpv{max-height:0;overflow:hidden;opacity:0;transition:.5s}#c5c.open .cpv{max-height:200px;opacity:1}#c5c.open #c5arm{transform:none}</style>`},
 scroll(vp){const p=Math.min(1,vp.scrollTop/1120),q=id=>vp.querySelector('#'+id);if(!q('c5f'))return;const r=p*560;
  const s=Math.max(.001,r/560);q('c5f').style.transform=`scale(${s})`;q('c5fi').style.transform=`scale(${1/s})`;q('c5r').style.transform=`scale(${s})`;q('c5r').parentNode.style.opacity=p<.95?1:0;   // clean-up: scale, not clip-path — smooth on phones
  q('c5n').style.opacity=1-p*1.8;q('c5g').style.opacity=1-p;const lb=Math.max(0,(p-.75)*4);q('c5lt').style.transform=q('c5lb').style.transform=`scaleY(${lb})`;q('c5t').style.opacity=Math.max(0,(p-.85)*6.6)}};
// step 123: Cinema Chapters' phone opening as a screen-size CARD (Deepak's Test C, 29 Nov — smooth on iPhone).
// The card is the screen (10 px edge); every effect stays inside it; the photo stays put and a circle opens over it.
// GSAP ScrollTrigger drives it (self-hosted in app/vendor/gsap, approved by Deepak). Only on phones: the laptop keeps its wide design.
C5.card={
 render(){const E=evs();return `<section data-stage class="pcard" style="height:calc(var(--pss-vh,100svh) + 1100px);position:relative"><div class="pcard-pin"><div class="pcard-card">
 ${L('Spotlight','','div','class="pc5-spot"')}
 ${L('Gold dust',parts('glow',26),'div','style="position:absolute;inset:0;pointer-events:none"')}
 ${L('Cover photo (iris)',img(83,'cover'),'div','class="pc5-frame"')}
 ${L('Couple names',`<div style="font:500 40px Bodoni Moda;letter-spacing:8px">${nm()[0].toUpperCase()}</div><div style="font:italic 18px Bodoni Moda;color:#D8C197">&amp;</div><div style="font:500 40px Bodoni Moda;letter-spacing:8px">${(nm()[1]||'').toUpperCase()}</div><div style="font:600 9px Jost;letter-spacing:4px;color:#D8C197;margin-top:14px">A FILM IN ${E.length} CHAPTER${E.length>1?'S':''}</div>`,'div','class="pc5-names"')}
 ${L('Letterbox top','','div','class="pc5-bar pc5-bt"')}
 ${L('Letterbox bottom','','div','class="pc5-bar pc5-bb"')}
 ${L('Opening credits',`<div style="font:italic 30px Bodoni Moda;color:#F4EDE2">${S.names}</div><div style="font:500 9px Jost;letter-spacing:3px;color:#D8C197;margin-top:6px">${S.date.toUpperCase()}</div>`,'div','class="pc5-cred"')}
 </div></div></section>
 <style>.pcard-pin{position:sticky;top:0;height:var(--pss-vh,100svh);padding:10px;box-sizing:border-box;background:#000}
 .pcard-card{position:relative;width:100%;height:100%;border-radius:18px;overflow:hidden;background:#000;isolation:isolate}
 .pc5-spot{position:absolute;left:50%;top:50%;width:340px;height:340px;margin:-170px 0 0 -170px;border-radius:50%;background:radial-gradient(#D8C19766,transparent 70%);pointer-events:none;will-change:transform,opacity}
 .pc5-frame{position:absolute;inset:0;clip-path:circle(18% at 50% 50%);transform:scale(.92);will-change:clip-path,transform}
 .pc5-frame img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 30%;display:block}
 .pc5-names{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#F4EDE2;pointer-events:none;z-index:2;text-shadow:0 4px 20px #000a;will-change:transform,opacity}
 .pc5-bar{position:absolute;left:0;right:0;height:13%;background:#000;z-index:3;pointer-events:none;will-change:transform}
 .pc5-bt{top:0;transform:translateY(-101%)}.pc5-bb{bottom:0;transform:translateY(101%)}
 .pc5-cred{position:absolute;left:0;right:0;bottom:calc(13% + 18px);text-align:center;z-index:4;opacity:0;transform:translateY(16px);pointer-events:none;will-change:transform,opacity}
 .pcard-end .pc5-frame{clip-path:none;transform:none}.pcard-end .pc5-names,.pcard-end .pc5-spot{opacity:0}.pcard-end .pc5-bar{transform:none}.pcard-end .pc5-cred{opacity:1;transform:none}</style>`},
 anim(root,scroller,calm){const q=x=>root.querySelector(x),st=q('[data-stage].pcard');if(!st)return null;
  if(calm){root.classList.add('pcard-end');return null}
  const tl=gsap.timeline({scrollTrigger:{trigger:st,scroller:scroller||window,start:'top top',end:'bottom bottom',scrub:.6}});
  tl.to(q('.pc5-spot'),{scale:1.45,opacity:.15,duration:.35,ease:'power1.out'},0)
   .fromTo(q('.pc5-frame'),{clipPath:'circle(18% at 50% 50%)',scale:.92},{clipPath:'circle(76% at 50% 50%)',scale:1,duration:.65,ease:'power2.out'},.08)
   .to(q('.pc5-names'),{opacity:0,y:-22,duration:.4,ease:'power1.inOut'},.15)
   .to([q('.pc5-bt'),q('.pc5-bb')],{y:0,duration:.3,ease:'power2.out'},.62)
   .to(q('.pc5-cred'),{opacity:1,y:0,duration:.3,ease:'power2.out'},.72);
  return tl}};
// step 123: GSAP loads only when a card opening is shown (self-hosted, no CDN)
let GSAPP=null;
const loadGsap=()=>GSAPP||(GSAPP=(window.gsap&&window.ScrollTrigger)?Promise.resolve():new Promise((ok,bad)=>{const add=(src,next)=>{const x=document.createElement('script');x.src=src;x.onload=next;x.onerror=()=>{GSAPP=null;bad(new Error('gsap'))};document.head.appendChild(x)};
  add('/app/vendor/gsap/gsap.min.js',()=>add('/app/vendor/gsap/ScrollTrigger.min.js',()=>{gsap.registerPlugin(ScrollTrigger);ScrollTrigger.config({ignoreMobileResize:true});ok()}))}));
const G1={id:'g1',col:'gemini',src:'Gemini',name:'Heritage Courtyard · Dusk',venue:'Historic haveli · evening courtyard',fd:'Cormorant Garamond',fb:'Jost',hub:'palace',
 pal:{bg:'#F6F2EC',ink:'#1E1B18',acc:'#B8925A',card:'#EFE8DC',acc2:'#7A5A32',nav:'#171C26',navInk:'#F9F7F3',navOn:'#171C26',hdrInk:'#1E1B18',glass:'#F6F2ECb8'},
 dpal:{bg:'#12151C',ink:'#F9F7F3',acc:'#CFA86E',card:'#1B202B',acc2:'#E5C38E',nav:'#0B0D12',navInk:'#F9F7F3',navOn:'#0B0D12',hdrInk:'#F9F7F3',glass:'#12151Cb8'},
 motion:[
   ['Architectural Aperture','scroll 0→440px','A 1px antique-brass keyhole arch expands smoothly from center, unveiling the muted wedding film.'],
   ['Dusk Luminance Shift','scroll 360→780px','Background shifts continuously from sunlit limestone (#F6F2EC) into twilight indigo (#171C26).'],
   ['Plumb Line & Stagger','in view · 0.9s','A 1px brass thread draws downward; borderless event frames glide upward 18px with zero bounce.'],
   ['Editorial Create Bar','live micro-previews','Frosted hairline strip with subtle beat pulse, gallery mat snap, and gentle cross-dissolve.']
 ],
 render(){const E=evs();
 const f1=E[0]||{n:'Celebration',t:'Day 1',ph:58};
 return `
 <section data-stage style="height:${844+880}px;position:relative">
  <div id="g1bg" style="position:sticky;top:0;height:844px;overflow:hidden;background:var(--bg);transition:background .25s linear">
   ${L('Couple names (opening)',`<div style="font:400 10px Jost;letter-spacing:3.5px;color:var(--acc);margin-bottom:10px">YOU ARE INVITED TO CELEBRATE</div><div style="font:500 44px/1.04 'Cormorant Garamond';letter-spacing:-0.02em;color:var(--ink)">${nm()[0]}</div><div style="font:italic 22px 'Cormorant Garamond';color:var(--acc);margin:2px 0">&amp;</div><div style="font:500 44px/1.04 'Cormorant Garamond';letter-spacing:-0.02em;color:var(--ink)">${nm()[1]||''}</div><div style="font:500 10px Jost;letter-spacing:2.6px;color:var(--ink);opacity:.65;margin-top:14px">${S.date.toUpperCase()}</div>`,'div','id="g1n" style="position:absolute;top:116px;left:24px;right:24px;text-align:center;z-index:3"')}
   <div data-l="Keyhole arch aperture" id="g1a" style="position:absolute;left:55px;top:338px;width:280px;height:440px;border-radius:140px 140px 16px 16px;overflow:hidden;border:1px solid var(--acc);transform-origin:50% 42%;box-shadow:0 24px 60px #00000018">
    ${L('Cover photo (muted loop)',img(58,'cover kb'),'div','style="position:absolute;inset:0"')}
    <div style="position:absolute;inset:0;background:linear-gradient(180deg,transparent 58%,#0d101799)"></div>
    ${film(58,'bottom:14px;left:14px')}
   </div>
   ${L('Scroll cue','SCROLL TO ENTER','div','id="g1h" style="position:absolute;bottom:92px;left:0;right:0;text-align:center;font:500 9px Jost;letter-spacing:3px;color:var(--acc)"')}
  </div>
 </section>
 <section id="g1dusk" data-l="Dusk Courtyard Story" style="background:#171C26;color:#F9F7F3;padding:44px 0 110px;position:relative">
  <div data-l="Brass plumb line" style="position:absolute;left:50%;top:0;bottom:140px;width:1px;background:linear-gradient(180deg,#B8925A,#B8925A33 85%,transparent);pointer-events:none"></div>
  <div style="text-align:center;padding:0 24px 36px;position:relative;z-index:2">
   <div style="display:inline-block;background:#171C26;padding:6px 14px">
    <div style="font:500 9.5px Jost;letter-spacing:3px;color:#CFA86E">THE CELEBRATIONS</div>
    <div style="font:italic 26px 'Cormorant Garamond';color:#F9F7F3;margin-top:4px">Moments under the evening sky</div>
   </div>
  </div>
  <div data-events data-l="Staggered chapters" style="padding:0 22px;position:relative;z-index:2">
   ${E.length===1?`
    <div class="rise" data-l="Event · ${f1.n}" onclick="PGSS.ev(this,${f1.i})" style="cursor:pointer;background:#1F2533;border:0.5px solid #CFA86E55;border-radius:18px;overflow:hidden">
     <div style="height:260px;overflow:hidden">${img(f1.ph,'cover kb')}</div>
     <div style="padding:18px 20px;display:flex;justify-content:space-between;align-items:baseline">
      <div style="font:500 24px 'Cormorant Garamond';color:#F9F7F3">${f1.n}</div>
      <div style="font:500 10px Jost;letter-spacing:1.8px;color:#CFA86E">${f1.t.toUpperCase()}</div>
     </div>
    </div>
   `:`
    ${E.length>6?`<div data-l="Chapter index rail" style="display:flex;gap:8px;overflow-x:auto;padding-bottom:18px;margin-bottom:10px;scrollbar-width:none">${E.map((e,i)=>`<span onclick="PGSS.ev(this,${e.i})" style="flex:none;padding:6px 12px;border-radius:20px;border:0.5px solid #CFA86E55;background:#171C26;font:500 10px Jost;letter-spacing:1px;color:#E5C38E;cursor:pointer">${e.n}</span>`).join('')}</div>`:''}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start">
     ${E.map((e,i)=>`<div class="rise" data-l="Event · ${e.n}" onclick="PGSS.ev(this,${e.i})" style="cursor:pointer;margin-top:${i%2?28:0}px;transition-delay:${Math.min(i,5)*.08}s">
      <div style="height:196px;border-radius:14px;overflow:hidden;border:0.5px solid #CFA86E44;box-shadow:0 14px 30px #0004">${img(e.ph,'cover')}</div>
      <div style="padding:10px 4px 0">
       <div style="font:500 19px/1.15 'Cormorant Garamond';color:#F9F7F3">${e.n}</div>
       <div style="font:400 10px Jost;letter-spacing:1.2px;color:#CFA86E;margin-top:3px">${e.t}</div>
      </div>
     </div>`).join('')}
    </div>
   `}
  </div>
  <div data-l="Quiet Create Bar" style="margin:44px 20px 0;padding:12px;border-radius:18px;background:#ffffff0a;backdrop-filter:blur(14px);border:0.5px solid #CFA86E44;position:relative;z-index:2">
   <div style="font:500 9px Jost;letter-spacing:2.5px;color:#CFA86E;text-align:center;margin-bottom:10px">CONTRIBUTE TO THE GALLERY</div>
   <div style="display:flex;gap:8px">
    ${CR.map(x=>`<button data-l="Create · ${x[1]}" onclick="PGSS.a(this,'${x[0]}')" style="flex:1;background:#171C26cc;border:0.5px solid #CFA86E33;border-radius:12px;padding:8px 6px;display:flex;flex-direction:column;align-items:center;gap:6px;color:#F9F7F3;cursor:pointer">${pv(x[0],34,'8px')}<span style="font:500 10px Jost;letter-spacing:.4px">${x[1]}</span></button>`).join('')}
   </div>
  </div>
  <div data-l="Root Moment Contact Sheet" style="margin-top:44px;position:relative;z-index:2">
   <div style="padding:0 22px 12px;display:flex;justify-content:space-between;align-items:baseline">
    <div style="font:500 22px 'Cormorant Garamond';color:#F9F7F3">Root Moment</div>
    <div onclick="PGSS.a(this,'moments')" style="font:500 10px Jost;letter-spacing:1.8px;color:#CFA86E;cursor:pointer">VIEW FEED →</div>
   </div>
   <div style="display:grid;grid-template-columns:1.25fr 1fr;gap:4px;padding:0 20px">
    <div onclick="PGSS.a(this,'moments')" style="height:224px;border-radius:12px 0 0 12px;overflow:hidden;cursor:pointer">${img(MOM[0],'cover')}</div>
    <div style="display:grid;grid-template-rows:1fr 1fr;gap:4px;height:224px">
     <div onclick="PGSS.a(this,'moments')" style="border-radius:0 12px 0 0;overflow:hidden;cursor:pointer">${img(MOM[1],'cover')}</div>
     <div onclick="PGSS.a(this,'moments')" style="border-radius:0 0 12px 0;overflow:hidden;cursor:pointer">${img(MOM[5],'cover')}</div>
    </div>
   </div>
  </div>
  <div data-l="Guest Blessing" style="margin:44px 28px 0;text-align:center;position:relative;z-index:2">
   <div style="width:28px;height:0.5px;background:#CFA86E;margin:0 auto 14px"></div>
   <div style="font:italic 20px/1.4 'Cormorant Garamond';color:#F9F7F3">${Q(0)}</div>
   <div style="font:400 10px Jost;letter-spacing:2px;color:#CFA86E;margin-top:8px">${QA(0,1)}</div>
   <div onclick="PGSS.a(this,'notes')" style="display:inline-block;margin-top:14px;font:500 10px Jost;letter-spacing:2px;color:#F9F7F3;border-bottom:0.5px solid #CFA86E;padding-bottom:3px;cursor:pointer">LEAVE A BLESSING</div>
  </div>
  <div data-l="Photographer credit" style="text-align:center;margin-top:42px;font:400 9.5px Jost;letter-spacing:2.6px;color:#CFA86E;opacity:.85">PHOTOGRAPHED BY ${STU.toUpperCase()}</div>
 </section>
 `},
 scroll(vp){
  const p=Math.min(1,vp.scrollTop/880),q=id=>vp.querySelector('#'+id);
  if(!q('g1a'))return;
  const sc=1+p*0.42,ty=-p*160;
  q('g1a').style.transform=`translateY(${ty}px) scale(${sc})`;
  q('g1a').style.borderRadius=`${Math.max(0,140*(1-p))}px ${Math.max(0,140*(1-p))}px ${Math.max(0,16*(1-p))}px ${Math.max(0,16*(1-p))}px`;
  q('g1n').style.opacity=Math.max(0,1-p*1.9);
  q('g1n').style.transform=`translateY(${-p*36}px)`;
  q('g1h').style.opacity=Math.max(0,1-p*3);
 }
};

const G2={id:'g2',col:'gemini',src:'Gemini',name:'Misty Tea Estate · Morning',venue:'Munnar / Coorg hills & estate',fd:'Instrument Serif',fb:'Jost',hub:'palm',
 pal:{bg:'#F4F6F2',ink:'#18261E',acc:'#4B6B56',card:'#E8EDE6',acc2:'#8C9E90',nav:'#18261E',navInk:'#F4F6F2',navOn:'#18261E',hdrInk:'#18261E',glass:'#F4F6F2c4'},
 dpal:{bg:'#0F1713',ink:'#ECF1EC',acc:'#7FA38B',card:'#18241E',acc2:'#567360',nav:'#090E0B',navInk:'#ECF1EC',navOn:'#090E0B',hdrInk:'#ECF1EC',glass:'#0F1713c4'},
 motion:[
   ['Morning Mist Parting','scroll 0→420px','Two translucent mist veils drift outward left and right, unveiling the couple in soft focus-to-sharp clarity.'],
   ['Horizontal Terrace Path','horizontal scroll','Events sit along a serene horizontal gallery rail with gentle parallax captions.'],
   ['Floating Create Pill','in view · 0.8s','An understated frosted-glass dock floats into place below the terrace path.'],
   ['Botanical Calm','continuous','Zero bounce, zero clutter—every transition uses a 1.1s ease-out curve.']
 ],
 render(){const E=evs();
 return `
 <section data-stage style="height:${844+840}px;position:relative">
  <div style="position:sticky;top:0;height:844px;overflow:hidden;background:var(--bg)">
   ${L('Cover photo (full-bleed)',img(12,'cover kb','object-position:50% 35%')+`<div id="g2fb" style="position:absolute;inset:0;filter:blur(6px) brightness(1.04);will-change:opacity">${img(12,'cover','object-position:50% 35%')}</div>`,'div','id="g2f" style="position:absolute;inset:0;transform:scale(1.06);will-change:transform"')}
   <div style="position:absolute;inset:0;background:linear-gradient(180deg,var(--bg) 0%,transparent 34%,transparent 62%,var(--bg) 100%)"></div>
   <div id="g2ml" data-l="Mist veil left" style="position:absolute;inset:0 45% 0 0;background:linear-gradient(90deg,var(--bg) 55%,transparent);pointer-events:none"></div>
   <div id="g2mr" data-l="Mist veil right" style="position:absolute;inset:0 0 0 45%;background:linear-gradient(270deg,var(--bg) 55%,transparent);pointer-events:none"></div>
   ${L('Couple names',`<div style="font:500 9.5px Jost;letter-spacing:3.2px;color:var(--acc);margin-bottom:8px">IN THE HIGH HILLS</div><div style="font:400 46px/1 'Instrument Serif';color:var(--ink)">${S.names}</div><div style="font:400 10.5px Jost;letter-spacing:2.2px;color:var(--ink);opacity:.7;margin-top:10px">${S.date.toUpperCase()}</div>`,'div','id="g2n" style="position:absolute;top:290px;left:24px;right:24px;text-align:center;z-index:4"')}
   ${film(12,'bottom:112px;left:22px')}
  </div>
 </section>
 <section data-l="Estate Terrace Journey" style="padding:28px 0 110px;background:var(--bg)">
  <div data-events style="padding:0 22px 14px;display:flex;justify-content:space-between;align-items:baseline">
   <div>
    <div style="font:500 9.5px Jost;letter-spacing:2.8px;color:var(--acc)">THE TERRACE PATH</div>
    <div style="font:400 28px 'Instrument Serif';color:var(--ink);margin-top:2px">Gatherings in the mist</div>
   </div>
   <div style="font:400 10px Jost;letter-spacing:1.4px;color:var(--acc)">${E.length>1?'SWIPE →':'SINGLE DAY'}</div>
  </div>
  <div data-l="Horizontal event rail" style="display:flex;gap:14px;overflow-x:auto;padding:4px 22px 16px;scroll-snap-type:x mandatory;scrollbar-width:none">
   ${E.map((e,i)=>`<div class="rise" data-l="Event · ${e.n}" onclick="PGSS.ev(this,${e.i})" style="flex:0 0 ${E.length===1?'346px':'244px'};scroll-snap-align:center;cursor:pointer;transition-delay:${Math.min(i,4)*.07}s">
    <div style="height:300px;border-radius:20px;overflow:hidden;border:0.5px solid color-mix(in srgb,var(--acc) 35%,transparent);position:relative">
     ${img(e.ph,'cover')}
     <div style="position:absolute;inset:0;background:linear-gradient(180deg,transparent 55%,#0e1712b8)"></div>
     <div style="position:absolute;left:18px;right:18px;bottom:18px;color:#F4F6F2">
      <div style="font:400 9.5px Jost;letter-spacing:2px;opacity:.8">${e.t.toUpperCase()}</div>
      <div style="font:400 26px/1.1 'Instrument Serif';margin-top:3px">${e.n}</div>
     </div>
    </div>
   </div>`).join('')}
  </div>
  <div data-l="Frosted Create Bar" class="rise" style="margin:26px 22px 0;padding:12px 14px;border-radius:18px;background:var(--card);border:0.5px solid color-mix(in srgb,var(--acc) 30%,transparent);display:flex;align-items:center;justify-content:space-between;gap:8px">
   ${CR.map(x=>`<button data-l="Create · ${x[1]}" onclick="PGSS.a(this,'${x[0]}')" style="flex:1;background:var(--bg);border:0.5px solid color-mix(in srgb,var(--acc) 25%,transparent);border-radius:12px;padding:8px 6px;display:flex;flex-direction:column;align-items:center;gap:5px;color:var(--ink);cursor:pointer">${pv(x[0],34,'8px')}<span style="font:500 10px Jost">${x[1]}</span></button>`).join('')}
  </div>
  <div data-l="Root Moment Editorial" class="rise" style="margin:36px 22px 0">
   <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px">
    <div style="font:400 26px 'Instrument Serif';color:var(--ink)">Root Moment</div>
    <div onclick="PGSS.a(this,'moments')" style="font:500 10px Jost;letter-spacing:1.8px;color:var(--acc);cursor:pointer">ALL MOMENTS →</div>
   </div>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
    <div onclick="PGSS.a(this,'moments')" style="height:176px;border-radius:16px;overflow:hidden;cursor:pointer">${img(MOM[2],'cover')}</div>
    <div onclick="PGSS.a(this,'moments')" style="height:176px;border-radius:16px;overflow:hidden;cursor:pointer">${img(MOM[6],'cover')}</div>
   </div>
  </div>
  <div data-l="Guest Note" class="rise" style="margin:36px 24px 0;padding:22px 20px;border-radius:18px;background:var(--card);text-align:center">
   <div style="font:italic 21px/1.35 'Instrument Serif';color:var(--ink)">${Q(0)}</div>
   <div style="font:500 9.5px Jost;letter-spacing:2px;color:var(--acc);margin-top:8px">${QA(0,1)}</div>
   <div onclick="PGSS.a(this,'notes')" style="display:inline-block;margin-top:12px;font:500 10px Jost;letter-spacing:1.8px;color:var(--ink);border-bottom:0.5px solid var(--acc);padding-bottom:2px;cursor:pointer">ADD YOUR NOTE</div>
  </div>
  <div data-l="Photographer credit" style="text-align:center;margin-top:34px;font:400 9.5px Jost;letter-spacing:2.5px;color:var(--acc)">PHOTOGRAPHED BY ${STU.toUpperCase()}</div>
 </section>
 `},
 scroll(vp){
  const p=Math.min(1,vp.scrollTop/840),q=id=>vp.querySelector('#'+id);
  if(!q('g2f'))return;
  q('g2ml').style.transform=`translateX(${-p*110}%)`;
  q('g2mr').style.transform=`translateX(${p*110}%)`;
  const fb=q('g2fb'); if(fb) fb.style.opacity=Math.max(0,1-p);   // clean-up: a pre-blurred copy fades out (smooth on phones) instead of changing the blur every frame
  q('g2f').style.transform=`scale(${1.06-p*0.06})`;
  q('g2n').style.transform=`translateY(${p*170}px)`;
  q('g2n').style.opacity=Math.max(0.15,1-p*0.85);
 }
};

const G3={id:'g3',col:'gemini',src:'Gemini',name:'Alabaster Gallery · Minimal Luxury',venue:'Modern banquet · architectural hall',fd:'Bodoni Moda',fb:'Jost',hub:'chand',
 pal:{bg:'#FAF9F6',ink:'#141413',acc:'#8E795E',card:'#F1EFEA',acc2:'#C5B8A5',nav:'#141413',navInk:'#FAF9F6',navOn:'#141413',hdrInk:'#141413',glass:'#FAF9F6cc'},
 dpal:{bg:'#0E0E0D',ink:'#F5F4F0',acc:'#BFA98A',card:'#191917',acc2:'#5C554B',nav:'#050505',navInk:'#F5F4F0',navOn:'#050505',hdrInk:'#F5F4F0',glass:'#0E0E0Dcc'},
 motion:[
   ['Gallery Frame Unveil','scroll 0→400px','A museum-mat border retracts smoothly to expand the couple portrait to full architectural width.'],
   ['Monograph Index','in view · 0.8s','Events are presented as numbered museum plates (01–12) with crisp hairline dividers.'],
   ['Tactile Create Drawer','tap to expand','A sleek architectural bar at the base of the plates unfolds the three live-preview tools.'],
   ['iPhone-Grade Restraint','continuous','Pure typography, balanced negative space, and effortless 60fps scroll physics.']
 ],
 render(){const E=evs();
 return `
 <section data-stage style="height:${844+800}px;position:relative">
  <div style="position:sticky;top:0;height:844px;overflow:hidden;background:var(--bg)">
   ${L('Monograph title',`<div style="font:500 9px Jost;letter-spacing:3.5px;color:var(--acc);margin-bottom:8px">MONOGRAPH · ${S.date.toUpperCase()}</div><div style="font:400 38px/1.08 'Bodoni Moda';letter-spacing:-0.02em;color:var(--ink)">${S.names}</div>`,'div','id="g3n" style="position:absolute;top:106px;left:24px;right:24px;text-align:center;z-index:3"')}
   <div id="g3m" data-l="Museum mat frame" style="position:absolute;left:36px;right:36px;top:216px;height:510px;border-radius:12px;overflow:hidden;border:0.5px solid color-mix(in srgb,var(--acc) 45%,transparent);box-shadow:0 20px 50px #00000012">
    ${L('Cover photo',img(59,'cover kb'),'div','style="position:absolute;inset:0"')}
    ${film(59,'bottom:14px;left:14px')}
   </div>
  </div>
 </section>
 <section data-l="Curated Plates" style="padding:20px 24px 110px;background:var(--bg)">
  <div data-events style="display:flex;justify-content:space-between;align-items:baseline;padding-bottom:14px;border-bottom:0.5px solid color-mix(in srgb,var(--acc) 40%,transparent)">
   <div style="font:500 10px Jost;letter-spacing:2.8px;color:var(--acc)">ORDER OF EVENTS</div>
   <div style="font:italic 15px 'Bodoni Moda';color:var(--ink)">Curated Chapters</div>
  </div>
  <div data-l="Event plates">
   ${E.map((e,i)=>`<div class="rise" data-l="Plate · ${e.n}" onclick="PGSS.ev(this,${e.i})" style="display:flex;align-items:center;gap:14px;padding:16px 0;border-bottom:0.5px solid color-mix(in srgb,var(--acc) 25%,transparent);cursor:pointer;transition-delay:${Math.min(i,5)*.06}s">
    <div style="font:400 13px 'Bodoni Moda';color:var(--acc);width:22px">${String(i+1).padStart(2,'0')}</div>
    <div style="width:54px;height:68px;border-radius:8px;overflow:hidden;flex:none">${img(e.ph,'cover')}</div>
    <div style="flex:1;min-width:0">
     <div style="font:500 20px/1.15 'Bodoni Moda';color:var(--ink)">${e.n}</div>
     <div style="font:400 10.5px Jost;letter-spacing:1px;color:var(--acc);margin-top:3px">${e.t}</div>
    </div>
    <div style="font:400 14px Jost;color:var(--acc)">→</div>
   </div>`).join('')}
  </div>
  <div data-l="Create Strip" class="rise" style="margin-top:32px;padding:14px;border-radius:16px;background:var(--card);border:0.5px solid color-mix(in srgb,var(--acc) 30%,transparent)">
   <div style="display:flex;gap:8px">
    ${CR.map(x=>`<button data-l="Create · ${x[1]}" onclick="PGSS.a(this,'${x[0]}')" style="flex:1;background:var(--bg);border:0.5px solid color-mix(in srgb,var(--acc) 25%,transparent);border-radius:11px;padding:9px 6px;display:flex;flex-direction:column;align-items:center;gap:6px;color:var(--ink);cursor:pointer">${pv(x[0],34,'6px')}<span style="font:500 10px Jost">${x[1]}</span></button>`).join('')}
   </div>
  </div>
  <div data-l="Root Moment Triptych" class="rise" style="margin-top:36px">
   <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px">
    <div style="font:500 21px 'Bodoni Moda';color:var(--ink)">Root Moment</div>
    <div onclick="PGSS.a(this,'moments')" style="font:500 9.5px Jost;letter-spacing:2px;color:var(--acc);cursor:pointer">EXPLORE →</div>
   </div>
   <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">
    ${[MOM[3],MOM[4],MOM[8]].map(m=>`<div onclick="PGSS.a(this,'moments')" style="height:126px;border-radius:8px;overflow:hidden;cursor:pointer">${img(m,'cover')}</div>`).join('')}
   </div>
  </div>
  <div data-l="Guest Note" class="rise" style="margin-top:36px;padding:24px 16px;border-top:0.5px solid color-mix(in srgb,var(--acc) 35%,transparent);border-bottom:0.5px solid color-mix(in srgb,var(--acc) 35%,transparent);text-align:center">
   <div style="font:italic 19px/1.4 'Bodoni Moda';color:var(--ink)">${Q(0)}</div>
   <div style="font:500 9.5px Jost;letter-spacing:2.2px;color:var(--acc);margin-top:8px">${QA(0,1)}</div>
   <div onclick="PGSS.a(this,'notes')" style="display:inline-block;margin-top:12px;font:500 9.5px Jost;letter-spacing:2px;color:var(--ink);text-decoration:underline;text-underline-offset:4px;cursor:pointer">SIGN THE GUESTBOOK</div>
  </div>
  <div data-l="Photographer credit" style="text-align:center;margin-top:32px;font:400 9px Jost;letter-spacing:2.8px;color:var(--acc)">PHOTOGRAPHED BY ${STU.toUpperCase()}</div>
 </section>
 `},
 scroll(vp){
  const p=Math.min(1,vp.scrollTop/800),q=id=>vp.querySelector('#'+id);
  if(!q('g3m'))return;
  const inset=Math.max(0,36*(1-p));
  q('g3m').style.left=inset+'px';
  q('g3m').style.right=inset+'px';
  q('g3m').style.top=(216-p*130)+'px';
  q('g3m').style.height=(510+p*150)+'px';
  q('g3m').style.borderRadius=Math.max(0,12*(1-p))+'px';
  q('g3n').style.opacity=Math.max(0,1-p*2.2);
 }
};

  // ---------------- the bridge ----------------
  // ---------- step 115: Gemini's iPhone-first versions of the 8 templates (built from GEMINI_TASK.md) ----------
  // From Gemini, unchanged except one fix (marked "Claude") and the wrapper: they use this file's helpers.
  const GI = (function () {   // step 115: Gemini's iPhone-first versions (c1i–g3i), next to the originals for comparing on iPhones
  
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  
    const clamp01 = v => (v <= 0 ? 0 : v >= 1 ? 1 : v);
    const easeOutCubic = t => 1 - Math.pow(1 - clamp01(t), 3);
    const easeInOutSine = t => -(Math.cos(Math.PI * clamp01(t)) - 1) / 2;
  
    function isCalm(vp) {
      if (window.pgCalm) return true;
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
      let cur = vp && vp.querySelector ? vp.querySelector('.pss') : null;
      while (cur) {
        if (cur.classList && cur.classList.contains('pss-still')) return true;
        cur = cur.parentElement;
      }
      return false;
    }
  
    function setTransform(el, val) {
      if (!el) return;
      el.style.transform = val;
      el.style.translate = 'none';
    }
  
    function setOpacity(el, val) {
      if (!el) return;
      el.style.opacity = String(Math.max(0, Math.min(1, val)));
    }
  
    const ARCH_CLIP = "path('M0,420 V104 Q0,20 115,0 Q230,20 230,104 V420Z')";
  
    const c1i = {
      id: 'c1i',
      name: 'Darbar Invitation · iPhone',
      venue: 'Palace / haveli / fort',
      fd: 'Pinyon Script',
      fb: 'Jost',
      hub: 'palace',
      pal: { bg: '#F6EEE2', ink: '#2A1712', acc: '#B08A3E', card: '#FFFDF8', acc2: '#6B1B26', nav: '#6B1B26', navInk: '#F6EEE2', navOn: '#6B1B26', hdrInk: '#6B1B26', glass: '#F6EEE2cc' },
      dpal: { bg: '#1D1210', ink: '#F3E6D2', acc: '#C9A24E', card: '#2A1A16', acc2: '#B8434F', nav: '#2A1410', navInk: '#F3E6D2', navOn: '#2A1410', hdrInk: '#F3E6D2', glass: '#2A1A16cc' },
      motion: [
        ['Names in gold', 'on load', 'Names appear above the jharokha while carved doors stay closed inside the stage.'],
        ['Doors open & arch zooms inside stage', 'scroll 0→1200px', 'Doors swing open smoothly on 3D hinge axes; the arch scales inside a clipped 390×844 stage with zero sideways spill.'],
        ['Invitation unfolds', 'in view', 'Each event fold glides into place without layout thrashing.'],
        ['Wax seal Create', 'tap', 'Seal opens into three live previews for guests and couple.']
      ],
      render() {
        const E = evs();
        const J = 'background-image:repeating-linear-gradient(45deg,color-mix(in srgb,var(--acc) 18%,transparent) 0 1px,transparent 1px 18px),repeating-linear-gradient(-45deg,color-mix(in srgb,var(--acc) 18%,transparent) 0 1px,transparent 1px 18px)';
        return `<section data-stage style="height:${844 + 1200}px;position:relative"><div style="position:sticky;top:0;width:390px;height:844px;overflow:hidden;clip-path:inset(0)">
          ${L('Jali pattern', '', 'div', `style="position:absolute;inset:0;${J}"`)}
          ${L('Couple names', `<div style="font:400 60px/1 'Pinyon Script';color:var(--acc2)">${nm()[0]}</div><div style="font:italic 22px 'Cormorant Garamond';color:var(--acc);margin:4px 0">&amp;</div><div style="font:400 60px/1 'Pinyon Script';color:var(--acc2)">${nm()[1] || ''}</div>`, 'div', 'id="c1in" style="position:absolute;top:100px;left:0;right:0;text-align:center;z-index:3;will-change:transform,opacity"')}
          <div data-l="Jharokha arch (zooms)" id="c1ia" style="position:absolute;left:80px;top:330px;width:230px;height:420px;clip-path:${ARCH_CLIP};transform-origin:50% 35%;will-change:transform">
            ${L('Cover photo', img(58, 'cover kb'), 'div', 'style="position:absolute;inset:0"')}
            ${L('Left door', `<div style="position:absolute;inset:24px 16px;border:1px solid #fff3;border-radius:60px 60px 0 0"></div><i style="position:absolute;right:10px;top:50%;width:9px;height:9px;border-radius:50%;background:var(--acc)"></i>`, 'div', 'id="c1idl" style="position:absolute;inset:0 50% 0 0;background:linear-gradient(90deg,#4a0f18,var(--acc2));border-right:1px solid var(--acc);transform-origin:0 50%;will-change:transform"')}
            ${L('Right door', `<div style="position:absolute;inset:24px 16px;border:1px solid #fff3;border-radius:60px 60px 0 0"></div><i style="position:absolute;left:10px;top:50%;width:9px;height:9px;border-radius:50%;background:var(--acc)"></i>`, 'div', 'id="c1idr" style="position:absolute;inset:0 0 0 50%;background:linear-gradient(270deg,#4a0f18,var(--acc2));border-left:1px solid var(--acc);transform-origin:100% 50%;will-change:transform"')}
          </div>
          ${L('Arch outline', `<svg width="230" height="420" style="overflow:visible"><path d="M1,420 V104 Q1,20 115,1 Q229,20 229,104 V420" fill="none" stroke="currentColor" stroke-width="3"/></svg>`, 'div', 'id="c1io" style="position:absolute;left:80px;top:330px;color:var(--acc);transform-origin:115px 147px;pointer-events:none;will-change:transform,opacity"')}
          ${L('Film title (after reveal)', `<div style="font:400 44px 'Pinyon Script';color:#F6EEE2">${S.names}</div><div style="font:500 10px Jost;letter-spacing:3px;color:#E9CF8E;margin-top:4px">${S.date.toUpperCase()}</div>`, 'div', 'id="c1it" style="position:absolute;left:0;right:0;bottom:120px;text-align:center;opacity:0;z-index:4;will-change:opacity"')}
          <div id="c1is" style="position:absolute;left:0;right:0;bottom:0;height:300px;background:linear-gradient(transparent,#3a0a12dd);opacity:0;z-index:3;pointer-events:none;will-change:opacity" data-l="Maroon shade"></div>
          ${L('Hint', 'SCROLL TO ENTER ↓', 'div', 'id="c1ih" style="position:absolute;bottom:110px;left:0;right:0;text-align:center;font:600 10px Jost;letter-spacing:3px;color:var(--acc2);will-change:opacity"')}
        </div></section>
        <section data-events data-l="Invitation card" style="margin:20px 18px;background:var(--card);border:1px solid var(--acc);padding:22px 18px;position:relative;${J}">
          <div style="position:absolute;inset:8px;border:1px solid color-mix(in srgb,var(--acc) 60%,transparent);pointer-events:none"></div>
          <div data-l="Invitation line" style="text-align:center;font:italic 15px 'Cormorant Garamond';margin-bottom:10px">together with their families request your presence at</div>
          ${E.map(e => `<div class="fold in" data-l="Event · ${e.n}" onclick="PGSS.ev(this,${e.i})" style="display:flex;gap:14px;align-items:center;padding:12px 4px;border-top:1px solid color-mix(in srgb,var(--acc) 40%,transparent);cursor:pointer;transform-origin:top">
            <div style="width:58px;height:74px;flex:none;clip-path:path('M0,74 V26 Q0,6 29,0 Q58,6 58,26 V74Z')">${img(e.ph)}</div>
            <div><div style="font:600 25px 'Cormorant Garamond';color:var(--acc2)">The ${e.n}</div><div style="font:500 10px Jost;letter-spacing:2px;opacity:.75">${e.t.toUpperCase()}</div></div>
          </div>`).join('')}
        </section>
        <section data-l="Create · wax seal" style="text-align:center;padding:26px 0 10px;position:relative;height:330px">
          <div style="font:italic 15px 'Cormorant Garamond';opacity:.8">for guests and the couple</div>
          <div id="c1iseal" onclick="this.parentNode.classList.toggle('open')" data-l="Wax seal" style="cursor:pointer;margin:12px auto 0;width:118px;height:118px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#9a2a38,var(--acc2) 60%,#3d0a12);display:grid;place-items:center;color:#F6EEE2;box-shadow:0 10px 24px #6B1B2666,inset 0 0 0 7px #ffffff14;position:relative;z-index:2;transition:transform .4s"><div><div style="font:italic 14px 'Cormorant Garamond'">Add your</div><div style="font:30px 'Pinyon Script';color:#E9CF8E;line-height:.9">moment</div><div style="font:9px Jost;letter-spacing:2px;margin-top:4px;opacity:.8">TAP TO BREAK</div></div></div>
          ${CR.map((x, i) => `<button data-l="Create · ${x[1]}" class="sealpv" onclick="PGSS.a(this,'${x[0]}')" style="--dx:${[-110, 0, 110][i]}px;--dy:${[60, 116, 60][i]}px;position:absolute;left:50%;top:110px;margin-left:-38px;background:none;border:0;cursor:pointer;color:var(--ink);opacity:0;transform:scale(.3);transition:.5s cubic-bezier(.34,1.56,.64,1) ${i * .07}s;display:flex;flex-direction:column;align-items:center;gap:4px">${pv(x[0], 76, '14px')}<b style="font-size:11.5px">${x[1]}</b></button>`).join('')}
        </section>
        <style>.pss-c1i .open .sealpv{opacity:1!important;transform:translate(var(--dx),var(--dy))!important}.pss-c1i .open #c1iseal{transform:scale(.7) translateY(-30px)}</style>
        ${L('Blessing card', `<div style="font:italic 16px 'Cormorant Garamond'">${Q(0)}</div><div style="font-size:10px;opacity:.6;margin-top:4px">${QA(0)}</div><div style="font:600 11px Jost;color:var(--acc2);margin-top:10px">Leave a blessing</div>`, 'div', 'style="margin:0 18px;background:var(--card);border:1px solid var(--acc);padding:16px" onclick="PGSS.a(this,\'notes\')"')}
        ${L('Photographer credit', `Photographed by ${STU}`, 'div', 'style="text-align:center;font:italic 14px \'Cormorant Garamond\';opacity:.7;padding:24px 0 110px"')}
        `;
      },
      scroll(vp) {
        const q = id => vp.querySelector('#' + id);
        const dl = q('c1idl'), dr = q('c1idr'), ar = q('c1ia'), ou = q('c1io'), nmEl = q('c1in'), ti = q('c1it'), sh = q('c1is'), hi = q('c1ih');
        if (!dl || !ar) return;
        if (isCalm(vp)) {
          setTransform(dl, 'perspective(600px) rotateY(-100deg)');
          setTransform(dr, 'perspective(600px) rotateY(100deg)');
          setTransform(ar, 'translateY(-110px) scale(2.4)');
          setTransform(ou, 'translateY(-110px) scale(2.4)');
          setOpacity(ou, 0);
          setOpacity(nmEl, 0);
          setOpacity(hi, 0);
          setOpacity(ti, 1);
          setOpacity(sh, 1);
          return;
        }
        const p = clamp01(vp.scrollTop / 1200);
        const a = easeOutCubic(clamp01(p / 0.45));
        const z = easeInOutSine(clamp01((p - 0.35) / 0.65));
        setTransform(dl, `perspective(600px) rotateY(${(-a * 100).toFixed(2)}deg)`);
        setTransform(dr, `perspective(600px) rotateY(${(a * 100).toFixed(2)}deg)`);
        const s = 1 + z * z * 1.65;
        const ty = -z * 115;
        setTransform(ar, `translateY(${ty.toFixed(1)}px) scale(${s.toFixed(3)})`);
        setTransform(ou, `translateY(${ty.toFixed(1)}px) scale(${s.toFixed(3)})`);
        setOpacity(ou, 1 - z);
        setOpacity(nmEl, 1 - clamp01(p / 0.55));
        setTransform(nmEl, `translateY(${(-z * 48).toFixed(1)}px)`);
        setOpacity(hi, 1 - a);
        setOpacity(ti, clamp01((z - 0.65) / 0.35));
        setOpacity(sh, clamp01((z - 0.45) / 0.45));
      }
    };
  
    const c2i = {
      id: 'c2i',
      name: 'Tide Journey · iPhone',
      venue: 'Beach destination',
      fd: 'Marcellus',
      fb: 'Jost',
      hub: 'home',
      pal: { bg: '#EEE3D0', ink: '#123F4A', acc: '#123F4A', acc2: '#E07A5F', card: '#FFFFFF', nav: '#FFFFFF', navInk: '#123F4A', navOn: '#fff', hdrInk: '#fff', sea: '#123F4A', glass: '#ffffff22' },
      dpal: { bg: '#0B2229', ink: '#E7F1EF', acc: '#7FC4C4', acc2: '#E07A5F', card: '#123039', nav: '#123039', navInk: '#E7F1EF', navOn: '#0B2229', hdrInk: '#fff', sea: '#07181D', glass: '#ffffff22' },
      motion: [
        ['The sea covers everything', 'on load', 'Four wave layers sit inside the 390×844 stage; couple names float above the tide.'],
        ['Tide goes out', 'scroll 0→1200px', 'Each wave layer translates along Y using ease-out curves to uncover the coastal portrait smoothly.'],
        ['Walk along the shore', 'swipe sideways', 'Events sit on a sideways snap rail with shell indicator dots.'],
        ['Message in a bottle', 'tap', 'Tap the bottle to reveal three live previews.']
      ],
      render() {
        const E = evs();
        const wave = (y, c, op, id) => `<svg data-l="Wave layer ${id}" class="c2iw" data-k="${id}" viewBox="0 0 390 900" width="390" height="900" preserveAspectRatio="none" style="position:absolute;left:0;top:${y}px;width:390px;height:900px;will-change:transform"><path d="M0,30 C60,0 130,60 195,30 C260,0 330,60 390,30 V900 H0Z" fill="${c}" opacity="${op}"/></svg>`;
        return `<section data-stage style="height:${844 + 1200}px;position:relative"><div style="position:sticky;top:0;width:390px;height:844px;overflow:hidden;clip-path:inset(0);background:var(--sea)">
          ${L('Cover photo', img(17, 'cover kb'), 'div', 'style="position:absolute;inset:0"')}
          ${wave(-40, '#1F5A66', .95, 1)}${wave(150, '#2A6A78', .95, 2)}${wave(330, '#235F6C', .97, 3)}${wave(520, '#123F4A', 1, 4)}
          ${L('Couple names', `<div style="font:56px/1 Marcellus">${nm()[0]}</div><div style="font:40px Marcellus;opacity:.85">&amp; ${nm()[1] || ''}</div><div style="font:500 11px Jost;letter-spacing:4px;margin-top:10px;opacity:.8">${S.date.toUpperCase()}</div>`, 'div', 'id="c2in" style="position:absolute;top:330px;left:0;right:0;text-align:center;color:#fff;z-index:3;will-change:transform,opacity"')}
          <div id="c2ie" style="opacity:0;position:absolute;inset:0;z-index:4;pointer-events:none;will-change:opacity">
            ${L('Foam line', `<svg viewBox="0 0 390 40" width="390" height="40"><path d="M0,20 C60,0 130,40 195,20 C260,0 330,40 390,20 V40H0Z" fill="#fff" opacity=".9"/></svg>`, 'div', 'class="bob" style="position:absolute;bottom:0;left:0"')}
            ${film('top:100px;left:20px')}
            ${L('Film title', `<div style="font:34px Marcellus">${S.names}</div><div style="font-size:12px;opacity:.85">Three days by the sea</div><div onclick="PGSS.go(this)" style="pointer-events:auto;display:inline-block;margin-top:12px;background:#fff;color:#123F4A;padding:9px 18px;border-radius:20px;font:600 12px Jost;cursor:pointer">Begin the journey →</div>`, 'div', 'style="position:absolute;left:24px;bottom:120px;color:#fff"')}
          </div>
        </div></section>
        <section data-events data-l="Shore (sideways journey)" style="padding:30px 0 10px;position:relative">
          <div style="text-align:center;font:26px Marcellus">Along the shore</div>
          ${L('Shell progress dots', E.map((_, i) => `<i style="display:inline-block;width:${i ? 7 : 10}px;height:${i ? 7 : 10}px;border-radius:50%;margin:0 4px;background:${i ? '#c8b99c' : 'var(--acc)'}"></i>`).join(''), 'div', 'id="c2idots" style="text-align:center;margin:10px 0"')}
          <div id="c2it" onscroll="PGSS.c2(this)" style="display:flex;gap:18px;overflow-x:auto;scroll-snap-type:x mandatory;padding:10px 60px 20px;scrollbar-width:none">
            ${E.map((e, i) => `<div data-l="Event · ${e.n}" style="flex:none;width:270px;scroll-snap-align:center;cursor:pointer" onclick="PGSS.ev(this,${e.i})"><div style="height:330px;border-radius:20px;overflow:hidden;box-shadow:0 14px 30px #0003;transform:rotate(${i % 2 ? 2 : -2}deg)">${img(e.ph)}</div><div style="font:26px Marcellus;margin-top:14px">${e.n}</div><div style="font:500 11px Jost;letter-spacing:2px;opacity:.7">${e.t.toUpperCase()}</div></div>`).join('')}
          </div>
          ${L('Footprints', `<svg width="390" height="40">${Array.from({ length: 9 }).map((_, i) => `<ellipse cx="${30 + i * 42}" cy="${20 + (i % 2 ? 8 : -6)}" rx="5" ry="9" fill="#c8b99c" transform="rotate(70 ${30 + i * 42} ${20 + (i % 2 ? 8 : -6)})"/>`).join('')}</svg>`)}
        </section>
        <section data-l="Create · bottle" id="c2ic" style="background:linear-gradient(#EAF1F0,#BFD9DB);margin-top:10px;padding:30px 0 40px;text-align:center;position:relative;color:#123F4A;height:420px;overflow:hidden">
          <div style="font:28px Marcellus">Send a moment</div><div style="font-size:12px;opacity:.7">guests and the couple · tap the bottle</div>
          <div class="bob" data-l="Bottle" onclick="document.getElementById('c2ic').classList.toggle('open')" style="cursor:pointer;margin:26px auto 0;width:150px;position:relative;z-index:2"><svg width="150" height="80" viewBox="0 0 150 80"><g transform="rotate(-16 75 40)"><rect x="18" y="16" width="100" height="52" rx="25" fill="#cfe7e4" stroke="#123F4A" stroke-width="1.5"/><rect x="114" y="31" width="26" height="22" rx="4" fill="#b98c5a"/></g></svg></div>
          ${L('Waves', `<svg viewBox="0 0 390 80" width="390" height="80" style="position:absolute;left:0;top:230px"><path d="M0,30 C60,0 130,60 195,30 C260,0 330,60 390,30 V80H0Z" fill="#9CC7CB"/></svg>`)}
          ${CR.map((x, i) => `<button data-l="Create · ${x[1]}" class="c2ipv" onclick="PGSS.a(this,'${x[0]}')" style="--dx:${[-110, 0, 110][i]}px;position:absolute;left:50%;top:170px;margin-left:-40px;background:none;border:0;cursor:pointer;color:#123F4A;opacity:0;transform:scale(.2);transition:.6s cubic-bezier(.34,1.56,.64,1) ${i * .1}s;display:flex;flex-direction:column;align-items:center;gap:5px">${pv(x[0], 80, '16px')}<b style="font-size:11.5px">${x[1]}</b></button>`).join('')}
        </section><style>.pss-c2i #c2ic.open .c2ipv{opacity:1;transform:translate(var(--dx),110px)}</style>
        ${L('Photographer credit', `Photographed by ${STU}`, 'div', 'style="text-align:center;font:13px Marcellus;opacity:.7;padding:24px 0 110px"')}`;
      },
      scroll(vp) {
        const n = vp.querySelector('#c2in'), e = vp.querySelector('#c2ie');
        const waves = vp.querySelectorAll('.c2iw');
        if (!n || !e) return;
        if (isCalm(vp)) {
          waves.forEach(w => { const k = +(w.dataset.k || 1); setTransform(w, `translateY(${(320 + k * 140).toFixed(1)}px)`); });
          setTransform(n, 'translateY(220px)');
          setOpacity(n, 0);
          setOpacity(e, 1);
          return;
        }
        const p = easeOutCubic(clamp01(vp.scrollTop / 1200));
        waves.forEach(w => {
          const k = +(w.dataset.k || 1);
          setTransform(w, `translateY(${(p * (300 + k * 140)).toFixed(1)}px)`);
        });
        setTransform(n, `translateY(${(p * 220).toFixed(1)}px)`);
        setOpacity(n, 1 - clamp01(p / 0.72));
        setOpacity(e, clamp01((p - 0.65) / 0.35));
      }
    };
  
    const c3i = {
      id: 'c3i',
      name: 'Cloud Pages · iPhone',
      venue: 'Mountain destination',
      fd: 'Instrument Serif',
      fb: 'Jost',
      hub: 'home',
      pal: { bg: '#EEF0EB', ink: '#1E3A2C', acc: '#C9A36B', acc2: '#5D6C70', card: '#FFFFFF', nav: '#1E3A2C', navInk: '#EEF0EB', navOn: '#1E3A2C', hdrInk: '#1E3A2C', glass: '#ffffff99' },
      dpal: { bg: '#101814', ink: '#E6ECE6', acc: '#C9A36B', acc2: '#8A9A9E', card: '#18241D', nav: '#0B120E', navInk: '#E6ECE6', navOn: '#0B120E', hdrInk: '#fff', glass: '#00000044' },
      motion: [
        ['Inside the clouds', 'on load', 'Clouds drift inside a 390×844 clipped stage while the wedding date sits centered.'],
        ['Clouds part, names rise', 'scroll 0→1200px', 'Clouds slide horizontally without exceeding stage bounds; mountain layers and portrait translate smoothly.'],
        ['Story pages', 'swipe up', 'Each event renders as a full story chapter with progress indicators.'],
        ['Drawer from the valley', 'tap the tab', 'Tap to open the live preview drawer.']
      ],
      render() {
        const E = evs();
        const cl = (x, y, r, k) => `<g class="c3ic" data-d="${k}"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + r}" cy="${y + 10}" r="${r * .8}" fill="#fff"/><circle cx="${x - r}" cy="${y + 14}" r="${r * .7}" fill="#fff"/></g>`;
        return `<section data-stage style="height:${844 + 1200}px;position:relative"><div style="position:sticky;top:0;width:390px;height:844px;overflow:hidden;clip-path:inset(0);background:linear-gradient(#DCE6EA,#EEF0EB)">
          ${L('Mountains (far)', `<svg width="390" height="844"><path d="M0,560 L80,470 L150,520 L230,410 L310,500 L390,450 V844 H0Z" fill="#5D6C70" opacity=".55"/></svg>`, 'div', 'id="c3im1" style="position:absolute;inset:0;will-change:transform"')}
          ${L('Mountains (near)', `<svg width="390" height="844"><path d="M0,640 L110,560 L200,620 L290,560 L390,610 V844 H0Z" fill="#1E3A2C"/></svg>`, 'div', 'id="c3im2" style="position:absolute;inset:0;will-change:transform"')}
          ${L('Cover photo (in mountain)', img(1, 'cover kb'), 'div', 'id="c3if" style="position:absolute;inset:0;transform:translateY(100%);will-change:transform"')}
          ${L('Clouds', `<svg width="390" height="844">${cl(80, 220, 68, -1)}${cl(300, 300, 76, 1)}${cl(140, 470, 74, -1)}${cl(320, 560, 68, 1)}${cl(70, 680, 72, -1)}${cl(260, 760, 76, 1)}</svg>`, 'div', 'class="c3idrift" style="position:absolute;inset:0;pointer-events:none"')}
          ${L('Couple names', `<div style="font:66px/1 'Instrument Serif'">${nm()[0]}</div><div style="font:italic 50px 'Instrument Serif'">&amp; ${nm()[1] || ''}</div>`, 'div', 'id="c3in" style="position:absolute;top:300px;left:0;right:0;text-align:center;color:#1E3A2C;opacity:0;will-change:transform,opacity"')}
          ${L('Date', S.date.toUpperCase(), 'div', 'id="c3id" style="position:absolute;top:410px;left:0;right:0;text-align:center;font:600 12px Jost;letter-spacing:4px;color:#5D6C70;will-change:opacity"')}
        </div></section>
        <div data-events></div>
        ${E.map((e, i) => `<section data-l="Event · ${e.n}" style="height:844px;position:relative;scroll-snap-align:start;color:#fff;overflow:hidden">${img(e.ph, 'cover kb')}
          <div style="position:absolute;inset:0;background:linear-gradient(transparent 45%,#000c)"></div>
          <div data-l="Progress bars" style="position:absolute;top:20px;left:16px;right:16px;display:flex;gap:4px">${E.map((_, k) => `<i style="flex:1;height:3px;border-radius:2px;background:#fff;opacity:${k <= i ? 1 : .35}"></i>`).join('')}</div>
          <div style="position:absolute;left:24px;bottom:290px;font:600 10px Jost;letter-spacing:3px;color:#E9CF8E">PAGE ${i + 1}</div>
          <div class="rise" style="position:absolute;left:22px;bottom:220px;font:60px 'Instrument Serif'">${e.n}</div>
          <div data-l="Peek photos" style="position:absolute;left:24px;bottom:146px;display:flex;gap:8px">${[0, 1, 2, 3].map(k => `<div class="rise" style="width:60px;height:56px;border-radius:8px;overflow:hidden;transition-delay:${.15 + k * .07}s">${img('e' + i + 'h' + (k + 1))}</div>`).join('')}<div onclick="PGSS.ev(this,${e.i})" style="width:60px;height:56px;border-radius:8px;border:1px solid #fff;display:grid;place-items:center;font:600 12px Jost;cursor:pointer">Open</div></div>
        </section>`).join('')}
        <section data-l="Notes page" style="min-height:500px;padding:120px 26px 140px;scroll-snap-align:start">
          <div style="font:44px 'Instrument Serif'">Words for us</div>
          ${QL().map(q => `<div class="rise" style="font:italic 20px 'Instrument Serif';margin:22px 0;border-left:2px solid var(--acc);padding-left:14px">${q}</div>`).join('')}
          <div style="font-size:11px;opacity:.6;margin-top:40px">Photographed by ${STU}</div>
        </section>
        ${ov(L('Drawer tab', '↑ Make something', 'div', 'onclick="document.getElementById(\'c3idr\').classList.add(\'open\')" style="pointer-events:auto;position:absolute;bottom:84px;left:50%;transform:translateX(-50%);z-index:41;background:var(--card);color:var(--ink);padding:8px 18px;border-radius:18px 18px 0 0;font:600 12px Jost;cursor:pointer;box-shadow:0 -4px 14px #0002"'))}
        ${ov(`<div id="c3idr" data-l="Create drawer" style="pointer-events:auto;position:absolute;left:0;right:0;bottom:0;height:470px;z-index:45;background:var(--bg);color:var(--ink);font:13px/1.45 Jost,system-ui,sans-serif;border-radius:28px 28px 0 0;padding:16px 22px;transform:translateY(100%);transition:transform .5s cubic-bezier(.2,.9,.2,1);box-shadow:0 -10px 40px #0004">
          <div onclick="this.parentNode.classList.remove('open')" style="width:50px;height:5px;border-radius:3px;background:#5D6C7066;margin:0 auto 18px;cursor:pointer"></div>
          <div style="font:34px 'Instrument Serif'">Make something</div><div style="font-size:12px;opacity:.7">from this wedding · guests and the couple</div>
          <div style="display:flex;justify-content:space-between;margin-top:26px">${CR.map(x => `<button data-l="Create · ${x[1]}" onclick="PGSS.a(this,'${x[0]}')" style="background:none;border:0;cursor:pointer;color:var(--ink);display:flex;flex-direction:column;align-items:flex-start;gap:7px">${pv(x[0], 100, '14px')}<b style="font-size:12.5px">${x[1]}</b><small style="opacity:.65;margin-top:-6px">${x[2]}</small></button>`).join('')}</div>
        </div>`)}
        <style>.pss-c3i #c3idr.open{transform:none!important}.pss-c3i .c3idrift{animation:pss-c3idrift 9s ease-in-out infinite}@keyframes pss-c3idrift{50%{transform:translateX(8px)}}</style>`;
      },
      scroll(vp) {
        const q = id => vp.querySelector('#' + id);
        const n = q('c3in'), d = q('c3id'), m1 = q('c3im1'), m2 = q('c3im2'), f = q('c3if');
        const clouds = vp.querySelectorAll('.c3ic');
        if (!n || !f) return;
        if (isCalm(vp)) {
          clouds.forEach(c => { const dir = +(c.dataset.d || 1); setTransform(c, `translateX(${dir * 260}px)`); });
          setOpacity(d, 0);
          setOpacity(n, 1);
          setTransform(n, 'translateY(0px)');
          setTransform(m1, 'translateY(40px)');
          setTransform(m2, 'translateY(90px)');
          setTransform(f, 'translateY(0%)');
          return;
        }
        const p = clamp01(vp.scrollTop / 1200);
        const ep = easeOutCubic(p);
        clouds.forEach(c => {
          const dir = +(c.dataset.d || 1);
          setTransform(c, `translateX(${(dir * ep * 260).toFixed(1)}px)`);
        });
        setOpacity(d, 1 - clamp01(p / 0.35));
        const nIn = clamp01(p / 0.45);
        const nOut = 1 - clamp01((p - 0.72) / 0.28);
        setOpacity(n, nIn * nOut);
        setTransform(n, `translateY(${((1 - easeOutCubic(nIn)) * 48).toFixed(1)}px)`);
        if (m1) setTransform(m1, `translateY(${(ep * 40).toFixed(1)}px)`);
        if (m2) setTransform(m2, `translateY(${(ep * 90).toFixed(1)}px)`);
        const fProg = easeInOutSine(clamp01((p - 0.42) / 0.58));
        setTransform(f, `translateY(${((1 - fProg) * 100).toFixed(1)}%)`);
      }
    };
  
    const blob = (cx, cy, r, seed, k = 9, j = .28) => {
      let s = seed * 9301, R = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
      const pts = [];
      for (let i = 0; i < k; i++) { const a = 2 * Math.PI * i / k, rr = r * (1 + (R() * 2 - 1) * j); pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); }
      let pathD = '';
      for (let i = 0; i < k; i++) { const a = pts[i], b = pts[(i + 1) % k], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; pathD += i ? `Q${a[0].toFixed(1)},${a[1].toFixed(1)} ${m[0].toFixed(1)},${m[1].toFixed(1)} ` : `M${m[0].toFixed(1)},${m[1].toFixed(1)} `; }
      const a = pts[0], m = [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2];
      return pathD + `Q${a[0].toFixed(1)},${a[1].toFixed(1)} ${m[0].toFixed(1)},${m[1].toFixed(1)}Z`;
    };
  
    const c4i = {
      id: 'c4i',
      name: 'Haldi Splash · iPhone',
      venue: 'Farmhouse / garden day wedding',
      fd: 'Parisienne',
      fb: 'Jost',
      hub: 'flower',
      pal: { bg: '#F3EEE3', ink: '#2E2A22', acc: '#C0643B', acc2: '#55623A', card: '#FFFFFF', nav: '#55623A', navInk: '#F3EEE3', navOn: '#fff', hdrInk: '#55623A', glass: '#F3EEE3cc' },
      dpal: { bg: '#1D1B14', ink: '#F0E9DA', acc: '#E07A4E', acc2: '#9BAA72', card: '#2A271E', nav: '#2A271E', navInk: '#F0E9DA', navOn: '#1D1B14', hdrInk: '#F0E9DA', glass: '#2A271Ecc' },
      motion: [
        ['Names written by hand', 'on load', 'Script names reveal cleanly across the garden stage.'],
        ['Colour splashes open the photo', 'scroll 0→1200px', 'Splash outlines scale within the 390×844 stage and unveil the portrait without sideways spill.'],
        ['Collage settles', 'in view', 'Scattered prints glide smoothly into position.'],
        ['Peel a sticker', 'tap', 'Tap any sticker in the sheet to launch its creation tool.']
      ],
      render() {
        const E = evs(), S3 = [[120, 300, 140, 1, '#E8B931'], [280, 420, 150, 2, '#E46E8C'], [150, 560, 120, 3, '#55623A']];
        return `<section data-stage style="height:${844 + 1200}px;position:relative"><div style="position:sticky;top:0;width:390px;height:844px;overflow:hidden;clip-path:inset(0)">
          ${L('Colour drops', [[60, 200, 8, '#E8B931'], [320, 260, 6, '#E46E8C'], [90, 620, 7, '#55623A'], [300, 680, 9, '#E8B931'], [200, 150, 5, '#E46E8C']].map(([x, y, r, c]) => `<svg style="position:absolute;left:${x - r * 2}px;top:${y - r * 2}px" width="${r * 4}" height="${r * 4}" class="bob"><path d="${blob(r * 2, r * 2, r, x)}" fill="${c}"/></svg>`).join(''))}
          <svg data-l="Splash reveal (photo in splashes)" width="390" height="844" style="position:absolute;inset:0;will-change:opacity">
            <defs><clipPath id="c4iclip">${S3.map(([x, y, r, s]) => `<path class="c4ib-clip" d="${blob(x, y, r * 1.45, s)}" style="transform-box:fill-box;transform-origin:center;transform:scale(0)"/>`).join('')}</clipPath></defs>
            <g id="c4iphoto" style="opacity:0;will-change:opacity"><image href="${p(26)}" width="390" height="844" preserveAspectRatio="xMidYMid slice" clip-path="url(#c4iclip)"/></g>
            ${S3.map(([x, y, r, s, c]) => `<path class="c4ib" d="${blob(x, y, r * 1.05, s)}" fill="none" stroke="${c}" stroke-width="10" opacity=".75" style="transform-box:fill-box;transform-origin:center;transform:scale(0);will-change:transform"/>`).join('')}
          </svg>
          ${L('Couple names (handwritten)', `<div><span class="hand" style="font:72px/1.1 Parisienne;color:var(--acc)">${nm()[0]}</span></div><div><span class="hand" style="font:54px/1.1 Parisienne;color:var(--acc2);animation-delay:.7s">&amp; ${nm()[1] || ''}</span></div><div style="font:600 10px Jost;letter-spacing:3px;color:var(--acc2);margin-top:10px">A DAY IN THE GARDEN · ${S.date.toUpperCase()}</div>`, 'div', 'id="c4in" style="position:absolute;top:340px;left:0;right:0;text-align:center;will-change:transform,opacity"')}
        </div></section>
        <section data-l="Collage" style="position:relative;height:620px;margin-top:-120px">
          ${[[28, 20, 10, 150, 190, -6], [86, 220, 0, 150, 200, 5], [29, 30, 420, 160, 180, 4], [9, 210, 440, 160, 190, -5]].map(([n, x, y, w, h, r], i) => `<div data-l="Collage print ${i + 1}" class="scat in" style="--r:${r}deg;position:absolute;left:${x}px;top:${y}px;width:${w + 12}px;padding:6px 6px 24px;background:#fff;box-shadow:0 8px 20px #0002;transform:rotate(${r}deg)">${img(n, 'cover', 'height:' + h + 'px')}</div>`).join('')}
          <div data-l="Cover photo (splash window)" style="position:absolute;left:85px;top:170px;width:220px;height:280px;clip-path:path('${blob(110, 140, 125, 7, 11, .15)}');z-index:2">${img(26, 'cover kb')}</div>
          ${film('top:410px;left:136px;z-index:3')}
        </section>
        <section data-events data-l="Sticker events" style="padding:10px 16px 20px"><div style="font:44px Parisienne;color:var(--acc2);margin-left:6px">Our days</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:10px">${E.map((e, i) => { const c = ['#E8B931', '#55623A', '#E46E8C', '#C0643B', '#55623A'][i % 5]; return `<div data-l="Event · ${e.n}" class="rise in bob" onclick="PGSS.ev(this,${e.i})" style="animation-delay:${i * .3}s;transform:rotate(${i % 2 ? 4 : -4}deg);background:#fff;border:3px solid ${c};border-radius:16px;padding:8px;position:relative;cursor:pointer"><i style="position:absolute;top:-10px;left:50px;width:60px;height:18px;background:${c};opacity:.6;transform:rotate(-8deg)"></i><div style="height:130px;border-radius:10px;overflow:hidden">${img(e.ph)}</div><div style="text-align:center;font:26px Parisienne;color:${c}">${e.n}</div></div>`; }).join('')}</div>
        </section>
        <section data-l="Create · sticker sheet" style="margin:10px 16px;background:var(--card);border:1px solid #e5dccb;border-radius:18px;padding:16px"><div style="font:36px Parisienne;color:var(--acc2)">Make something</div><div style="font-size:11px;opacity:.6">guests and the couple · tap a sticker to peel it</div>
          <div style="display:flex;justify-content:space-around;margin-top:14px">${CR.map(x => `<button data-l="Create · ${x[1]}" class="peel" onclick="this.classList.toggle('pl');PGSS.a(this,'${x[0]}')" style="background:#fff;border:2px dashed var(--acc);border-radius:16px;padding:6px 6px 8px;cursor:pointer;color:var(--ink);display:flex;flex-direction:column;align-items:center;gap:4px;transition:.4s;position:relative">${pv(x[0], 78, '12px')}<b style="font-size:11.5px">${x[1]}</b><i class="corner"></i></button>`).join('')}</div>
        </section>
        <style>.pss-c4i .hand{display:inline-block;clip-path:inset(0 100% 0 0);animation:pss-c4ihand 1.6s ease forwards}@keyframes pss-c4ihand{to{clip-path:inset(0 0 0 0)}}.pss-c4i .peel .corner{position:absolute;right:-2px;bottom:-2px;width:18px;height:18px;background:linear-gradient(135deg,transparent 50%,#e9dcc6 50%);border-radius:0 0 14px 0}.pss-c4i .peel.pl{transform:rotate(-6deg) translateY(-8px);box-shadow:0 12px 20px #0003}</style>
        ${L('Photographer credit', `Photographed by ${STU}`, 'div', 'style="text-align:center;font:22px Parisienne;color:var(--acc2);padding:20px 0 110px"')}`;
      },
      scroll(vp) {
        const n = vp.querySelector('#c4in');
        const ph = vp.querySelector('#c4iphoto');
        const rings = vp.querySelectorAll('.c4ib');
        const clips = vp.querySelectorAll('.c4ib-clip');
        if (!n) return;
        if (isCalm(vp)) {
          rings.forEach(r => setTransform(r, 'scale(1.6)'));
          clips.forEach(c => setTransform(c, 'scale(1.6)'));
          setOpacity(ph, 1);
          setOpacity(n, 0.25);
          setTransform(n, 'translateY(-80px)');
          return;
        }
        const p = clamp01(vp.scrollTop / 1200);
        const sp = easeOutCubic(p);
        rings.forEach((r, i) => {
          const sVal = clamp01((sp - i * 0.08) / 0.75) * 1.55;
          setTransform(r, `scale(${sVal.toFixed(3)})`);
        });
        clips.forEach((c, i) => {
          const sVal = clamp01((sp - i * 0.08) / 0.75) * 1.55;
          setTransform(c, `scale(${sVal.toFixed(3)})`);
        });
        setOpacity(ph, clamp01((p - 0.15) / 0.45));
        setOpacity(n, 1 - clamp01((p - 0.25) / 0.55));
        setTransform(n, `translateY(${(-sp * 80).toFixed(1)}px)`);
      }
    };
  
    const c5i = {
      id: 'c5i',
      name: 'Cinema Chapters (Nocturne) · iPhone',
      venue: '5-star ballroom · party plot · reception',
      fd: 'Bodoni Moda',
      fb: 'Jost',
      hub: 'chand',
      pal: { bg: '#0F0E0D', ink: '#F4EDE2', acc: '#D8C197', acc2: '#C98B7A', card: '#1C1A18', nav: '#24211E', navInk: '#D8C197', navOn: '#0F0E0D', hdrInk: '#D8C197', glass: '#ffffff10' },
      dpal: { bg: '#000', ink: '#F4EDE2', acc: '#D8C197', acc2: '#C98B7A', card: '#141210', nav: '#1a1816', navInk: '#D8C197', navOn: '#000', hdrInk: '#D8C197', glass: '#ffffff10' },
      motion: [
        ['One spotlight in the dark', 'on load', 'Spotlight and gold dust sit inside a 390×844 stage with zero sideways overflow.'],
        ['Iris opens inside 390×844 stage', 'scroll 0→1200px', 'Scales a 390×844 portrait and ring using transform inside a clip-path:inset(0) sticky stage—no 1120px element spill.'],
        ['Letterbox & opening title', 'end of reveal', 'Top and bottom bars scale along Y while credits fade in smoothly.'],
        ['Chapters & clapperboard', 'scroll / tap', 'Roman-numeral chapters and live preview clapperboard.']
      ],
      render() {
        const E = evs(), RN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
        return `<section data-stage style="height:${844 + 1200}px;position:relative"><div style="position:sticky;top:0;width:390px;height:844px;overflow:hidden;clip-path:inset(0);background:#000">
          ${L('Spotlight', '', 'div', 'id="c5ig" style="position:absolute;left:25px;top:250px;width:340px;height:340px;border-radius:50%;background:radial-gradient(#D8C19766,transparent 70%);will-change:opacity"')}
          ${L('Gold dust', parts('glow', 24), 'div', 'style="position:absolute;inset:0;pointer-events:none"')}
          ${L('Cover photo (iris)', `<div id="c5ifi" style="position:absolute;inset:0;will-change:transform">${img(83, 'cover kb')}</div>`, 'div', 'id="c5if" style="position:absolute;left:0;top:0;width:390px;height:844px;border-radius:50%;overflow:hidden;transform:scale(.01);will-change:transform"')}
          ${L('Iris ring', `<div id="c5ir" style="width:390px;height:390px;border-radius:50%;border:2px solid #D8C19788;box-sizing:border-box;transform:scale(.01);will-change:transform"></div>`, 'div', 'id="c5irwrap" style="position:absolute;left:0;top:227px;width:390px;height:390px;pointer-events:none;will-change:opacity"')}
          ${L('Couple names', `<div style="font:500 40px Bodoni Moda;letter-spacing:8px">${nm()[0].toUpperCase()}</div><div style="font:italic 18px Bodoni Moda;color:#D8C197">&amp;</div><div style="font:500 40px Bodoni Moda;letter-spacing:8px">${(nm()[1] || '').toUpperCase()}</div><div style="font:600 9px Jost;letter-spacing:4px;color:#D8C197;margin-top:14px">A FILM IN ${E.length} CHAPTER${E.length > 1 ? 'S' : ''}</div>`, 'div', 'id="c5in" style="position:absolute;top:340px;left:0;right:0;text-align:center;color:#F4EDE2;will-change:opacity"')}
          ${L('Letterbox top', '', 'div', 'id="c5ilt" style="position:absolute;top:0;left:0;right:0;height:140px;background:#000;z-index:3;transform:scaleY(0);transform-origin:top;will-change:transform"')}
          ${L('Letterbox bottom', '', 'div', 'id="c5ilb" style="position:absolute;bottom:0;left:0;right:0;height:140px;background:#000;z-index:3;transform:scaleY(0);transform-origin:bottom;will-change:transform"')}
          ${L('Opening credits', `<div style="font:italic 30px Bodoni Moda;color:#F4EDE2">${S.names}</div><div style="font:500 9px Jost;letter-spacing:3px;color:#D8C197;margin-top:6px">${S.date.toUpperCase()}</div>`, 'div', 'id="c5it" style="position:absolute;bottom:164px;left:0;right:0;text-align:center;z-index:4;opacity:0;will-change:opacity"')}
        </div></section>
        <div data-events></div>
        ${E.map((e, i) => `<section data-l="Event · ${e.n}" style="padding:80px 0 40px;text-align:center;background:#000;color:#F4EDE2">
          <div class="rise in" style="font:600 11px Jost;letter-spacing:6px;color:#D8C197">CHAPTER</div><div class="rise in" style="font:110px/1 Bodoni Moda;color:#D8C197">${RN[i % RN.length]}</div>
          <div class="rise in" style="font:italic 46px Bodoni Moda">${e.n}</div><div class="rise in" style="font-size:11px;color:#D8C197;opacity:.8">${e.t}</div>
          <div data-l="Film strip (moving)" style="margin-top:34px;background:#211E1B;padding:14px 0;overflow:hidden;position:relative;border-top:6px dashed #000;border-bottom:6px dashed #000" onclick="PGSS.ev(this,${e.i})"><div class="pss-istrip" style="display:flex;gap:8px;width:max-content;animation-duration:${18 + i}s">${[...Array(2)].map(() => [0, 1, 2, 3, 4].map(k => `<div style="width:100px;height:130px">${img(k ? 'e' + i + 'h' + k : e.ph)}</div>`).join('')).join('')}</div></div>
        </section>`).join('')}
        <section data-l="Create · clapperboard" id="c5ic" style="background:#000;color:#F4EDE2;text-align:center;padding:40px 0 30px">
          <div onclick="document.getElementById('c5ic').classList.toggle('open')" style="cursor:pointer;width:170px;margin:0 auto;position:relative" data-l="Clapperboard"><div id="c5iarm" style="height:34px;background:repeating-linear-gradient(110deg,#D8C197 0 18px,#0F0E0D 18px 34px);border-radius:4px;transform-origin:0 100%;transform:rotate(-22deg);transition:transform .25s"></div><div style="height:90px;background:#211E1B;border:1px solid #D8C197;border-radius:4px;display:grid;place-items:center;font:italic 22px Bodoni Moda">Your cut</div></div>
          <div style="font-size:11px;color:#D8C197;margin-top:10px">guests and the couple · tap the board</div>
          <div class="cpv" style="display:flex;justify-content:center;gap:16px;margin-top:20px">${CR.map(x => `<button data-l="Create · ${x[1]}" onclick="PGSS.a(this,'${x[0]}')" style="background:none;border:0;cursor:pointer;color:#F4EDE2;display:flex;flex-direction:column;align-items:center;gap:6px">${pv(x[0], 86, '6px')}<b style="font-size:11.5px">${x[1]}</b></button>`).join('')}</div>
          <div data-l="Toast note" style="margin:26px 20px 0;border:1px solid #D8C197;padding:16px"><div style="font:italic 16px Bodoni Moda">${Q(0)}</div><div style="font-size:10px;color:#D8C197;margin-top:4px">${QA(0)}</div><div style="font:600 10px Jost;letter-spacing:2px;color:#C98B7A;margin-top:10px">RAISE A TOAST · LEAVE A NOTE</div></div>
          <div style="font:500 9px Jost;letter-spacing:3px;color:#D8C197;padding:28px 0 100px">PHOTOGRAPHED BY ${STU.toUpperCase()}</div>
        </section>
        <style>.pss-c5i .pss-istrip{animation:pss-c5istrip linear infinite}@keyframes pss-c5istrip{to{transform:translateX(-50%)}}.pss-c5i .cpv{max-height:0;overflow:hidden;opacity:0;transition:.5s}.pss-c5i #c5ic.open .cpv{max-height:200px;opacity:1}.pss-c5i #c5ic.open #c5iarm{transform:none}</style>`;
      },
      scroll(vp) {
        const q = id => vp.querySelector('#' + id);
        const f = q('c5if'), fi = q('c5ifi'), r = q('c5ir'), rw = q('c5irwrap'), n = q('c5in'), g = q('c5ig'), lt = q('c5ilt'), lb = q('c5ilb'), t = q('c5it');
        if (!f || !fi) return;
        if (isCalm(vp)) {
          setTransform(f, 'scale(2.3)');
          setTransform(fi, 'scale(0.435)');
          setTransform(r, 'scale(2.3)');
          setOpacity(rw, 0);
          setOpacity(n, 0);
          setOpacity(g, 0);
          setTransform(lt, 'scaleY(1)');
          setTransform(lb, 'scaleY(1)');
          setOpacity(t, 1);
          return;
        }
        const p = clamp01(vp.scrollTop / 1200);
        const irisP = easeInOutSine(clamp01(p / 0.72));
        const s = 0.01 + irisP * 2.29;
        setTransform(f, `scale(${s.toFixed(4)})`);
        setTransform(fi, `scale(${(1 / s).toFixed(4)})`);
        if (r) setTransform(r, `scale(${s.toFixed(4)})`);
        if (rw) setOpacity(rw, p < 0.85 ? 1 : 0);
        setOpacity(n, 1 - clamp01(p / 0.55));
        setOpacity(g, 1 - p);
        const bars = clamp01((p - 0.72) / 0.22);   // Claude: renamed (was "lb", the same name as the bottom bar, which crashed)
        if (lt) setTransform(lt, `scaleY(${bars.toFixed(3)})`);
        if (lb) setTransform(lb, `scaleY(${bars.toFixed(3)})`);
        setOpacity(t, clamp01((p - 0.84) / 0.16));
      }
    };
  
    const g1i = {
      id: 'g1i',
      name: 'Heritage Courtyard · Dusk · iPhone',
      venue: 'Historic haveli · evening courtyard',
      fd: 'Cormorant Garamond',
      fb: 'Jost',
      hub: 'palace',
      pal: { bg: '#F6F2EC', ink: '#1E1B18', acc: '#B8925A', card: '#EFE8DC', acc2: '#7A5A32', nav: '#171C26', navInk: '#F9F7F3', navOn: '#171C26', hdrInk: '#1E1B18', glass: '#F6F2ECb8' },
      dpal: { bg: '#12151C', ink: '#F9F7F3', acc: '#CFA86E', card: '#1B202B', acc2: '#E5C38E', nav: '#0B0D12', navInk: '#F9F7F3', navOn: '#0B0D12', hdrInk: '#F9F7F3', glass: '#12151Cb8' },
      motion: [
        ['Architectural Aperture', 'scroll 0→1200px', 'Arch scales and fades smoothly inside a clipped 390×844 stage without layout-driven jumps.'],
        ['Names Glide Up', 'scroll 0→840px', 'Couple names translate and fade out cleanly as the courtyard opens.'],
        ['Plumb Line & Stagger', 'in view', 'Events and evening gallery cards appear cleanly across 1 to 20 events.'],
        ['Editorial Create Bar', 'live micro-previews', 'Reel, Post, and Add a moment previews in the dusk courtyard.']
      ],
      render() {
        const E = evs();
        const f1 = E[0] || { n: 'Celebration', t: 'Day 1', ph: 'e0', i: 0 };
        return `<section data-stage style="height:${844 + 1200}px;position:relative">
          <div id="g1ibg" style="position:sticky;top:0;width:390px;height:844px;overflow:hidden;clip-path:inset(0);background:var(--bg)">
            ${L('Couple names (opening)', `<div style="font:400 10px Jost;letter-spacing:3.5px;color:var(--acc);margin-bottom:10px">YOU ARE INVITED TO CELEBRATE</div><div style="font:500 44px/1.04 'Cormorant Garamond';letter-spacing:-0.02em;color:var(--ink)">${nm()[0]}</div><div style="font:italic 22px 'Cormorant Garamond';color:var(--acc);margin:2px 0">&amp;</div><div style="font:500 44px/1.04 'Cormorant Garamond';letter-spacing:-0.02em;color:var(--ink)">${nm()[1] || ''}</div><div style="font:500 10px Jost;letter-spacing:2.6px;color:var(--ink);opacity:.65;margin-top:14px">${S.date.toUpperCase()}</div>`, 'div', 'id="g1in" style="position:absolute;top:116px;left:24px;right:24px;text-align:center;z-index:3;will-change:transform,opacity"')}
            <div data-l="Keyhole arch aperture" id="g1ia" style="position:absolute;left:55px;top:338px;width:280px;height:440px;border-radius:140px 140px 16px 16px;overflow:hidden;border:1px solid var(--acc);transform-origin:50% 42%;box-shadow:0 24px 60px #00000018;will-change:transform">
              ${L('Cover photo (muted loop)', img(58, 'cover kb'), 'div', 'style="position:absolute;inset:0"')}
              <div style="position:absolute;inset:0;background:linear-gradient(180deg,transparent 58%,#0d101799)"></div>
              ${film('bottom:14px;left:14px')}
            </div>
            ${L('Scroll cue', 'SCROLL TO ENTER', 'div', 'id="g1ih" style="position:absolute;bottom:92px;left:0;right:0;text-align:center;font:500 9px Jost;letter-spacing:3px;color:var(--acc);will-change:opacity"')}
          </div>
        </section>
        <section id="g1idusk" data-l="Dusk Courtyard Story" style="background:#171C26;color:#F9F7F3;padding:44px 0 110px;position:relative">
          <div data-l="Brass plumb line" style="position:absolute;left:50%;top:0;bottom:140px;width:1px;background:linear-gradient(180deg,#B8925A,#B8925A33 85%,transparent);pointer-events:none"></div>
          <div style="text-align:center;padding:0 24px 36px;position:relative;z-index:2">
            <div style="display:inline-block;background:#171C26;padding:6px 14px">
              <div style="font:500 9.5px Jost;letter-spacing:3px;color:#CFA86E">THE CELEBRATIONS</div>
              <div style="font:italic 26px 'Cormorant Garamond';color:#F9F7F3;margin-top:4px">Moments under the evening sky</div>
            </div>
          </div>
          <div data-events data-l="Staggered chapters" style="padding:0 22px;position:relative;z-index:2">
            ${E.length === 1 ? `
              <div class="rise in" data-l="Event · ${f1.n}" onclick="PGSS.ev(this,${f1.i})" style="cursor:pointer;background:#1F2533;border:0.5px solid #CFA86E55;border-radius:18px;overflow:hidden">
                <div style="height:260px;overflow:hidden">${img(f1.ph, 'cover kb')}</div>
                <div style="padding:18px 20px;display:flex;justify-content:space-between;align-items:baseline">
                  <div style="font:500 24px 'Cormorant Garamond';color:#F9F7F3">${f1.n}</div>
                  <div style="font:500 10px Jost;letter-spacing:1.8px;color:#CFA86E">${f1.t.toUpperCase()}</div>
                </div>
              </div>
            ` : `
              ${E.length > 6 ? `<div data-l="Chapter index rail" style="display:flex;gap:8px;overflow-x:auto;padding-bottom:18px;margin-bottom:10px;scrollbar-width:none">${E.map(e => `<span onclick="PGSS.ev(this,${e.i})" style="flex:none;padding:6px 12px;border-radius:20px;border:0.5px solid #CFA86E55;background:#171C26;font:500 10px Jost;letter-spacing:1px;color:#E5C38E;cursor:pointer">${e.n}</span>`).join('')}</div>` : ''}
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start">
                ${E.map((e, i) => `<div class="rise in" data-l="Event · ${e.n}" onclick="PGSS.ev(this,${e.i})" style="cursor:pointer;margin-top:${i % 2 ? 28 : 0}px">
                  <div style="height:196px;border-radius:14px;overflow:hidden;border:0.5px solid #CFA86E44;box-shadow:0 14px 30px #0004">${img(e.ph, 'cover')}</div>
                  <div style="padding:10px 4px 0">
                    <div style="font:500 19px/1.15 'Cormorant Garamond';color:#F9F7F3">${e.n}</div>
                    <div style="font:400 10px Jost;letter-spacing:1.2px;color:#CFA86E;margin-top:3px">${e.t}</div>
                  </div>
                </div>`).join('')}
              </div>
            `}
          </div>
          <div data-l="Quiet Create Bar" style="margin:44px 20px 0;padding:12px;border-radius:18px;background:#ffffff0a;backdrop-filter:blur(14px);border:0.5px solid #CFA86E44;position:relative;z-index:2">
            <div style="font:500 9px Jost;letter-spacing:2.5px;color:#CFA86E;text-align:center;margin-bottom:10px">CONTRIBUTE TO THE GALLERY</div>
            <div style="display:flex;gap:8px">
              ${CR.map(x => `<button data-l="Create · ${x[1]}" onclick="PGSS.a(this,'${x[0]}')" style="flex:1;background:#171C26cc;border:0.5px solid #CFA86E33;border-radius:12px;padding:8px 6px;display:flex;flex-direction:column;align-items:center;gap:6px;color:#F9F7F3;cursor:pointer">${pv(x[0], 34, '8px')}<span style="font:500 10px Jost;letter-spacing:.4px">${x[1]}</span></button>`).join('')}
            </div>
          </div>
          <div data-l="Root Moment Contact Sheet" style="margin-top:44px;position:relative;z-index:2">
            <div style="padding:0 22px 12px;display:flex;justify-content:space-between;align-items:baseline">
              <div style="font:500 22px 'Cormorant Garamond';color:#F9F7F3">Root Moment</div>
              <div onclick="PGSS.a(this,'moments')" style="font:500 10px Jost;letter-spacing:1.8px;color:#CFA86E;cursor:pointer">VIEW FEED →</div>
            </div>
            <div style="display:grid;grid-template-columns:1.25fr 1fr;gap:4px;padding:0 20px">
              <div onclick="PGSS.a(this,'moments')" style="height:224px;border-radius:12px 0 0 12px;overflow:hidden;cursor:pointer">${img(MOM[0], 'cover')}</div>
              <div style="display:grid;grid-template-rows:1fr 1fr;gap:4px;height:224px">
                <div onclick="PGSS.a(this,'moments')" style="border-radius:0 12px 0 0;overflow:hidden;cursor:pointer">${img(MOM[1], 'cover')}</div>
                <div onclick="PGSS.a(this,'moments')" style="border-radius:0 0 12px 0;overflow:hidden;cursor:pointer">${img(MOM[5], 'cover')}</div>
              </div>
            </div>
          </div>
          <div data-l="Guest Blessing" style="margin:44px 28px 0;text-align:center;position:relative;z-index:2">
            <div style="width:28px;height:0.5px;background:#CFA86E;margin:0 auto 14px"></div>
            <div style="font:italic 20px/1.4 'Cormorant Garamond';color:#F9F7F3">${Q(0)}</div>
            <div style="font:400 10px Jost;letter-spacing:2px;color:#CFA86E;margin-top:8px">${QA(0, 1)}</div>
            <div onclick="PGSS.a(this,'notes')" style="display:inline-block;margin-top:14px;font:500 10px Jost;letter-spacing:2px;color:#F9F7F3;border-bottom:0.5px solid #CFA86E;padding-bottom:3px;cursor:pointer">LEAVE A BLESSING</div>
          </div>
          <div data-l="Photographer credit" style="text-align:center;margin-top:42px;font:400 9.5px Jost;letter-spacing:2.6px;color:#CFA86E;opacity:.85">PHOTOGRAPHED BY ${STU.toUpperCase()}</div>
        </section>`;
      },
      scroll(vp) {
        const q = id => vp.querySelector('#' + id);
        const a = q('g1ia'), n = q('g1in'), h = q('g1ih');
        if (!a || !n) return;
        if (isCalm(vp)) {
          setTransform(a, 'translateY(-140px) scale(1.38)');
          setOpacity(n, 0);
          setTransform(n, 'translateY(-36px)');
          setOpacity(h, 0);
          return;
        }
        const p = clamp01(vp.scrollTop / 1200);
        const ep = easeOutCubic(p);
        setTransform(a, `translateY(${(-ep * 140).toFixed(1)}px) scale(${(1 + ep * 0.38).toFixed(3)})`);
        setOpacity(n, 1 - clamp01(p / 0.58));
        setTransform(n, `translateY(${(-ep * 36).toFixed(1)}px)`);
        setOpacity(h, 1 - clamp01(p / 0.25));
      }
    };
  
    const g2i = {
      id: 'g2i',
      name: 'Misty Tea Estate · Morning · iPhone',
      venue: 'Munnar / Coorg hills & estate',
      fd: 'Instrument Serif',
      fb: 'Jost',
      hub: 'palm',
      pal: { bg: '#F4F6F2', ink: '#18261E', acc: '#4B6B56', card: '#E8EDE6', acc2: '#8C9E90', nav: '#18261E', navInk: '#F4F6F2', navOn: '#18261E', hdrInk: '#18261E', glass: '#F4F6F2c4' },
      dpal: { bg: '#0F1713', ink: '#ECF1EC', acc: '#7FA38B', card: '#18241E', acc2: '#567360', nav: '#090E0B', navInk: '#ECF1EC', navOn: '#090E0B', hdrInk: '#ECF1EC', glass: '#0F1713c4' },
      motion: [
        ['Morning Mist Parting', 'scroll 0→1200px', 'Mist veils part horizontally via transform and soft-focus layer fades via opacity without per-frame filter changes.'],
        ['Horizontal Terrace Path', 'horizontal scroll', 'Events scroll along a snap rail for any number of events.'],
        ['Floating Create Pill', 'in view', 'Frosted creation strip below the terrace rail.'],
        ['Botanical Calm', 'continuous', 'Smooth ease-out curves within a clipped 390×844 sticky stage.']
      ],
      render() {
        const E = evs();
        return `<section data-stage style="height:${844 + 1200}px;position:relative">
          <div style="position:sticky;top:0;width:390px;height:844px;overflow:hidden;clip-path:inset(0);background:var(--bg)">
            ${L('Cover photo (full-bleed)', img(12, 'cover kb', 'object-position:50% 35%') + `<div id="g2ifb" style="position:absolute;inset:0;filter:blur(6px) brightness(1.04);pointer-events:none;will-change:opacity">${img(12, 'cover', 'object-position:50% 35%')}</div>`, 'div', 'id="g2if" style="position:absolute;inset:0;transform:scale(1.06);will-change:transform"')}
            <div style="position:absolute;inset:0;background:linear-gradient(180deg,var(--bg) 0%,transparent 34%,transparent 62%,var(--bg) 100%);pointer-events:none"></div>
            <div id="g2iml" data-l="Mist veil left" style="position:absolute;inset:0 45% 0 0;background:linear-gradient(90deg,var(--bg) 55%,transparent);pointer-events:none;will-change:transform"></div>
            <div id="g2imr" data-l="Mist veil right" style="position:absolute;inset:0 0 0 45%;background:linear-gradient(270deg,var(--bg) 55%,transparent);pointer-events:none;will-change:transform"></div>
            ${L('Couple names', `<div style="font:500 9.5px Jost;letter-spacing:3.2px;color:var(--acc);margin-bottom:8px">IN THE HIGH HILLS</div><div style="font:400 46px/1 'Instrument Serif';color:var(--ink)">${S.names}</div><div style="font:400 10.5px Jost;letter-spacing:2.2px;color:var(--ink);opacity:.7;margin-top:10px">${S.date.toUpperCase()}</div>`, 'div', 'id="g2in" style="position:absolute;top:290px;left:24px;right:24px;text-align:center;z-index:4;will-change:transform,opacity"')}
            ${film('bottom:112px;left:22px')}
          </div>
        </section>
        <section data-l="Estate Terrace Journey" style="padding:28px 0 110px;background:var(--bg)">
          <div data-events style="padding:0 22px 14px;display:flex;justify-content:space-between;align-items:baseline">
            <div>
              <div style="font:500 9.5px Jost;letter-spacing:2.8px;color:var(--acc)">THE TERRACE PATH</div>
              <div style="font:400 28px 'Instrument Serif';color:var(--ink);margin-top:2px">Gatherings in the mist</div>
            </div>
            <div style="font:400 10px Jost;letter-spacing:1.4px;color:var(--acc)">${E.length > 1 ? 'SWIPE →' : 'SINGLE DAY'}</div>
          </div>
          <div data-l="Horizontal event rail" style="display:flex;gap:14px;overflow-x:auto;padding:4px 22px 16px;scroll-snap-type:x mandatory;scrollbar-width:none">
            ${E.map(e => `<div class="rise in" data-l="Event · ${e.n}" onclick="PGSS.ev(this,${e.i})" style="flex:0 0 ${E.length === 1 ? '346px' : '244px'};scroll-snap-align:center;cursor:pointer">
              <div style="height:300px;border-radius:20px;overflow:hidden;border:0.5px solid color-mix(in srgb,var(--acc) 35%,transparent);position:relative">
                ${img(e.ph, 'cover')}
                <div style="position:absolute;inset:0;background:linear-gradient(180deg,transparent 55%,#0e1712b8)"></div>
                <div style="position:absolute;left:18px;right:18px;bottom:18px;color:#F4F6F2">
                  <div style="font:400 9.5px Jost;letter-spacing:2px;opacity:.8">${e.t.toUpperCase()}</div>
                  <div style="font:400 26px/1.1 'Instrument Serif';margin-top:3px">${e.n}</div>
                </div>
              </div>
            </div>`).join('')}
          </div>
          <div data-l="Frosted Create Bar" class="rise in" style="margin:26px 22px 0;padding:12px 14px;border-radius:18px;background:var(--card);border:0.5px solid color-mix(in srgb,var(--acc) 30%,transparent);display:flex;align-items:center;justify-content:space-between;gap:8px">
            ${CR.map(x => `<button data-l="Create · ${x[1]}" onclick="PGSS.a(this,'${x[0]}')" style="flex:1;background:var(--bg);border:0.5px solid color-mix(in srgb,var(--acc) 25%,transparent);border-radius:12px;padding:8px 6px;display:flex;flex-direction:column;align-items:center;gap:5px;color:var(--ink);cursor:pointer">${pv(x[0], 34, '8px')}<span style="font:500 10px Jost">${x[1]}</span></button>`).join('')}
          </div>
          <div data-l="Root Moment Editorial" class="rise in" style="margin:36px 22px 0">
            <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px">
              <div style="font:400 26px 'Instrument Serif';color:var(--ink)">Root Moment</div>
              <div onclick="PGSS.a(this,'moments')" style="font:500 10px Jost;letter-spacing:1.8px;color:var(--acc);cursor:pointer">ALL MOMENTS →</div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              <div onclick="PGSS.a(this,'moments')" style="height:176px;border-radius:16px;overflow:hidden;cursor:pointer">${img(MOM[2], 'cover')}</div>
              <div onclick="PGSS.a(this,'moments')" style="height:176px;border-radius:16px;overflow:hidden;cursor:pointer">${img(MOM[6], 'cover')}</div>
            </div>
          </div>
          <div data-l="Guest Note" class="rise in" style="margin:36px 24px 0;padding:22px 20px;border-radius:18px;background:var(--card);text-align:center">
            <div style="font:italic 21px/1.35 'Instrument Serif';color:var(--ink)">${Q(0)}</div>
            <div style="font:500 9.5px Jost;letter-spacing:2px;color:var(--acc);margin-top:8px">${QA(0, 1)}</div>
            <div onclick="PGSS.a(this,'notes')" style="display:inline-block;margin-top:12px;font:500 10px Jost;letter-spacing:1.8px;color:var(--ink);border-bottom:0.5px solid var(--acc);padding-bottom:2px;cursor:pointer">ADD YOUR NOTE</div>
          </div>
          <div data-l="Photographer credit" style="text-align:center;margin-top:34px;font:400 9.5px Jost;letter-spacing:2.5px;color:var(--acc)">PHOTOGRAPHED BY ${STU.toUpperCase()}</div>
        </section>`;
      },
      scroll(vp) {
        const q = id => vp.querySelector('#' + id);
        const f = q('g2if'), fb = q('g2ifb'), ml = q('g2iml'), mr = q('g2imr'), n = q('g2in');
        if (!f || !n) return;
        if (isCalm(vp)) {
          if (ml) setTransform(ml, 'translateX(-110%)');
          if (mr) setTransform(mr, 'translateX(110%)');
          if (fb) setOpacity(fb, 0);
          setTransform(f, 'scale(1)');
          setTransform(n, 'translateY(160px)');
          setOpacity(n, 0.25);
          return;
        }
        const p = clamp01(vp.scrollTop / 1200);
        const ep = easeOutCubic(p);
        if (ml) setTransform(ml, `translateX(${(-ep * 110).toFixed(1)}%)`);
        if (mr) setTransform(mr, `translateX(${(ep * 110).toFixed(1)}%)`);
        if (fb) setOpacity(fb, 1 - ep);
        setTransform(f, `scale(${(1.06 - ep * 0.06).toFixed(4)})`);
        setTransform(n, `translateY(${(ep * 160).toFixed(1)}px)`);
        setOpacity(n, Math.max(0.2, 1 - ep * 0.75));
      }
    };
  
    const g3i = {
      id: 'g3i',
      name: 'Alabaster Gallery · Minimal Luxury · iPhone',
      venue: 'Modern banquet · architectural hall',
      fd: 'Bodoni Moda',
      fb: 'Jost',
      hub: 'chand',
      pal: { bg: '#FAF9F6', ink: '#141413', acc: '#8E795E', card: '#F1EFEA', acc2: '#C5B8A5', nav: '#141413', navInk: '#FAF9F6', navOn: '#141413', hdrInk: '#141413', glass: '#FAF9F6cc' },
      dpal: { bg: '#0E0E0D', ink: '#F5F4F0', acc: '#BFA98A', card: '#191917', acc2: '#5C554B', nav: '#050505', navInk: '#F5F4F0', navOn: '#050505', hdrInk: '#F5F4F0', glass: '#0E0E0Dcc' },
      motion: [
        ['Gallery Frame Unveil', 'scroll 0→1200px', 'Portrait scales and translates smoothly inside a 390×844 clipped frame without animating width/height/top/left.'],
        ['Monograph Index', 'in view', 'Numbered event plates for 1 to 20 events.'],
        ['Tactile Create Drawer', 'tap to expand', 'Reel, Post, and Add a moment strip.'],
        ['iPhone-Grade Restraint', 'continuous', 'Smooth transform and opacity motion on scroll.']
      ],
      render() {
        const E = evs();
        return `<section data-stage style="height:${844 + 1200}px;position:relative">
          <div style="position:sticky;top:0;width:390px;height:844px;overflow:hidden;clip-path:inset(0);background:var(--bg)">
            ${L('Monograph title', `<div style="font:500 9px Jost;letter-spacing:3.5px;color:var(--acc);margin-bottom:8px">MONOGRAPH · ${S.date.toUpperCase()}</div><div style="font:400 38px/1.08 'Bodoni Moda';letter-spacing:-0.02em;color:var(--ink)">${S.names}</div>`, 'div', 'id="g3in" style="position:absolute;top:106px;left:24px;right:24px;text-align:center;z-index:3;will-change:transform,opacity"')}
            <div id="g3im" data-l="Museum mat frame" style="position:absolute;left:36px;right:36px;top:216px;height:510px;border-radius:12px;overflow:hidden;border:0.5px solid color-mix(in srgb,var(--acc) 45%,transparent);box-shadow:0 20px 50px #00000012;transform-origin:50% 42%;will-change:transform">
              ${L('Cover photo', img(59, 'cover kb'), 'div', 'style="position:absolute;inset:0"')}
              ${film('bottom:14px;left:14px')}
            </div>
          </div>
        </section>
        <section data-l="Curated Plates" style="padding:20px 24px 110px;background:var(--bg)">
          <div data-events style="display:flex;justify-content:space-between;align-items:baseline;padding-bottom:14px;border-bottom:0.5px solid color-mix(in srgb,var(--acc) 40%,transparent)">
            <div style="font:500 10px Jost;letter-spacing:2.8px;color:var(--acc)">ORDER OF EVENTS</div>
            <div style="font:italic 15px 'Bodoni Moda';color:var(--ink)">Curated Chapters</div>
          </div>
          <div data-l="Event plates">
            ${E.map((e, i) => `<div class="rise in" data-l="Plate · ${e.n}" onclick="PGSS.ev(this,${e.i})" style="display:flex;align-items:center;gap:14px;padding:16px 0;border-bottom:0.5px solid color-mix(in srgb,var(--acc) 25%,transparent);cursor:pointer">
              <div style="font:400 13px 'Bodoni Moda';color:var(--acc);width:22px">${String(i + 1).padStart(2, '0')}</div>
              <div style="width:54px;height:68px;border-radius:8px;overflow:hidden;flex:none">${img(e.ph, 'cover')}</div>
              <div style="flex:1;min-width:0">
                <div style="font:500 20px/1.15 'Bodoni Moda';color:var(--ink)">${e.n}</div>
                <div style="font:400 10.5px Jost;letter-spacing:1px;color:var(--acc);margin-top:3px">${e.t}</div>
              </div>
              <div style="font:400 14px Jost;color:var(--acc)">→</div>
            </div>`).join('')}
          </div>
          <div data-l="Create Strip" class="rise in" style="margin-top:32px;padding:14px;border-radius:16px;background:var(--card);border:0.5px solid color-mix(in srgb,var(--acc) 30%,transparent)">
            <div style="display:flex;gap:8px">
              ${CR.map(x => `<button data-l="Create · ${x[1]}" onclick="PGSS.a(this,'${x[0]}')" style="flex:1;background:var(--bg);border:0.5px solid color-mix(in srgb,var(--acc) 25%,transparent);border-radius:11px;padding:9px 6px;display:flex;flex-direction:column;align-items:center;gap:6px;color:var(--ink);cursor:pointer">${pv(x[0], 34, '6px')}<span style="font:500 10px Jost">${x[1]}</span></button>`).join('')}
            </div>
          </div>
          <div data-l="Root Moment Triptych" class="rise in" style="margin-top:36px">
            <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px">
              <div style="font:500 21px 'Bodoni Moda';color:var(--ink)">Root Moment</div>
              <div onclick="PGSS.a(this,'moments')" style="font:500 9.5px Jost;letter-spacing:2px;color:var(--acc);cursor:pointer">EXPLORE →</div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">
              ${[MOM[3], MOM[4], MOM[8]].map(m => `<div onclick="PGSS.a(this,'moments')" style="height:126px;border-radius:8px;overflow:hidden;cursor:pointer">${img(m, 'cover')}</div>`).join('')}
            </div>
          </div>
          <div data-l="Guest Note" class="rise in" style="margin-top:36px;padding:24px 16px;border-top:0.5px solid color-mix(in srgb,var(--acc) 35%,transparent);border-bottom:0.5px solid color-mix(in srgb,var(--acc) 35%,transparent);text-align:center">
            <div style="font:italic 19px/1.4 'Bodoni Moda';color:var(--ink)">${Q(0)}</div>
            <div style="font:500 9.5px Jost;letter-spacing:2.2px;color:var(--acc);margin-top:8px">${QA(0, 1)}</div>
            <div onclick="PGSS.a(this,'notes')" style="display:inline-block;margin-top:12px;font:500 9.5px Jost;letter-spacing:2px;color:var(--ink);text-decoration:underline;text-underline-offset:4px;cursor:pointer">SIGN THE GUESTBOOK</div>
          </div>
          <div data-l="Photographer credit" style="text-align:center;margin-top:32px;font:400 9px Jost;letter-spacing:2.8px;color:var(--acc)">PHOTOGRAPHED BY ${STU.toUpperCase()}</div>
        </section>`;
      },
      scroll(vp) {
        const q = id => vp.querySelector('#' + id);
        const m = q('g3im'), n = q('g3in');
        if (!m || !n) return;
        if (isCalm(vp)) {
          setTransform(m, 'translateY(-95px) scale(1.18)');
          setOpacity(n, 0);
          setTransform(n, 'translateY(-24px)');
          return;
        }
        const p = clamp01(vp.scrollTop / 1200);
        const ep = easeOutCubic(p);
        setTransform(m, `translateY(${(-ep * 95).toFixed(1)}px) scale(${(1 + ep * 0.18).toFixed(3)})`);
        setOpacity(n, 1 - clamp01(p / 0.55));
        setTransform(n, `translateY(${(-ep * 24).toFixed(1)}px)`);
      }
    };
  
    return { c1i, c2i, c3i, c4i, c5i, g1i, g2i, g3i };
  })();
  // ---- step 118: laptop versions (wide, 1200 px design) of the 8 story templates — by Gemini ----
  // Laptop versions (wide) of the 8 story templates — by Gemini, step 118
  const WIDE = {
    c5: {
      render() {
        const E = evs(), RN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
        return `<style>
          .c5w-wrap{position:relative;width:1200px;background:#000;color:#F4EDE2;overflow-x:clip}
          .c5w-stage{position:sticky;top:0;width:1200px;height:750px;overflow:hidden;clip-path:inset(0);background:#000}
          .c5w-iris-wrap{position:absolute;left:225px;top:0;width:750px;height:750px;border-radius:50%;overflow:hidden;transform:scale(.01);transform-origin:50% 50%;will-change:transform}
          .c5w-iris-inner{position:absolute;left:-225px;top:0;width:1200px;height:750px;will-change:transform}
          .c5w-ring-wrap{position:absolute;left:225px;top:0;width:750px;height:750px;pointer-events:none;will-change:opacity}
          .c5w-ring{width:750px;height:750px;border-radius:50%;border:2px solid #D8C19788;transform:scale(.01);transform-origin:50% 50%;will-change:transform}
          .c5w-bar-t{position:absolute;left:0;right:0;top:0;height:86px;background:#000;z-index:3;transform:scaleY(0);transform-origin:top;will-change:transform}
          .c5w-bar-b{position:absolute;left:0;right:0;bottom:0;height:86px;background:#000;z-index:3;transform:scaleY(0);transform-origin:bottom;will-change:transform}
          .c5w-body{padding:72px 64px 128px;background:#000;color:#F4EDE2}
          .c5w-ch-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:28px;margin-top:24px}
          .c5w-ch-card{background:#1C1A18;border:1px solid #D8C19733;border-radius:14px;padding:18px;cursor:pointer;text-align:left}
          .c5w-ch-card:focus-visible,.c5w-pv-btn:focus-visible,.c5w-toast-box:focus-visible{outline:2px solid #D8C197;outline-offset:3px}
          .c5w-strip-rail{margin-top:14px;background:#211E1B;padding:10px 0;overflow:hidden;border-top:5px dashed #000;border-bottom:5px dashed #000}
          .c5w-strip-track{display:flex;gap:8px;width:max-content;animation:c5w-marquee 24s linear infinite}
          @keyframes c5w-marquee{to{transform:translateX(-50%)}}
          .c5w-clap-box{margin:48px auto 0;max-width:720px;background:#141210;border:1px solid #D8C19744;border-radius:18px;padding:28px;text-align:center}
          .c5w-pv-row{display:flex;justify-content:center;gap:28px;margin-top:22px;flex-wrap:wrap}
          .c5w-pv-btn{background:none;border:0;color:#F4EDE2;display:flex;flex-direction:column;align-items:center;gap:8px;padding:8px;min-height:44px;cursor:pointer}
          .c5w-toast-box{margin:28px auto 0;max-width:680px;border:1px solid #D8C197;padding:20px 24px;cursor:pointer}
        </style>
        <div class="c5w-wrap">
          <section data-stage style="height:${750 + 1100}px;position:relative">
            <div class="c5w-stage">
              ${L('Spotlight', '', 'div', 'id="c5wg" style="position:absolute;left:360px;top:135px;width:480px;height:480px;border-radius:50%;background:radial-gradient(#D8C19766,transparent 70%);pointer-events:none;will-change:opacity"')}
              ${L('Gold dust', parts('glow', 28), 'div', 'style="position:absolute;inset:0;pointer-events:none"')}
              ${L('Cover photo (iris)', `<div class="c5w-iris-wrap" id="c5wf"><div class="c5w-iris-inner" id="c5wfi">${img(83, 'cover kb')}</div></div>`)}
              ${L('Iris ring', `<div class="c5w-ring-wrap" id="c5wrw"><div class="c5w-ring" id="c5wr"></div></div>`)}
              ${L('Couple names', `<div style="font:500 54px/1.05 Bodoni Moda;letter-spacing:10px">${nm()[0].toUpperCase()}</div><div style="font:italic 22px Bodoni Moda;color:#D8C197;margin:4px 0">&amp;</div><div style="font:500 54px/1.05 Bodoni Moda;letter-spacing:10px">${(nm()[1] || '').toUpperCase()}</div><div style="font:600 11px Jost;letter-spacing:4px;color:#D8C197;margin-top:16px">A FILM IN ${E.length} CHAPTER${E.length > 1 ? 'S' : ''}</div>`, 'div', 'id="c5wn" style="position:absolute;top:220px;left:240px;right:240px;text-align:center;color:#F4EDE2;z-index:2;pointer-events:none;will-change:opacity"')}
              ${L('Letterbox top', '', 'div', 'class="c5w-bar-t" id="c5wlt"')}
              ${L('Letterbox bottom', '', 'div', 'class="c5w-bar-b" id="c5wlb"')}
              ${L('Opening credits', `<div style="font:italic 34px Bodoni Moda;color:#F4EDE2">${S.names}</div><div style="font:500 11px Jost;letter-spacing:3px;color:#D8C197;margin-top:6px">${S.date.toUpperCase()}</div>`, 'div', 'id="c5wt" style="position:absolute;bottom:104px;left:240px;right:240px;text-align:center;z-index:4;opacity:0;pointer-events:none;will-change:opacity"')}
            </div>
          </section>
          <div data-events class="c5w-body">
            <div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #D8C19744;padding-bottom:14px">
              <div>
                <div style="font:600 11px Jost;letter-spacing:4px;color:#D8C197">NOCTURNE REEL</div>
                <h2 style="font:italic 38px/1.1 Bodoni Moda;margin:4px 0 0;max-width:65ch">Cinema Chapters</h2>
              </div>
              <div style="font:500 12px Jost;letter-spacing:2px;color:#D8C197">${E.length} ${E.length === 1 ? 'CHAPTER' : 'CHAPTERS'}</div>
            </div>
            <div class="c5w-ch-grid">
              ${E.map((e, i) => `<div data-l="Event · ${e.n}" class="c5w-ch-card" role="button" tabindex="0" onclick="PGSS.ev(this,${e.i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.ev(this,${e.i})}">
                <div style="display:flex;justify-content:space-between;align-items:baseline">
                  <span style="font:600 11px Jost;letter-spacing:4px;color:#D8C197">CHAPTER ${RN[i % RN.length]}</span>
                  <span style="font:500 11px Jost;color:#D8C197;opacity:.8">${e.t}</span>
                </div>
                <div style="font:italic 28px/1.15 Bodoni Moda;margin-top:6px">${e.n}</div>
                <div data-l="Film strip (moving)" class="c5w-strip-rail">
                  <div class="c5w-strip-track" style="animation-duration:${18 + (i % 6)}s">
                    ${[...Array(2)].map(() => [0, 1, 2, 3, 4].map(k => `<div style="width:92px;height:118px;flex:none">${img(k ? 'e' + i + 'h' + k : e.ph)}</div>`).join('')).join('')}
                  </div>
                </div>
              </div>`).join('')}
            </div>
            <section data-l="Create · clapperboard" id="c5wc" class="c5w-clap-box">
              <div data-l="Clapperboard" role="button" tabindex="0" onclick="document.getElementById('c5wc').classList.toggle('open')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();document.getElementById('c5wc').classList.toggle('open')}" style="cursor:pointer;width:190px;margin:0 auto">
                <div style="height:34px;background:repeating-linear-gradient(110deg,#D8C197 0 18px,#0F0E0D 18px 34px);border-radius:4px"></div>
                <div style="height:84px;background:#211E1B;border:1px solid #D8C197;border-radius:4px;display:grid;place-items:center;font:italic 24px Bodoni Moda">Your cut</div>
              </div>
              <div style="font-size:12px;color:#D8C197;margin-top:10px">guests and the couple · tap the board</div>
              <div class="c5w-pv-row">
                ${CR.map(x => `<button type="button" data-l="Create · ${x[1]}" class="c5w-pv-btn" onclick="PGSS.a(this,'${x[0]}')">${pv(x[0], 86, '8px')}<b>${x[1]}</b></button>`).join('')}
              </div>
              ${L('Toast note', `<div style="font:italic 18px Bodoni Moda">${Q(0)}</div><div style="font-size:11px;color:#D8C197;margin-top:4px">${QA(0)}</div><div style="font:600 11px Jost;letter-spacing:2px;color:#C98B7A;margin-top:10px">RAISE A TOAST · LEAVE A NOTE</div>`, 'div', 'class="c5w-toast-box" role="button" tabindex="0" onclick="PGSS.a(this,\'notes\')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();PGSS.a(this,\'notes\')}"')}
            </section>
            ${L('Photographer credit', `PHOTOGRAPHED BY ${STU.toUpperCase()}`, 'div', 'style="text-align:center;font:500 11px Jost;letter-spacing:3px;color:#D8C197;padding:36px 0 64px"')}
          </div>
        </div>`;
      },
      scroll(vp) {
        const q = id => vp.querySelector('#' + id);
        const f = q('c5wf'), fi = q('c5wfi'), r = q('c5wr'), rw = q('c5wrw'), n = q('c5wn'), g = q('c5wg'), lt = q('c5wlt'), lb = q('c5wlb'), t = q('c5wt');
        if (!f || !fi) return;
        const calm = window.pgCalm || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        if (calm) {
          f.style.transform = 'scale(2.1)';
          fi.style.transform = 'scale(0.4762)';
          if (r) r.style.transform = 'scale(2.1)';
          if (rw) rw.style.opacity = '0';
          if (n) n.style.opacity = '0';
          if (g) g.style.opacity = '0';
          if (lt) lt.style.transform = 'scaleY(1)';
          if (lb) lb.style.transform = 'scaleY(1)';
          if (t) t.style.opacity = '1';
          return;
        }
        const p = Math.max(0, Math.min(1, vp.scrollTop / 1100));
        const ip = Math.max(0, Math.min(1, p / 0.72));
        const s = 0.01 + ip * 2.09;
        f.style.transform = `scale(${s.toFixed(4)})`;
        fi.style.transform = `scale(${(1 / s).toFixed(4)})`;
        if (r) r.style.transform = `scale(${s.toFixed(4)})`;
        if (rw) rw.style.opacity = p < 0.85 ? '1' : '0';
        if (n) n.style.opacity = String(Math.max(0, 1 - p * 1.8));
        if (g) g.style.opacity = String(Math.max(0, 1 - p));
        const bars = Math.max(0, Math.min(1, (p - 0.72) / 0.22));
        if (lt) lt.style.transform = `scaleY(${bars.toFixed(3)})`;
        if (lb) lb.style.transform = `scaleY(${bars.toFixed(3)})`;
        if (t) t.style.opacity = String(Math.max(0, Math.min(1, (p - 0.84) / 0.16)));
      }
    },

    c3: {
      render() {
        const E = evs();
        const cl = (x, y, r, k) => `<g class="c3wc" data-d="${k}"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + r}" cy="${y + 10}" r="${r * .8}" fill="#fff"/><circle cx="${x - r}" cy="${y + 14}" r="${r * .7}" fill="#fff"/></g>`;
        return `<style>
          .c3w-wrap{position:relative;width:1200px;background:var(--bg);color:var(--ink);overflow-x:clip}
          .c3w-stage{position:sticky;top:0;width:1200px;height:750px;overflow:hidden;clip-path:inset(0);background:linear-gradient(#DCE6EA,#EEF0EB)}
          .c3w-drift{position:absolute;inset:0;pointer-events:none;animation:c3w-drift 9s ease-in-out infinite}
          @keyframes c3w-drift{50%{transform:translateX(12px)}}
          .c3w-spread{padding:72px 56px 56px;max-width:1200px}
          .c3w-book{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:24px;margin-top:24px}
          .c3w-page{background:var(--card);border:1px solid color-mix(in srgb,var(--acc) 35%,transparent);border-radius:16px;padding:18px;cursor:pointer;text-align:left}
          .c3w-page:focus-visible,.c3w-btn:focus-visible,.c3w-tab:focus-visible{outline:2px solid var(--acc);outline-offset:3px}
          .c3w-peeks{display:flex;gap:8px;margin-top:12px;align-items:center}
          .c3w-notes{padding:36px 56px 128px;max-width:780px}
          .c3w-tab{position:fixed;bottom:98px;right:48px;z-index:42;background:var(--card);color:var(--ink);border:1px solid color-mix(in srgb,var(--acc) 45%,transparent);padding:10px 18px;border-radius:18px;font:600 12px Jost;cursor:pointer}
          .c3w-drawer{position:fixed;left:64px;right:64px;bottom:98px;z-index:45;background:var(--bg);color:var(--ink);border:1px solid color-mix(in srgb,var(--acc) 40%,transparent);border-radius:24px;padding:24px 28px;transform:translateY(140%);opacity:0;transition:transform .45s cubic-bezier(.2,.9,.2,1),opacity .35s;box-shadow:0 16px 40px #0004}
          .c3w-drawer.open{transform:none;opacity:1}
          .c3w-btn{background:var(--card);border:1px solid color-mix(in srgb,var(--acc) 30%,transparent);border-radius:14px;padding:12px 16px;min-height:44px;display:flex;align-items:center;gap:12px;color:var(--ink);cursor:pointer}
        </style>
        <div class="c3w-wrap">
          <section data-stage style="height:${750 + 1100}px;position:relative">
            <div class="c3w-stage">
              ${L('Mountains (far)', `<svg width="1200" height="750"><path d="M0,510 L220,410 L460,475 L700,350 L960,455 L1200,400 V750 H0Z" fill="#5D6C70" opacity=".55"/></svg>`, 'div', 'id="c3wm1" style="position:absolute;inset:0;pointer-events:none;will-change:transform"')}
              ${L('Mountains (near)', `<svg width="1200" height="750"><path d="M0,590 L320,505 L620,565 L900,500 L1200,555 V750 H0Z" fill="#1E3A2C"/></svg>`, 'div', 'id="c3wm2" style="position:absolute;inset:0;pointer-events:none;will-change:transform"')}
              ${L('Cover photo (in mountain)', img(1, 'cover kb'), 'div', 'id="c3wf" style="position:absolute;inset:0;transform:translateY(100%);will-change:transform"')}
              ${L('Clouds', `<svg width="1200" height="750">${cl(180, 170, 74, -1)}${cl(980, 210, 82, 1)}${cl(340, 390, 78, -1)}${cl(860, 440, 74, 1)}${cl(150, 580, 70, -1)}${cl(1020, 610, 72, 1)}</svg>`, 'div', 'class="c3w-drift"')}
              ${L('Couple names', `<div style="font:76px/1 'Instrument Serif'">${nm()[0]}</div><div style="font:italic 56px 'Instrument Serif'">&amp; ${nm()[1] || ''}</div>`, 'div', 'id="c3wn" style="position:absolute;top:220px;left:240px;right:240px;text-align:center;color:#1E3A2C;opacity:0;z-index:3;pointer-events:none;will-change:transform,opacity"')}
              ${L('Date', S.date.toUpperCase(), 'div', 'id="c3wd" style="position:absolute;top:388px;left:240px;right:240px;text-align:center;font:600 13px Jost;letter-spacing:4px;color:#5D6C70;z-index:3;pointer-events:none;will-change:opacity"')}
            </div>
          </section>
          <div data-events class="c3w-spread">
            <div style="font:600 11px Jost;letter-spacing:3.5px;color:var(--acc)">OPEN CHAPTER SPREAD</div>
            <h2 style="font:42px/1.1 'Instrument Serif';margin:6px 0 0;max-width:65ch">Pages side by side</h2>
            <div class="c3w-book">
              ${E.map((e, i) => `<div data-l="Event · ${e.n}" class="c3w-page" role="button" tabindex="0" onclick="PGSS.ev(this,${e.i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.ev(this,${e.i})}">
                <div data-l="Progress bars" style="display:flex;gap:4px;margin-bottom:10px">${E.map((_, k) => `<i style="flex:1;height:3px;border-radius:2px;background:var(--acc);opacity:${k <= i ? 1 : .28}"></i>`).join('')}</div>
                <div style="font:600 10px Jost;letter-spacing:3px;color:var(--acc2)">PAGE ${i + 1}</div>
                <div style="height:210px;border-radius:10px;overflow:hidden;margin-top:8px">${img(e.ph, 'cover')}</div>
                <div style="font:30px/1.1 'Instrument Serif';margin-top:12px">${e.n}</div>
                <div data-l="Peek photos" class="c3w-peeks">
                  ${[0, 1, 2, 3].map(k => `<div style="width:46px;height:44px;border-radius:6px;overflow:hidden;flex:none">${img('e' + i + 'h' + (k + 1))}</div>`).join('')}
                </div>
              </div>`).join('')}
            </div>
          </div>
          <section data-l="Notes page" class="c3w-notes">
            <div style="font:44px 'Instrument Serif';max-width:65ch">Words for us</div>
            ${QL().map(q => `<div style="font:italic 21px/1.45 'Instrument Serif';margin:20px 0;border-left:2px solid var(--acc);padding-left:16px;max-width:65ch">${q}</div>`).join('')}
            <div style="font-size:11px;opacity:.65;margin-top:32px">Photographed by ${STU}</div>
          </section>
          ${ov(L('Drawer tab', '↑ Make something', 'button', 'type="button" class="c3w-tab" onclick="document.getElementById(\'c3wdr\').classList.toggle(\'open\')"'))}
          ${ov(`<div id="c3wdr" data-l="Create drawer" class="c3w-drawer">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div><div style="font:32px 'Instrument Serif'">Make something</div><div style="font-size:12px;opacity:.7">from this wedding · guests and the couple</div></div>
              <button type="button" onclick="this.parentNode.parentNode.classList.remove('open')" style="min-height:44px;padding:0 14px;border-radius:12px;background:var(--card);cursor:pointer">Close</button>
            </div>
            <div style="display:flex;gap:14px;margin-top:18px;flex-wrap:wrap">
              ${CR.map(x => `<button type="button" data-l="Create · ${x[1]}" class="c3w-btn" onclick="PGSS.a(this,'${x[0]}')">${pv(x[0], 56, '10px')}<span><b>${x[1]}</b><br><small style="opacity:.7">${x[2]}</small></span></button>`).join('')}
            </div>
          </div>`)}
        </div>`;
      },
      scroll(vp) {
        const q = id => vp.querySelector('#' + id);
        const n = q('c3wn'), d = q('c3wd'), m1 = q('c3wm1'), m2 = q('c3wm2'), f = q('c3wf');
        const clouds = vp.querySelectorAll('.c3wc');
        if (!n || !f) return;
        const calm = window.pgCalm || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        if (calm) {
          clouds.forEach(c => { const dir = +(c.dataset.d || 1); c.style.transform = `translateX(${dir * 380}px)`; });
          if (d) d.style.opacity = '0';
          n.style.opacity = '1';
          n.style.transform = 'translateY(0px)';
          if (m1) m1.style.transform = 'translateY(36px)';
          if (m2) m2.style.transform = 'translateY(80px)';
          f.style.transform = 'translateY(0%)';
          return;
        }
        const p = Math.max(0, Math.min(1, vp.scrollTop / 1100));
        clouds.forEach(c => {
          const dir = +(c.dataset.d || 1);
          c.style.transform = `translateX(${(dir * p * 380).toFixed(1)}px)`;
        });
        if (d) d.style.opacity = String(Math.max(0, 1 - p * 3));
        const nOp = Math.min(1, p * 2.5) * (1 - Math.max(0, (p - 0.75) * 4));
        n.style.opacity = String(Math.max(0, nOp));
        n.style.transform = `translateY(${((1 - Math.min(1, p * 2)) * 54).toFixed(1)}px)`;
        if (m1) m1.style.transform = `translateY(${(p * 36).toFixed(1)}px)`;
        if (m2) m2.style.transform = `translateY(${(p * 80).toFixed(1)}px)`;
        const fProg = Math.max(0, Math.min(1, (p - 0.42) / 0.58));
        f.style.transform = `translateY(${((1 - fProg) * 100).toFixed(1)}%)`;
      }
    },

    g1: {
      render() {
        const E = evs();
        const f1 = E[0] || { n: 'Celebration', t: 'Day 1', ph: 'e0', i: 0 };
        return `<style>
          .g1w-wrap{position:relative;width:1200px;background:var(--bg);color:var(--ink);overflow-x:clip}
          .g1w-stage{position:sticky;top:0;width:1200px;height:750px;overflow:hidden;clip-path:inset(0);background:var(--bg)}
          .g1w-arch{position:absolute;left:430px;top:240px;width:340px;height:440px;border-radius:170px 170px 16px 16px;overflow:hidden;border:1px solid var(--acc);transform-origin:50% 42%;will-change:transform}
          .g1w-dusk{background:#171C26;color:#F9F7F3;padding:56px 56px 128px;position:relative}
          .g1w-line{position:absolute;left:50%;top:0;bottom:140px;width:1px;background:linear-gradient(180deg,#B8925A,#B8925A33 85%,transparent);pointer-events:none}
          .g1w-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:24px;position:relative;z-index:2}
          .g1w-arch-card{cursor:pointer;background:#1F2533;border:1px solid #CFA86E44;border-radius:150px 150px 16px 16px;padding:12px 12px 18px;text-align:center}
          .g1w-arch-card:focus-visible,.g1w-btn:focus-visible,.g1w-link:focus-visible{outline:2px solid #CFA86E;outline-offset:3px}
          .g1w-arch-photo{height:240px;border-radius:140px 140px 12px 12px;overflow:hidden}
          .g1w-bar{margin:48px auto 0;max-width:720px;padding:14px 18px;border-radius:18px;background:#ffffff0d;border:1px solid #CFA86E44;position:relative;z-index:2}
          .g1w-btn{flex:1;min-height:44px;background:#171C26cc;border:1px solid #CFA86E33;border-radius:12px;padding:10px 8px;display:flex;flex-direction:column;align-items:center;gap:6px;color:#F9F7F3;cursor:pointer}
          .g1w-link{cursor:pointer;color:#CFA86E;display:inline-block;min-height:44px;line-height:44px}
        </style>
        <div class="g1w-wrap">
          <section data-stage style="height:${750 + 1100}px;position:relative">
            <div class="g1w-stage">
              ${L('Couple names (opening)', `<div style="font:400 10px Jost;letter-spacing:3.5px;color:var(--acc);margin-bottom:8px">YOU ARE INVITED TO CELEBRATE</div><div style="font:500 52px/1.02 'Cormorant Garamond';color:var(--ink)">${nm()[0]} <span style="font:italic 28px 'Cormorant Garamond';color:var(--acc)">&amp;</span> ${nm()[1] || ''}</div><div style="font:500 11px Jost;letter-spacing:2.6px;color:var(--ink);opacity:.7;margin-top:8px">${S.date.toUpperCase()}</div>`, 'div', 'id="g1wn" style="position:absolute;top:86px;left:240px;right:240px;text-align:center;z-index:3;pointer-events:none;will-change:transform,opacity"')}
              <div data-l="Keyhole arch aperture" id="g1wa" class="g1w-arch">
                ${L('Cover photo (muted loop)', img(58, 'cover kb'), 'div', 'style="position:absolute;inset:0"')}
                <div style="position:absolute;inset:0;background:linear-gradient(180deg,transparent 58%,#0d101799);pointer-events:none"></div>
                ${film('bottom:14px;left:14px')}
              </div>
              ${L('Scroll cue', 'SCROLL TO ENTER', 'div', 'id="g1wh" style="position:absolute;bottom:98px;left:240px;right:240px;text-align:center;font:500 10px Jost;letter-spacing:3px;color:var(--acc);pointer-events:none;will-change:opacity"')}
            </div>
          </section>
          <section data-l="Dusk Courtyard Story" class="g1w-dusk">
            <div data-l="Brass plumb line" class="g1w-line"></div>
            <div style="text-align:center;padding-bottom:36px;position:relative;z-index:2">
              <div style="font:500 10px Jost;letter-spacing:3px;color:#CFA86E">THE CELEBRATIONS</div>
              <h2 style="font:italic 34px/1.15 'Cormorant Garamond';color:#F9F7F3;margin:6px auto 0;max-width:65ch">Moments under the evening sky</h2>
            </div>
            <div data-events data-l="Staggered chapters" style="position:relative;z-index:2">
              ${E.length > 6 ? `<div data-l="Chapter index rail" style="display:flex;gap:10px;overflow-x:auto;padding-bottom:18px;margin-bottom:14px;scrollbar-width:none">${E.map(e => `<span role="button" tabindex="0" onclick="PGSS.ev(this,${e.i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.ev(this,${e.i})}" style="flex:none;padding:8px 14px;min-height:44px;display:inline-flex;align-items:center;border-radius:20px;border:1px solid #CFA86E55;background:#171C26;font:500 11px Jost;color:#E5C38E;cursor:pointer">${e.n}</span>`).join('')}</div>` : ''}
              <div class="g1w-grid">
                ${(E.length === 1 ? [f1] : E).map(e => `<div data-l="Event · ${e.n}" class="g1w-arch-card" role="button" tabindex="0" onclick="PGSS.ev(this,${e.i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.ev(this,${e.i})}">
                  <div class="g1w-arch-photo">${img(e.ph, 'cover')}</div>
                  <div style="font:500 22px/1.15 'Cormorant Garamond';color:#F9F7F3;margin-top:12px">${e.n}</div>
                  <div style="font:400 10px Jost;letter-spacing:1.4px;color:#CFA86E;margin-top:4px">${e.t}</div>
                </div>`).join('')}
              </div>
            </div>
            <div data-l="Quiet Create Bar" class="g1w-bar">
              <div style="font:500 9.5px Jost;letter-spacing:2.5px;color:#CFA86E;text-align:center;margin-bottom:10px">CONTRIBUTE TO THE GALLERY</div>
              <div style="display:flex;gap:12px">
                ${CR.map(x => `<button type="button" data-l="Create · ${x[1]}" class="g1w-btn" onclick="PGSS.a(this,'${x[0]}')">${pv(x[0], 34, '8px')}<span>${x[1]}</span></button>`).join('')}
              </div>
            </div>
            <div data-l="Root Moment Contact Sheet" style="margin-top:48px;position:relative;z-index:2;max-width:960px;margin-left:auto;margin-right:auto">
              <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px">
                <div style="font:500 26px 'Cormorant Garamond';color:#F9F7F3">Root Moment</div>
                <span role="button" tabindex="0" class="g1w-link" onclick="PGSS.a(this,'moments')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.a(this,'moments')}" style="font:500 11px Jost;letter-spacing:1.8px">VIEW FEED →</span>
              </div>
              <div style="display:grid;grid-template-columns:1.5fr 1fr 1fr;gap:12px">
                <div role="button" tabindex="0" onclick="PGSS.a(this,'moments')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.a(this,'moments')}" style="height:260px;border-radius:14px;overflow:hidden;cursor:pointer">${img(MOM[0], 'cover kb')}</div>
                <div role="button" tabindex="0" onclick="PGSS.a(this,'moments')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.a(this,'moments')}" style="height:260px;border-radius:14px;overflow:hidden;cursor:pointer">${img(MOM[1], 'cover')}</div>
                <div role="button" tabindex="0" onclick="PGSS.a(this,'moments')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.a(this,'moments')}" style="height:260px;border-radius:14px;overflow:hidden;cursor:pointer">${img(MOM[5], 'cover')}</div>
              </div>
            </div>
            <div data-l="Guest Blessing" style="margin:48px auto 0;max-width:680px;text-align:center;position:relative;z-index:2">
              <div style="font:italic 23px/1.4 'Cormorant Garamond';color:#F9F7F3">${Q(0)}</div>
              <div style="font:400 11px Jost;letter-spacing:2px;color:#CFA86E;margin-top:8px">${QA(0, 1)}</div>
              <span role="button" tabindex="0" class="g1w-link" onclick="PGSS.a(this,'notes')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.a(this,'notes')}" style="font:500 11px Jost;letter-spacing:2px;color:#F9F7F3;border-bottom:1px solid #CFA86E">LEAVE A BLESSING</span>
            </div>
            ${L('Photographer credit', `PHOTOGRAPHED BY ${STU.toUpperCase()}`, 'div', 'style="text-align:center;margin-top:36px;font:400 11px Jost;letter-spacing:2.6px;color:#CFA86E;opacity:.85"')}
          </section>
        </div>`;
      },
      scroll(vp) {
        const q = id => vp.querySelector('#' + id);
        const a = q('g1wa'), n = q('g1wn'), h = q('g1wh');
        if (!a || !n) return;
        const calm = window.pgCalm || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        if (calm) {
          a.style.transform = 'translateY(-110px) scale(1.32)';
          n.style.opacity = '0';
          n.style.transform = 'translateY(-30px)';
          if (h) h.style.opacity = '0';
          return;
        }
        const p = Math.max(0, Math.min(1, vp.scrollTop / 1100));
        a.style.transform = `translateY(${(-p * 110).toFixed(1)}px) scale(${(1 + p * 0.32).toFixed(3)})`;
        n.style.opacity = String(Math.max(0, 1 - p * 1.9));
        n.style.transform = `translateY(${(-p * 30).toFixed(1)}px)`;
        if (h) h.style.opacity = String(Math.max(0, 1 - p * 3));
      }
    },

    g3: {
      render() {
        const E = evs();
        return `<style>
          .g3w-wrap{position:relative;width:1200px;background:var(--bg);color:var(--ink);overflow-x:clip}
          .g3w-stage{position:sticky;top:0;width:1200px;height:750px;overflow:hidden;clip-path:inset(0);background:var(--bg)}
          .g3w-frame{position:absolute;left:340px;right:340px;top:172px;height:460px;border-radius:12px;overflow:hidden;border:1px solid color-mix(in srgb,var(--acc) 45%,transparent);transform-origin:50% 42%;will-change:transform}
          .g3w-body{padding:56px 64px 128px;background:var(--bg)}
          .g3w-plates{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin-top:20px}
          .g3w-plate{display:flex;align-items:center;gap:14px;padding:14px;border-radius:12px;background:var(--card);border:1px solid color-mix(in srgb,var(--acc) 25%,transparent);cursor:pointer;text-align:left;min-height:44px}
          .g3w-plate:focus-visible,.g3w-btn:focus-visible,.g3w-link:focus-visible{outline:2px solid var(--acc);outline-offset:3px}
          .g3w-strip{margin:36px auto 0;max-width:720px;padding:14px;border-radius:16px;background:var(--card);border:1px solid color-mix(in srgb,var(--acc) 30%,transparent)}
          .g3w-btn{flex:1;min-height:44px;background:var(--bg);border:1px solid color-mix(in srgb,var(--acc) 25%,transparent);border-radius:11px;padding:9px 8px;display:flex;flex-direction:column;align-items:center;gap:6px;color:var(--ink);cursor:pointer}
          .g3w-link{cursor:pointer;color:var(--acc);display:inline-block;min-height:44px;line-height:44px}
        </style>
        <div class="g3w-wrap">
          <section data-stage style="height:${750 + 1100}px;position:relative">
            <div class="g3w-stage">
              ${L('Monograph title', `<div style="font:500 10px Jost;letter-spacing:3.5px;color:var(--acc);margin-bottom:6px">MONOGRAPH · ${S.date.toUpperCase()}</div><div style="font:400 44px/1.05 'Bodoni Moda';color:var(--ink)">${S.names}</div>`, 'div', 'id="g3wn" style="position:absolute;top:76px;left:240px;right:240px;text-align:center;z-index:3;pointer-events:none;will-change:transform,opacity"')}
              <div id="g3wm" data-l="Museum mat frame" class="g3w-frame">
                ${L('Cover photo', img(59, 'cover kb'), 'div', 'style="position:absolute;inset:0"')}
                ${film('bottom:14px;left:14px')}
              </div>
            </div>
          </section>
          <section data-l="Curated Plates" class="g3w-body">
            <div data-events style="display:flex;justify-content:space-between;align-items:baseline;padding-bottom:14px;border-bottom:1px solid color-mix(in srgb,var(--acc) 40%,transparent)">
              <div style="font:500 11px Jost;letter-spacing:2.8px;color:var(--acc)">ORDER OF EVENTS</div>
              <div style="font:italic 20px 'Bodoni Moda';color:var(--ink)">Curated Chapters</div>
            </div>
            <div data-l="Event plates" class="g3w-plates">
              ${E.map((e, i) => `<div data-l="Plate · ${e.n}" class="g3w-plate" role="button" tabindex="0" onclick="PGSS.ev(this,${e.i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.ev(this,${e.i})}">
                <div style="font:400 13px 'Bodoni Moda';color:var(--acc);width:24px">${String(i + 1).padStart(2, '0')}</div>
                <div style="width:56px;height:70px;border-radius:8px;overflow:hidden;flex:none">${img(e.ph, 'cover')}</div>
                <div style="flex:1;min-width:0">
                  <div style="font:500 20px/1.15 'Bodoni Moda';color:var(--ink)">${e.n}</div>
                  <div style="font:400 11px Jost;color:var(--acc);margin-top:3px">${e.t}</div>
                </div>
                <span style="color:var(--acc)">→</span>
              </div>`).join('')}
            </div>
            <div data-l="Create Strip" class="g3w-strip">
              <div style="display:flex;gap:12px">
                ${CR.map(x => `<button type="button" data-l="Create · ${x[1]}" class="g3w-btn" onclick="PGSS.a(this,'${x[0]}')">${pv(x[0], 34, '6px')}<span>${x[1]}</span></button>`).join('')}
              </div>
            </div>
            <div data-l="Root Moment Triptych" style="margin:40px auto 0;max-width:960px">
              <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px">
                <div style="font:500 24px 'Bodoni Moda';color:var(--ink)">Root Moment</div>
                <span role="button" tabindex="0" class="g3w-link" onclick="PGSS.a(this,'moments')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.a(this,'moments')}" style="font:500 11px Jost;letter-spacing:2px">EXPLORE →</span>
              </div>
              <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px">
                ${[MOM[3], MOM[4], MOM[8]].map(m => `<div role="button" tabindex="0" onclick="PGSS.a(this,'moments')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.a(this,'moments')}" style="height:220px;border-radius:10px;overflow:hidden;cursor:pointer">${img(m, 'cover')}</div>`).join('')}
              </div>
            </div>
            <div data-l="Guest Note" style="margin:40px auto 0;max-width:680px;padding:24px 16px;border-top:1px solid color-mix(in srgb,var(--acc) 35%,transparent);border-bottom:1px solid color-mix(in srgb,var(--acc) 35%,transparent);text-align:center">
              <div style="font:italic 21px/1.4 'Bodoni Moda';color:var(--ink)">${Q(0)}</div>
              <div style="font:500 11px Jost;letter-spacing:2.2px;color:var(--acc);margin-top:8px">${QA(0, 1)}</div>
              <span role="button" tabindex="0" class="g3w-link" onclick="PGSS.a(this,'notes')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.a(this,'notes')}" style="font:500 11px Jost;letter-spacing:2px;color:var(--ink);text-decoration:underline;text-underline-offset:4px">SIGN THE GUESTBOOK</span>
            </div>
            ${L('Photographer credit', `PHOTOGRAPHED BY ${STU.toUpperCase()}`, 'div', 'style="text-align:center;margin-top:32px;font:400 11px Jost;letter-spacing:2.8px;color:var(--acc)"')}
          </section>
        </div>`;
      },
      scroll(vp) {
        const q = id => vp.querySelector('#' + id);
        const m = q('g3wm'), n = q('g3wn');
        if (!m || !n) return;
        const calm = window.pgCalm || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        if (calm) {
          m.style.transform = 'translateY(-64px) scale(1.16)';
          n.style.opacity = '0';
          n.style.transform = 'translateY(-20px)';
          return;
        }
        const p = Math.max(0, Math.min(1, vp.scrollTop / 1100));
        m.style.transform = `translateY(${(-p * 64).toFixed(1)}px) scale(${(1 + p * 0.16).toFixed(3)})`;
        n.style.opacity = String(Math.max(0, 1 - p * 2.2));
        n.style.transform = `translateY(${(-p * 20).toFixed(1)}px)`;
      }
    },

    c1: {
      render() {
        const E = evs();
        const J = 'background-image:repeating-linear-gradient(45deg,color-mix(in srgb,var(--acc) 18%,transparent) 0 1px,transparent 1px 18px),repeating-linear-gradient(-45deg,color-mix(in srgb,var(--acc) 18%,transparent) 0 1px,transparent 1px 18px)';
        return `<style>
          .c1w-wrap{position:relative;width:1200px;background:var(--bg);color:var(--ink);overflow-x:clip}
          .c1w-stage{position:sticky;top:0;width:1200px;height:750px;overflow:hidden;clip-path:inset(0)}
          .c1w-arch{position:absolute;left:460px;top:240px;width:280px;height:420px;clip-path:path('M0,420 V110 Q0,20 140,0 Q280,20 280,110 V420Z');transform-origin:50% 35%;will-change:transform}
          .c1w-prog{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin-top:16px}
          .c1w-ev-item{display:flex;gap:14px;align-items:center;padding:12px;border-top:1px solid color-mix(in srgb,var(--acc) 40%,transparent);cursor:pointer;text-align:left}
          .c1w-ev-item:focus-visible,.c1w-seal:focus-visible,.c1w-pv-btn:focus-visible,.c1w-bless:focus-visible{outline:2px solid var(--acc2);outline-offset:3px}
          .c1w-seal-zone{text-align:center;padding:36px 24px 20px;position:relative;min-height:300px}
          .c1w-seal{cursor:pointer;margin:14px auto 0;width:118px;height:118px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#9a2a38,var(--acc2) 60%,#3d0a12);display:grid;place-items:center;color:#F6EEE2;position:relative;z-index:2;transition:transform .4s}
          .c1w-seal-zone.open .c1w-seal{transform:scale(.75) translateY(-20px)}
          .c1w-pv-btn{background:none;border:0;color:var(--ink);display:inline-flex;flex-direction:column;align-items:center;gap:4px;margin:18px 16px 0;min-height:44px;cursor:pointer}
          .c1w-bless{margin:0 auto;max-width:700px;background:var(--card);border:1px solid var(--acc);padding:20px 24px;cursor:pointer}
        </style>
        <div class="c1w-wrap">
          <section data-stage style="height:${750 + 1100}px;position:relative">
            <div class="c1w-stage">
              ${L('Jali pattern', '', 'div', `style="position:absolute;inset:0;${J};pointer-events:none"`)}
              ${L('Couple names', `<div style="font:400 56px/1 'Pinyon Script';color:var(--acc2);display:inline">${nm()[0]}</div><div style="font:italic 26px 'Cormorant Garamond';color:var(--acc);display:inline;margin:0 12px">&amp;</div><div style="font:400 56px/1 'Pinyon Script';color:var(--acc2);display:inline">${nm()[1] || ''}</div>`, 'div', 'id="c1wn" style="position:absolute;top:82px;left:240px;right:240px;text-align:center;z-index:3;pointer-events:none;will-change:transform,opacity"')}
              <div data-l="Jharokha arch (zooms)" id="c1wa" class="c1w-arch">
                ${L('Cover photo', img(58, 'cover kb'), 'div', 'style="position:absolute;inset:0"')}
                ${L('Left door', `<div style="position:absolute;inset:24px 16px;border:1px solid #fff3;border-radius:60px 60px 0 0"></div><i style="position:absolute;right:10px;top:50%;width:9px;height:9px;border-radius:50%;background:var(--acc)"></i>`, 'div', 'id="c1wdl" style="position:absolute;inset:0 50% 0 0;background:linear-gradient(90deg,#4a0f18,var(--acc2));border-right:1px solid var(--acc);transform-origin:0 50%;will-change:transform"')}
                ${L('Right door', `<div style="position:absolute;inset:24px 16px;border:1px solid #fff3;border-radius:60px 60px 0 0"></div><i style="position:absolute;left:10px;top:50%;width:9px;height:9px;border-radius:50%;background:var(--acc)"></i>`, 'div', 'id="c1wdr" style="position:absolute;inset:0 0 0 50%;background:linear-gradient(270deg,#4a0f18,var(--acc2));border-left:1px solid var(--acc);transform-origin:100% 50%;will-change:transform"')}
              </div>
              ${L('Arch outline', `<svg width="280" height="420" style="overflow:visible"><path d="M1,420 V110 Q1,20 140,1 Q279,20 279,110 V420" fill="none" stroke="currentColor" stroke-width="3"/></svg>`, 'div', 'id="c1wo" style="position:absolute;left:460px;top:240px;color:var(--acc);transform-origin:140px 147px;pointer-events:none;will-change:transform,opacity"')}
              <div id="c1ws" style="position:absolute;left:0;right:0;bottom:0;height:260px;background:linear-gradient(transparent,#3a0a12dd);opacity:0;z-index:3;pointer-events:none;will-change:opacity" data-l="Maroon shade"></div>
              ${L('Film title (after reveal)', `<div style="font:400 44px 'Pinyon Script';color:#F6EEE2">${S.names}</div><div style="font:500 11px Jost;letter-spacing:3px;color:#E9CF8E;margin-top:4px">${S.date.toUpperCase()}</div>`, 'div', 'id="c1wt" style="position:absolute;left:240px;right:240px;bottom:104px;text-align:center;opacity:0;z-index:4;pointer-events:none;will-change:opacity"')}
              ${L('Hint', 'SCROLL TO ENTER ↓', 'div', 'id="c1wh" style="position:absolute;bottom:98px;left:240px;right:240px;text-align:center;font:600 10px Jost;letter-spacing:3px;color:var(--acc2);pointer-events:none;will-change:opacity"')}
            </div>
          </section>
          <section data-events data-l="Invitation card" style="margin:32px 64px;background:var(--card);border:1px solid var(--acc);padding:28px;position:relative;${J}">
            <div data-l="Invitation line" style="text-align:center;font:italic 18px 'Cormorant Garamond';margin-bottom:14px">together with their families request your presence at</div>
            <div class="c1w-prog">
              ${E.map(e => `<div data-l="Event · ${e.n}" class="c1w-ev-item" role="button" tabindex="0" onclick="PGSS.ev(this,${e.i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.ev(this,${e.i})}">
                <div style="width:64px;height:80px;flex:none;clip-path:path('M0,80 V28 Q0,6 32,0 Q64,6 64,28 V80Z')">${img(e.ph)}</div>
                <div><div style="font:600 26px/1.1 'Cormorant Garamond';color:var(--acc2)">The ${e.n}</div><div style="font:500 11px Jost;letter-spacing:2px;opacity:.75;margin-top:4px">${e.t.toUpperCase()}</div></div>
              </div>`).join('')}
            </div>
          </section>
          <section data-l="Create · wax seal" id="c1wcz" class="c1w-seal-zone">
            <div style="font:italic 16px 'Cormorant Garamond';opacity:.8">for guests and the couple</div>
            <div id="c1wseal" data-l="Wax seal" class="c1w-seal" role="button" tabindex="0" onclick="document.getElementById('c1wcz').classList.toggle('open')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();document.getElementById('c1wcz').classList.toggle('open')}">
              <div><div style="font:italic 14px 'Cormorant Garamond'">Add your</div><div style="font:30px 'Pinyon Script';color:#E9CF8E;line-height:.9">moment</div><div style="font:9px Jost;letter-spacing:2px;margin-top:4px;opacity:.8">TAP TO BREAK</div></div>
            </div>
            <div>
              ${CR.map(x => `<button type="button" data-l="Create · ${x[1]}" class="c1w-pv-btn" onclick="PGSS.a(this,'${x[0]}')">${pv(x[0], 78, '14px')}<b style="font-size:12px">${x[1]}</b></button>`).join('')}
            </div>
          </section>
          ${L('Blessing card', `<div style="font:italic 18px 'Cormorant Garamond';max-width:65ch">${Q(0)}</div><div style="font-size:11px;opacity:.65;margin-top:6px">${QA(0)}</div><div style="font:600 12px Jost;color:var(--acc2);margin-top:10px">Leave a blessing</div>`, 'div', 'class="c1w-bless" role="button" tabindex="0" onclick="PGSS.a(this,\'notes\')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();PGSS.a(this,\'notes\')}"')}
          ${L('Photographer credit', `Photographed by ${STU}`, 'div', 'style="text-align:center;font:italic 15px \'Cormorant Garamond\';opacity:.75;padding:28px 0 120px"')}
        </div>`;
      },
      scroll(vp) {
        const q = id => vp.querySelector('#' + id);
        const dl = q('c1wdl'), dr = q('c1wdr'), ar = q('c1wa'), ou = q('c1wo'), nmEl = q('c1wn'), ti = q('c1wt'), sh = q('c1ws'), hi = q('c1wh');
        if (!dl || !ar) return;
        const calm = window.pgCalm || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        if (calm) {
          dl.style.transform = 'perspective(700px) rotateY(-100deg)';
          dr.style.transform = 'perspective(700px) rotateY(100deg)';
          ar.style.transform = 'translateY(-110px) scale(2.1)';
          if (ou) { ou.style.transform = 'translateY(-110px) scale(2.1)'; ou.style.opacity = '0'; }
          if (nmEl) { nmEl.style.opacity = '0'; nmEl.style.transform = 'translateY(-40px)'; }
          if (hi) hi.style.opacity = '0';
          if (ti) ti.style.opacity = '1';
          if (sh) sh.style.opacity = '1';
          return;
        }
        const p = Math.max(0, Math.min(1, vp.scrollTop / 1100));
        const a = Math.min(1, p / 0.42);
        const z = Math.max(0, (p - 0.42) / 0.58);
        dl.style.transform = `perspective(700px) rotateY(${(-a * 100).toFixed(2)}deg)`;
        dr.style.transform = `perspective(700px) rotateY(${(a * 100).toFixed(2)}deg)`;
        const s = 1 + z * z * 1.9;
        ar.style.transform = `translateY(${(-z * 110).toFixed(1)}px) scale(${s.toFixed(3)})`;
        if (ou) { ou.style.transform = `translateY(${(-z * 110).toFixed(1)}px) scale(${s.toFixed(3)})`; ou.style.opacity = String(Math.max(0, 1 - z)); }
        if (nmEl) { nmEl.style.opacity = String(Math.max(0, 1 - z * 1.6)); nmEl.style.transform = `translateY(${(-z * 40).toFixed(1)}px)`; }
        if (hi) hi.style.opacity = String(Math.max(0, 1 - a));
        if (ti) ti.style.opacity = String(Math.max(0, (z - 0.7) * 3.3));
        if (sh) sh.style.opacity = String(Math.max(0, (z - 0.55) * 2.2));
      }
    },

    c2: {
      render() {
        const E = evs();
        const wave = (y, c, op, id) => `<svg data-l="Wave layer ${id}" class="c2ww" data-k="${id}" viewBox="0 0 1200 760" width="1200" height="760" preserveAspectRatio="none" style="position:absolute;left:0;top:${y}px;width:1200px;height:760px;pointer-events:none;will-change:transform"><path d="M0,28 C200,0 400,56 600,28 C800,0 1000,56 1200,28 V760 H0Z" fill="${c}" opacity="${op}"/></svg>`;
        return `<style>
          .c2w-wrap{position:relative;width:1200px;background:var(--bg);color:var(--ink);overflow-x:clip}
          .c2w-stage{position:sticky;top:0;width:1200px;height:750px;overflow:hidden;clip-path:inset(0);background:var(--sea)}
          .c2w-shore{padding:48px 56px 24px;position:relative}
          .c2w-rail{display:flex;gap:20px;overflow-x:auto;scroll-snap-type:x mandatory;padding:14px 24px 20px;scrollbar-width:none}
          .c2w-stop{flex:0 0 280px;scroll-snap-align:center;cursor:pointer;text-align:left}
          .c2w-stop:focus-visible,.c2w-bottle:focus-visible,.c2w-pv-btn:focus-visible,.c2w-go:focus-visible{outline:2px solid var(--acc);outline-offset:3px}
          .c2w-bottle-zone{background:linear-gradient(#EAF1F0,#BFD9DB);margin:20px 56px 0;border-radius:24px;padding:28px 24px 128px;text-align:center;position:relative;color:#123F4A}
          .c2w-bottle{cursor:pointer;margin:14px auto 0;width:160px;position:relative;z-index:2}
          .c2w-pv-btn{background:none;border:0;color:#123F4A;display:inline-flex;flex-direction:column;align-items:center;gap:6px;margin:18px 14px 0;min-height:44px;cursor:pointer}
          .c2w-go{pointer-events:auto;display:inline-flex;align-items:center;min-height:44px;margin-top:12px;background:#fff;color:#123F4A;padding:0 20px;border-radius:22px;font:600 12px Jost;cursor:pointer}
        </style>
        <div class="c2w-wrap">
          <section data-stage style="height:${750 + 1100}px;position:relative">
            <div class="c2w-stage">
              ${L('Cover photo', img(17, 'cover kb'), 'div', 'style="position:absolute;inset:0"')}
              ${wave(60, '#1F5A66', .92, 1)}${wave(210, '#2A6A78', .94, 2)}${wave(360, '#235F6C', .96, 3)}${wave(510, '#123F4A', 1, 4)}
              ${L('Couple names', `<div style="font:68px/1 Marcellus">${nm()[0]} <span style="font:44px Marcellus;opacity:.85">&amp;</span> ${nm()[1] || ''}</div><div style="font:500 12px Jost;letter-spacing:4px;margin-top:12px;opacity:.85">${S.date.toUpperCase()}</div>`, 'div', 'id="c2wn" style="position:absolute;top:250px;left:240px;right:240px;text-align:center;color:#fff;z-index:3;pointer-events:none;will-change:transform,opacity"')}
              <div id="c2we" style="opacity:0;position:absolute;inset:0;z-index:4;pointer-events:none;will-change:opacity">
                ${L('Foam line', `<svg viewBox="0 0 1200 40" width="1200" height="40" preserveAspectRatio="none"><path d="M0,20 C200,0 400,40 600,20 C800,0 1000,40 1200,20 V40H0Z" fill="#fff" opacity=".9"/></svg>`, 'div', 'class="bob" style="position:absolute;bottom:0;left:0;width:1200px"')}
                ${film('top:96px;left:56px')}
                ${L('Film title', `<div style="font:40px Marcellus">${S.names}</div><div style="font-size:13px;opacity:.85">Three days by the sea</div><span role="button" tabindex="0" class="c2w-go" onclick="PGSS.go(this)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.go(this)}">Begin the journey →</span>`, 'div', 'style="position:absolute;left:56px;bottom:104px;color:#fff"')}
              </div>
            </div>
          </section>
          <section data-events data-l="Shore (sideways journey)" class="c2w-shore">
            <div style="text-align:center;font:32px Marcellus;max-width:65ch;margin:0 auto">Along the shore</div>
            ${L('Shell progress dots', E.map((_, i) => `<i style="display:inline-block;width:${i ? 7 : 10}px;height:${i ? 7 : 10}px;border-radius:50%;margin:0 4px;background:${i ? '#c8b99c' : 'var(--acc)'}"></i>`).join(''), 'div', 'style="text-align:center;margin:12px 0"')}
            <div class="c2w-rail">
              ${E.map((e, i) => `<div data-l="Event · ${e.n}" class="c2w-stop" role="button" tabindex="0" onclick="PGSS.ev(this,${e.i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.ev(this,${e.i})}"><div style="height:310px;border-radius:20px;overflow:hidden;transform:rotate(${i % 2 ? 1.5 : -1.5}deg)">${img(e.ph, 'cover')}</div><div style="font:26px Marcellus;margin-top:12px">${e.n}</div><div style="font:500 11px Jost;letter-spacing:2px;opacity:.75">${e.t.toUpperCase()}</div></div>`).join('')}
            </div>
            ${L('Footprints', `<svg width="1200" height="40">${Array.from({ length: 18 }).map((_, i) => `<ellipse cx="${40 + i * 64}" cy="${20 + (i % 2 ? 7 : -6)}" rx="6" ry="10" fill="#c8b99c" transform="rotate(75 ${40 + i * 64} ${20 + (i % 2 ? 7 : -6)})"/>`).join('')}</svg>`)}
          </section>
          <section data-l="Create · bottle" id="c2wc" class="c2w-bottle-zone">
            <div style="font:32px Marcellus">Send a moment</div><div style="font-size:12px;opacity:.75">guests and the couple · tap the bottle</div>
            <div class="bob c2w-bottle" data-l="Bottle" role="button" tabindex="0" onclick="document.getElementById('c2wc').classList.toggle('open')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();document.getElementById('c2wc').classList.toggle('open')}">
              <svg width="160" height="76" viewBox="0 0 150 80"><g transform="rotate(-14 75 40)"><rect x="18" y="16" width="100" height="52" rx="25" fill="#cfe7e4" stroke="#123F4A" stroke-width="1.5"/><rect x="114" y="31" width="26" height="22" rx="4" fill="#b98c5a"/></g></svg>
            </div>
            ${L('Waves', `<svg viewBox="0 0 1200 60" width="1200" height="60" preserveAspectRatio="none" style="position:absolute;left:0;right:0;bottom:76px;pointer-events:none"><path d="M0,24 C200,0 400,48 600,24 C800,0 1000,48 1200,24 V60H0Z" fill="#9CC7CB"/></svg>`)}
            <div>
              ${CR.map(x => `<button type="button" data-l="Create · ${x[1]}" class="c2w-pv-btn" onclick="PGSS.a(this,'${x[0]}')">${pv(x[0], 80, '16px')}<b>${x[1]}</b></button>`).join('')}
            </div>
            ${L('Photographer credit', `Photographed by ${STU}`, 'div', 'style="text-align:center;font:14px Marcellus;opacity:.75;margin-top:24px"')}
          </section>
        </div>`;
      },
      scroll(vp) {
        const n = vp.querySelector('#c2wn'), e = vp.querySelector('#c2we');
        const waves = vp.querySelectorAll('.c2ww');
        if (!n || !e) return;
        const calm = window.pgCalm || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        if (calm) {
          waves.forEach(w => { const k = +(w.dataset.k || 1); w.style.transform = `translateY(${240 + k * 90}px)`; });
          n.style.transform = 'translateY(180px)';
          n.style.opacity = '0';
          e.style.opacity = '1';
          return;
        }
        const p = Math.max(0, Math.min(1, vp.scrollTop / 1100));
        waves.forEach(w => {
          const k = +(w.dataset.k || 1);
          w.style.transform = `translateY(${(p * (240 + k * 90)).toFixed(1)}px)`;
        });
        n.style.transform = `translateY(${(p * 180).toFixed(1)}px)`;
        n.style.opacity = String(Math.max(0, 1 - p * 1.4));
        e.style.opacity = String(Math.max(0, (p - 0.65) * 2.85));
      }
    },

    c4: {
      render() {
        const E = evs(), S3 = [[260, 260, 150, 1, '#E8B931'], [920, 320, 160, 2, '#E46E8C'], [600, 460, 145, 3, '#55623A']];
        return `<style>
          .c4w-wrap{position:relative;width:1200px;background:var(--bg);color:var(--ink);overflow-x:clip}
          .c4w-stage{position:sticky;top:0;width:1200px;height:750px;overflow:hidden;clip-path:inset(0)}
          .c4w-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px;margin-top:16px}
          .c4w-ev-card{background:var(--card);border:2px solid var(--acc);border-radius:16px;padding:10px;cursor:pointer;text-align:center}
          .c4w-ev-card:focus-visible,.c4w-peel:focus-visible{outline:2px solid var(--acc);outline-offset:3px}
          .c4w-sheet{margin:24px 64px;background:var(--card);border:1px dashed var(--acc);border-radius:20px;padding:24px}
          .c4w-peel{background:#fff;border:2px dashed var(--acc);border-radius:16px;padding:10px 14px;min-height:44px;cursor:pointer;color:#2E2A22;display:inline-flex;flex-direction:column;align-items:center;gap:6px;margin-right:16px;margin-top:12px}
        </style>
        <div class="c4w-wrap">
          <section data-stage style="height:${750 + 1100}px;position:relative">
            <div class="c4w-stage">
              ${L('Colour drops', [[180, 180, 9, '#E8B931'], [1020, 220, 8, '#E46E8C'], [240, 560, 8, '#55623A'], [960, 580, 10, '#E8B931'], [600, 120, 6, '#E46E8C']].map(([x, y, r, c]) => `<svg style="position:absolute;left:${x - r * 2}px;top:${y - r * 2}px;pointer-events:none" width="${r * 4}" height="${r * 4}" class="bob"><circle cx="${r * 2}" cy="${r * 2}" r="${r}" fill="${c}"/></svg>`).join(''))}
              <svg data-l="Splash reveal (photo in splashes)" width="1200" height="750" style="position:absolute;inset:0;pointer-events:none;will-change:opacity">
                <defs><clipPath id="c4wclip">${S3.map(([x, y, r, s]) => `<circle class="c4wb-clip" cx="${x}" cy="${y}" r="${r}" style="transform-box:fill-box;transform-origin:center;transform:scale(0)"/>`).join('')}</clipPath></defs>
                <g id="c4wphoto" style="opacity:0;will-change:opacity"><image href="${p(26)}" width="1200" height="750" preserveAspectRatio="xMidYMid slice" clip-path="url(#c4wclip)"/></g>
                ${S3.map(([x, y, r, s, c]) => `<circle class="c4wb" cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="8" opacity=".75" style="transform-box:fill-box;transform-origin:center;transform:scale(0);will-change:transform"/>`).join('')}
              </svg>
              ${L('Couple names (handwritten)', `<div style="font:78px/1.05 Parisienne;color:var(--acc)">${nm()[0]} &amp; ${nm()[1] || ''}</div><div style="font:600 11px Jost;letter-spacing:3px;color:var(--acc2);margin-top:10px">A DAY IN THE GARDEN · ${S.date.toUpperCase()}</div>`, 'div', 'id="c4wn" style="position:absolute;top:290px;left:240px;right:240px;text-align:center;z-index:3;pointer-events:none;will-change:transform,opacity"')}
            </div>
          </section>
          <section data-l="Collage" style="padding:28px 64px 12px">
            <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px;align-items:center">
              ${[[28, 170, -2], [86, 170, 2], [29, 170, -1.5], [9, 170, 1.5]].map(([n, h, r], i) => `<div data-l="Collage print ${i + 1}" style="background:#fff;padding:8px 8px 18px;border-radius:8px;transform:rotate(${r}deg)">${img(n, 'cover', 'height:' + h + 'px')}</div>`).join('')}
            </div>
            <div data-l="Cover photo (splash window)" style="margin:24px auto 0;width:340px;height:240px;border-radius:28px;overflow:hidden;position:relative">${img(26, 'cover kb')}${film('bottom:12px;left:12px')}</div>
          </section>
          <section data-events data-l="Sticker events" style="padding:20px 64px 20px">
            <div style="font:44px Parisienne;color:var(--acc2)">Our days</div>
            <div class="c4w-grid">
              ${E.map((e, i) => { const c = ['#E8B931', '#55623A', '#E46E8C', '#C0643B'][i % 4]; return `<div data-l="Event · ${e.n}" class="c4w-ev-card" role="button" tabindex="0" style="border-color:${c}" onclick="PGSS.ev(this,${e.i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.ev(this,${e.i})}"><div style="height:150px;border-radius:10px;overflow:hidden">${img(e.ph, 'cover')}</div><div style="font:28px Parisienne;color:${c};margin-top:8px">${e.n}</div><div style="font:500 10px Jost;letter-spacing:1.5px;opacity:.75">${e.t}</div></div>`; }).join('')}
            </div>
          </section>
          <section data-l="Create · sticker sheet" class="c4w-sheet">
            <div style="font:38px Parisienne;color:var(--acc2)">Make something</div>
            <div style="font-size:12px;opacity:.7">guests and the couple · tap a sticker</div>
            <div>
              ${CR.map(x => `<button type="button" data-l="Create · ${x[1]}" class="c4w-peel" onclick="PGSS.a(this,'${x[0]}')">${pv(x[0], 72, '12px')}<b style="font-size:12px">${x[1]}</b></button>`).join('')}
            </div>
          </section>
          ${L('Photographer credit', `Photographed by ${STU}`, 'div', 'style="text-align:center;font:24px Parisienne;color:var(--acc2);padding:24px 0 120px"')}
        </div>`;
      },
      scroll(vp) {
        const n = vp.querySelector('#c4wn');
        const ph = vp.querySelector('#c4wphoto');
        const rings = vp.querySelectorAll('.c4wb');
        const clips = vp.querySelectorAll('.c4wb-clip');
        if (!n) return;
        const calm = window.pgCalm || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        if (calm) {
          rings.forEach(r => { r.style.transform = 'scale(1.6)'; });
          clips.forEach(c => { c.style.transform = 'scale(1.6)'; });
          if (ph) ph.style.opacity = '1';
          n.style.opacity = '0.2';
          n.style.transform = 'translateY(-70px)';
          return;
        }
        const p = Math.max(0, Math.min(1, vp.scrollTop / 1100));
        rings.forEach((r, i) => {
          const sVal = Math.max(0, Math.min(1, (p - i * 0.08) / 0.75)) * 1.55;
          r.style.transform = `scale(${sVal.toFixed(3)})`;
        });
        clips.forEach((c, i) => {
          const sVal = Math.max(0, Math.min(1, (p - i * 0.08) / 0.75)) * 1.55;
          c.style.transform = `scale(${sVal.toFixed(3)})`;
        });
        if (ph) ph.style.opacity = String(Math.max(0, Math.min(1, (p - 0.15) / 0.45)));
        n.style.opacity = String(Math.max(0, 1 - p * 1.4));
        n.style.transform = `translateY(${(-p * 70).toFixed(1)}px)`;
      }
    },

    g2: {
      render() {
        const E = evs();
        return `<style>
          .g2w-wrap{position:relative;width:1200px;background:var(--bg);color:var(--ink);overflow-x:clip}
          .g2w-stage{position:sticky;top:0;width:1200px;height:750px;overflow:hidden;clip-path:inset(0);background:var(--bg)}
          .g2w-body{padding:44px 56px 128px;background:var(--bg)}
          .g2w-boards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px;margin-top:16px}
          .g2w-board{cursor:pointer;border-radius:18px;overflow:hidden;border:1px solid color-mix(in srgb,var(--acc) 35%,transparent);text-align:left;background:var(--card)}
          .g2w-board:focus-visible,.g2w-btn:focus-visible,.g2w-link:focus-visible{outline:2px solid var(--acc);outline-offset:3px}
          .g2w-bar{margin:36px auto 0;max-width:720px;padding:14px 18px;border-radius:18px;background:var(--card);border:1px solid color-mix(in srgb,var(--acc) 30%,transparent)}
          .g2w-btn{flex:1;min-height:44px;background:var(--bg);border:1px solid color-mix(in srgb,var(--acc) 25%,transparent);border-radius:12px;padding:10px 8px;display:flex;flex-direction:column;align-items:center;gap:6px;color:var(--ink);cursor:pointer}
          .g2w-link{cursor:pointer;color:var(--acc);display:inline-block;min-height:44px;line-height:44px}
        </style>
        <div class="g2w-wrap">
          <section data-stage style="height:${750 + 1100}px;position:relative">
            <div class="g2w-stage">
              ${L('Cover photo (full-bleed)', img(12, 'cover kb', 'object-position:50% 35%') + `<div id="g2wifb" style="position:absolute;inset:0;filter:blur(6px) brightness(1.04);pointer-events:none;will-change:opacity">${img(12, 'cover kb', 'object-position:50% 35%')}</div>`, 'div', 'id="g2wif" style="position:absolute;inset:0;transform:scale(1.05);will-change:transform"')}
              <div style="position:absolute;inset:0;background:linear-gradient(180deg,var(--bg) 0%,transparent 32%,transparent 65%,var(--bg) 100%);pointer-events:none"></div>
              <div id="g2wml" data-l="Mist veil left" style="position:absolute;inset:0 45% 0 0;background:linear-gradient(90deg,var(--bg) 55%,transparent);pointer-events:none;will-change:transform"></div>
              <div id="g2wmr" data-l="Mist veil right" style="position:absolute;inset:0 0 0 45%;background:linear-gradient(270deg,var(--bg) 55%,transparent);pointer-events:none;will-change:transform"></div>
              ${L('Couple names', `<div style="font:500 10px Jost;letter-spacing:3.2px;color:var(--acc);margin-bottom:8px">IN THE HIGH HILLS</div><div style="font:400 54px/1.02 'Instrument Serif';color:var(--ink)">${S.names}</div><div style="font:400 11px Jost;letter-spacing:2.2px;color:var(--ink);opacity:.75;margin-top:10px">${S.date.toUpperCase()}</div>`, 'div', 'id="g2wn" style="position:absolute;top:240px;left:240px;right:240px;text-align:center;z-index:4;pointer-events:none;will-change:transform,opacity"')}
              ${film('bottom:104px;left:56px')}
            </div>
          </section>
          <section data-l="Estate Terrace Journey" class="g2w-body">
            <div data-events style="display:flex;justify-content:space-between;align-items:baseline">
              <div>
                <div style="font:500 10px Jost;letter-spacing:2.8px;color:var(--acc)">THE TERRACE PATH</div>
                <h2 style="font:400 34px/1.1 'Instrument Serif';color:var(--ink);margin:4px 0 0;max-width:65ch">Estate signboards along the ridge</h2>
              </div>
              <div style="font:500 11px Jost;letter-spacing:1.6px;color:var(--acc)">${E.length} ${E.length === 1 ? 'STOP' : 'STOPS'}</div>
            </div>
            <div data-l="Horizontal event rail" class="g2w-boards">
              ${E.map(e => `<div data-l="Event · ${e.n}" class="g2w-board" role="button" tabindex="0" onclick="PGSS.ev(this,${e.i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.ev(this,${e.i})}"><div style="height:210px;overflow:hidden">${img(e.ph, 'cover')}</div><div style="padding:14px 16px"><div style="font:500 10px Jost;letter-spacing:2px;color:var(--acc)">${e.t.toUpperCase()}</div><div style="font:400 24px/1.15 'Instrument Serif';margin-top:4px">${e.n}</div></div></div>`).join('')}
            </div>
            <div data-l="Frosted Create Bar" class="g2w-bar">
              <div style="display:flex;gap:12px">
                ${CR.map(x => `<button type="button" data-l="Create · ${x[1]}" class="g2w-btn" onclick="PGSS.a(this,'${x[0]}')">${pv(x[0], 34, '8px')}<span>${x[1]}</span></button>`).join('')}
              </div>
            </div>
            <div data-l="Root Moment Editorial" style="margin:40px auto 0;max-width:960px">
              <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px">
                <div style="font:400 28px 'Instrument Serif';color:var(--ink)">Root Moment</div>
                <span role="button" tabindex="0" class="g2w-link" onclick="PGSS.a(this,'moments')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.a(this,'moments')}" style="font:500 11px Jost;letter-spacing:1.8px">ALL MOMENTS →</span>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
                <div role="button" tabindex="0" onclick="PGSS.a(this,'moments')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.a(this,'moments')}" style="height:240px;border-radius:16px;overflow:hidden;cursor:pointer">${img(MOM[2], 'cover kb')}</div>
                <div role="button" tabindex="0" onclick="PGSS.a(this,'moments')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.a(this,'moments')}" style="height:240px;border-radius:16px;overflow:hidden;cursor:pointer">${img(MOM[6], 'cover kb')}</div>
              </div>
            </div>
            <div data-l="Guest Note" style="margin:40px auto 0;max-width:680px;padding:24px;border-radius:18px;background:var(--card);text-align:center">
              <div style="font:italic 22px/1.35 'Instrument Serif';color:var(--ink)">${Q(0)}</div>
              <div style="font:500 11px Jost;letter-spacing:2px;color:var(--acc);margin-top:8px">${QA(0, 1)}</div>
              <span role="button" tabindex="0" class="g2w-link" onclick="PGSS.a(this,'notes')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();PGSS.a(this,'notes')}" style="font:500 11px Jost;letter-spacing:1.8px;color:var(--ink);border-bottom:1px solid var(--acc)">ADD YOUR NOTE</span>
            </div>
            ${L('Photographer credit', `PHOTOGRAPHED BY ${STU.toUpperCase()}`, 'div', 'style="text-align:center;margin-top:34px;font:400 11px Jost;letter-spacing:2.5px;color:var(--acc)"')}
          </section>
        </div>`;
      },
      scroll(vp) {
        const q = id => vp.querySelector('#' + id);
        const f = q('g2wif'), fb = q('g2wifb'), ml = q('g2wml'), mr = q('g2wmr'), n = q('g2wn');
        if (!f || !n) return;
        const calm = window.pgCalm || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        if (calm) {
          if (ml) ml.style.transform = 'translateX(-110%)';
          if (mr) mr.style.transform = 'translateX(110%)';
          if (fb) fb.style.opacity = '0';
          f.style.transform = 'scale(1)';
          n.style.transform = 'translateY(140px)';
          n.style.opacity = '0.2';
          return;
        }
        const p = Math.max(0, Math.min(1, vp.scrollTop / 1100));
        if (ml) ml.style.transform = `translateX(${(-p * 110).toFixed(1)}%)`;
        if (mr) mr.style.transform = `translateX(${(p * 110).toFixed(1)}%)`;
        if (fb) fb.style.opacity = String(Math.max(0, 1 - p));
        f.style.transform = `scale(${(1.05 - p * 0.05).toFixed(4)})`;
        n.style.transform = `translateY(${(p * 140).toFixed(1)}px)`;
        n.style.opacity = String(Math.max(0.2, 1 - p * 0.8));
      }
    }
  };
  const T = { c1: C1, c2: C2, c3: C3, c4: C4, c5: C5, g1: G1, g2: G2, g3: G3, c1i: GI.c1i, c2i: GI.c2i, c3i: GI.c3i, c4i: GI.c4i, c5i: GI.c5i, g1i: GI.g1i, g2i: GI.g2i, g3i: GI.g3i };
  // step 118: a laptop (700 px and wider) uses the template's wide version; Gemini's iPhone versions share the original's
  Object.keys(WIDE).forEach(k => { if (T[k]) T[k].wide = WIDE[k]; if (T[k + 'i']) T[k + 'i'].wide = WIDE[k]; });
  // the colours a couple may change (the rest are the studio's own header / bar colours, which the app does not use)
  const COLOR_NAMES = { bg: 'Background', ink: 'Text', acc: 'Accent', acc2: 'Second accent', card: 'Cards', sea: 'Sea' };
  function palOf(kind, dark, tune) {
    const t = T[kind], base = Object.assign({}, dark ? t.dpal : t.pal), own = ((tune || {}).colors || {})[dark ? 'dark' : 'light'] || {};
    Object.keys(own).forEach(k => { if (k in COLOR_NAMES && k in base && /^#[0-9a-f]{3,8}$/i.test(own[k])) base[k] = own[k]; });
    return base;
  }
  function paint(el, pal) { Object.keys(pal).forEach(k => el.style.setProperty('--' + k, pal[k])); el.style.setProperty('--fd', "'" + (el._fd || 'Cormorant Garamond') + "',serif"); }

  function ensureFonts() {
    if (document.getElementById('pssFonts')) return;
    const l = document.createElement('link'); l.id = 'pssFonts'; l.rel = 'stylesheet'; l.href = FONTS; document.head.appendChild(l);
  }
  const CSS = `
.pss{position:relative;z-index:1;width:390px;margin:0 auto;background:var(--bg);color:var(--ink);font:13px/1.45 Jost,system-ui,sans-serif;overflow-x:clip;isolation:isolate;-webkit-tap-highlight-color:transparent}
:is(.pss,.pss-ov) *,:is(.pss,.pss-ov) *:before,:is(.pss,.pss-ov) *:after{box-sizing:border-box}
.pss button{font:inherit;color:inherit}
.pss img,.pss svg{max-width:none}
:is(.pss,.pss-ov) .cover{width:100%;height:100%;object-fit:cover;display:block}
.pss .kb{animation:pss-kb 12s ease-in-out infinite}@keyframes pss-kb{50%{transform:scale(1.1) translate(-2%,-1%)}}
:is(.pss,.pss-ov) .lp{position:relative;overflow:hidden}
:is(.pss,.pss-ov) .lp.sm img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0}
:is(.pss,.pss-ov) .lp.sm img:nth-child(1){animation:pss-f1 1.2s steps(1) infinite}:is(.pss,.pss-ov) .lp.sm img:nth-child(2){animation:pss-f2 1.2s steps(1) infinite}:is(.pss,.pss-ov) .lp.sm img:nth-child(3){animation:pss-f3 1.2s steps(1) infinite}
@keyframes pss-f1{0%{opacity:1;transform:rotate(-4deg)}33%,100%{opacity:0}}@keyframes pss-f2{0%,32%{opacity:0}33%{opacity:1;transform:rotate(3deg)}66%,100%{opacity:0}}@keyframes pss-f3{0%,65%{opacity:0}66%{opacity:1;transform:rotate(-2deg)}100%{opacity:0}}
:is(.pss,.pss-ov) .lp.beat img{animation:pss-beat .6s cubic-bezier(.34,1.56,.64,1) infinite}@keyframes pss-beat{25%{transform:scale(1.1)}50%{transform:scale(.96)}75%{transform:scale(1.07)}}
:is(.pss,.pss-ov) .lp .bars{position:absolute;left:4px;right:4px;bottom:3px;display:flex;gap:2px;align-items:flex-end;height:12px}:is(.pss,.pss-ov) .lp .bars b{flex:1;background:#fff;border-radius:1px;animation:pss-bar .6s ease-in-out infinite alternate}
:is(.pss,.pss-ov) .lp .bars b:nth-child(2){animation-delay:.15s}:is(.pss,.pss-ov) .lp .bars b:nth-child(3){animation-delay:.3s}:is(.pss,.pss-ov) .lp .bars b:nth-child(4){animation-delay:.45s}@keyframes pss-bar{from{height:3px}to{height:12px}}
:is(.pss,.pss-ov) .lp.snap>div{position:absolute;inset:4px;background:#fff;padding:2px;border-radius:4px;animation:pss-snap 1.8s cubic-bezier(.22,1,.36,1) infinite}@keyframes pss-snap{0%,100%{transform:scale(1.25) rotate(8deg);opacity:.7}35%,80%{transform:none;opacity:1}}
:is(.pss,.pss-ov) .lp.snap img{width:100%;height:100%;object-fit:cover;border-radius:2px}
.pss .pt{position:absolute;pointer-events:none;z-index:6;top:-20px;animation:pss-fall linear infinite}
@keyframes pss-fall{0%{transform:translate(0,0) rotate(0);opacity:0}10%{opacity:.95}100%{transform:translate(30px,520px) rotate(380deg);opacity:0}}
.pss .tw{position:absolute;border-radius:50%;animation:pss-tw 1.6s ease-in-out infinite;pointer-events:none}@keyframes pss-tw{50%{opacity:.25;transform:scale(.6)}}
.pss .bob{animation:pss-bob 3.4s ease-in-out infinite}@keyframes pss-bob{50%{transform:translateY(-6px) rotate(1deg)}}
.pss .sway{animation:pss-sway 4s ease-in-out infinite;transform-origin:top center}@keyframes pss-sway{50%{transform:rotate(3deg)}}
.pss .rise{opacity:0;transform:translateY(30px);transition:opacity .7s,transform .8s cubic-bezier(.2,.8,.2,1)}.pss .rise.in{opacity:1;transform:none}
@keyframes pulse{50%{opacity:.3;transform:scale(.7)}}
.pss [onclick],.pss-ov [onclick]{cursor:pointer}
.pss-fit{position:absolute;left:50%;top:0;width:390px;height:844px;margin-left:-195px;transform-origin:50% 0;overflow:hidden;contain:paint}
.pss.pss-w{width:1200px}
.pss.pss-card{width:100%}
.pss-w .pss-fit{width:1200px;height:750px;margin-left:-600px}
.pss [data-stage]>div:first-child{clip-path:inset(0)}
.pss-ov{position:fixed;inset:0;pointer-events:none;z-index:70}
.pss-ov.in-frame{position:absolute}
.pss-still *,.pss-still *:before,.pss-still *:after{animation:none!important;transition:none!important}
.pss-still .rise{opacity:1;transform:none}
.pss-bd{display:none}
@media (min-width:600px){.pss-wide .pss-bd{display:block;position:fixed;inset:0;z-index:0;background-size:cover;background-position:center;filter:blur(28px) brightness(.55) saturate(1.15);transform:scale(1.15)}
 .pss-wide .pss{box-shadow:0 0 0 1px #ffffff22,0 30px 60px #0008}}
.pss [data-slot].pss-pick{outline:3px solid #ff4d8d;outline-offset:-3px;cursor:copy}
.pss-hide{display:none!important}
@media (prefers-reduced-motion:reduce){.pss *,.pss *:before,.pss *:after{animation:none!important;transition:none!important}.pss .rise{opacity:1;transform:none}}`;
  function ensureCss() { if (document.getElementById('pssCss')) return; const s = document.createElement('style'); s.id = 'pssCss'; s.textContent = CSS; document.head.appendChild(s); }

  // ---- photos: tune.photos first, then the cover photos, the couple, event highlights and event photos ----
  function photoSource(data, tune) {
    const seen = {}, pool = [], add = id => { if (id && !seen[id]) { seen[id] = 1; pool.push(id); } };
    (data.cover || []).forEach(add);
    if (data.couple) { add(data.couple.bride); add(data.couple.groom); }
    (data.pool || []).forEach(add);
    const evs = data.events || [], hlOnly = !!data.demo && evs.some(e => (e.featured || []).length);   // a demo wedding shows only its highlights
    evs.forEach(e => (e.featured || []).slice(0, hlOnly ? 40 : 4).forEach(add));
    if (!hlOnly) for (let k = 0; k < 6; k++) evs.forEach(e => { const ph = (e.photos || [])[k] || (e.teaser || [])[k]; if (ph) add(ph.id || ph); });
    const own = Object.assign({}, (tune || {}).photos || {}), given = {};
    let next = 0;
    return k => {
      if (own[k]) return own[k];
      if (given[k] != null) return given[k];
      const eh = /^e(\d+)h(\d+)$/.exec(k);   // clean-up #4: an event's own photo no. n (Cinema Chapters strip, Cloud Pages peeks) — its highlights first, then its photos
      if (eh) { const e = evs[+eh[1]], n = +eh[2], hl = (e && e.featured) || [], ph = (e && (e.photos || e.teaser)) || [];
        const id = hl[n] || (hlOnly ? hl[n % (hl.length || 1)] : ((ph[n] || {}).id || ph[n] || hl[n % (hl.length || 1)]));
        if (id) return (given[k] = id); }
      const m = /^e(\d+)$/.exec(k);
      if (m) { const e = evs[+m[1]]; const id = e && (((e.featured || [])[0]) || (hlOnly ? '' : ((e.photos || [])[0] || {}).id || ((e.teaser || [])[0] || {}).id)); if (id) return (given[k] = id); }
      return (given[k] = pool.length ? pool[next++ % pool.length] : '');
    };
  }

  // ---- one drawing of one template ----
  const INST = new WeakMap();
  // ---- step 122: iPhone shake tests (Deepak, 29 Nov) — take the motion apart piece by piece with a link.
  //   ?pgtest=1  everything off: no page zoom, no scroll effects, no animations, no smoothing (a still page)
  //   ?pgtest=2  scroll effects on, but every photo stays still (no photo moves, no slow-zoom); no zoom, no smoothing
  //   ?pgtest=3  scroll effects on, photos move too; still no slow-zoom, no page zoom, no smoothing
  //   ?pgtest=4  as 3 + the page zoom back on
  //   ?pgtest=5  as 4 + smoothing back on (everything except the slow-zoom)
  //   ?pgtest=6  step 125: the story as normal, but the APP around it is calm — no glass blur anywhere, the bottom bar never
  //              shrinks/moves while scrolling
  //   ?pgtest=7  as 6 + the app's top bar and bottom bar hidden (closest to Deepak's smooth Test C page)
  //   ?pgtest=0  back to normal. The choice is kept while you move around the app (this tab only).
  const TEST = (() => { let n = 0; try { const m = /[?&]pgtest=(\d)/.exec(location.search); if (m) { n = +m[1]; n ? sessionStorage.setItem('pgtest', n) : sessionStorage.removeItem('pgtest'); } else n = +(sessionStorage.getItem('pgtest') || 0); } catch (e) {}
    n = n >= 1 && n <= 7 ? n : 0;
    return { n, noZoom: n >= 1 && n <= 3, noFx: n === 1, stillImg: n === 2, noKb: n >= 1 && n <= 5, noGlide: n >= 1 && n <= 4, calmApp: n >= 6, noChrome: n === 7 }; })();
  if (TEST.n) {
    if (TEST.noFx) window.pgCalm = true;
    const add = () => { if (document.getElementById('pgTestBadge')) return; const b = document.createElement('div'); b.id = 'pgTestBadge';
      b.textContent = 'Test ' + TEST.n; b.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9999;background:#c00;color:#fff;font:700 12px/1 sans-serif;padding:6px 8px;border-radius:6px;pointer-events:none';
      document.body.appendChild(b); };
    document.body ? add() : document.addEventListener('DOMContentLoaded', add);
    const st = document.createElement('style'); st.textContent = '.pss-tnokb .kb,.pss-tnokb .kb img,.pss-tnokb img.kb{animation:none!important}' + (TEST.noFx ? '.pss-tstill *,.pss-tstill *::before,.pss-tstill *::after{animation:none!important;transition:none!important}' : '');
    if (TEST.calmApp) { document.documentElement.classList.add('pg-t-nodock'); st.textContent += 'html.pg-t-nodock.pg-t-nodock.pg-t-nodock *,html.pg-t-nodock.pg-t-nodock.pg-t-nodock *::before,html.pg-t-nodock.pg-t-nodock.pg-t-nodock *::after{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}';   /* strong enough to beat the theme glass rules */ }
    if (TEST.noChrome) st.textContent += '#globalNav,.pghd,.mk-counter-pill{display:none!important}';
    (document.head || document.documentElement).appendChild(st);
  }
  function mount(kind, box, data, act, opts) {
    const t = T[kind]; if (!t) throw new Error('No template ' + kind);
    opts = opts || {}; const tune = opts.tune || {};
    ensureFonts(); ensureCss();
    const scroller = opts.scroller || null;   // the editor's phone; else the page itself
    const notes = (data.notes || []).filter(n => n && n.text);
    R = { photo: photoSource(data, tune), notes, events: (data.events || []).map((e, i) => ({ n: esc(e.name), t: '', ph: 'e' + i, i, name: e.name })) };
    if (!R.events.length) R.events = [{ n: 'Our wedding', t: '', ph: 'e0', i: 0, name: '' }];
    S = { names: esc(tune.names || data.names || ''), date: esc(tune.date != null && tune.date !== '' ? tune.date : [data.date, data.place].filter(Boolean).join(' · ')) };
    STU = esc(data.studio && data.studio !== 'Your photographer' && !(window.GALLERY && GALLERY.credit === false) ? data.studio : ''); OV = '';
    // step 118: 700 px and wider + a wide version = the laptop design
    const widthNow = () => (opts.width && opts.width()) || (scroller ? scroller.clientWidth : (window.innerWidth || 390));
    const isWide = !!t.wide && widthNow() >= 700, tt = isWide ? t.wide : t;
    const isCard = !isWide && !!t.card;   // step 123: the phone opening is a screen-size card (no page zoom, effects inside it)
    let html; try { html = tt.render(); if (isCard) html = html.replace(/^\s*<section data-stage[\s\S]*?<\/section>/, t.card.render()); } finally { R = Object.assign({}, R); }
    const photoFn = R.photo, events = R.events;
    const root = document.createElement('div'); root.className = 'pss pss-' + kind + (isWide ? ' pss-w' : '') + (isCard ? ' pss-card' : '') + (TEST.noKb ? ' pss-tnokb' : '') + (TEST.noFx ? ' pss-tstill' : ''); root.innerHTML = html; root._fd = t.fd;
    const ovEl = document.createElement('div'); ovEl.className = 'pss-ov' + (scroller ? ' in-frame' : ''); ovEl.innerHTML = OV;
    const bd = document.createElement('div'); bd.className = 'pss-bd';
    box.classList.add('pss-box'); box.classList.toggle('pss-wide', !scroller && !isWide);
    box.append(bd, root, ovEl);
    (opts.ovHost || box).appendChild(ovEl);
    // the credit: gone when the wedding has no photographer name
    if (!STU) root.querySelectorAll('[data-l="Photographer credit"]').forEach(x => x.remove());
    // hidden layers
    const hide = new Set((tune.hide || []).map(String));
    const layers = () => [...root.querySelectorAll('[data-l]'), ...ovEl.querySelectorAll('[data-l]')];
    const applyHide = () => layers().forEach(x => x.classList.toggle('pss-hide', hide.has(slug(x.dataset.l))));
    applyHide();
    // step 79: photos framed by the couple (moved inside their holder / zoomed)
    const frames = tune.frame || {};
    if (window.PGFrame && Object.keys(frames).length) [...root.querySelectorAll('img[data-slot]'), ...ovEl.querySelectorAll('img[data-slot]')].forEach(x => { if (frames[x.dataset.slot]) PGFrame.apply(x, frames[x.dataset.slot]); });
    if (tune.motion === 'off') { root.classList.add('pss-still'); ovEl.classList.add('pss-still'); }
    // colours (light / dark follows the app)
    const isDark = () => (opts.dark != null ? !!opts.dark : document.documentElement.getAttribute('data-tkg-theme') === 'dark');
    const recolour = () => { const pal = palOf(kind, isDark(), tune); paint(root, pal); paint(ovEl, pal); };
    recolour();
    const mo = opts.dark == null ? new MutationObserver(recolour) : null; if (mo) mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tkg-theme'] });
    const cover = photoFn('s58') || photoFn('e0'); if (cover && window.pgImg) bd.style.backgroundImage = 'url("' + pgImg(cover, 800) + '")';
    // the opening stage: a 390 × 844 design, scaled down on shorter screens so nothing hides under the bottom bar
    // step 114: a phone a little wider than 390 (iPhone Pro 402, Pro Max 440) scales the design up to fill it — no side gaps
    const zoomOf = () => { const w = (opts.width && opts.width()) || (scroller ? scroller.clientWidth : (window.innerWidth || 390)); if (isWide) return Math.max(0.6, Math.min(1.6, w / 1200)); if (isCard) return 1; if (TEST.noZoom) return 1; /* step 122 test */ return w >= 700 ? 1 : Math.min(440 / 390, w / 390); };   // step 118: the 1200 design fills the laptop width   // laptops keep the 390 design as before   // step 113: the width the caller draws at (a zoomed box is not zoomed twice)
    function fit() {
      const z = zoomOf(); root.style.zoom = z === 1 ? '' : z; ovEl.style.zoom = root.style.zoom;
      if (isCard) { root.style.setProperty('--pss-vh', scroller ? scroller.clientHeight + 'px' : ''); return; }   // step 123: the card sizes itself
      const H = (scroller ? scroller.clientHeight : (window.pgVH ? pgVH() : window.innerHeight)) / z;   // step 113: a steady height
      root.querySelectorAll('[data-stage] > div:first-child').forEach(st => {
        let f = st.querySelector(':scope > .pss-fit'); if (st._h0 == null) st._h0 = st.style.height;
        // step 114: only a really short screen (iPhone SE, landscape) shrinks the opening. An iPhone with Safari's bar
        // showing (~760) keeps the full design — shrinking it there left side strips where the photo spilled out
        const D = isWide ? 750 : 844;   // step 118: the laptop stage is 1200 × 750
        if (H >= (isWide ? 675 : 720)) { st.style.height = st._h0; if (f) f.style.transform = ''; return; }
        if (!f) { f = document.createElement('div'); f.className = 'pss-fit'; [...st.childNodes].forEach(c => f.appendChild(c)); st.appendChild(f); }
        st.style.height = H + 'px'; f.style.transform = 'scale(' + (H / D) + ')';
      });
    }
    fit();
    // the scrolling "viewport" the template code expects (the studio scrolled a 390 × 844 box)
    const vp = scroller ? {
      get scrollTop() { return scroller.scrollTop; }, get clientHeight() { return scroller.clientHeight; },
      getBoundingClientRect: () => scroller.getBoundingClientRect(),
      querySelector: s => root.querySelector(s) || ovEl.querySelector(s), querySelectorAll: s => root.querySelectorAll(s),
      scrollTo: o => scroller.scrollTo(o)
    } : {
      get scrollTop() { return Math.max(0, -root.getBoundingClientRect().top / zoomOf()); }, get clientHeight() { return (window.pgVH ? pgVH() : window.innerHeight) / zoomOf(); },
      getBoundingClientRect: () => ({ top: 0, left: 0, right: window.innerWidth, bottom: window.innerHeight, width: window.innerWidth, height: window.innerHeight }),
      querySelector: s => root.querySelector(s) || ovEl.querySelector(s), querySelectorAll: s => root.querySelectorAll(s),
      scrollTo: o => window.scrollTo({ top: root.getBoundingClientRect().top + window.scrollY + (o.top || 0) * zoomOf(), behavior: o.behavior })
    };
    // step 114: the opening glides behind your finger instead of jumping with every flick — the template reads a
    // smoothed scroll position that eases toward the real one (each frame closes about a fifth of the gap)
    let raf = 0, sm = null;
    const sv = { get scrollTop() { return sm == null ? vp.scrollTop : sm; }, get clientHeight() { return vp.clientHeight; },
      getBoundingClientRect: () => vp.getBoundingClientRect(), querySelector: s => vp.querySelector(s), querySelectorAll: s => vp.querySelectorAll(s), scrollTo: o => vp.scrollTo(o) };
    const glide = () => !(TEST.noGlide || opts.still || window.pgCalm || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches));
    function tick() {
      raf = 0; const real = vp.scrollTop;
      if (sm == null || !glide() || Math.abs(real - sm) > 2400) sm = real; else { sm += (real - sm) * 0.2; if (Math.abs(real - sm) < 0.6) sm = real; }
      try { if (tt.scroll) tt.scroll(sv); } catch (e) {}
      if (TEST.stillImg && !isCard) root.querySelectorAll('[style*="transform"]').forEach(x => { if (x.tagName === 'IMG' || x.querySelector('img')) x.style.transform = ''; });   // step 122 test 2: no photo ever moves
      if (sm !== real) raf = requestAnimationFrame(tick);
      const lim = (scroller ? scroller.getBoundingClientRect().bottom : window.innerHeight) - 30;
      root.querySelectorAll('.rise:not(.in)').forEach(x => { if (x.getBoundingClientRect().top < lim) x.classList.add('in'); });
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(tick); };
    let sk = window.pgScreenKey ? pgScreenKey() : '', bw = scroller ? scroller.clientWidth + 'x' + scroller.clientHeight : '';
    const onResize = () => { const k = window.pgScreenKey ? pgScreenKey() : Math.random(), b = scroller ? scroller.clientWidth + 'x' + scroller.clientHeight : ''; if (k === sk && b === bw) return; sk = k; bw = b;
      if ((!!t.wide && widthNow() >= 700) !== isWide) { inst.destroy(); const n = mount(kind, box, data, act, opts); Object.assign(inst, n); INST.set(n.root, inst); INST.set(n.ov, inst); return; }   // step 118: crossed 700 px — draw the other design
      fit(); onScroll(); };   // step 113: the address bar moving is not a resize
    // step 123: the card opening's animation (GSAP); if GSAP can't load, the opening simply shows its finished state
    let cardTl = null, cardDead = false;
    if (isCard) loadGsap().then(() => { if (cardDead) return; const calm = !!(window.pgCalm || opts.still || tune.motion === 'off' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches));
      try { cardTl = t.card.anim(root, scroller, calm); } catch (e) { root.classList.add('pcard-end'); }
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!cardDead && window.ScrollTrigger) ScrollTrigger.refresh(); }); }).catch(() => root.classList.add('pcard-end'));
    const sc = scroller || window; sc.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('resize', onResize);
    tick(); setTimeout(tick, 400);
    // tap a photo in the editor = change it
    const pickCap = e => { if (!opts.pick) return; const s = e.target.closest && e.target.closest('[data-slot]'); if (!s) return; e.preventDefault(); e.stopPropagation(); opts.pick(s.dataset.slot, s); };
    root.addEventListener('click', pickCap, true);
    const inst = {
      kind, root, ov: ovEl, vp, act: act || (() => {}), events, photo: photoFn,
      slots() {   // every photo of the page, top to bottom: { k, label, id }
        const out = [], seen = {};
        root.querySelectorAll('[data-slot]').forEach(x => { const k = x.dataset.slot; if (seen[k]) return; seen[k] = 1; const l = x.closest('[data-l]'); out.push({ k, label: l ? l.dataset.l : 'Photo', id: photoFn(k) }); });
        return out;
      },
      layers() { return layers().filter((x, i, a) => a.findIndex(y => y.dataset.l === x.dataset.l) === i).map(x => ({ key: slug(x.dataset.l), name: x.dataset.l, depth: depthOf(x) })); },
      refresh: tick,
      destroy() { cardDead = true; if (cardTl) { if (cardTl.scrollTrigger) cardTl.scrollTrigger.kill(); cardTl.kill(); cardTl = null; } sc.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onResize); if (mo) mo.disconnect(); if (raf) cancelAnimationFrame(raf); root.removeEventListener('click', pickCap, true); bd.remove(); root.remove(); ovEl.remove(); box.classList.remove('pss-wide'); }
    };
    function depthOf(x) { let d = 0, n = x.parentElement; while (n && n !== root && n !== ovEl) { if (n.dataset && n.dataset.l) d++; n = n.parentElement; } return d; }
    INST.set(root, inst); INST.set(ovEl, inst);
    return inst;
  }
  // the template's buttons call these (inline handlers, as in the studio)
  const instOf = el => { const r = el && el.closest && el.closest('.pss, .pss-ov'); return r ? INST.get(r) : null; };
  const ACT = { r: 'reel', p: 'post', m: 'memory', moments: 'moments', notes: 'notes' };
  window.PGSS = {
    ev(el, i) { const I = instOf(el); if (!I) return; const e = I.events[i]; if (e && e.name) I.act('event', e.name); },
    a(el, k) { const I = instOf(el); if (I) I.act(ACT[k] || k); },
    go(el) { const I = instOf(el); if (!I) return; const e = I.root.querySelector('[data-events]'); if (e) I.vp.scrollTo({ top: e.offsetTop - 90, behavior: 'smooth' }); },
    c2(el) { c2dots(el); }
  };
  // one module per template for the Hub's story registry (15-layout.js): render(box, data, act, opts) + destroy()
  const mods = {};
  Object.keys(T).forEach(kind => {
    let live = null;
    mods[kind] = {
      render(box, data, act, opts) { if (live) live.destroy(); live = mount(kind, box, data, act, opts); return live; },
      destroy() { if (live) live.destroy(); live = null; }
    };
  });
  window.PGStoryStudio = {
    kinds: Object.keys(T), mods, mount, COLOR_NAMES,
    info: kind => (T[kind] ? { id: kind, name: T[kind].name, venue: T[kind].venue, pal: T[kind].pal, dpal: T[kind].dpal, fd: T[kind].fd, motion: T[kind].motion } : null),
    colors: (kind, dark) => { const p = T[kind] && (dark ? T[kind].dpal : T[kind].pal); return p ? Object.keys(COLOR_NAMES).filter(k => k in p).map(k => ({ k, name: COLOR_NAMES[k], value: p[k] })) : []; }
  };
})();
