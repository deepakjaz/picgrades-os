// Step 173: the template step of the setup walkthrough as a small studio — list, live phone/laptop frame, Light/Dark + Colour.
// Written by Gemini, checked and fixed by Claude: the frame is built once per layout and only rebuilt when the preview really changes
// (moving an iframe in the page reloads it), and the Look sheet stays open while choosing.
(function () {
  'use strict';

  var STYLE_ID = 'pgts-style';
  var DEBOUNCE_MS = 250;
  var WIDE_BREAKPOINT = 900;
  var HINT = 'Light and Dark: guests switch between them in the app. You can change the template and colour later in the Control Panel.';

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.pgts-root,.pgts-root *,.pgts-root *::before,.pgts-root *::after,.pgts-sheet-backdrop,.pgts-sheet-backdrop *,.pgts-sheet-backdrop *::before,.pgts-sheet-backdrop *::after{box-sizing:border-box;}',
      '.pgts-root{width:100%;max-width:100%;color:#f3f1ec;font-family:inherit;font-size:14px;line-height:1.4;display:flex;flex-direction:column;gap:12px;overflow-x:hidden;}',
      '.pgts-root.is-wide{display:grid;grid-template-columns:240px minmax(0,1fr) 260px;gap:16px;align-items:stretch;min-height:460px;}',

      /* Left column: Templates list (wide) */
      '.pgts-list-panel{background:#18181c;border:1px solid rgba(255,255,255,.09);border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:8px;max-height:640px;}',
      '.pgts-section-label{font-size:13px;font-weight:600;color:#a8a6a0;padding:2px 4px;margin:0;}',
      '.pgts-list{display:flex;flex-direction:column;gap:4px;overflow-y:auto;flex:1 1 auto;padding-right:2px;}',
      '.pgts-tpl-item{width:100%;min-height:44px;padding:8px 12px;border-radius:12px;border:1px solid transparent;background:transparent;color:#f3f1ec;font-family:inherit;font-size:13px;font-weight:500;text-align:left;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px;transition:background-color .15s ease,border-color .15s ease;}',
      '.pgts-tpl-item:hover{background:rgba(255,255,255,.04);}',
      '.pgts-tpl-item.is-selected{background:rgba(233,180,76,.14);border-color:rgba(233,180,76,.55);color:#f3f1ec;font-weight:600;}',
      '.pgts-tpl-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.pgts-inuse-tag{flex-shrink:0;font-size:13px;font-weight:600;color:#E9B44C;}',

      /* Horizontal swipe chips (narrow) */
      '.pgts-chips{display:flex;flex-direction:row;gap:8px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch;padding:2px 0;max-width:100%;scrollbar-width:thin;}',
      '.pgts-chip{flex:0 0 auto;scroll-snap-align:start;min-height:44px;padding:0 14px;border-radius:999px;border:1px solid rgba(255,255,255,.09);background:#18181c;color:#f3f1ec;font-family:inherit;font-size:13px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;}',
      '.pgts-chip.is-selected{background:rgba(233,180,76,.16);border-color:#E9B44C;color:#f3f1ec;font-weight:600;}',
      '.pgts-chip-dot{font-size:13px;color:#E9B44C;font-weight:700;}',

      /* Middle column: Device frame */
      '.pgts-stage{min-width:0;max-width:100%;display:flex;align-items:center;justify-content:center;background:#18181c;border:1px solid rgba(255,255,255,.09);border-radius:16px;padding:12px;overflow:hidden;}',
      '.pgts-root:not(.is-wide) .pgts-stage{flex:1 1 auto;min-height:320px;}',
      '.pgts-stage-empty{font-size:13px;color:#a8a6a0;padding:24px;text-align:center;}',

      /* Right column: Look, Colour, Use (wide) */
      '.pgts-controls-panel{background:#18181c;border:1px solid rgba(255,255,255,.09);border-radius:16px;padding:14px;display:flex;flex-direction:column;justify-content:space-between;gap:18px;}',
      '.pgts-controls-stack{display:flex;flex-direction:column;gap:16px;}',
      '.pgts-group{display:flex;flex-direction:column;gap:8px;}',
      '.pgts-mode-row{display:grid;grid-template-columns:1fr 1fr;gap:8px;}',
      '.pgts-pill{min-height:44px;padding:0 14px;border-radius:999px;border:1px solid rgba(255,255,255,.12);background:#0f0f12;color:#f3f1ec;font-family:inherit;font-size:13px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;transition:background-color .15s ease,color .15s ease,border-color .15s ease;}',
      '.pgts-pill.is-active{background:#E9B44C;color:#0f0f12;border-color:#E9B44C;}',

      /* Swatches */
      '.pgts-swatches{display:flex;flex-wrap:wrap;gap:10px;align-items:center;}',
      '.pgts-swatch{width:44px;height:44px;border-radius:999px;border:2px solid rgba(255,255,255,.18);background:#18181c;padding:0;cursor:pointer;position:relative;display:inline-flex;align-items:center;justify-content:center;transition:transform .12s ease,border-color .12s ease;}',
      '.pgts-swatch.is-original{background:linear-gradient(135deg,#f3f1ec 0%,#f3f1ec 48%,#27272d 52%,#27272d 100%);}',
      '.pgts-swatch.is-selected{border-color:#E9B44C;box-shadow:0 0 0 2px #0f0f12,0 0 0 4px #E9B44C;transform:scale(1.05);}',
      '.pgts-swatch-name{font-size:13px;color:#f3f1ec;font-weight:500;min-height:18px;}',

      /* Primary CTA & footer note */
      '.pgts-cta-wrap{display:flex;flex-direction:column;gap:8px;}',
      '.pgts-use-btn{width:100%;min-height:44px;padding:0 18px;border-radius:999px;border:1px solid #E9B44C;background:#E9B44C;color:#0f0f12;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;transition:opacity .15s ease,background-color .15s ease;}',
      '.pgts-use-btn:disabled{opacity:.65;cursor:not-allowed;}',
      '.pgts-use-btn.is-inuse{background:#18181c;color:#E9B44C;border-color:rgba(233,180,76,.45);opacity:1;}',
      '.pgts-hint{font-size:13px;color:#a8a6a0;margin:0;line-height:1.4;}',
      '.pgts-error{font-size:13px;color:#f3f1ec;background:rgba(233,180,76,.12);border:1px solid rgba(233,180,76,.4);border-radius:12px;padding:8px 12px;margin:0;}',

      /* Bottom bar (narrow) */
      '.pgts-bottom-bar{display:flex;align-items:stretch;gap:10px;width:100%;}',
      '.pgts-bottom-bar .pgts-pill{flex:0 0 auto;min-width:88px;}',
      '.pgts-bottom-bar .pgts-use-btn{flex:1 1 auto;width:auto;}',

      /* Bottom sheet (narrow) */
      '.pgts-sheet-backdrop{position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.65);display:flex;align-items:flex-end;justify-content:center;padding:12px;padding-bottom:calc(12px + env(safe-area-inset-bottom,0px));color:#f3f1ec;font-family:inherit;}',
      '.pgts-sheet{width:100%;max-width:520px;background:#18181c;border:1px solid rgba(255,255,255,.12);border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:16px;max-height:85vh;overflow-y:auto;}',
      '.pgts-sheet-head{display:flex;align-items:center;justify-content:space-between;gap:12px;}',
      '.pgts-sheet-title{font-size:14px;font-weight:700;color:#f3f1ec;margin:0;}',
      '.pgts-sheet-done{min-height:44px;padding:0 16px;border-radius:999px;border:1px solid #E9B44C;background:#E9B44C;color:#0f0f12;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer;}',

      /* Focus rings */
      '.pgts-tpl-item:focus-visible,.pgts-chip:focus-visible,.pgts-pill:focus-visible,.pgts-swatch:focus-visible,.pgts-use-btn:focus-visible,.pgts-sheet-done:focus-visible{outline:2px solid #E9B44C;outline-offset:2px;}'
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
    var btn = el('button', className, label);
    btn.setAttribute('type', 'button');
    if (onClick) btn.addEventListener('click', onClick);
    return btn;
  }

  function mount(container, opts) {
    injectStyles();

    if (!container) {
      return { destroy: function () {} };
    }

    var o = opts || {};
    var templates = Array.isArray(o.templates) ? o.templates.slice() : [];
    var currentOpt = o.current && typeof o.current === 'object' ? o.current : {};

    var initialId = currentOpt.id ? String(currentOpt.id) : (templates[0] ? String(templates[0].id) : '');
    if (initialId && templates.length > 0) {
      var foundInitial = false;
      for (var i = 0; i < templates.length; i++) {
        if (String(templates[i].id) === initialId) {
          foundInitial = true;
          break;
        }
      }
      if (!foundInitial) {
        initialId = String(templates[0].id);
      }
    }

    var state = {
      id: initialId,
      dark: Boolean(currentOpt.dark),
      accent: currentOpt.accent ? String(currentOpt.accent) : ''
    };

    var device = o.device === 'laptop' ? 'laptop' : 'phone';
    var isWide = (container.clientWidth || window.innerWidth || 0) > WIDE_BREAKPOINT;

    var saving = false;
    var errorText = '';
    var sheetOpen = false;
    var destroyed = false;

    var debounceTimer = null;
    var lastFramedKey = null;
    var currentFrameEl = null;

    var root = el('div', 'pgts-root' + (isWide ? ' is-wide' : ''));
    container.textContent = '';
    container.appendChild(root);

    var listPanelEl = null;
    var listEl = null;
    var chipRowEl = null;
    var stageEl = null;
    var controlsPanelEl = null;
    var bottomBarEl = null;
    var sheetBackdropEl = null;
    var sheetBodyEl = null;
    var templateBtnRefs = [];
    var chipBtnRefs = [];

    function getAccents(id, dark) {
      if (typeof o.accents !== 'function') {
        return [{ name: 'Original', value: '' }];
      }
      try {
        var list = o.accents(id, dark);
        if (Array.isArray(list) && list.length > 0) return list;
      } catch (e) {}
      return [{ name: 'Original', value: '' }];
    }

    function sanitizeAccentForState(id, dark, accentVal) {
      if (!accentVal) return '';
      var list = getAccents(id, dark);
      for (var i = 0; i < list.length; i++) {
        if (String(list[i].value || '') === String(accentVal)) {
          return String(list[i].value || '');
        }
      }
      return '';
    }

    function isCurrentStateInUse() {
      if (typeof o.inUse !== 'function') return false;
      try {
        return Boolean(o.inUse({
          id: state.id,
          dark: state.dark,
          accent: state.accent
        }));
      } catch (e) {
        return false;
      }
    }

    function getSelectedAccentName(accentsList) {
      for (var i = 0; i < accentsList.length; i++) {
        if (String(accentsList[i].value || '') === String(state.accent || '')) {
          return accentsList[i].name || 'Original';
        }
      }
      return accentsList[0] && accentsList[0].name ? accentsList[0].name : 'Original';
    }

    function getPreviewUrl() {
      if (typeof o.previewUrl !== 'function') return '';
      try {
        return o.previewUrl({
          id: state.id,
          dark: state.dark,
          accent: state.accent
        }) || '';
      } catch (e) {
        return '';
      }
    }

    function applyDeviceFrameNow() {
      if (destroyed || !stageEl) return;
      var url = getPreviewUrl();
      var activeDevice = (currentFrameEl && typeof currentFrameEl.pgDevice === 'function')
        ? currentFrameEl.pgDevice()
        : device;
      device = activeDevice;

      var frameKey = url + '||' + activeDevice;
      if (currentFrameEl && lastFramedKey === frameKey && currentFrameEl.parentNode === stageEl) {
        return;
      }

      if (currentFrameEl && currentFrameEl.parentNode) {
        currentFrameEl.parentNode.removeChild(currentFrameEl);
      }
      currentFrameEl = null;
      lastFramedKey = frameKey;

      stageEl.textContent = '';

      if (!url || !window.PGDevice || typeof window.PGDevice.frame !== 'function') {
        stageEl.appendChild(el('div', 'pgts-stage-empty', 'Preview is not available.'));
        return;
      }

      var newFrame = window.PGDevice.frame(url, {
        device: activeDevice,
        onDeviceChange: function (nextDev) {
          if (destroyed) return;
          device = nextDev;
          lastFramedKey = getPreviewUrl() + '||' + device;
          if (typeof o.onDeviceChange === 'function') {
            try {
              o.onDeviceChange(nextDev);
            } catch (e) {}
          }
        }
      });

      currentFrameEl = newFrame;
      stageEl.appendChild(newFrame);
    }

    function schedulePreviewUpdate(immediate) {
      if (debounceTimer !== null) {
        window.clearTimeout(debounceTimer);
        debounceTimer = null;
      }
      if (immediate) {
        applyDeviceFrameNow();
        return;
      }
      debounceTimer = window.setTimeout(function () {
        debounceTimer = null;
        applyDeviceFrameNow();
      }, DEBOUNCE_MS);
    }

    function selectTemplateAtIndex(idx, focusItem) {
      if (idx < 0 || idx >= templates.length || saving) return;
      var tpl = templates[idx];
      var nextId = String(tpl.id);
      if (state.id === nextId) {
        if (focusItem) focusTemplateControl(idx);
        return;
      }
      state.id = nextId;
      state.accent = '';
      errorText = '';
      render();
      if (focusItem) focusTemplateControl(idx);
      scrollSelectedChipIntoView();
      schedulePreviewUpdate(false);
    }

    function focusTemplateControl(idx) {
      if (isWide && templateBtnRefs[idx] && typeof templateBtnRefs[idx].focus === 'function') {
        try {
          templateBtnRefs[idx].focus();
        } catch (e) {}
      } else if (!isWide && chipBtnRefs[idx] && typeof chipBtnRefs[idx].focus === 'function') {
        try {
          chipBtnRefs[idx].focus();
        } catch (e) {}
      }
    }

    function scrollSelectedChipIntoView() {
      if (isWide || !chipRowEl) return;
      for (var i = 0; i < templates.length; i++) {
        if (String(templates[i].id) === state.id && chipBtnRefs[i]) {
          var chip = chipBtnRefs[i];
          window.requestAnimationFrame(function () {
            if (!chip || !chip.isConnected) return;
            if (typeof chip.scrollIntoView === 'function') {
              try {
                chip.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
              } catch (e) {
                chipRowEl.scrollLeft = Math.max(0, chip.offsetLeft - chipRowEl.offsetLeft - 8);
              }
            }
          });
          break;
        }
      }
    }

    function setDarkMode(nextDark) {
      if (saving) return;
      var boolDark = Boolean(nextDark);
      if (state.dark === boolDark) return;
      state.dark = boolDark;
      state.accent = sanitizeAccentForState(state.id, state.dark, state.accent);
      errorText = '';
      render();
      schedulePreviewUpdate(false);
    }

    function setAccentValue(val) {
      if (saving) return;
      var nextAccent = val ? String(val) : '';
      if (state.accent === nextAccent) return;
      state.accent = nextAccent;
      errorText = '';
      render();
      schedulePreviewUpdate(false);
    }

    function handleUseTemplate() {
      if (saving || isCurrentStateInUse()) return;
      if (typeof o.onUse !== 'function') return;

      saving = true;
      errorText = '';
      render();

      var payload = {
        id: state.id,
        dark: state.dark,
        accent: state.accent
      };

      var promise;
      try {
        promise = Promise.resolve(o.onUse(payload));
      } catch (err) {
        promise = Promise.reject(err);
      }

      promise.then(function () {
        if (destroyed) return;
        saving = false;
        errorText = '';
        render();
      }).catch(function (err) {
        if (destroyed) return;
        saving = false;
        errorText = (err && err.message) ? String(err.message) : 'Could not save template. Try again.';
        render();
      });
    }

    function buildUseButton() {
      var inUse = isCurrentStateInUse();
      var label = saving ? 'Saving…' : (inUse ? 'In use' : 'Use this template');
      var btn = button(label, 'pgts-use-btn' + (inUse && !saving ? ' is-inuse' : ''), handleUseTemplate);
      btn.disabled = saving || inUse;
      return btn;
    }

    function buildLookAndColourBlock() {
      var wrap = el('div', 'pgts-controls-stack');

      var lookGroup = el('div', 'pgts-group');
      lookGroup.appendChild(el('div', 'pgts-section-label', 'Look'));
      var modeRow = el('div', 'pgts-mode-row');

      var lightBtn = button('Light', 'pgts-pill' + (!state.dark ? ' is-active' : ''), function () {
        setDarkMode(false);
      });
      lightBtn.setAttribute('aria-pressed', !state.dark ? 'true' : 'false');
      lightBtn.disabled = saving;

      var darkBtn = button('Dark', 'pgts-pill' + (state.dark ? ' is-active' : ''), function () {
        setDarkMode(true);
      });
      darkBtn.setAttribute('aria-pressed', state.dark ? 'true' : 'false');
      darkBtn.disabled = saving;

      modeRow.appendChild(lightBtn);
      modeRow.appendChild(darkBtn);
      lookGroup.appendChild(modeRow);
      wrap.appendChild(lookGroup);

      var accentsList = getAccents(state.id, state.dark);
      var colourGroup = el('div', 'pgts-group');
      colourGroup.appendChild(el('div', 'pgts-section-label', 'Colour'));

      var swatchesRow = el('div', 'pgts-swatches');
      for (var i = 0; i < accentsList.length; i++) {
        (function (acc) {
          var accVal = acc && acc.value ? String(acc.value) : '';
          var accName = acc && acc.name ? String(acc.name) : (accVal || 'Original');
          var isOriginal = accVal === '';
          var isSel = String(state.accent || '') === accVal;

          var sw = button('', 'pgts-swatch' + (isOriginal ? ' is-original' : '') + (isSel ? ' is-selected' : ''), function () {
            setAccentValue(accVal);
          });
          sw.setAttribute('aria-label', accName);
          sw.setAttribute('title', accName);
          sw.setAttribute('aria-pressed', isSel ? 'true' : 'false');
          sw.disabled = saving;

          if (!isOriginal && accVal) {
            sw.style.backgroundColor = accVal;
          }

          swatchesRow.appendChild(sw);
        })(accentsList[i]);
      }

      colourGroup.appendChild(swatchesRow);
      colourGroup.appendChild(el('div', 'pgts-swatch-name', getSelectedAccentName(accentsList)));
      wrap.appendChild(colourGroup);

      return wrap;
    }

    function closeBottomSheet() {
      if (!sheetOpen) return;
      sheetOpen = false;
      if (sheetBackdropEl && sheetBackdropEl.parentNode) {
        sheetBackdropEl.parentNode.removeChild(sheetBackdropEl);
      }
      sheetBackdropEl = null;
      sheetBodyEl = null;
    }

    function openBottomSheet() {
      if (sheetOpen || destroyed || saving) return;
      sheetOpen = true;

      var backdrop = el('div', 'pgts-sheet-backdrop');
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');
      backdrop.setAttribute('aria-label', 'Look and Colour');

      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop) {
          closeBottomSheet();
        }
      });

      var sheet = el('div', 'pgts-sheet');
      var head = el('div', 'pgts-sheet-head');
      head.appendChild(el('h3', 'pgts-sheet-title', 'Look & Colour'));

      var doneBtn = button('Done', 'pgts-sheet-done', closeBottomSheet);
      head.appendChild(doneBtn);
      sheet.appendChild(head);

      sheetBodyEl = el('div');
      sheetBodyEl.appendChild(buildLookAndColourBlock());
      sheet.appendChild(sheetBodyEl);
      sheet.appendChild(el('p', 'pgts-hint', HINT));
      backdrop.appendChild(sheet);

      document.body.appendChild(backdrop);
      sheetBackdropEl = backdrop;

      if (typeof doneBtn.focus === 'function') {
        try {
          doneBtn.focus();
        } catch (e) {}
      }
    }

    function handleListKeyDown(e, idx) {
      if (!isWide) return;
      if (e.key === 'ArrowDown' || e.keyCode === 40) {
        e.preventDefault();
        var nextIdx = idx + 1 < templates.length ? idx + 1 : 0;
        selectTemplateAtIndex(nextIdx, true);
      } else if (e.key === 'ArrowUp' || e.keyCode === 38) {
        e.preventDefault();
        var prevIdx = idx - 1 >= 0 ? idx - 1 : templates.length - 1;
        selectTemplateAtIndex(prevIdx, true);
      }
    }

    function isTemplateInUse(tplId) {
      if (typeof o.inUse !== 'function') return false;
      try {
        return Boolean(o.inUse({
          id: String(tplId),
          dark: state.dark,
          accent: state.accent
        }));
      } catch (e) {
        return false;
      }
    }

    var builtWide = null;   // which layout the skeleton was built for (null = not built yet)
    var errHost = null;

    function buildSkeleton() {
      root.className = 'pgts-root' + (isWide ? ' is-wide' : '');
      if (currentFrameEl && currentFrameEl.parentNode) currentFrameEl.parentNode.removeChild(currentFrameEl);
      root.textContent = '';
      stageEl = el('div', 'pgts-stage');
      if (isWide) {
        listPanelEl = el('div', 'pgts-list-panel');
        controlsPanelEl = el('div', 'pgts-controls-panel');
        root.appendChild(listPanelEl); root.appendChild(stageEl); root.appendChild(controlsPanelEl);
        chipRowEl = null; bottomBarEl = null; errHost = null;
      } else {
        chipRowEl = el('div', 'pgts-chips');
        chipRowEl.setAttribute('role', 'tablist');
        chipRowEl.setAttribute('aria-label', 'Templates');
        errHost = el('div');
        bottomBarEl = el('div', 'pgts-bottom-bar');
        root.appendChild(stageEl); root.appendChild(chipRowEl); root.appendChild(errHost); root.appendChild(bottomBarEl);
        listPanelEl = null; controlsPanelEl = null;
      }
      builtWide = isWide;
      lastFramedKey = null;
      applyDeviceFrameNow();   // a new stage: the frame goes in again
    }

    function render() {
      if (destroyed) return;
      if (builtWide !== isWide) buildSkeleton();
      templateBtnRefs = [];
      chipBtnRefs = [];

      if (isWide) {
        listPanelEl.textContent = '';
        listPanelEl.appendChild(el('div', 'pgts-section-label', 'Templates'));
        listEl = el('div', 'pgts-list');
        listEl.setAttribute('role', 'listbox');
        listEl.setAttribute('aria-label', 'Templates');
        for (var i = 0; i < templates.length; i++) {
          (function (tpl, index) {
            var tid = String(tpl.id);
            var isSel = state.id === tid;
            var item = button('', 'pgts-tpl-item' + (isSel ? ' is-selected' : ''), function () {
              selectTemplateAtIndex(index, false);
            });
            item.setAttribute('role', 'option');
            item.setAttribute('aria-selected', isSel ? 'true' : 'false');
            item.disabled = saving;
            item.appendChild(el('span', 'pgts-tpl-name', tpl.name || tid));
            if (isTemplateInUse(tid)) item.appendChild(el('span', 'pgts-inuse-tag', 'In use'));
            item.addEventListener('keydown', function (e) { handleListKeyDown(e, index); });
            templateBtnRefs[index] = item;
            listEl.appendChild(item);
          })(templates[i], i);
        }
        listPanelEl.appendChild(listEl);

        controlsPanelEl.textContent = '';
        controlsPanelEl.appendChild(buildLookAndColourBlock());
        var ctaWrap = el('div', 'pgts-cta-wrap');
        ctaWrap.appendChild(buildUseButton());
        if (errorText) {
          var errWide = el('p', 'pgts-error', errorText);
          errWide.setAttribute('role', 'alert');
          ctaWrap.appendChild(errWide);
        }
        ctaWrap.appendChild(el('p', 'pgts-hint', HINT));
        controlsPanelEl.appendChild(ctaWrap);
      } else {
        var keepScroll = chipRowEl.scrollLeft;
        chipRowEl.textContent = '';
        for (var c = 0; c < templates.length; c++) {
          (function (tpl, index) {
            var tid = String(tpl.id);
            var isSel = state.id === tid;
            var chip = button('', 'pgts-chip' + (isSel ? ' is-selected' : ''), function () {
              selectTemplateAtIndex(index, false);
            });
            chip.setAttribute('role', 'tab');
            chip.setAttribute('aria-selected', isSel ? 'true' : 'false');
            chip.disabled = saving;
            chip.appendChild(el('span', null, tpl.name || tid));
            if (isTemplateInUse(tid)) chip.appendChild(el('span', 'pgts-chip-dot', '· In use'));
            chipBtnRefs[index] = chip;
            chipRowEl.appendChild(chip);
          })(templates[c], c);
        }
        chipRowEl.scrollLeft = keepScroll;

        errHost.textContent = '';
        if (errorText) {
          var errNarrow = el('p', 'pgts-error', errorText);
          errNarrow.setAttribute('role', 'alert');
          errHost.appendChild(errNarrow);
        }

        bottomBarEl.textContent = '';
        var lookBtn = button('Look', 'pgts-pill', openBottomSheet);
        lookBtn.disabled = saving;
        bottomBarEl.appendChild(lookBtn);
        bottomBarEl.appendChild(buildUseButton());
      }

      if (sheetOpen && sheetBodyEl) {   // the Look sheet stays open while choosing: only its contents change
        sheetBodyEl.textContent = '';
        sheetBodyEl.appendChild(buildLookAndColourBlock());
      }
    }

    function onDocKeyDown(e) {
      if (destroyed) return;
      if (sheetOpen && (e.key === 'Escape' || e.keyCode === 27)) {
        e.preventDefault();
        closeBottomSheet();
      }
    }

    document.addEventListener('keydown', onDocKeyDown);

    var observer = null;
    var fallbackResizeHandler = null;

    function checkWidth() {
      if (destroyed) return;
      var w = container.clientWidth || window.innerWidth || 0;
      var nextWide = w > WIDE_BREAKPOINT;
      if (nextWide !== isWide) {
        isWide = nextWide;
        if (isWide) closeBottomSheet();
        render();
      }
    }

    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(function () {
        checkWidth();
      });
      observer.observe(container);
    } else {
      fallbackResizeHandler = function () {
        checkWidth();
      };
      window.addEventListener('resize', fallbackResizeHandler);
    }

    render();

    return {
      destroy: function () {
        if (destroyed) return;
        destroyed = true;

        if (debounceTimer !== null) {
          window.clearTimeout(debounceTimer);
          debounceTimer = null;
        }

        closeBottomSheet();
        document.removeEventListener('keydown', onDocKeyDown);

        if (observer) {
          try {
            observer.disconnect();
          } catch (e) {}
          observer = null;
        }

        if (fallbackResizeHandler) {
          window.removeEventListener('resize', fallbackResizeHandler);
          fallbackResizeHandler = null;
        }

        if (currentFrameEl && currentFrameEl.parentNode) {
          currentFrameEl.parentNode.removeChild(currentFrameEl);
        }
        currentFrameEl = null;

        container.textContent = '';
      }
    };
  }

  window.PGTemplateStudio = {
    mount: mount
  };
})();

