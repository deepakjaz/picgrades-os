// Dashboard (photographer & couple): its own screen, opened from the strip under the name in Settings.
// Real app data only — the 7/30/90-day picker shows only when dated visits exist (none yet).
(function pgDashboard() {
  const $ = id => document.getElementById(id);
  const h = (tag, cls, html) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  const esc = s => (typeof pgEsc === 'function' ? pgEsc(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]));
  const press = id => { const b = $(id); if (b) b.click(); };
  const roleNow = () => (window.PGControl && PGControl.role ? PGControl.role() : 'guest');
  const allowedRole = () => { const r = roleNow(); return r === 'photographer' || r === 'couple' || r === 'picgrades'; };
  let returnToSettings = false;

  function datedVisits() {
    const G = typeof GALLERY !== 'undefined' && GALLERY ? GALLERY : {};
    const list = Array.isArray(G.visits) ? G.visits : (Array.isArray(G.activity) ? G.activity : []);
    return list.filter(x => x && (x.ts || x.date || x.at));
  }

  function countsFor(days) {
    const G = typeof GALLERY !== 'undefined' && GALLERY ? GALLERY : {};
    const all = typeof pgAllPhotos === 'function' ? pgAllPhotos() : [];
    const events = Array.isArray(G.events) ? G.events : [];
    const likes = G.likes || {};
    const notes = G.notes || {};
    const hearts = Object.values(likes).reduce((s, v) => s + (+v || 0), 0);
    const noteCount = Object.values(notes).reduce((s, v) => s + (+v || 0), 0);

    const dated = datedVisits();
    if (!days || !dated.length) {
      return [
        { label: 'Photos', value: all.length, view: 'gallery' },
        { label: 'Events', value: events.length, view: 'gallery' },
        { label: 'Hearts', value: hearts, view: 'hub' },
        { label: 'Notes', value: noteCount, view: 'rooms' }
      ];
    }

    const cutoff = Date.now() - days * 86400000;
    const inRange = dated.filter(x => {
      const t = new Date(x.ts || x.date || x.at).getTime();
      return !isNaN(t) && t >= cutoff;
    });
    const rPhotos = inRange.reduce((s, x) => s + (+x.photos || 0), 0);
    const rHearts = inRange.reduce((s, x) => s + (+x.hearts || 0), 0);
    const rNotes = inRange.reduce((s, x) => s + (+x.notes || 0), 0);
    return [
      { label: 'Photos', value: rPhotos, view: 'gallery' },
      { label: 'Events', value: events.length, view: 'gallery' },
      { label: 'Hearts', value: rHearts, view: 'hub' },
      { label: 'Notes', value: rNotes, view: 'rooms' }
    ];
  }

  function ensureView() {
    let sec = $('view-dashboard');
    if (sec) return sec;
    const hub = $('view-hub');
    sec = h('section', 'pg-view pg-dash-view');
    sec.id = 'view-dashboard';
    sec.setAttribute('aria-label', 'Dashboard');
    if (hub && hub.parentNode) hub.insertAdjacentElement('afterend', sec);
    else document.body.appendChild(sec);
    return sec;
  }

  function goBack() {
    if (returnToSettings && window.PGControl && PGControl.open) {
      PGControl.open();
      return;
    }
    if (typeof switchViewFromNav === 'function') switchViewFromNav('hub');
  }

  function paint(days) {
    const sec = ensureView();
    const hasDated = datedVisits().length > 0;
    const activeDays = hasDated ? (days || 30) : null;
    const G = typeof GALLERY !== 'undefined' && GALLERY ? GALLERY : {};
    const who = roleNow() === 'photographer' ? 'Photographer' : roleNow() === 'picgrades' ? 'PicGrades' : 'Couple';

    sec.innerHTML = '';
    const wrap = h('div', 'pg-module-wrap pg-dash-wrap');
    const head = h('div', 'pg-dash-head');
    const left = h('div', 'pg-dash-hleft');
    const backBtn = h('button', 'pg-dash-back', '‹ Back');
    backBtn.type = 'button';
    backBtn.addEventListener('click', goBack);
    left.appendChild(backBtn);
    left.insertAdjacentHTML('beforeend', '<div><div class="pg-module-eyebrow">Dashboard · ' + esc(who) + '</div><h2 class="pg-module-title">' + esc(G.title || 'Wedding Dashboard') + '</h2></div>');
    head.appendChild(left);

    if (hasDated) {
      const picker = h('div', 'pg-dash-days', [7, 30, 90].map(n => '<button type="button" data-days="' + n + '" class="' + (n === activeDays ? 'on' : '') + '">' + n + 'd</button>').join(''));
      picker.addEventListener('click', e => {
        const b = e.target.closest('[data-days]');
        if (b) paint(+b.dataset.days);
      });
      head.appendChild(picker);
    }
    wrap.appendChild(head);

    const cards = h('div', 'pg-dash-cards');
    countsFor(activeDays).forEach(m => {
      const btn = h('button', 'pg-dash-card', '<b>' + Number(m.value).toLocaleString('en-IN') + '</b><span>' + esc(m.label) + '</span>');
      btn.type = 'button';
      btn.addEventListener('click', () => { if (typeof switchViewFromNav === 'function') switchViewFromNav(m.view); });
      cards.appendChild(btn);
    });
    wrap.appendChild(cards);

    const toolsBox = h('div', 'pg-dash-block');
    toolsBox.innerHTML = '<h3>Tools</h3>';
    const grid = h('div', 'pg-dash-tools');
    [
      ['Control Panel', () => { if (window.PGControl) PGControl.open(); }],
      ['Reel Edits', () => press('pghReel')],
      ['Post / Album', () => press('pgcPost')],
      ['Add a moment', () => press('pgcUpload')]
    ].forEach(([label, fn]) => {
      const b = h('button', 'pg-dash-tool', esc(label));
      b.type = 'button';
      b.addEventListener('click', fn);
      grid.appendChild(b);
    });
    toolsBox.appendChild(grid);
    wrap.appendChild(toolsBox);

    const stepsBox = h('div', 'pg-dash-block');
    stepsBox.innerHTML = '<h3>Next steps</h3>';
    const steps = h('div', 'pg-dash-steps');
    const items = [];
    const allPhotos = typeof pgAllPhotos === 'function' ? pgAllPhotos() : [];
    const events = Array.isArray(G.events) ? G.events : [];
    if (!allPhotos.length) items.push(['Prepare and add wedding photos', () => { if (window.PGControl) PGControl.open('prep'); }]);
    if (!events.length) items.push(['Set up celebration events', () => { if (typeof switchViewFromNav === 'function') switchViewFromNav('gallery'); }]);
    if (!G.layout) items.push(['Choose a Hub layout', () => { if (window.PGControl) PGControl.open('layout'); }]);
    if (!items.length) items.push(['Open Hub & review guest notes', () => { if (typeof switchViewFromNav === 'function') switchViewFromNav('rooms'); }]);
    items.forEach(([txt, fn]) => {
      const row = h('button', 'pg-dash-step', '<span>' + esc(txt) + '</span><em>›</em>');
      row.type = 'button';
      row.addEventListener('click', fn);
      steps.appendChild(row);
    });
    stepsBox.appendChild(steps);
    wrap.appendChild(stepsBox);

    sec.appendChild(wrap);
  }

  function open(opts) {
    if (!allowedRole()) return;
    returnToSettings = !!(opts && opts.fromSettings);
    paint(30);
    document.querySelectorAll('.pg-view').forEach(v => v.classList.remove('active'));
    const sec = ensureView();
    sec.classList.add('active');
    document.body.dataset.view = 'dashboard';
    window.scrollTo(0, 0);
  }

  window.PGDashboard = { open, allowed: allowedRole, refresh: () => { if ($('view-dashboard') && $('view-dashboard').classList.contains('active')) paint(30); } };
})();

