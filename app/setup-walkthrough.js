(function () {
  'use strict';

  var STYLE_ID = 'pg-setup-css';
  var STEP_KEYS = ['photos', 'template', 'ready', 'editing', 'tour', 'publish'];
  var MAX_PICKS = 15;
  var PREP_POLL_MS = 20000;

  var TEMPLATES = [
    { id: 'v1r', name: 'Haveli · Silk Thread' },
    { id: 'v7r', name: 'Vineyard Estate' },
    { id: 'v8r', name: 'Royal Fort' },
    { id: 'v9r', name: 'Grand Ballroom' },
    { id: 'g1', name: 'Heritage Courtyard · Dusk' },
    { id: 'g2', name: 'Misty Tea Estate' },
    { id: 'g3', name: 'Alabaster Gallery' },
    { id: 'g4', name: 'The Letter' },
    { id: 'g5', name: 'Window Light' },
    { id: 'g6', name: 'The Album' },
    { id: 'g7', name: 'Colour Splash' },
    { id: 'w1', name: 'The Wedding Wheel' },
    { id: 'w2', name: 'Touch the Water' },
    { id: 'w3', name: 'Deck of Moments' }
  ];

  var TOUR_STEPS = [   // step 168: real buttons in the wedding app
    { target: '#globalNav [data-nav="hub"]', title: 'Hub', text: 'The first screen your guests see.' },
    { target: '#pgcFind', title: 'Find me', text: 'Guests take a selfie and see every photo they are in.' },
    { target: '#globalNav [data-nav="moments"]', title: 'Moments', text: 'Guests add their own photos and wishes.' },
    { target: '#globalNav [data-nav="gallery"]', title: 'Galleries', text: 'Every photo, event by event.' },
    { target: '#globalNav [data-nav="studio"]', title: 'Control Panel', text: 'The couple changes colours, words and who can see.' }
  ];

  var TOUR_SLIDES = [
    { key: 'hub', icon: '✦', title: 'Hub', text: 'The first screen your guests see.' },
    { key: 'find-me', icon: '◎', title: 'Find me', text: 'Guests take a selfie and see every photo they are in.' },
    { key: 'moments', icon: '♡', title: 'Moments', text: 'Guests add their own photos and wishes.' },
    { key: 'reels', icon: '▶', title: 'Reels & posts', text: 'Make short reels and posts from the wedding photos.' },
    { key: 'control', icon: '⚙', title: 'Control Panel', text: 'The couple changes colours, words and who can see.' }
  ];

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.pgsu-check{background:#18181c;border:1px solid rgba(255,255,255,.09);border-radius:16px;padding:14px 16px;color:#f3f1ec;box-sizing:border-box;max-width:100%;font-family:inherit;}',
      '.pgsu-check *,.pgsu-check *::before,.pgsu-check *::after,.pgsu-overlay,.pgsu-overlay *,.pgsu-overlay *::before,.pgsu-overlay *::after{box-sizing:border-box;}',
      '.pgsu-check-head{font-size:13px;font-weight:600;color:#f3f1ec;margin:0 0 8px;line-height:1.4;}',
      '.pgsu-track{width:100%;height:6px;background:rgba(255,255,255,.09);border-radius:999px;overflow:hidden;}',
      '.pgsu-track-lg{height:10px;}',
      '.pgsu-fill{height:100%;background:#E9B44C;border-radius:999px;width:0%;}',
      '@media (prefers-reduced-motion:no-preference){.pgsu-fill{transition:width .3s ease;}}',
      '.pgsu-check-steps{display:flex;flex-wrap:wrap;gap:6px 10px;margin-top:10px;}',
      '.pgsu-step-chip{display:inline-flex;align-items:center;gap:5px;min-height:44px;padding:0 12px;border-radius:999px;border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.03);color:#a8a6a0;font-family:inherit;font-size:12px;cursor:pointer;line-height:1.2;}',
      '.pgsu-step-chip.is-done{color:#f3f1ec;border-color:rgba(233,180,76,.35);}',
      '.pgsu-step-chip:focus-visible,.pgsu-btn:focus-visible,.pgsu-close:focus-visible,.pgsu-photo:focus-visible,.pgsu-link:focus-visible{outline:2px solid #E9B44C;outline-offset:2px;}',
      '.pgsu-overlay{position:fixed;inset:0;z-index:9999;background:rgba(15,15,18,.92);display:flex;align-items:stretch;justify-content:center;padding:12px;padding-bottom:calc(16px + env(safe-area-inset-bottom,0px));color:#f3f1ec;font-family:inherit;overflow-y:auto;}',
      '@media (min-width:768px){.pgsu-overlay{align-items:center;padding:24px;padding-bottom:calc(24px + env(safe-area-inset-bottom,0px));}}',
      '.pgsu-panel{width:100%;max-width:980px;background:#0f0f12;border:1px solid rgba(255,255,255,.09);border-radius:18px;display:flex;flex-direction:column;max-height:100%;overflow:hidden;}',
      '.pgsu-top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px;border-bottom:1px solid rgba(255,255,255,.09);flex-shrink:0;}',
      '.pgsu-top-meta{display:flex;flex-direction:column;gap:2px;min-width:0;}',
      '.pgsu-step-label{font-size:12px;color:#a8a6a0;letter-spacing:.02em;}',
      '.pgsu-wedding-title{font-family:"Instrument Serif",Georgia,serif;font-size:22px;font-weight:400;color:#f3f1ec;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.pgsu-close{min-width:44px;min-height:44px;border-radius:999px;border:1px solid rgba(255,255,255,.09);background:#18181c;color:#f3f1ec;font-family:inherit;font-size:20px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}',
      '.pgsu-body{flex:1 1 auto;overflow-y:auto;padding:18px;display:flex;flex-direction:column;gap:16px;}',
      '.pgsu-h2{font-family:"Instrument Serif",Georgia,serif;font-size:28px;font-weight:400;color:#f3f1ec;margin:0;line-height:1.15;}',
      '.pgsu-lead{font-size:14px;color:#a8a6a0;margin:0;line-height:1.5;}',
      '.pgsu-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;}',
      '.pgsu-counter{font-size:14px;font-weight:600;color:#E9B44C;}',
      '.pgsu-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}',
      '@media (min-width:640px){.pgsu-grid{grid-template-columns:repeat(4,minmax(0,1fr));}}',
      '@media (min-width:900px){.pgsu-grid{grid-template-columns:repeat(6,minmax(0,1fr));}}',
      '.pgsu-photo{position:relative;padding:0;border:2px solid transparent;border-radius:14px;background:#18181c;overflow:hidden;cursor:pointer;aspect-ratio:1/1;display:block;width:100%;}',
      '.pgsu-photo.is-selected{border-color:#E9B44C;}',
      '.pgsu-photo img{width:100%;height:100%;object-fit:cover;display:block;}',
      '.pgsu-badge{position:absolute;top:8px;right:8px;min-width:24px;height:24px;padding:0 6px;border-radius:999px;background:#E9B44C;color:#0f0f12;font-size:12px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;}',
      '.pgsu-tpl-grid{display:grid;grid-template-columns:repeat(1,minmax(0,1fr));gap:12px;}',
      '@media (min-width:560px){.pgsu-tpl-grid{grid-template-columns:repeat(2,minmax(0,1fr));}}',
      '@media (min-width:860px){.pgsu-tpl-grid{grid-template-columns:repeat(3,minmax(0,1fr));}}',
      '.pgsu-card{background:#18181c;border:1px solid rgba(255,255,255,.09);border-radius:16px;padding:16px;display:flex;flex-direction:column;justify-content:space-between;gap:12px;}',
      '.pgsu-card.is-active{border-color:#E9B44C;}',
      '.pgsu-card-title{font-size:15px;font-weight:600;color:#f3f1ec;margin:0;}',
      '.pgsu-tag{display:inline-block;font-size:11px;font-weight:600;color:#E9B44C;margin-top:4px;}',
      '.pgsu-preview-wrap{background:#18181c;border:1px solid rgba(255,255,255,.09);border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:12px;}',
      '.pgsu-iframe{width:100%;height:420px;border:1px solid rgba(255,255,255,.09);border-radius:14px;background:#0f0f12;}',
      '.pgsu-tour-card{background:#18181c;border:1px solid rgba(255,255,255,.09);border-radius:18px;padding:24px;display:flex;flex-direction:column;gap:10px;max-width:560px;}',
      '.pgsu-tour-icon{width:44px;height:44px;border-radius:999px;background:rgba(233,180,76,.14);color:#E9B44C;display:inline-flex;align-items:center;justify-content:center;font-size:20px;}',
      '.pgsu-tour-title{font-family:"Instrument Serif",Georgia,serif;font-size:26px;color:#f3f1ec;margin:0;}',
      '.pgsu-share-box{background:#18181c;border:1px solid rgba(255,255,255,.09);border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:12px;}',
      '.pgsu-link-text{font-size:13px;color:#f3f1ec;word-break:break-all;background:#0f0f12;border:1px solid rgba(255,255,255,.09);border-radius:12px;padding:10px 12px;}',
      '.pgsu-link{color:#E9B44C;font-size:14px;font-weight:600;text-decoration:none;display:inline-flex;align-items:center;min-height:44px;}',
      '.pgsu-btn{min-height:44px;padding:0 18px;border-radius:999px;border:1px solid rgba(255,255,255,.09);background:#18181c;color:#f3f1ec;font-family:inherit;font-size:14px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap;}',
      '.pgsu-panel.pgsu-panel-wide{max-width:1240px;}',
      '.pgsu-btn-gold{background:#E9B44C;color:#0f0f12;border-color:#E9B44C;}',
      '.pgsu-btn-ghost{background:transparent;}',
      '.pgsu-btn:disabled{opacity:.5;cursor:not-allowed;}',
      '.pgsu-error{font-size:13px;color:#f3f1ec;background:rgba(233,180,76,.12);border:1px solid rgba(233,180,76,.35);border-radius:12px;padding:10px 14px;margin:0;}',
      '.pgsu-foot{border-top:1px solid rgba(255,255,255,.09);padding:14px 18px;display:flex;flex-direction:column;gap:10px;flex-shrink:0;background:#0f0f12;}',
      '.pgsu-foot-actions{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}',
      '.pgsu-foot-right{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-left:auto;}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function button(label, className, onClick) {
    var btn = el('button', className || 'pgsu-btn', label);
    btn.setAttribute('type', 'button');
    if (onClick) btn.addEventListener('click', onClick);
    return btn;
  }

  function ensureSetup(wedding) {
    if (!wedding.setup || typeof wedding.setup !== 'object') {
      wedding.setup = {};
    }
    return wedding.setup;
  }

  function isPhotosDone(wedding) {
    var setup = ensureSetup(wedding);
    return (typeof wedding.picks === 'number' && wedding.picks >= 1) || Boolean(setup.picks);
  }

  function isTemplateDone(wedding) {
    var setup = ensureSetup(wedding);
    var hasLayout = typeof wedding.layout === 'string' && wedding.layout.indexOf('tpl-nt-') === 0;
    return hasLayout || Boolean(setup.template);
  }

  function isReadyDone(prep) {
    return Boolean(prep && typeof prep.total === 'number' && prep.total > 0 && prep.done >= prep.total);
  }

  function isEditingDone(wedding) {
    var setup = ensureSetup(wedding);
    return Boolean(setup.editing);
  }

  function isTourDone(wedding) {
    var setup = ensureSetup(wedding);
    return Boolean(setup.tour);
  }

  function isPublishDone(wedding) {
    return wedding.status === 'Published';
  }

  function getStepDoneMap(wedding, prepState) {
    return {
      photos: isPhotosDone(wedding),
      template: isTemplateDone(wedding),
      ready: isReadyDone(prepState),
      editing: isEditingDone(wedding),
      tour: isTourDone(wedding),
      publish: isPublishDone(wedding)
    };
  }

  function countDone(doneMap) {
    var count = 0;
    for (var i = 0; i < STEP_KEYS.length; i++) {
      if (doneMap[STEP_KEYS[i]]) count++;
    }
    return count;
  }

  function firstOpenStepIndex(wedding, prepState) {
    var doneMap = getStepDoneMap(wedding, prepState);
    for (var i = 0; i < STEP_KEYS.length; i++) {
      if (!doneMap[STEP_KEYS[i]]) return i;
    }
    return 0;
  }

  function appendPreviewUrl(baseUrl, templateId, look) {
    var url = String(baseUrl || '');
    var sep = url.indexOf('?') !== -1 ? '&' : '?';
    var lk = look || {};
    return url + sep + 'pgpreview=1&layout=tpl-nt-' + encodeURIComponent(templateId) +
      (lk.dark ? '&ntdark=1' : '&ntdark=0') + (lk.accent ? '&ntacc=' + encodeURIComponent(lk.accent) : '') + '#hub';   // step 173: Light/Dark + colour in the preview only
  }

  // step 173: the colour choices in the template studio (the template's own colour first)
  var ACCENTS = [
    { name: 'Original', value: '' },
    { name: 'Gold', value: '#C9A35E' },
    { name: 'Rose', value: '#C86D70' },
    { name: 'Maroon', value: '#8E3538' },
    { name: 'Sage', value: '#7FA38B' },
    { name: 'Teal', value: '#4F8A8B' },
    { name: 'Royal blue', value: '#3F5C99' }
  ];

  function checklist(wedding, opts) {
    injectStyles();
    var w = wedding || {};
    var o = opts || {};
    var g = w.galleryId;

    var prepState = null;
    var prepLoaded = false;

    var container = el('div', 'pgsu-check');

    function renderChecklist() {
      container.textContent = '';
      var doneMap = getStepDoneMap(w, prepState);
      var doneCount = countDone(doneMap);

      if (doneCount === STEP_KEYS.length) {
        return;
      }

      var head = el('div', 'pgsu-check-head', 'Setup ' + doneCount + ' of 6. Finish setup for the best app.');
      container.appendChild(head);

      var track = el('div', 'pgsu-track');
      var fill = el('div', 'pgsu-fill');
      fill.style.width = Math.round((doneCount / STEP_KEYS.length) * 100) + '%';
      track.appendChild(fill);
      container.appendChild(track);

      var chipsWrap = el('div', 'pgsu-check-steps');

      var photoCountText = (typeof w.picks === 'number' && w.picks > 0) ? String(w.picks) : '15';
      var readyLabel;
      if (!prepLoaded || !prepState) {
        readyLabel = '⏳ Photos …';
      } else {
        var doneNum = typeof prepState.done === 'number' ? prepState.done : 0;
        var totalNum = typeof prepState.total === 'number' ? prepState.total : 0;
        readyLabel = (doneMap.ready ? '✓ ' : '⏳ ') + 'Photos ' + doneNum + '/' + totalNum;
      }

      var items = [
        { key: 'photos', label: (doneMap.photos ? '✓ ' : '○ ') + photoCountText + ' photos', done: doneMap.photos },
        { key: 'template', label: (doneMap.template ? '✓ ' : '○ ') + 'Template', done: doneMap.template },
        { key: 'ready', label: readyLabel, done: doneMap.ready },
        { key: 'editing', label: (doneMap.editing ? '✓ ' : '○ ') + 'Editing', done: doneMap.editing },
        { key: 'tour', label: (doneMap.tour ? '✓ ' : '○ ') + 'Tour', done: doneMap.tour },
        { key: 'publish', label: (doneMap.publish ? '✓ ' : '○ ') + 'Publish', done: doneMap.publish }
      ];

      for (var i = 0; i < items.length; i++) {
        (function (item) {
          var chip = button(item.label, 'pgsu-step-chip' + (item.done ? ' is-done' : ''), function () {
            var nextOpts = {};
            for (var k in o) {
              if (Object.prototype.hasOwnProperty.call(o, k)) {
                nextOpts[k] = o[k];
              }
            }
            nextOpts.step = item.key;
            open(w, nextOpts);
          });
          chipsWrap.appendChild(chip);
        })(items[i]);
      }

      container.appendChild(chipsWrap);
    }

    renderChecklist();

    var restDone = isPhotosDone(w) && isTemplateDone(w) && isEditingDone(w) && isTourDone(w) && isPublishDone(w);
    if (restDone) { container.className = ''; container.textContent = ''; return container; }

    if (typeof o.api === 'function' && g) {
      o.api('prepStatus', { g: g }).then(function (res) {
        prepState = res || null;
        prepLoaded = true;
        var doneMap = getStepDoneMap(w, prepState);
        if (countDone(doneMap) === STEP_KEYS.length) {
          container.textContent = '';
          container.className = '';
          return;
        }
        renderChecklist();
      }).catch(function () {
        prepLoaded = true;
        renderChecklist();
      });
    }

    return container;
  }

  function open(wedding, opts) {
    injectStyles();
    var w = wedding || {};
    var o = opts || {};
    var g = w.galleryId;
    var setup = ensureSetup(w);

    var previousFocus = document.activeElement;
    var closed = false;
    var pollTimer = null;

    var stepIndex = 0;
    if (o.step && STEP_KEYS.indexOf(o.step) !== -1) {
      stepIndex = STEP_KEYS.indexOf(o.step);
    } else {
      stepIndex = firstOpenStepIndex(w, null);
    }

    // Step 1 state
    var photosList = [];
    var photosLoading = false;
    var photosLoadedOnce = false;
    var selectedPhotoIds = [];

    // Step 2 state
    var previewTemplateId = null;
    var previewDevice = 'phone';   // step 168: Phone / Laptop frame
    var tourHandle = null;
    var savingTemplateId = null;
    var studio = null, studioBox = null;   // step 173: the template studio stays mounted while on this step (no reloads)
    var savedLook = /^tpl-nt-/.test(String(w.layout || '')) ? { id: String(w.layout).slice(7), accent: '' } : null;
    function stopStudio() { if (studio) { try { studio.destroy(); } catch (e) {} } studio = null; studioBox = null; }

    // Step 3 state
    var prepData = { total: typeof w.photoCount === 'number' ? w.photoCount : 0, done: 0, server: { running: false } };
    var prepStarting = false;

    // Step 4 state
    var savingEditing = false;

    // Step 5 state
    var tourIndex = 0;
    var savingTour = false;

    // Step 6 state
    var publishing = false;
    var copiedLink = false;

    // Shared UI state
    var errorMessage = '';
    var busy = false;

    function stopPrepPolling() {
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
    }

    function fetchPrepStatus() {
      if (closed || typeof o.api !== 'function' || !g) return Promise.resolve();
      return o.api('prepStatus', { g: g }).then(function (res) {
        if (closed || !res) return;
        prepData = {
          total: typeof res.total === 'number' ? res.total : prepData.total,
          done: typeof res.done === 'number' ? res.done : prepData.done,
          server: res.server && typeof res.server === 'object' ? res.server : { running: false }
        };
        if (STEP_KEYS[stepIndex] === 'ready') {
          render();
        }
      }).catch(function (err) {
        if (closed) return;
        errorMessage = (err && err.message) ? err.message : 'Could not check photo status.';
        if (STEP_KEYS[stepIndex] === 'ready') {
          render();
        }
      });
    }

    function syncPrepPolling() {
      stopPrepPolling();
      if (closed) return;
      if (STEP_KEYS[stepIndex] === 'ready') {
        fetchPrepStatus();
        pollTimer = window.setInterval(function () {
          if (closed) {
            stopPrepPolling();
            return;
          }
          if (document.visibilityState === 'visible') {
            fetchPrepStatus();
          }
        }, PREP_POLL_MS);
      }
    }

    function loadPhotosIfNeeded(force) {
      if (closed || typeof o.api !== 'function' || !g) return;
      if (photosLoading) return;
      if (photosLoadedOnce && !force) return;

      photosLoading = true;
      errorMessage = '';
      render();

      o.api('weddingPhotos', { g: g }).then(function (res) {
        if (closed) return;
        photosLoading = false;
        photosLoadedOnce = true;
        var raw = (res && Array.isArray(res.photos)) ? res.photos : [];
        photosList = raw.slice(0, 300);
        if (STEP_KEYS[stepIndex] === 'photos') {
          render();
        }
      }).catch(function (err) {
        if (closed) return;
        photosLoading = false;
        errorMessage = (err && err.message) ? err.message : 'Could not load photos.';
        if (STEP_KEYS[stepIndex] === 'photos') {
          render();
        }
      });
    }

    var overlay = el('div', 'pgsu-overlay');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    var panel = el('div', 'pgsu-panel');
    var topBar = el('div', 'pgsu-top');
    var body = el('div', 'pgsu-body');
    var foot = el('div', 'pgsu-foot');

    panel.appendChild(topBar);
    panel.appendChild(body);
    panel.appendChild(foot);
    overlay.appendChild(panel);

    function closeWalkthrough() {
      if (closed) return;
      closed = true;
      stopPrepPolling();
      if (tourHandle) { tourHandle.stop(); tourHandle = null; }
      stopStudio();
      document.removeEventListener('keydown', onKeyDown);
      if (overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
      if (previousFocus && typeof previousFocus.focus === 'function') {
        try {
          previousFocus.focus();
        } catch (e) {}
      }
    }

    function onKeyDown(e) {
      if (document.querySelector('.pgts-sheet-backdrop')) return;   // step 173: Esc closes the Look sheet first
      if (e.key === 'Escape' || e.keyCode === 27) {
        e.preventDefault();
        closeWalkthrough();
      }
    }

    function notifyChange() {
      if (typeof o.onChange === 'function') {
        try {
          o.onChange();
        } catch (e) {}
      }
    }

    function goToStep(nextIdx) {
      if (nextIdx < 0) nextIdx = 0;
      if (nextIdx >= STEP_KEYS.length) {
        closeWalkthrough();
        return;
      }
      errorMessage = '';
      previewTemplateId = null;
      if (tourHandle) { tourHandle.stop(); tourHandle = null; }
      stepIndex = nextIdx;
      syncPrepPolling();
      if (STEP_KEYS[stepIndex] === 'photos') {
        loadPhotosIfNeeded(false);
      }
      render();
    }

    function skipCurrentStep() {
      var key = STEP_KEYS[stepIndex];
      var existing = Array.isArray(setup.skipped) ? setup.skipped.slice() : [];
      if (existing.indexOf(key) === -1) {
        existing.push(key);
      }

      if (typeof o.api !== 'function') {
        setup.skipped = existing;
        notifyChange();
        goToStep(stepIndex + 1);
        return;
      }

      busy = true;
      errorMessage = '';
      render();

      o.api('weddingSetup', { g: g, setup: { skipped: existing } }).then(function () {
        if (closed) return;
        busy = false;
        setup.skipped = existing;
        notifyChange();
        goToStep(stepIndex + 1);
      }).catch(function (err) {
        if (closed) return;
        busy = false;
        errorMessage = (err && err.message) ? err.message : 'Could not skip step.';
        render();
      });
    }

    function savePhotosAndAdvance() {
      if (typeof o.api !== 'function') {
        w.picks = selectedPhotoIds.length;
        setup.picks = true;
        notifyChange();
        goToStep(stepIndex + 1);
        return;
      }

      busy = true;
      errorMessage = '';
      render();

      o.api('storyPicks', { g: g, only: 'wh', picks: { wh: selectedPhotoIds.slice() } }).then(function () {
        return o.api('weddingSetup', { g: g, setup: { picks: true } });
      }).then(function () {
        if (closed) return;
        busy = false;
        w.picks = selectedPhotoIds.length;
        setup.picks = true;
        notifyChange();
        goToStep(stepIndex + 1);
      }).catch(function (err) {
        if (closed) return;
        busy = false;
        errorMessage = (err && err.message) ? err.message : 'Could not save photo picks.';
        render();
      });
    }

    function selectTemplate(tplId) {
      var layoutVal = 'tpl-nt-' + tplId;
      if (typeof o.api !== 'function') {
        w.layout = layoutVal;
        setup.template = tplId;
        notifyChange();
        render();
        return;
      }

      savingTemplateId = tplId;
      busy = true;
      errorMessage = '';
      render();

      o.api('setLook', { g: g, layout: layoutVal }).then(function () {
        return o.api('weddingSetup', { g: g, setup: { template: tplId } });
      }).then(function () {
        if (closed) return;
        savingTemplateId = null;
        busy = false;
        w.layout = layoutVal;
        setup.template = tplId;
        notifyChange();
        render();
      }).catch(function (err) {
        if (closed) return;
        savingTemplateId = null;
        busy = false;
        errorMessage = (err && err.message) ? err.message : 'Could not save template.';
        render();
      });
    }

    function chooseEditingOption(choice) {
      if (typeof o.api !== 'function') {
        setup.editing = choice;
        notifyChange();
        if (choice === 'yes') {
          if (typeof o.openEditing === 'function') o.openEditing(g);
          closeWalkthrough();
        } else {
          goToStep(stepIndex + 1);
        }
        return;
      }

      savingEditing = true;
      busy = true;
      errorMessage = '';
      render();

      o.api('weddingSetup', { g: g, setup: { editing: choice } }).then(function () {
        if (closed) return;
        savingEditing = false;
        busy = false;
        setup.editing = choice;
        notifyChange();
        if (choice === 'yes') {
          if (typeof o.openEditing === 'function') {
            o.openEditing(g);
          }
          closeWalkthrough();
        } else {
          goToStep(stepIndex + 1);
        }
      }).catch(function (err) {
        if (closed) return;
        savingEditing = false;
        busy = false;
        errorMessage = (err && err.message) ? err.message : 'Could not save editing choice.';
        render();
      });
    }

    function completeTourAndAdvance() {
      if (typeof o.api !== 'function') {
        setup.tour = true;
        notifyChange();
        goToStep(stepIndex + 1);
        return;
      }

      savingTour = true;
      busy = true;
      errorMessage = '';
      render();

      o.api('weddingSetup', { g: g, setup: { tour: true } }).then(function () {
        if (closed) return;
        savingTour = false;
        busy = false;
        setup.tour = true;
        notifyChange();
        goToStep(stepIndex + 1);
      }).catch(function (err) {
        if (closed) return;
        savingTour = false;
        busy = false;
        errorMessage = (err && err.message) ? err.message : 'Could not save tour status.';
        render();
      });
    }

    function publishNow() {
      if (typeof o.api !== 'function') {
        w.status = 'Published';
        notifyChange();
        render();
        return;
      }

      publishing = true;
      busy = true;
      errorMessage = '';
      render();

      o.api('publishGallery', { g: g }).then(function () {
        if (closed) return;
        publishing = false;
        busy = false;
        w.status = 'Published';
        notifyChange();
        render();
      }).catch(function (err) {
        if (closed) return;
        publishing = false;
        busy = false;
        errorMessage = (err && err.message) ? err.message : 'Could not publish wedding.';
        render();
      });
    }

    function renderTopBar() {
      topBar.textContent = '';
      var meta = el('div', 'pgsu-top-meta');
      meta.appendChild(el('span', 'pgsu-step-label', 'Step ' + (stepIndex + 1) + ' of ' + STEP_KEYS.length));
      meta.appendChild(el('div', 'pgsu-wedding-title', w.title || 'Wedding setup'));

      var closeBtn = button('×', 'pgsu-close', closeWalkthrough);
      closeBtn.setAttribute('aria-label', 'Close setup walkthrough');

      topBar.appendChild(meta);
      topBar.appendChild(closeBtn);
    }

    function renderPhotosStep() {
      body.appendChild(el('h2', 'pgsu-h2', 'Your 15 best photos'));
      body.appendChild(el('p', 'pgsu-lead', 'Choose 15 favourite photos. We use them to show you how your app will look.'));

      var topRow = el('div', 'pgsu-row');
      topRow.appendChild(el('span', 'pgsu-counter', selectedPhotoIds.length + ' of ' + MAX_PICKS));
      var refreshBtn = button('Check again', 'pgsu-btn', function () {
        loadPhotosIfNeeded(true);
      });
      refreshBtn.disabled = photosLoading || busy;
      topRow.appendChild(refreshBtn);
      body.appendChild(topRow);

      if (photosLoading && photosList.length === 0) {
        body.appendChild(el('p', 'pgsu-lead', 'Loading photos…'));
        return;
      }

      if (!photosList.length) {
        body.appendChild(el('p', 'pgsu-lead', 'Your photos are still uploading. Skip for now and choose them later.'));
        return;
      }

      var grid = el('div', 'pgsu-grid');
      for (var i = 0; i < photosList.length; i++) {
        (function (photo) {
          var pid = String(photo.id || '');
          var idx = selectedPhotoIds.indexOf(pid);
          var isSel = idx !== -1;

          var tile = el('button', 'pgsu-photo' + (isSel ? ' is-selected' : ''));
          tile.setAttribute('type', 'button');
          tile.setAttribute('aria-pressed', isSel ? 'true' : 'false');
          tile.setAttribute('aria-label', photo.name || 'Photo');

          var img = document.createElement('img');
          img.setAttribute('src', 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(pid) + '=w400');
          img.setAttribute('alt', photo.name || 'Wedding photo');
          img.setAttribute('loading', 'lazy');
          tile.appendChild(img);

          if (isSel) {
            tile.appendChild(el('span', 'pgsu-badge', String(idx + 1)));
          }

          tile.addEventListener('click', function () {
            if (busy) return;
            var currentIdx = selectedPhotoIds.indexOf(pid);
            if (currentIdx !== -1) {
              selectedPhotoIds.splice(currentIdx, 1);
            } else if (selectedPhotoIds.length < MAX_PICKS) {
              selectedPhotoIds.push(pid);
            }
            render();
          });

          grid.appendChild(tile);
        })(photosList[i]);
      }
      body.appendChild(grid);
    }

    // step 173: save a template with its colour. Original colour = the plain template (as before);
    // another colour = the couple's version of it, saved the same way the template editor's Apply does.
    function saveLook(look) {
      var layoutId = 'tpl-nt-' + look.id;
      if (typeof o.api !== 'function') {
        w.layout = look.accent ? 'custom' : layoutId; setup.template = look.id; savedLook = { id: look.id, accent: look.accent || '' }; notifyChange();
        return Promise.resolve();
      }
      var body = { g: g, layout: layoutId, theme: 'nt-' + look.id };
      if (look.accent) {
        var custom = { base: layoutId, story: { kind: 'nt-' + look.id, colors: { light: { acc: look.accent }, dark: { acc: look.accent } } }, blocks: [] };
        body = { g: g, layout: 'custom', custom: JSON.stringify(custom), version: JSON.stringify({ id: layoutId, custom: custom }), theme: 'nt-' + look.id };
      }
      return o.api('setLook', body).then(function () {
        return o.api('weddingSetup', { g: g, setup: { template: look.id } });
      }).then(function () {
        w.layout = body.layout; setup.template = look.id; savedLook = { id: look.id, accent: look.accent || '' };
        notifyChange();
        if (!closed) renderFooter();
      });
    }

    function renderTemplateStep() {
      body.appendChild(el('h2', 'pgsu-h2', 'Choose your template'));
      if (!w.coupleLink || !window.PGTemplateStudio) {
        body.appendChild(el('p', 'pgsu-lead', 'Preview link is not available for this wedding yet.'));
        return;
      }
      studioBox = el('div', 'pgsu-studio');
      body.appendChild(studioBox);
      studio = PGTemplateStudio.mount(studioBox, {
        templates: TEMPLATES,
        current: { id: savedLook ? savedLook.id : (setup.template || ''), dark: false, accent: savedLook ? savedLook.accent : '' },
        accents: function () { return ACCENTS; },
        previewUrl: function (st) { return appendPreviewUrl(w.coupleLink, st.id, st); },
        device: previewDevice,
        onDeviceChange: function (d) { previewDevice = d; },
        inUse: function (st) { return !!savedLook && savedLook.id === st.id && savedLook.accent === (st.accent || ''); },
        onUse: saveLook
      });
    }

    function renderReadyStep() {
      body.appendChild(el('h2', 'pgsu-h2', 'Your photos are getting ready'));

      var doneNum = typeof prepData.done === 'number' ? prepData.done : 0;
      var totalNum = typeof prepData.total === 'number' ? prepData.total : 0;
      var pct = totalNum > 0 ? Math.min(100, Math.round((doneNum / totalNum) * 100)) : 0;

      body.appendChild(el('div', 'pgsu-counter', doneNum + ' of ' + totalNum + ' photos ready'));

      var track = el('div', 'pgsu-track pgsu-track-lg');
      var fill = el('div', 'pgsu-fill');
      fill.style.width = pct + '%';
      track.appendChild(fill);
      body.appendChild(track);

      body.appendChild(el(
        'p',
        'pgsu-lead',
        "We're making fast copies of your photos so every guest sees them quickly. This runs in the background, so you can keep going."
      ));

      var isRunning = Boolean(prepData.server && prepData.server.running);
      if (!isRunning && doneNum < totalNum) {
        var prepBtn = button('Prepare now', 'pgsu-btn pgsu-btn-gold', function () {
          if (typeof o.api !== 'function' || prepStarting) return;
          prepStarting = true;
          errorMessage = '';
          render();

          o.api('prepServerStart', { g: g }).then(function () {
            if (closed) return;
            prepStarting = false;
            notifyChange();
            return fetchPrepStatus();
          }).then(function () {
            if (!closed) render();
          }).catch(function (err) {
            if (closed) return;
            prepStarting = false;
            errorMessage = (err && err.message) ? err.message : 'Could not start photo preparation.';
            render();
          });
        });
        prepBtn.disabled = prepStarting || busy;
        body.appendChild(prepBtn);
      }
    }

    function renderEditingStep() {
      body.appendChild(el('h2', 'pgsu-h2', 'Would you like us to edit these photos?'));

      var row = el('div', 'pgsu-row');
      var yesBtn = button('Yes, edit them', 'pgsu-btn pgsu-btn-gold', function () {
        chooseEditingOption('yes');
      });
      var noBtn = button("No, they're already edited", 'pgsu-btn', function () {
        chooseEditingOption('no');
      });
      var laterBtn = button('Ask me later', 'pgsu-btn', function () {
        chooseEditingOption('later');
      });

      yesBtn.disabled = savingEditing || busy;
      noBtn.disabled = savingEditing || busy;
      laterBtn.disabled = savingEditing || busy;

      row.appendChild(yesBtn);
      row.appendChild(noBtn);
      row.appendChild(laterBtn);
      body.appendChild(row);
    }

    function renderTourStep() {
      body.appendChild(el('h2', 'pgsu-h2', 'A quick tour'));
      if (savingTour) { body.appendChild(el('p', 'pgsu-lead', 'Saving…')); return; }
      if (!w.coupleLink || !window.PGDevice || !window.PGTour) {
        body.appendChild(el('p', 'pgsu-lead', 'The tour opens once the wedding app is ready.'));
        return;
      }
      // step 168: the real app in a phone, dimmed, with one real button lit up at a time
      body.appendChild(el('p', 'pgsu-lead', 'Your wedding app, as guests see it. Follow the lit-up buttons.'));
      var sep = w.coupleLink.indexOf('?') !== -1 ? '&' : '?';
      var dev = PGDevice.frame(w.coupleLink + sep + 'pgpreview=1', { device: previewDevice, onDeviceChange: function (d) { previewDevice = d; } });
      body.appendChild(dev);
      if (tourHandle) tourHandle.stop();
      tourHandle = PGTour.start(dev, TOUR_STEPS, {
        onDone: function () { tourHandle = null; completeTourAndAdvance(); },
        onSkip: function () { tourHandle = null; completeTourAndAdvance(); }
      });
    }

    function renderPublishStep() {
      body.appendChild(el('h2', 'pgsu-h2', 'Ready to share'));

      if (w.status !== 'Published') {
        body.appendChild(el('p', 'pgsu-lead', 'Publish when you are ready for guests to open the wedding app.'));
        var pubBtn = button('Publish', 'pgsu-btn pgsu-btn-gold', publishNow);
        pubBtn.disabled = publishing || busy;
        body.appendChild(pubBtn);
        return;
      }

      var shareBox = el('div', 'pgsu-share-box');
      if (w.guestLink) {
        shareBox.appendChild(el('div', 'pgsu-link-text', w.guestLink));

        var btnRow = el('div', 'pgsu-row');
        var copyBtn = button(copiedLink ? 'Copied' : 'Copy', 'pgsu-btn pgsu-btn-gold', function () {
          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(w.guestLink).then(function () {
              copiedLink = true;
              render();
            }).catch(function () {
              errorMessage = 'Could not copy link.';
              render();
            });
          }
        });

        var waText = 'Here is our wedding app: ' + w.guestLink;
        var waHref = 'https://wa.me/?text=' + encodeURIComponent(waText);
        var waLink = document.createElement('a');
        waLink.className = 'pgsu-btn';
        waLink.setAttribute('href', waHref);
        waLink.setAttribute('target', '_blank');
        waLink.setAttribute('rel', 'noopener noreferrer');
        waLink.textContent = 'Share on WhatsApp';

        btnRow.appendChild(copyBtn);
        btnRow.appendChild(waLink);
        shareBox.appendChild(btnRow);
      }

      shareBox.appendChild(el(
        'p',
        'pgsu-lead',
        'You can make special links for family or close friends (with a people limit, and downloads on or off) in the Control Panel → Who can see.'
      ));

      if (w.coupleLink) {
        var cpLink = document.createElement('a');
        cpLink.className = 'pgsu-link';
        cpLink.setAttribute('href', w.coupleLink);
        cpLink.setAttribute('target', '_blank');
        cpLink.setAttribute('rel', 'noopener noreferrer');
        cpLink.textContent = 'Open Control Panel';
        shareBox.appendChild(cpLink);
      }

      body.appendChild(shareBox);
    }

    function renderFooter() {
      foot.textContent = '';

      if (errorMessage) {
        var errLine = el('p', 'pgsu-error', errorMessage);
        errLine.setAttribute('role', 'alert');
        foot.appendChild(errLine);
      }

      var actions = el('div', 'pgsu-foot-actions');

      var backBtn = button('Back', 'pgsu-btn', function () {
        goToStep(stepIndex - 1);
      });
      backBtn.disabled = stepIndex === 0 || busy;
      actions.appendChild(backBtn);

      var right = el('div', 'pgsu-foot-right');

      if (stepIndex > 0) {
        var skipBtn = button('Skip for now', 'pgsu-btn pgsu-btn-ghost', skipCurrentStep);
        skipBtn.disabled = busy;
        right.appendChild(skipBtn);
      }

      var isFinalStep = stepIndex === STEP_KEYS.length - 1;
      var nextBtn = button(isFinalStep ? 'Done' : 'Next', 'pgsu-btn pgsu-btn-gold', function () {
        if (STEP_KEYS[stepIndex] === 'photos' && selectedPhotoIds.length > 0) {
          savePhotosAndAdvance();
        } else {
          goToStep(stepIndex + 1);
        }
      });
      nextBtn.disabled = busy;
      right.appendChild(nextBtn);

      actions.appendChild(right);
      foot.appendChild(actions);
    }

    function render() {
      if (closed) return;
      renderTopBar();
      if (STEP_KEYS[stepIndex] === 'template' && studio && studioBox && studioBox.parentNode === body) { renderFooter(); return; }   // step 173: keep the live preview (no reload)
      stopStudio();
      panel.classList.toggle('pgsu-panel-wide', STEP_KEYS[stepIndex] === 'template');
      body.textContent = '';

      var currentKey = STEP_KEYS[stepIndex];
      if (currentKey === 'photos') {
        renderPhotosStep();
      } else if (currentKey === 'template') {
        renderTemplateStep();
      } else if (currentKey === 'ready') {
        renderReadyStep();
      } else if (currentKey === 'editing') {
        renderEditingStep();
      } else if (currentKey === 'tour') {
        renderTourStep();
      } else if (currentKey === 'publish') {
        renderPublishStep();
      }

      renderFooter();
    }

    document.body.appendChild(overlay);
    document.addEventListener('keydown', onKeyDown);

    syncPrepPolling();
    if (STEP_KEYS[stepIndex] === 'photos') {
      loadPhotosIfNeeded(false);
    }
    render();

    var closeBtnEl = topBar.querySelector('.pgsu-close');
    if (closeBtnEl && typeof closeBtnEl.focus === 'function') {
      closeBtnEl.focus();
    }
  }

  window.PGSetup = {
    open: open,
    checklist: checklist
  };
})();

