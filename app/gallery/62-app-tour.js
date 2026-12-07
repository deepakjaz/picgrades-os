(function () {
  'use strict';

  var STYLE_ID = 'pg-app-tour-css';

  var PARTS = {
    hub: [
      {
        targets: ['.pg-topnav [data-go="hub"]', '#globalNav [data-nav="hub"]'],
        title: 'Hub',
        text: "This is the wedding's home. Scroll down for the story, events and more."
      },
      {
        targets: ['#pgcFind', '[data-findme]:not(.hidden)'],
        title: 'Find me',
        text: 'Take a selfie and we show every photo you are in.'
      },
      {
        targets: ['.pg-topnav [data-go="gallery"]', '#globalNav [data-nav="gallery"]'],
        title: 'Galleries',
        text: 'Every photo, event by event.'
      },
      {
        targets: ['.pg-topnav [data-go="moments"]', '#globalNav [data-nav="moments"]'],
        title: 'Moments',
        text: "The couple's favourite moments, and yours too."
      },
      {
        targets: ['.pg-topnav [data-go="rooms"]', '#globalNav [data-nav="rooms"]'],
        title: 'Notes',
        text: 'Leave a wish or a blessing for the couple.'
      },
      {
        targets: ['#pgMenuBtn'],
        title: 'Menu',
        text: "Sign in here if you are the couple or the photographer. 'Show me around' brings this tour back."
      }
    ],
    gallery: [
      {
        targets: ['#pgGalleryMasonry > *'],
        title: 'Events',
        text: 'Tap an event to see its photos.'
      },
      {
        targets: ['#view-gallery [data-findme]:not(.hidden)', '#pgcFind'],
        title: 'Find me',
        text: 'Only want your photos? Use Find me.'
      }
    ],
    moments: [
      {
        targets: ['#pgmAdd'],
        title: 'Add a moment',
        text: 'Share your own photo with a wish.'
      },
      {
        targets: ['.pg-topnav [data-go="hub"]', '#globalNav [data-nav="hub"]'],
        title: 'Back home',
        text: 'The Hub is always one tap away.'
      }
    ],
    rooms: [
      {
        targets: ['#pgWall > *'],
        title: 'Notes and blessings',
        text: 'Open any photo and tap the note icon to leave your wish for the couple.'
      }
    ],
    findme: [
      {
        targets: ['#pgcFindConsent'],
        title: 'Your face stays private',
        text: 'Your selfie stays on your phone. Only a face code is used to find your photos.'
      }
    ],
    panel: [
      {
        targets: ['.pgcp-item[data-tab="layout"]'],
        title: 'Hub layout',
        text: 'Choose your template: how the first screen looks.'
      },
      {
        targets: ['.pgcp-item[data-tab="theme"]'],
        title: 'Theme and colours',
        text: 'Colours and fonts of the whole app.'
      },
      {
        targets: ['.pgcp-item[data-tab="story"]'],
        title: 'Story & highlights',
        text: 'Pick the bride and groom photos and your best moments.'
      },
      {
        targets: ['.pgcp-item[data-tab="access"]'],
        title: 'Who can see',
        text: 'Make links for family and friends, with a people limit and downloads on or off.'
      },
      {
        targets: ['.pgcp-item[data-tab="guests"]'],
        title: 'Guest photos',
        text: 'Choose what guests can see: everything, or only their own photos.'
      }
    ]
  };

  var activeTour = null;
  var activeWelcome = null;
  var viewObserver = null;
  var consentObserver = null;
  var viewTimer = null;
  var bootTimer = null;
  var loadingPollTimer = null;
  var initialized = false;

  function isPreviewIframe() {
    try {
      if (window.self !== window.top && String(window.location.search || '').indexOf('pgpreview=1') !== -1) {
        return true;
      }
    } catch (e) {
      if (String(window.location.search || '').indexOf('pgpreview=1') !== -1) {
        return true;
      }
    }
    return false;
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.pgat-layer{position:fixed;inset:0;z-index:2147483600;pointer-events:none;overflow:hidden;font-family:inherit;box-sizing:border-box;}',
      '.pgat-layer *,.pgat-layer *::before,.pgat-layer *::after,.pgat-welcome-wrap,.pgat-welcome-wrap *,.pgat-welcome-wrap *::before,.pgat-welcome-wrap *::after{box-sizing:border-box;}',
      '.pgat-hole{position:fixed;border-radius:14px;box-shadow:0 0 0 9999px rgba(0,0,0,.62);pointer-events:none;}',
      '.pgat-ring{position:fixed;border-radius:14px;border:2px solid #E9B44C;pointer-events:none;}',
      '@media (prefers-reduced-motion:no-preference){@keyframes pgatPulse{0%{transform:scale(1);opacity:.95;}70%{transform:scale(1.06);opacity:.3;}100%{transform:scale(1.06);opacity:0;}}.pgat-ring.is-pulse{animation:pgatPulse 1.6s infinite;}}',
      '.pgat-bubble{position:fixed;width:280px;max-width:calc(100vw - 24px);background:#ffffff;color:#111111;border-radius:14px;padding:16px;box-shadow:0 16px 40px rgba(0,0,0,.38);pointer-events:auto;z-index:9502;}',
      '.pgat-arrow{position:absolute;width:12px;height:12px;background:#ffffff;transform:rotate(45deg);pointer-events:none;}',
      '.pgat-title{font-size:15px;font-weight:700;color:#111111;margin:0 0 6px;line-height:1.3;}',
      '.pgat-text{font-size:13.5px;color:#222222;margin:0 0 12px;line-height:1.45;}',
      '.pgat-meta{font-size:12px;font-weight:600;color:#666666;margin:0 0 12px;}',
      '.pgat-actions{display:flex;align-items:center;justify-content:space-between;gap:8px;}',
      '.pgat-btn{min-height:44px;padding:0 16px;border-radius:999px;border:1px solid #d4d4d8;background:#f4f4f5;color:#111111;font-family:inherit;font-size:13.5px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;}',
      '.pgat-btn-primary{background:#E9B44C;border-color:#E9B44C;color:#111111;}',
      '.pgat-btn:focus-visible{outline:2px solid #111111;outline-offset:2px;}',
      '.pgat-welcome-wrap{position:fixed;inset:0;z-index:2147483600;background:rgba(0,0,0,.62);display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit;}',
      '.pgat-welcome{width:100%;max-width:340px;background:#ffffff;color:#111111;border-radius:18px;padding:22px 20px;box-shadow:0 20px 48px rgba(0,0,0,.42);text-align:center;}',
      '.pgat-wave{font-size:32px;line-height:1;margin:0 0 10px;}',
      '.pgat-welcome-text{font-size:16px;font-weight:600;color:#111111;margin:0 0 18px;line-height:1.45;}',
      '.pgat-welcome-actions{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function makeEl(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function makeBtn(label, className, onClick) {
    var btn = makeEl('button', className, label);
    btn.setAttribute('type', 'button');
    if (onClick) btn.addEventListener('click', onClick);
    return btn;
  }

  function getWeddingId() {
    if (typeof GALLERY_ID !== 'undefined' && GALLERY_ID !== null && String(GALLERY_ID) !== '') {
      return String(GALLERY_ID);
    }
    var gObj = typeof GALLERY !== 'undefined' ? GALLERY : null;
    if (gObj && gObj.galleryId) {
      return String(gObj.galleryId);
    }
    return String(window.location.pathname || 'default');
  }

  function storageKey() {
    return 'pg_tour_' + getWeddingId();
  }

  function readState() {
    try {
      var raw = window.localStorage.getItem(storageKey());
      if (!raw) return { welcome: false, parts: {} };
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return { welcome: false, parts: {} };
      if (!parsed.parts || typeof parsed.parts !== 'object') parsed.parts = {};
      parsed.welcome = Boolean(parsed.welcome);
      return parsed;
    } catch (e) {
      return { welcome: false, parts: {} };
    }
  }

  function writeState(state) {
    try {
      window.localStorage.setItem(storageKey(), JSON.stringify(state));
    } catch (e) {}
  }

  function isPartSeen(partName) {
    var state = readState();
    return Boolean(state.parts && state.parts[partName]);
  }

  function markPartSeen(partName) {
    var state = readState();
    state.parts[partName] = true;
    writeState(state);
  }

  function isWelcomeSeen() {
    return Boolean(readState().welcome);
  }

  function markWelcomeSeen() {
    var state = readState();
    state.welcome = true;
    writeState(state);
  }

  function isElementVisible(el) {
    if (!el || !el.isConnected) return false;
    var style;
    try {
      style = window.getComputedStyle(el);
    } catch (e) {
      return false;
    }
    if (!style || style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }
    var rect = el.getBoundingClientRect();
    return Boolean(rect && rect.width > 0 && rect.height > 0);
  }

  function findFirstVisibleTarget(selectors) {
    if (!Array.isArray(selectors)) return null;
    for (var i = 0; i < selectors.length; i++) {
      var sel = selectors[i];
      if (!sel) continue;
      var nodes;
      try {
        nodes = document.querySelectorAll(sel);
      } catch (e) {
        nodes = null;
      }
      if (!nodes) continue;
      for (var j = 0; j < nodes.length; j++) {
        if (isElementVisible(nodes[j])) {
          return nodes[j];
        }
      }
    }
    return null;
  }

  function isAppLoading() {
    var firstLoad = document.getElementById('pgFirstLoad');
    if (firstLoad && isElementVisible(firstLoad)) return true;
    var loaders = document.querySelectorAll('.pg-loading');
    for (var i = 0; i < loaders.length; i++) {
      if (isElementVisible(loaders[i])) return true;
    }
    return false;
  }

  function hasBlockingSheetOpen() {
    if (activeTour || activeWelcome) return true;
    if (document.documentElement.classList.contains('pgcp-open')) return true;   // the Control Panel is open (it may still be sliding in)
    var candidates = document.querySelectorAll('.pgcp-sheet, .pgmc, .pgmp-sheet, [role="dialog"]');
    for (var i = 0; i < candidates.length; i++) {
      var node = candidates[i];
      if (node.classList && (node.classList.contains('pgat-layer') || node.classList.contains('pgat-welcome-wrap'))) {
        continue;
      }
      if (isElementVisible(node) && isOnScreen(node)) {   // closed sheets wait below the screen; only an open one blocks
        return true;
      }
    }
    return false;
  }

  function isOnScreen(el) {
    var r = el.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var vw = window.innerWidth || document.documentElement.clientWidth;
    return r.bottom > 8 && r.top < vh - 8 && r.right > 8 && r.left < vw - 8;
  }

  function isPanelVisible() {
    var panels = document.querySelectorAll('.pgcp-sheet');
    for (var i = 0; i < panels.length; i++) {
      if (isElementVisible(panels[i])) return true;
    }
    return false;
  }

  function normalizeViewToPart(viewVal) {
    var v = String(viewVal || '').toLowerCase();
    if (v === 'event') return 'gallery';
    if (v === 'root') return 'moments';
    if (v === 'hub' || v === 'gallery' || v === 'moments' || v === 'rooms') return v;
    return 'hub';
  }

  function currentPartName() {
    if (isPanelVisible()) return 'panel';
    var consent = document.getElementById('pgcFindConsent');
    if (consent && isElementVisible(consent)) return 'findme';
    var view = document.body && document.body.dataset ? document.body.dataset.view : '';
    return normalizeViewToPart(view);
  }

  function isRectOffScreen(rect) {
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;
    var vw = window.innerWidth || document.documentElement.clientWidth || 0;
    return rect.top < 12 || rect.bottom > vh - 12 || rect.left < 0 || rect.right > vw;
  }

  function start(partName, opts) {
    if (isPreviewIframe()) {
      return { stop: function () {} };
    }

    var o = opts || {};
    var force = Boolean(o.force);
    var stepsDef = PARTS[partName];
    try { if (!force && navigator.webdriver && !window.__pgTourTest) return { stop: function () {} }; } catch (e) {}   // automated tests: the automatic tours stay off

    if (!Array.isArray(stepsDef) || !stepsDef.length) {
      return { stop: function () {} };
    }

    if (!force && isPartSeen(partName)) {
      return { stop: function () {} };
    }

    // Collect only steps whose target exists and is visible right now
    var activeSteps = [];
    for (var i = 0; i < stepsDef.length; i++) {
      var targetEl = findFirstVisibleTarget(stepsDef[i].targets);
      if (targetEl) {
        activeSteps.push({
          targets: stepsDef[i].targets,
          title: stepsDef[i].title,
          text: stepsDef[i].text
        });
      }
    }

    if (!activeSteps.length) {
      return { stop: function () {} };
    }

    if (activeTour) {
      activeTour.stop();
    }
    if (activeWelcome) {
      activeWelcome.close();
    }

    injectStyles();

    var stopped = false;
    var stepIndex = 0;
    var rafId = null;
    var scrollDelayTimer = null;
    var currentTarget = null;
    var currentClickHandler = null;
    var previousFocus = document.activeElement;

    var layer = makeEl('div', 'pgat-layer');
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('aria-label', 'App tour');

    var hole = makeEl('div', 'pgat-hole');
    var ring = makeEl('div', 'pgat-ring is-pulse');
    var bubble = makeEl('div', 'pgat-bubble');
    var arrow = makeEl('div', 'pgat-arrow');
    var titleEl = makeEl('div', 'pgat-title');
    var textEl = makeEl('p', 'pgat-text');
    var metaEl = makeEl('div', 'pgat-meta');
    var actionsEl = makeEl('div', 'pgat-actions');

    var skipBtn = makeBtn('Skip', 'pgat-btn', function () {
      finish(true);
    });

    var nextBtn = makeBtn('Next', 'pgat-btn pgat-btn-primary', function () {
      advance();
    });

    actionsEl.appendChild(skipBtn);
    actionsEl.appendChild(nextBtn);

    bubble.appendChild(arrow);
    bubble.appendChild(titleEl);
    bubble.appendChild(textEl);
    bubble.appendChild(metaEl);
    bubble.appendChild(actionsEl);

    layer.appendChild(hole);
    layer.appendChild(ring);
    layer.appendChild(bubble);

    function detachTargetListener() {
      if (currentTarget && currentClickHandler) {
        try {
          currentTarget.removeEventListener('click', currentClickHandler);
        } catch (e) {}
      }
      currentTarget = null;
      currentClickHandler = null;
    }

    function cleanup() {
      if (stopped) return;
      stopped = true;
      if (activeTour && activeTour._id === instance._id) {
        activeTour = null;
      }
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (scrollDelayTimer !== null) {
        window.clearTimeout(scrollDelayTimer);
        scrollDelayTimer = null;
      }
      detachTargetListener();
      window.removeEventListener('resize', schedulePosition);
      window.removeEventListener('scroll', schedulePosition, true);
      document.removeEventListener('keydown', onKeyDown);

      if (layer.parentNode) {
        layer.parentNode.removeChild(layer);
      }
      if (previousFocus && typeof previousFocus.focus === 'function') {
        try {
          previousFocus.focus();
        } catch (e) {}
      }
    }

    function finish(markSeen) {
      if (markSeen) {
        markPartSeen(partName);
      }
      cleanup();
    }

    function advance() {
      if (stepIndex < activeSteps.length - 1) {
        stepIndex++;
        prepareCurrentStep();
      } else {
        finish(true);
      }
    }

    function onKeyDown(e) {
      if (stopped) return;
      if (e.key === 'Escape' || e.keyCode === 27) {
        e.preventDefault();
        finish(true);
      } else if (e.key === 'Enter' || e.keyCode === 13 || e.key === 'ArrowRight' || e.keyCode === 39) {
        if (document.activeElement === skipBtn) return;
        e.preventDefault();
        advance();
      }
    }

    function positionNow() {
      rafId = null;
      if (stopped || !layer.isConnected) return;

      var step = activeSteps[stepIndex];
      var target = currentTarget && isElementVisible(currentTarget)
        ? currentTarget
        : findFirstVisibleTarget(step ? step.targets : null);

      var vw = window.innerWidth || document.documentElement.clientWidth || 360;
      var vh = window.innerHeight || document.documentElement.clientHeight || 640;

      if (!target) {
        hole.style.display = 'none';
        ring.style.display = 'none';
        arrow.style.display = 'none';
        bubble.style.display = 'block';

        var bw = Math.min(280, vw - 24);
        bubble.style.width = bw + 'px';
        var bh = bubble.offsetHeight || 160;
        bubble.style.left = Math.max(12, Math.round((vw - bw) / 2)) + 'px';
        bubble.style.top = Math.max(12, Math.round((vh - bh) / 2)) + 'px';
        return;
      }

      var rect = target.getBoundingClientRect();
      var pad = 6;
      var holeLeft = Math.max(2, rect.left - pad);
      var holeTop = Math.max(2, rect.top - pad);
      var holeW = Math.min(vw - holeLeft - 2, rect.width + pad * 2);
      var holeH = Math.min(vh - holeTop - 2, rect.height + pad * 2);

      hole.style.display = 'block';
      hole.style.left = holeLeft + 'px';
      hole.style.top = holeTop + 'px';
      hole.style.width = holeW + 'px';
      hole.style.height = holeH + 'px';

      ring.style.display = 'block';
      ring.style.left = holeLeft + 'px';
      ring.style.top = holeTop + 'px';
      ring.style.width = holeW + 'px';
      ring.style.height = holeH + 'px';

      bubble.style.display = 'block';
      arrow.style.display = 'block';

      var bWidth = Math.min(280, vw - 24);
      bubble.style.width = bWidth + 'px';
      var bHeight = bubble.offsetHeight || 160;

      var belowTop = holeTop + holeH + 12;
      var aboveTop = holeTop - bHeight - 12;
      var placeBelow = (belowTop + bHeight <= vh - 12) || (aboveTop < 12);

      var bubbleTop = placeBelow
        ? Math.max(12, Math.min(vh - bHeight - 12, belowTop))
        : Math.max(12, aboveTop);

      var targetCenterX = holeLeft + holeW / 2;
      var bubbleLeft = Math.max(12, Math.min(vw - bWidth - 12, targetCenterX - bWidth / 2));

      bubble.style.left = Math.round(bubbleLeft) + 'px';
      bubble.style.top = Math.round(bubbleTop) + 'px';

      var arrowLeft = Math.max(16, Math.min(bWidth - 28, targetCenterX - bubbleLeft - 6));
      arrow.style.left = Math.round(arrowLeft) + 'px';
      if (placeBelow) {
        arrow.style.top = '-6px';
        arrow.style.bottom = 'auto';
      } else {
        arrow.style.bottom = '-6px';
        arrow.style.top = 'auto';
      }
    }

    function schedulePosition() {
      if (stopped) return;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(positionNow);
      }
    }

    function bindTargetAndRender() {
      if (stopped) return;
      detachTargetListener();

      var step = activeSteps[stepIndex];
      titleEl.textContent = step.title;
      textEl.textContent = step.text;
      metaEl.textContent = (stepIndex + 1) + ' of ' + activeSteps.length;
      nextBtn.textContent = stepIndex === activeSteps.length - 1 ? 'Done' : 'Next';

      var target = findFirstVisibleTarget(step.targets);
      if (target) {
        currentTarget = target;
        currentClickHandler = function () {
          if (!stopped) {
            advance();
          }
        };
        target.addEventListener('click', currentClickHandler);
      }

      positionNow();

      if (typeof nextBtn.focus === 'function') {
        try {
          nextBtn.focus();
        } catch (e) {}
      }
    }

    function prepareCurrentStep() {
      if (stopped) return;
      if (scrollDelayTimer !== null) {
        window.clearTimeout(scrollDelayTimer);
        scrollDelayTimer = null;
      }

      var step = activeSteps[stepIndex];
      var target = findFirstVisibleTarget(step.targets);
      if (!target) {
        if (stepIndex < activeSteps.length - 1) {
          stepIndex++;
          prepareCurrentStep();
        } else {
          finish(true);
        }
        return;
      }

      var rect = target.getBoundingClientRect();
      if (isRectOffScreen(rect) && typeof target.scrollIntoView === 'function') {
        try {
          target.scrollIntoView({ block: 'center', behavior: 'smooth' });
        } catch (e) {
          try {
            target.scrollIntoView({ block: 'center' });
          } catch (e2) {}
        }
        scrollDelayTimer = window.setTimeout(function () {
          scrollDelayTimer = null;
          bindTargetAndRender();
        }, 300);
      } else {
        bindTargetAndRender();
      }
    }

    document.body.appendChild(layer);
    window.addEventListener('resize', schedulePosition);
    window.addEventListener('scroll', schedulePosition, true);
    document.addEventListener('keydown', onKeyDown);

    var instance = {
      _id: Date.now() + Math.random(),
      stop: cleanup
    };
    activeTour = instance;

    prepareCurrentStep();

    return {
      stop: cleanup
    };
  }

  function showWelcomeCard() {
    if (isPreviewIframe()) return;
    if (isWelcomeSeen()) return;
    if (hasBlockingSheetOpen()) return;

    injectStyles();

    var closed = false;
    var previousFocus = document.activeElement;

    var wrap = makeEl('div', 'pgat-welcome-wrap');
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', 'Welcome tour');

    var card = makeEl('div', 'pgat-welcome');
    card.appendChild(makeEl('div', 'pgat-wave', '👋'));
    card.appendChild(makeEl('p', 'pgat-welcome-text', 'Welcome! Want a 30-second tour of this wedding app?'));

    var actions = makeEl('div', 'pgat-welcome-actions');

    function closeWelcome() {
      if (closed) return;
      closed = true;
      activeWelcome = null;
      document.removeEventListener('keydown', onWelcomeKey);
      if (wrap.parentNode) {
        wrap.parentNode.removeChild(wrap);
      }
      if (previousFocus && typeof previousFocus.focus === 'function') {
        try {
          previousFocus.focus();
        } catch (e) {}
      }
    }

    function onWelcomeKey(e) {
      if (e.key === 'Escape' || e.keyCode === 27) {
        e.preventDefault();
        markWelcomeSeen();
        closeWelcome();
      }
    }

    var showBtn = makeBtn('Show me', 'pgat-btn pgat-btn-primary', function () {
      markWelcomeSeen();
      closeWelcome();
      start('hub', { force: true });
    });

    var noBtn = makeBtn('No thanks', 'pgat-btn', function () {
      markWelcomeSeen();
      closeWelcome();
      scheduleViewPart(document.body && document.body.dataset ? document.body.dataset.view : '');
    });

    actions.appendChild(showBtn);
    actions.appendChild(noBtn);
    card.appendChild(actions);
    wrap.appendChild(card);

    activeWelcome = { close: closeWelcome };
    document.body.appendChild(wrap);
    document.addEventListener('keydown', onWelcomeKey);

    if (typeof showBtn.focus === 'function') {
      try {
        showBtn.focus();
      } catch (e) {}
    }
  }

  function scheduleViewPart(viewVal) {
    if (viewTimer !== null) {
      window.clearTimeout(viewTimer);
      viewTimer = null;
    }
    var partName = normalizeViewToPart(viewVal);
    if (partName === 'hub') return;
    if (isPartSeen(partName)) return;

    viewTimer = window.setTimeout(function () {
      viewTimer = null;
      if (isPreviewIframe()) return;
      if (isAppLoading()) return;
      if (hasBlockingSheetOpen()) return;
      if (isPartSeen(partName)) return;
      start(partName, { force: false });
    }, 700);
  }

  function checkFindConsent() {
    if (isPreviewIframe()) return;
    if (isPartSeen('findme')) return;
    try { if ((typeof pgIsCouple === 'function' && pgIsCouple()) || (typeof pgIsStaff === 'function' && pgIsStaff())) return; } catch (e) {}   // the Find me note is for guests
    if (isAppLoading()) return;
    if (hasBlockingSheetOpen()) return;
    var consent = document.getElementById('pgcFindConsent');
    if (consent && isElementVisible(consent)) {
      start('findme', { force: false });
    }
  }

  function startObservers() {
    if (viewObserver || !document.body) return;

    viewObserver = new MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i++) {
        if (mutations[i].attributeName === 'data-view') {
          scheduleViewPart(document.body.dataset ? document.body.dataset.view : '');
          break;
        }
      }
    });
    viewObserver.observe(document.body, { attributes: true, attributeFilter: ['data-view'] });

    var consentQueued = false;
    consentObserver = new MutationObserver(function () {
      if (isPartSeen('findme')) { consentObserver.disconnect(); return; }
      if (consentQueued) return;
      consentQueued = true;
      window.requestAnimationFrame(function () { consentQueued = false; checkFindConsent(); });
    });
    consentObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class', 'hidden']
    });
  }

  function bootstrapWhenReady() {
    if (isPreviewIframe()) return;
    if (isAppLoading()) {
      loadingPollTimer = window.setTimeout(bootstrapWhenReady, 400);
      return;
    }
    loadingPollTimer = null;
    startObservers();

    if (!isWelcomeSeen()) {
      showWelcomeCard();
    } else {
      var initialView = document.body && document.body.dataset ? document.body.dataset.view : '';
      if (initialView && normalizeViewToPart(initialView) !== 'hub') {
        scheduleViewPart(initialView);
      }
    }
    checkFindConsent();
  }

  function init() {
    if (initialized || isPreviewIframe()) return;
    try { if (navigator.webdriver && !window.__pgTourTest) return; } catch (e) {}   // automated tests: no tour unless asked
    initialized = true;

    function onDomReady() {
      bootTimer = window.setTimeout(bootstrapWhenReady, 1500);
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', onDomReady, { once: true });
    } else {
      onDomReady();
    }
  }

  function here() {
    var part = currentPartName();
    return start(part, { force: true });
  }

  function menuItem() {
    return {
      label: 'Show me around',
      run: function () {
        here();
      }
    };
  }

  init();

  window.PGAppTour = {
    start: start,
    here: here,
    menuItem: menuItem
  };
})();

