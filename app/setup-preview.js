(function () {
  'use strict';

  var STYLE_ID = 'pg-device-css';

  var PHONE_W = 390;
  var PHONE_H = 844;
  var PHONE_BEZEL = 12;
  var PHONE_BODY_W = PHONE_W + PHONE_BEZEL * 2;
  var PHONE_BODY_H = PHONE_H + PHONE_BEZEL * 2;

  var LAPTOP_W = 1440;
  var LAPTOP_H = 900;
  var LAPTOP_BEZEL_X = 18;
  var LAPTOP_BEZEL_TOP = 26;
  var LAPTOP_BEZEL_BOTTOM = 16;
  var LAPTOP_BASE_H = 14;
  var LAPTOP_BODY_W = LAPTOP_W + LAPTOP_BEZEL_X * 2;
  var LAPTOP_BODY_H = LAPTOP_H + LAPTOP_BEZEL_TOP + LAPTOP_BEZEL_BOTTOM + LAPTOP_BASE_H;

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.pgdv-root{display:flex;flex-direction:column;align-items:center;gap:12px;width:100%;max-width:100%;color:#f3f1ec;font-family:inherit;box-sizing:border-box;}',
      '.pgdv-root *,.pgdv-root *::before,.pgdv-root *::after,.pgtr-stage,.pgtr-stage *,.pgtr-stage *::before,.pgtr-stage *::after{box-sizing:border-box;}',
      '.pgdv-toggle{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;}',
      '.pgdv-pill{min-height:44px;padding:0 18px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:#18181c;color:#f3f1ec;font-family:inherit;font-size:14px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;transition:background-color .15s ease,color .15s ease,border-color .15s ease;}',
      '.pgdv-pill.is-active{background:#E9B44C;color:#0f0f12;border-color:#E9B44C;}',
      '.pgdv-pill:focus-visible,.pgtr-btn:focus-visible{outline:2px solid #E9B44C;outline-offset:2px;}',
      '.pgdv-viewport{width:100%;max-width:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative;}',
      '.pgdv-box{position:relative;display:block;flex:0 0 auto;max-width:100%;overflow:hidden;}',
      '.pgdv-scaler{position:absolute;left:0;top:0;transform-origin:top left;}',   /* the scaled device sits in the box's top-left; the box has the scaled size */
      '.pgdv-phone{width:' + PHONE_BODY_W + 'px;height:' + PHONE_BODY_H + 'px;border-radius:54px;background:linear-gradient(145deg,#2a2a30,#141418);border:1px solid rgba(255,255,255,.18);box-shadow:0 24px 60px rgba(0,0,0,.65),inset 0 1px 1px rgba(255,255,255,.18);position:relative;}',
      '.pgdv-phone .pgdv-screen{position:absolute;left:' + PHONE_BEZEL + 'px;top:' + PHONE_BEZEL + 'px;width:' + PHONE_W + 'px;height:' + PHONE_H + 'px;border-radius:42px;overflow:hidden;background:#0f0f12;}',
      '.pgdv-island{position:absolute;top:22px;left:50%;transform:translateX(-50%);width:118px;height:32px;border-radius:999px;background:#09090b;z-index:3;pointer-events:none;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);}',
      '.pgdv-homebar{position:absolute;bottom:18px;left:50%;transform:translateX(-50%);width:134px;height:5px;border-radius:999px;background:rgba(243,241,236,.42);z-index:3;pointer-events:none;}',
      '.pgdv-laptop{width:' + LAPTOP_BODY_W + 'px;height:' + LAPTOP_BODY_H + 'px;display:flex;flex-direction:column;align-items:center;position:relative;}',
      '.pgdv-lid{width:' + LAPTOP_BODY_W + 'px;height:' + (LAPTOP_H + LAPTOP_BEZEL_TOP + LAPTOP_BEZEL_BOTTOM) + 'px;border-radius:24px 24px 12px 12px;background:linear-gradient(145deg,#27272d,#131317);border:1px solid rgba(255,255,255,.16);box-shadow:0 22px 54px rgba(0,0,0,.62),inset 0 1px 1px rgba(255,255,255,.16);position:relative;}',
      '.pgdv-camera{position:absolute;top:' + Math.round(LAPTOP_BEZEL_TOP / 2) + 'px;left:50%;transform:translate(-50%,-50%);width:8px;height:8px;border-radius:50%;background:#2b303a;box-shadow:0 0 0 1px rgba(255,255,255,.12);pointer-events:none;}',
      '.pgdv-laptop .pgdv-screen{position:absolute;left:' + LAPTOP_BEZEL_X + 'px;top:' + LAPTOP_BEZEL_TOP + 'px;width:' + LAPTOP_W + 'px;height:' + LAPTOP_H + 'px;border-radius:6px;overflow:hidden;background:#0f0f12;}',
      '.pgdv-base{width:' + (LAPTOP_BODY_W + 44) + 'px;height:' + LAPTOP_BASE_H + 'px;border-radius:0 0 14px 14px;background:linear-gradient(180deg,#cfd2d8,#8e929b);box-shadow:0 12px 26px rgba(0,0,0,.55);position:relative;display:flex;justify-content:center;}',
      '.pgdv-notch{width:140px;height:6px;border-radius:0 0 8px 8px;background:rgba(15,15,18,.34);}',
      '.pgdv-loading{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#a8a6a0;font-size:15px;letter-spacing:.01em;background:#0f0f12;z-index:1;pointer-events:none;transition:opacity .2s ease;}',
      '.pgdv-loading.is-hidden{opacity:0;}',
      '.pgdv-iframe{position:relative;z-index:2;width:100%;height:100%;border:0;display:block;background:transparent;}',
      '.pgtr-stage{position:absolute;inset:0;z-index:20;pointer-events:none;overflow:hidden;}',
      '.pgtr-hole{position:absolute;border-radius:14px;box-shadow:0 0 0 9999px rgba(0,0,0,.62);pointer-events:none;}',
      '.pgtr-ring{position:absolute;border-radius:14px;border:2px solid #E9B44C;pointer-events:none;}',
      '@media (prefers-reduced-motion:no-preference){@keyframes pgtrPulse{0%{transform:scale(1);opacity:.95;}70%{transform:scale(1.06);opacity:.35;}100%{transform:scale(1.06);opacity:0;}}.pgtr-ring.is-pulse{animation:pgtrPulse 1.6s infinite;}}',
      '.pgtr-bubble{position:absolute;width:260px;max-width:calc(100% - 16px);background:#ffffff;color:#111111;border-radius:14px;padding:14px;box-shadow:0 14px 36px rgba(0,0,0,.45);pointer-events:auto;z-index:22;}',
      '.pgtr-arrow{position:absolute;width:12px;height:12px;background:#ffffff;transform:rotate(45deg);}',
      '.pgtr-title{font-size:15px;font-weight:700;color:#111111;margin:0 0 4px;line-height:1.3;}',
      '.pgtr-text{font-size:13px;color:#2b2b2b;margin:0 0 10px;line-height:1.45;}',
      '.pgtr-meta{font-size:11px;font-weight:600;color:#555555;margin-bottom:10px;}',
      '.pgtr-actions{display:flex;align-items:center;justify-content:space-between;gap:8px;}',
      '.pgtr-btn{min-height:44px;padding:0 14px;border-radius:999px;border:1px solid #d4d4d8;background:#f4f4f5;color:#111111;font-family:inherit;font-size:13px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;}',
      '.pgtr-btn-primary{background:#E9B44C;border-color:#E9B44C;color:#0f0f12;}'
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
    var b = makeEl('button', className, label);
    b.setAttribute('type', 'button');
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }

  function getDeviceDims(device) {
    if (device === 'laptop') {
      return {
        bodyW: LAPTOP_BODY_W,
        bodyH: LAPTOP_BODY_H,
        screenX: LAPTOP_BEZEL_X,
        screenY: LAPTOP_BEZEL_TOP,
        screenW: LAPTOP_W,
        screenH: LAPTOP_H
      };
    }
    return {
      bodyW: PHONE_BODY_W,
      bodyH: PHONE_BODY_H,
      screenX: PHONE_BEZEL,
      screenY: PHONE_BEZEL,
      screenW: PHONE_W,
      screenH: PHONE_H
    };
  }

  function getMaxBoxHeight(device) {
    var vh = window.innerHeight || 800;
    if (device === 'laptop') {
      return Math.min(vh * 0.6, 620);
    }
    return Math.min(vh * 0.7, 760);
  }

  function frame(url, opts) {
    injectStyles();
    var o = opts || {};
    var currentDevice = o.device === 'laptop' ? 'laptop' : 'phone';
    var currentUrl = url || '';
    var currentScale = 1;

    var root = makeEl('div', 'pgdv-root');

    var toggleBar = makeEl('div', 'pgdv-toggle');
    var phoneBtn = makeBtn('Phone', 'pgdv-pill', function () {
      switchDevice('phone');
    });
    var laptopBtn = makeBtn('Laptop', 'pgdv-pill', function () {
      switchDevice('laptop');
    });
    toggleBar.appendChild(phoneBtn);
    toggleBar.appendChild(laptopBtn);

    var viewport = makeEl('div', 'pgdv-viewport');
    var box = makeEl('div', 'pgdv-box');
    var scaler = makeEl('div', 'pgdv-scaler');
    var deviceShell = makeEl('div');
    var screen = makeEl('div', 'pgdv-screen');

    var loadingLabel = makeEl('div', 'pgdv-loading', 'Loading the app…');
    var iframe = document.createElement('iframe');
    iframe.className = 'pgdv-iframe';
    iframe.setAttribute('title', 'Wedding app preview');
    iframe.setAttribute('loading', 'lazy');

    iframe.addEventListener('load', function () {
      loadingLabel.classList.add('is-hidden');
    });

    screen.appendChild(loadingLabel);
    screen.appendChild(iframe);

    scaler.appendChild(deviceShell);
    box.appendChild(scaler);
    viewport.appendChild(box);
    root.appendChild(toggleBar);
    root.appendChild(viewport);

    function syncToggleState() {
      if (currentDevice === 'phone') {
        phoneBtn.classList.add('is-active');
        laptopBtn.classList.remove('is-active');
      } else {
        laptopBtn.classList.add('is-active');
        phoneBtn.classList.remove('is-active');
      }
    }

    function buildShell() {
      deviceShell.textContent = '';
      var dims = getDeviceDims(currentDevice);
      scaler.style.width = dims.bodyW + 'px';
      scaler.style.height = dims.bodyH + 'px';

      if (currentDevice === 'phone') {
        deviceShell.className = 'pgdv-phone';
        deviceShell.appendChild(makeEl('div', 'pgdv-island'));
        deviceShell.appendChild(screen);
        deviceShell.appendChild(makeEl('div', 'pgdv-homebar'));
      } else {
        deviceShell.className = 'pgdv-laptop';
        var lid = makeEl('div', 'pgdv-lid');
        lid.appendChild(makeEl('div', 'pgdv-camera'));
        lid.appendChild(screen);
        var base = makeEl('div', 'pgdv-base');
        base.appendChild(makeEl('div', 'pgdv-notch'));
        deviceShell.appendChild(lid);
        deviceShell.appendChild(base);
      }
    }

    function recalcScale() {
      if (!root.isConnected) return;
      var dims = getDeviceDims(currentDevice);
      var maxH = getMaxBoxHeight(currentDevice);
      viewport.style.maxHeight = maxH + 'px';

      var availW = viewport.clientWidth || root.clientWidth || dims.bodyW;
      var availH = maxH;

      var k = Math.min(availW / dims.bodyW, availH / dims.bodyH, 1);
      if (!isFinite(k) || k <= 0) k = 1;
      currentScale = k;

      var scaledW = Math.round(dims.bodyW * k);
      var scaledH = Math.round(dims.bodyH * k);

      box.style.width = scaledW + 'px';
      box.style.height = scaledH + 'px';
      scaler.style.transform = 'scale(' + k + ')';
    }

    function loadSrc() {
      loadingLabel.classList.remove('is-hidden');
      if (currentUrl) {
        iframe.setAttribute('src', currentUrl);
      } else {
        iframe.removeAttribute('src');
      }
    }

    function switchDevice(nextDevice) {
      if (nextDevice !== 'phone' && nextDevice !== 'laptop') return;
      if (nextDevice === currentDevice) return;
      currentDevice = nextDevice;
      syncToggleState();
      buildShell();
      recalcScale();
      loadSrc();
      if (typeof o.onDeviceChange === 'function') {
        try {
          o.onDeviceChange(currentDevice);
        } catch (e) {}
      }
    }

    syncToggleState();
    buildShell();
    recalcScale();
    loadSrc();

    var observer = null;
    if (typeof ResizeObserver === 'function') {
      var wasConnected = false;
      observer = new ResizeObserver(function () {
        if (!root.isConnected) {
          if (wasConnected) observer.disconnect();   // removed from the page: stop
          return;                                    // not added to the page yet: wait
        }
        wasConnected = true;
        recalcScale();
      });
      observer.observe(viewport);
    }

    // measure as soon as the frame is on the page (it is built before it is added)
    var tries = 0;
    (function firstFit() { if (root.isConnected) { recalcScale(); return; } if (++tries < 120) window.requestAnimationFrame(firstFit); })();

    root.pgIframe = iframe;
    root.pgScale = function () {
      return currentScale;
    };
    root.pgDevice = function () {
      return currentDevice;
    };

    return root;
  }

  function start(deviceEl, steps, opts) {
    injectStyles();
    var stepList = Array.isArray(steps) ? steps : [];
    var o = opts || {};
    var stopped = false;
    var stepIndex = 0;
    var rafId = null;
    var activeTarget = null;
    var activeClickHandler = null;

    var iframe = deviceEl && deviceEl.pgIframe ? deviceEl.pgIframe : null;
    var screenEl = iframe ? iframe.parentNode : null;

    if (!screenEl || !stepList.length) {
      return { stop: function () {} };
    }

    var stage = makeEl('div', 'pgtr-stage');
    var hole = makeEl('div', 'pgtr-hole');
    var ring = makeEl('div', 'pgtr-ring is-pulse');
    var bubble = makeEl('div', 'pgtr-bubble');
    var arrow = makeEl('div', 'pgtr-arrow');
    var titleEl = makeEl('div', 'pgtr-title');
    var textEl = makeEl('p', 'pgtr-text');
    var metaEl = makeEl('div', 'pgtr-meta');
    var actionsEl = makeEl('div', 'pgtr-actions');

    var skipBtn = makeBtn('Skip tour', 'pgtr-btn', function () {
      finish('skip');
    });

    var nextBtn = makeBtn('Next', 'pgtr-btn pgtr-btn-primary', function () {
      advance();
    });

    actionsEl.appendChild(skipBtn);
    actionsEl.appendChild(nextBtn);

    bubble.appendChild(arrow);
    bubble.appendChild(titleEl);
    bubble.appendChild(textEl);
    bubble.appendChild(metaEl);
    bubble.appendChild(actionsEl);

    stage.appendChild(hole);
    stage.appendChild(ring);
    stage.appendChild(bubble);

    var prevPosition = screenEl.style.position;
    if (!prevPosition || prevPosition === 'static') {
      screenEl.style.position = 'relative';
    }
    screenEl.appendChild(stage);

    function detachTargetListener() {
      if (activeTarget && activeClickHandler) {
        try {
          activeTarget.removeEventListener('click', activeClickHandler);
        } catch (e) {}
      }
      activeTarget = null;
      activeClickHandler = null;
    }

    function cleanup() {
      if (stopped) return;
      stopped = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      detachTargetListener();
      window.removeEventListener('resize', schedulePosition);
      document.removeEventListener('keydown', onKeyDown);
      if (iframe && iframe.contentWindow) {
        try {
          iframe.contentWindow.removeEventListener('scroll', schedulePosition, true);
          iframe.contentWindow.removeEventListener('resize', schedulePosition);
        } catch (e) {}
      }
      if (stage.parentNode) {
        stage.parentNode.removeChild(stage);
      }
      if (!prevPosition || prevPosition === 'static') {
        screenEl.style.position = prevPosition;
      }
    }

    function finish(reason) {
      cleanup();
      if (reason === 'done' && typeof o.onDone === 'function') {
        try {
          o.onDone();
        } catch (e) {}
      } else if (reason === 'skip' && typeof o.onSkip === 'function') {
        try {
          o.onSkip();
        } catch (e) {}
      }
    }

    function advance() {
      if (stepIndex < stepList.length - 1) {
        stepIndex++;
        bindCurrentStep();
        positionNow();
      } else {
        finish('done');
      }
    }

    function onKeyDown(e) {
      if (stopped) return;
      if (e.key === 'Escape' || e.keyCode === 27) {
        e.preventDefault();
        finish('skip');
      } else if (e.key === 'Enter' || e.keyCode === 13 || e.key === 'ArrowRight' || e.keyCode === 39) {
        if (document.activeElement === skipBtn) return;
        e.preventDefault();
        advance();
      }
    }

    function findTargetEl(selector) {
      if (!selector || !iframe) return null;
      try {
        var doc = iframe.contentDocument;
        if (!doc) return null;
        return doc.querySelector(selector);
      } catch (e) {
        return null;
      }
    }

    function bindCurrentStep() {
      detachTargetListener();
      var current = stepList[stepIndex] || {};
      titleEl.textContent = current.title || '';
      textEl.textContent = current.text || '';
      metaEl.textContent = (stepIndex + 1) + ' of ' + stepList.length;
      nextBtn.textContent = stepIndex === stepList.length - 1 ? 'Done' : 'Next';

      var el = findTargetEl(current.target);
      if (el) {
        activeTarget = el;
        activeClickHandler = function () {
          if (!stopped) {
            advance();
          }
        };
        el.addEventListener('click', activeClickHandler);
      }

      if (typeof nextBtn.focus === 'function') {
        try {
          nextBtn.focus();
        } catch (e) {}
      }
    }

    function positionNow() {
      rafId = null;
      if (stopped || !stage.isConnected) return;

      // the stage is inside the scaled device: its pixels are the iframe's own pixels (unscaled)
      var screenW = screenEl.clientWidth || (deviceEl.pgDevice && deviceEl.pgDevice() === 'laptop' ? LAPTOP_W : PHONE_W);
      var screenH = screenEl.clientHeight || (deviceEl.pgDevice && deviceEl.pgDevice() === 'laptop' ? LAPTOP_H : PHONE_H);

      var k = (deviceEl && typeof deviceEl.pgScale === 'function') ? deviceEl.pgScale() : 1;
      if (!isFinite(k) || k <= 0) k = 1;
      var inv = 1 / k;   // the bubble is scaled back up so it reads at normal size
      bubble.style.transformOrigin = 'top left';
      bubble.style.transform = 'scale(' + inv + ')';

      var current = stepList[stepIndex] || {};
      var targetEl = findTargetEl(current.target);
      var rect = null;

      if (targetEl && iframe && iframe.contentWindow) {
        try {
          var r = targetEl.getBoundingClientRect();
          if (r && r.width > 0 && r.height > 0) {
            rect = r;
          }
        } catch (e) {
          rect = null;
        }
      }

      if (!rect) {
        hole.style.display = 'none';
        ring.style.display = 'none';
        arrow.style.display = 'none';

        bubble.style.display = 'block';
        bubble.style.width = Math.min(260, (screenW - 16) * k) + 'px';
        var bw = (bubble.offsetWidth || 260) * inv;
        var bh = (bubble.offsetHeight || 150) * inv;
        var cx = Math.max(8, Math.min(screenW - bw - 8, (screenW - bw) / 2));
        var cy = Math.max(8, Math.min(screenH - bh - 8, (screenH - bh) / 2));
        bubble.style.left = cx + 'px';
        bubble.style.top = cy + 'px';
        return;
      }

      var pad = 6;
      var holeLeft = rect.left - pad;
      var holeTop = rect.top - pad;
      var holeW = rect.width + pad * 2;
      var holeH = rect.height + pad * 2;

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

      var cssW = Math.min(260, (screenW - 16) * k);
      bubble.style.width = cssW + 'px';
      var bWidth = cssW * inv;                          // its size on the screen, in iframe pixels
      var bHeight = (bubble.offsetHeight || 150) * inv;

      var belowTop = holeTop + holeH + 10;
      var aboveTop = holeTop - bHeight - 10;
      var placeBelow = (belowTop + bHeight <= screenH - 8) || (aboveTop < 8);
      var bubbleTop = placeBelow
        ? Math.max(8, Math.min(screenH - bHeight - 8, belowTop))
        : Math.max(8, aboveTop);

      var targetCenterX = holeLeft + holeW / 2;
      var bubbleLeft = Math.max(8, Math.min(screenW - bWidth - 8, targetCenterX - bWidth / 2));

      bubble.style.left = bubbleLeft + 'px';
      bubble.style.top = bubbleTop + 'px';

      var arrowX = Math.max(16, Math.min(cssW - 28, (targetCenterX - bubbleLeft) * k - 6));
      arrow.style.left = arrowX + 'px';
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

    function attachIframeListeners() {
      if (!iframe || !iframe.contentWindow) return;
      try {
        iframe.contentWindow.addEventListener('scroll', schedulePosition, true);
        iframe.contentWindow.addEventListener('resize', schedulePosition);
      } catch (e) {}
    }

    window.addEventListener('resize', schedulePosition);
    document.addEventListener('keydown', onKeyDown);

    if (iframe) {
      iframe.addEventListener('load', function () {
        attachIframeListeners();
        bindCurrentStep();
        schedulePosition();
      });
    }

    attachIframeListeners();
    bindCurrentStep();
    schedulePosition();

    return {
      stop: cleanup
    };
  }

  window.PGDevice = {
    frame: frame
  };

  window.PGTour = {
    start: start
  };
})();

