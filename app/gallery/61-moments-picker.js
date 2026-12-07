(function () {
  'use strict';

  var STYLE_ID = 'pg-moments-picker-css';

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.pgmp-sheet{position:fixed;inset:0;z-index:2147483000;background:var(--bg-cream,#ffffff);color:var(--ink,#111111);display:flex;flex-direction:column;font-family:inherit;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);overflow:hidden;}',
      '.pgmp-sheet *,.pgmp-sheet *::before,.pgmp-sheet *::after{box-sizing:border-box;}',
      '.pgmp-topbar{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border-bottom:1px solid var(--border-hairline,rgba(17,17,17,.12));background:var(--bg-cream,#ffffff);flex-shrink:0;}',
      '.pgmp-top-center{display:flex;flex-direction:column;align-items:center;text-align:center;min-width:0;flex:1 1 auto;}',
      '.pgmp-title{font-size:16px;font-weight:700;color:var(--ink,#111111);line-height:1.25;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;}',
      '.pgmp-sub{font-size:12px;color:var(--ink-soft,#555555);line-height:1.3;margin:2px 0 0;}',
      '.pgmp-icon-btn{min-width:44px;min-height:44px;padding:0 12px;border-radius:999px;border:1px solid var(--border-hairline,rgba(17,17,17,.14));background:transparent;color:var(--ink,#111111);font-family:inherit;font-size:20px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}',
      '.pgmp-save-btn{min-height:44px;padding:0 20px;border-radius:999px;border:none;background:var(--cta-peach,#E9B44C);color:var(--ink,#111111);font-family:inherit;font-size:14px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;white-space:nowrap;}',
      '.pgmp-back-btn{min-height:44px;padding:0 14px;border-radius:999px;border:1px solid var(--border-hairline,rgba(17,17,17,.14));background:transparent;color:var(--ink,#111111);font-family:inherit;font-size:14px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;}',
      '.pgmp-icon-btn:focus-visible,.pgmp-save-btn:focus-visible,.pgmp-back-btn:focus-visible,.pgmp-tile-main:focus-visible,.pgmp-remove-btn:focus-visible,.pgmp-add-tile:focus-visible,.pgmp-acc-head:focus-visible,.pgmp-pick-cell:focus-visible{outline:2px solid var(--ink,#111111);outline-offset:2px;}',
      '.pgmp-body{flex:1 1 auto;overflow-y:auto;padding:16px;-webkit-overflow-scrolling:touch;}',
      '.pgmp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;max-width:1120px;margin:0 auto;}',
      '@media (min-width:840px){.pgmp-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;}}',
      '.pgmp-tile{position:relative;border-radius:14px;overflow:hidden;border:1px solid var(--border-hairline,rgba(17,17,17,.12));background:rgba(17,17,17,.04);aspect-ratio:4/5;}',
      '.pgmp-tile-main{position:absolute;inset:0;width:100%;height:100%;padding:0;border:0;background:none;cursor:pointer;display:block;text-align:left;}',
      '.pgmp-tile-img{width:100%;height:100%;object-fit:cover;display:block;}',
      '.pgmp-num-badge{position:absolute;top:8px;left:8px;min-width:26px;height:26px;padding:0 7px;border-radius:999px;background:rgba(17,17,17,.82);color:#ffffff;font-size:12px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;pointer-events:none;}',
      '.pgmp-change-tag{position:absolute;left:8px;right:8px;bottom:8px;padding:6px 10px;border-radius:999px;background:rgba(255,255,255,.92);color:#111111;font-size:12px;font-weight:600;text-align:center;pointer-events:none;box-shadow:0 2px 8px rgba(0,0,0,.14);}',
      '.pgmp-remove-btn{position:absolute;top:4px;right:4px;width:44px;height:44px;border:0;background:transparent;padding:0;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;z-index:2;}',
      '.pgmp-remove-circle{width:28px;height:28px;border-radius:999px;background:rgba(17,17,17,.82);color:#ffffff;font-size:16px;line-height:1;display:inline-flex;align-items:center;justify-content:center;}',
      '.pgmp-add-tile{aspect-ratio:4/5;border-radius:14px;border:2px dashed var(--border-hairline,rgba(17,17,17,.25));background:transparent;color:var(--ink,#111111);font-family:inherit;font-size:14px;font-weight:600;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:12px;text-align:center;}',
      '.pgmp-add-plus{font-size:24px;line-height:1;}',
      '.pgmp-picker-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 16px;border-bottom:1px solid var(--border-hairline,rgba(17,17,17,.12));background:var(--bg-cream,#ffffff);flex-shrink:0;flex-wrap:wrap;}',
      '.pgmp-note{font-size:12px;color:var(--ink-soft,#555555);margin:0;min-height:18px;}',
      '.pgmp-acc-list{max-width:1120px;margin:0 auto;display:flex;flex-direction:column;gap:10px;}',
      '.pgmp-acc{border:1px solid var(--border-hairline,rgba(17,17,17,.12));border-radius:14px;overflow:hidden;background:rgba(255,255,255,.45);}',
      '.pgmp-acc-head{width:100%;min-height:48px;padding:10px 14px;border:0;background:transparent;color:var(--ink,#111111);font-family:inherit;font-size:15px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;}',
      '.pgmp-acc-left{display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 auto;}',
      '.pgmp-acc-arrow{font-size:13px;flex-shrink:0;width:16px;text-align:center;}',
      '.pgmp-acc-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.pgmp-acc-count{font-size:13px;font-weight:500;color:var(--ink-soft,#555555);flex-shrink:0;}',
      '.pgmp-acc-panel{padding:4px 12px 12px;}',
      '.pgmp-pick-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;}',
      '@media (min-width:840px){.pgmp-pick-grid{grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;}}',
      '.pgmp-pick-cell{position:relative;aspect-ratio:1/1;padding:0;border:2px solid transparent;border-radius:10px;overflow:hidden;background:rgba(17,17,17,.06);cursor:pointer;display:block;width:100%;}',
      '.pgmp-pick-cell.is-now{border-color:#E9B44C;box-shadow:0 0 0 2px #E9B44C;}',
      '.pgmp-pick-cell.is-chosen{opacity:.78;}',
      '.pgmp-pick-img{width:100%;height:100%;object-fit:cover;display:block;}',
      '.pgmp-now-pill{position:absolute;left:6px;bottom:6px;padding:2px 8px;border-radius:999px;background:#E9B44C;color:#111111;font-size:11px;font-weight:700;pointer-events:none;}',
      '.pgmp-chosen-pill{position:absolute;top:6px;left:6px;min-width:22px;height:22px;padding:0 6px;border-radius:999px;background:rgba(17,17,17,.84);color:#ffffff;font-size:11px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;pointer-events:none;}',
      '.pgmp-empty{text-align:center;color:var(--ink-soft,#555555);font-size:14px;padding:24px 12px;margin:0;}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function makeEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function makeBtn(className, text, onClick) {
    var btn = makeEl('button', className, text);
    btn.setAttribute('type', 'button');
    if (onClick) btn.addEventListener('click', onClick);
    return btn;
  }

  function open(opts) {
    injectStyles();
    var o = opts || {};
    var maxCount = typeof o.max === 'number' && o.max > 0 ? Math.floor(o.max) : 10;
    var events = Array.isArray(o.events) ? o.events : [];
    var getImgUrl = typeof o.img === 'function' ? o.img : function (id) { return String(id || ''); };
    var onSave = typeof o.onSave === 'function' ? o.onSave : function () {};

    var rawCurrent = Array.isArray(o.current) ? o.current : [];
    var selectedIds = [];
    for (var i = 0; i < rawCurrent.length && selectedIds.length < maxCount; i++) {
      var cid = String(rawCurrent[i]);
      if (cid && selectedIds.indexOf(cid) === -1) {
        selectedIds.push(cid);
      }
    }

    // View mode: 'list' or 'picker'
    var mode = 'list';
    var replaceIndex = -1; // >= 0 when replacing slot, -1 when adding at end
    var replacingPhotoId = '';
    var openEventMap = {};
    var statusNote = '';
    var closed = false;
    var previousFocus = document.activeElement;

    var sheet = makeEl('div', 'pgmp-sheet');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-label', 'Your moments');

    var topbar = makeEl('div', 'pgmp-topbar');
    var pickerBar = makeEl('div', 'pgmp-picker-bar');
    var body = makeEl('div', 'pgmp-body');

    sheet.appendChild(topbar);
    sheet.appendChild(pickerBar);
    sheet.appendChild(body);

    function closeSheet() {
      if (closed) return;
      closed = true;
      document.removeEventListener('keydown', onKeyDown);
      if (sheet.parentNode) {
        sheet.parentNode.removeChild(sheet);
      }
      if (previousFocus && typeof previousFocus.focus === 'function') {
        try {
          previousFocus.focus();
        } catch (e) {}
      }
    }

    function onKeyDown(e) {
      if (e.key === 'Escape' || e.keyCode === 27) {
        e.preventDefault();
        if (mode === 'picker') {
          mode = 'list';
          statusNote = '';
          render();
        } else {
          closeSheet();
        }
      }
    }

    function findEventIndexForPhoto(photoId) {
      if (!events.length) return -1;
      if (!photoId) return 0;
      for (var eIdx = 0; eIdx < events.length; eIdx++) {
        var list = events[eIdx] && Array.isArray(events[eIdx].photos) ? events[eIdx].photos : [];
        for (var pIdx = 0; pIdx < list.length; pIdx++) {
          if (String(list[pIdx]) === photoId) {
            return eIdx;
          }
        }
      }
      return 0;
    }

    function openPickerForSlot(slotIdx) {
      replaceIndex = slotIdx;
      replacingPhotoId = (slotIdx >= 0 && slotIdx < selectedIds.length) ? selectedIds[slotIdx] : '';
      statusNote = '';
      openEventMap = {};

      var targetEventIdx = findEventIndexForPhoto(replacingPhotoId);
      if (targetEventIdx >= 0) {
        openEventMap[targetEventIdx] = true;
      }

      mode = 'picker';
      render(replacingPhotoId);
    }

    function renderTopbar() {
      topbar.textContent = '';

      var closeBtn = makeBtn('pgmp-icon-btn', '×', closeSheet);
      closeBtn.setAttribute('aria-label', 'Close');

      var center = makeEl('div', 'pgmp-top-center');
      center.appendChild(makeEl('h2', 'pgmp-title', 'Your moments'));
      center.appendChild(makeEl('div', 'pgmp-sub', selectedIds.length + ' of ' + maxCount + ' chosen'));

      var saveBtn = makeBtn('pgmp-save-btn', 'Save', function () {
        var result = selectedIds.slice();
        closeSheet();
        onSave(result);
      });

      topbar.appendChild(closeBtn);
      topbar.appendChild(center);
      topbar.appendChild(saveBtn);
    }

    function renderPickerBar() {
      pickerBar.textContent = '';
      if (mode !== 'picker') {
        pickerBar.style.display = 'none';
        return;
      }
      pickerBar.style.display = 'flex';

      var backBtn = makeBtn('pgmp-back-btn', '← Back to your moments', function () {
        mode = 'list';
        statusNote = '';
        render();
      });

      var noteEl = makeEl('p', 'pgmp-note', statusNote);
      noteEl.setAttribute('aria-live', 'polite');

      pickerBar.appendChild(backBtn);
      pickerBar.appendChild(noteEl);
    }

    function renderListView() {
      body.textContent = '';
      body.scrollTop = 0;

      var grid = makeEl('div', 'pgmp-grid');

      for (var i = 0; i < selectedIds.length; i++) {
        (function (slotIdx, pid) {
          var tile = makeEl('div', 'pgmp-tile');

          var mainBtn = makeBtn('pgmp-tile-main', null, function () {
            openPickerForSlot(slotIdx);
          });
          mainBtn.setAttribute('aria-label', 'Change moment ' + (slotIdx + 1));

          var img = document.createElement('img');
          img.className = 'pgmp-tile-img';
          img.setAttribute('src', getImgUrl(pid, 600));
          img.setAttribute('alt', '');
          img.setAttribute('loading', 'lazy');
          mainBtn.appendChild(img);

          mainBtn.appendChild(makeEl('span', 'pgmp-num-badge', String(slotIdx + 1)));
          mainBtn.appendChild(makeEl('span', 'pgmp-change-tag', 'Change'));

          var removeBtn = makeBtn('pgmp-remove-btn', null, function (ev) {
            ev.stopPropagation();
            selectedIds.splice(slotIdx, 1);
            render();
          });
          removeBtn.setAttribute('aria-label', 'Remove moment ' + (slotIdx + 1));
          removeBtn.appendChild(makeEl('span', 'pgmp-remove-circle', '×'));

          tile.appendChild(mainBtn);
          tile.appendChild(removeBtn);
          grid.appendChild(tile);
        })(i, selectedIds[i]);
      }

      if (selectedIds.length < maxCount) {
        var addTile = makeBtn('pgmp-add-tile', null, function () {
          openPickerForSlot(-1);
        });
        addTile.appendChild(makeEl('span', 'pgmp-add-plus', '+'));
        addTile.appendChild(makeEl('span', null, 'Add a moment'));
        grid.appendChild(addTile);
      }

      body.appendChild(grid);
    }

    function buildEventGrid(photos, scrollTargetId) {
      var wrap = makeEl('div', 'pgmp-acc-panel');
      var grid = makeEl('div', 'pgmp-pick-grid');
      var targetCell = null;

      for (var p = 0; p < photos.length; p++) {
        (function (rawId) {
          var pid = String(rawId);
          var chosenIdx = selectedIds.indexOf(pid);
          var isNow = Boolean(replacingPhotoId && pid === replacingPhotoId);
          var isAlreadyChosen = chosenIdx !== -1 && !isNow;

          var cellClass = 'pgmp-pick-cell';
          if (isNow) cellClass += ' is-now';
          if (isAlreadyChosen) cellClass += ' is-chosen';

          var cell = makeBtn(cellClass, null, function () {
            if (isNow) {
              mode = 'list';
              statusNote = '';
              render();
              return;
            }
            if (isAlreadyChosen) {
              statusNote = 'Already in your moments';
              var noteNode = pickerBar.querySelector('.pgmp-note');
              if (noteNode) noteNode.textContent = statusNote;
              return;
            }

            if (replaceIndex >= 0 && replaceIndex < selectedIds.length) {
              selectedIds[replaceIndex] = pid;
            } else if (selectedIds.length < maxCount) {
              selectedIds.push(pid);
            }

            mode = 'list';
            statusNote = '';
            render();
          });

          if (isNow) {
            cell.setAttribute('aria-label', 'Current photo');
          } else if (isAlreadyChosen) {
            cell.setAttribute('aria-label', 'Already in your moments, number ' + (chosenIdx + 1));
          } else {
            cell.setAttribute('aria-label', 'Choose photo');
          }

          var img = document.createElement('img');
          img.className = 'pgmp-pick-img';
          img.setAttribute('src', getImgUrl(pid, 300));
          img.setAttribute('alt', '');
          img.setAttribute('loading', 'lazy');
          cell.appendChild(img);

          if (isNow) {
            cell.appendChild(makeEl('span', 'pgmp-now-pill', 'Now'));
          } else if (isAlreadyChosen) {
            cell.appendChild(makeEl('span', 'pgmp-chosen-pill', String(chosenIdx + 1)));
          }

          if (scrollTargetId && pid === scrollTargetId) {
            targetCell = cell;
          }

          grid.appendChild(cell);
        })(photos[p]);
      }

      wrap.appendChild(grid);
      return { node: wrap, targetCell: targetCell };
    }

    function renderPickerView(scrollTargetId) {
      body.textContent = '';

      if (!events.length) {
        body.appendChild(makeEl('p', 'pgmp-empty', 'No photos available yet.'));
        return;
      }

      var accList = makeEl('div', 'pgmp-acc-list');
      var cellToScroll = null;

      for (var eIdx = 0; eIdx < events.length; eIdx++) {
        (function (idx, evObj) {
          var name = (evObj && evObj.name) ? String(evObj.name) : ('Collection ' + (idx + 1));
          var photos = (evObj && Array.isArray(evObj.photos)) ? evObj.photos : [];
          var isOpen = Boolean(openEventMap[idx]);

          var accItem = makeEl('div', 'pgmp-acc');
          var headBtn = makeBtn('pgmp-acc-head', null, function () {
            openEventMap[idx] = !openEventMap[idx];
            render();
          });
          headBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');

          var left = makeEl('span', 'pgmp-acc-left');
          left.appendChild(makeEl('span', 'pgmp-acc-arrow', isOpen ? '▾' : '▸'));
          left.appendChild(makeEl('span', 'pgmp-acc-name', name));

          var countText = photos.length + (photos.length === 1 ? ' photo' : ' photos');
          var countSpan = makeEl('span', 'pgmp-acc-count', countText);

          headBtn.appendChild(left);
          headBtn.appendChild(countSpan);
          accItem.appendChild(headBtn);

          if (isOpen) {
            var built = buildEventGrid(photos, scrollTargetId);
            accItem.appendChild(built.node);
            if (built.targetCell) {
              cellToScroll = built.targetCell;
            }
          }

          accList.appendChild(accItem);
        })(eIdx, events[eIdx]);
      }

      body.appendChild(accList);

      if (cellToScroll && typeof cellToScroll.scrollIntoView === 'function') {
        window.requestAnimationFrame(function () {
          if (!closed && cellToScroll.isConnected) {
            try {
              cellToScroll.scrollIntoView({ block: 'center', behavior: 'auto' });
            } catch (e) {}
          }
        });
      }
    }

    function render(scrollTargetId) {
      if (closed) return;
      renderTopbar();
      renderPickerBar();
      if (mode === 'picker') {
        renderPickerView(scrollTargetId);
      } else {
        renderListView();
      }
    }

    document.body.appendChild(sheet);
    document.addEventListener('keydown', onKeyDown);
    render();

    var firstFocus = topbar.querySelector('.pgmp-icon-btn');
    if (firstFocus && typeof firstFocus.focus === 'function') {
      try {
        firstFocus.focus();
      } catch (e) {}
    }
  }

  window.PGMomentsPicker = {
    open: open
  };
})();

