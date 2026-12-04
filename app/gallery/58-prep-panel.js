(function (global) {
  'use strict';

  var CONCURRENCY = 2;

  function isMobilePhone() {
    var ua = (navigator && navigator.userAgent) || '';
    var smallScreen = typeof window !== 'undefined' && window.innerWidth <= 640;
    return /Android|iPhone|iPod|Mobile/i.test(ua) || smallScreen;
  }

  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var result = String(reader.result || '');
        var commaIdx = result.indexOf(',');
        resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
      };
      reader.onerror = function () {
        reject(new Error('Could not read photo data'));
      };
      reader.readAsDataURL(blob);
    });
  }

  function base64ToBlob(base64, mime) {
    var binary = atob(base64);
    var len = binary.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime || 'image/jpeg' });
  }

  function formatCount(n) {
    var num = Number(n) || 0;
    return num.toLocaleString('en-US');
  }

  function injectStyles() {
    if (document.getElementById('pg-prep-styles')) return;
    var style = document.createElement('style');
    style.id = 'pg-prep-styles';
    style.textContent = [
      '.pg-prep-card{background:var(--bg-box,#fff);border:1px solid var(--border-hairline,#e2e8f0);border-radius:12px;padding:16px;margin:16px 0;font-family:system-ui,-apple-system,sans-serif;color:var(--ink,#0f172a);box-sizing:border-box;}',
      '.pg-prep-card *,.pg-prep-card *::before,.pg-prep-card *::after{box-sizing:border-box;}',
      '.pg-prep-title{margin:0 0 6px;font-size:18px;font-weight:600;}',
      '.pg-prep-status{margin:0 0 12px;font-size:15px;color:var(--ink-soft,#334155);}',
      '.pg-prep-actions{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:12px;}',
      '.pg-prep-btn{min-height:44px;min-width:44px;padding:10px 16px;border-radius:8px;border:1px solid var(--cta-peach,#0f172a);background:var(--cta-peach,#0f172a);color:var(--cta-peach-ink,#fff);font-size:15px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;}',
      '.pg-prep-btn:disabled{opacity:0.5;cursor:not-allowed;}',
      '.pg-prep-btn-secondary{background:var(--bg-box,#fff);color:var(--ink,#0f172a);border-color:var(--border-hairline,#cbd5e1);}',
      '.pg-prep-progress-wrap{width:100%;height:12px;background:var(--border-hairline,#e2e8f0);border-radius:999px;overflow:hidden;margin-bottom:8px;}',
      '.pg-prep-progress-bar{height:100%;width:0%;background:#16a34a;transition:width 0.2s ease;}',
      '.pg-prep-hint{margin:6px 0 0;font-size:13px;color:var(--ink-soft,#475569);}',
      '.pg-prep-msg{margin:8px 0 0;font-size:14px;color:var(--ink,#0f172a);}',
      '.pg-prep-err{margin:8px 0 0;font-size:14px;color:#b91c1c;}',
      '.pg-prep-skipped{margin-top:12px;padding:10px 12px;background:var(--bg-box,#fef2f2);border:1px solid var(--border-hairline,#fecaca);border-radius:8px;font-size:13px;color:var(--ink,#7f1d1d);}',
      '.pg-prep-skipped ul{margin:6px 0 0;padding-left:18px;}',
      '@media (max-width:480px){.pg-prep-actions{flex-direction:column;}.pg-prep-btn{width:100%;}}',
      '.pg-prep-why{margin:4px 0 14px;padding:12px 14px;border-radius:12px;background:color-mix(in srgb,#0f766e 10%,transparent);font-size:13.5px;line-height:1.5;}.pg-prep-why b{display:block;font-size:15px;margin-bottom:4px;}.pg-prep-why p{margin:0 0 6px;}.pg-prep-auto{font-weight:600;}'
    ].join('');
    document.head.appendChild(style);
  }

  function renderCard(container, galleryInfo) {
    injectStyles();

    var state = {
      total: 0,
      done: 0,
      skipped: [],
      skippedCount: 0,
      server: { running: false, startedAt: null },
      runningBrowser: false,
      paused: false,
      stopRequested: false,
      defaultToServer: isMobilePhone()
    };

    var card = document.createElement('section');
    card.className = 'pg-prep-card';
    card.setAttribute('aria-label', 'Prepare photos for the gallery');

    var heading = document.createElement('h2');
    heading.className = 'pg-prep-title';
    heading.textContent = 'Prepare photos for the gallery';

    // step 144: why preparing matters (shown to the couple and the photographer)
    var why = document.createElement('div');
    why.className = 'pg-prep-why';
    var big = (global.GALLERY && global.GALLERY.prep && global.GALLERY.prep.big) || 0;
    why.innerHTML = '<b>Make your gallery fast for every guest</b><p>' + (big ? big + ' of your photos are big (over 2048 px or 2 MB). ' : '') +
      'PicGrades makes a light 2048 px web copy of each photo: guests see your photos instantly on any phone, even when hundreds open the link at once, and their downloads are the web copy. Your originals stay untouched — you can always download Full size.</p>' +
      (big ? '<p class="pg-prep-auto">We started this for you when we read your folder. You can close the app; it keeps going.</p>' : '');
    var statusText = document.createElement('p');
    statusText.className = 'pg-prep-status';
    statusText.textContent = 'Checking photos...';

    var progressWrap = document.createElement('div');
    progressWrap.className = 'pg-prep-progress-wrap';
    var progressBar = document.createElement('div');
    progressBar.className = 'pg-prep-progress-bar';
    progressWrap.appendChild(progressBar);

    var actionsRow = document.createElement('div');
    actionsRow.className = 'pg-prep-actions';

    var btnPrepareHere = document.createElement('button');
    btnPrepareHere.type = 'button';
    btnPrepareHere.className = 'pg-prep-btn';
    btnPrepareHere.textContent = 'Prepare here';

    var btnPauseResume = document.createElement('button');
    btnPauseResume.type = 'button';
    btnPauseResume.className = 'pg-prep-btn pg-prep-btn-secondary';
    btnPauseResume.textContent = 'Pause';
    btnPauseResume.style.display = 'none';

    var btnServer = document.createElement('button');
    btnServer.type = 'button';
    btnServer.className = 'pg-prep-btn pg-prep-btn-secondary';
    btnServer.textContent = 'Do it for me — you can close this page';

    if (state.defaultToServer) {
      btnServer.classList.remove('pg-prep-btn-secondary');
      btnPrepareHere.classList.add('pg-prep-btn-secondary');
    }

    actionsRow.appendChild(btnPrepareHere);
    actionsRow.appendChild(btnPauseResume);
    actionsRow.appendChild(btnServer);

    var hintText = document.createElement('p');
    hintText.className = 'pg-prep-hint';
    hintText.textContent = 'Keep this page open while preparing in this browser.';

    var messageText = document.createElement('p');
    messageText.className = 'pg-prep-msg';
    messageText.style.display = 'none';

    var errorText = document.createElement('p');
    errorText.className = 'pg-prep-err';
    errorText.style.display = 'none';

    var skippedBox = document.createElement('div');
    skippedBox.className = 'pg-prep-skipped';
    skippedBox.style.display = 'none';

    card.appendChild(heading);

    card.appendChild(why);
    card.appendChild(statusText);
    card.appendChild(progressWrap);
    card.appendChild(actionsRow);
    card.appendChild(hintText);
    card.appendChild(messageText);
    card.appendChild(errorText);
    card.appendChild(skippedBox);

    container.innerHTML = '';
    container.appendChild(card);

    function setError(msg) {
      if (!msg) {
        errorText.textContent = '';
        errorText.style.display = 'none';
      } else {
        errorText.textContent = msg;
        errorText.style.display = 'block';
      }
    }

    function setMessage(msg) {
      if (!msg) {
        messageText.textContent = '';
        messageText.style.display = 'none';
      } else {
        messageText.textContent = msg;
        messageText.style.display = 'block';
      }
    }

    function updateSkippedList() {
      if (!state.skipped || state.skipped.length === 0) {
        skippedBox.style.display = 'none';
        skippedBox.innerHTML = '';
        return;
      }
      skippedBox.style.display = 'block';
      var title = document.createElement('strong');
      title.textContent = 'Skipped photos (' + Math.max(state.skippedCount || 0, state.skipped.length) + '):';
      var ul = document.createElement('ul');
      for (var i = 0; i < state.skipped.length; i++) {
        var li = document.createElement('li');
        li.textContent = String(state.skipped[i]);
        ul.appendChild(li);
      }
      skippedBox.innerHTML = '';
      skippedBox.appendChild(title);
      skippedBox.appendChild(ul);
    }

    function updateUi() {
      statusText.textContent =
        formatCount(state.done) + ' of ' + formatCount(state.total) + ' photos ready';

      var pct = state.total > 0 ? Math.min(100, Math.round((state.done / state.total) * 100)) : 0;
      progressBar.style.width = pct + '%';

      if (state.runningBrowser) {
        btnPrepareHere.disabled = true;
        btnServer.disabled = true;
        btnPauseResume.style.display = 'inline-flex';
        btnPauseResume.textContent = state.paused ? 'Resume' : 'Pause';
        hintText.textContent = state.paused
          ? 'Paused. Click Resume to continue.'
          : 'Keep this page open while preparing photos (2 at a time).';
      } else if (state.server && state.server.running) {
        btnPrepareHere.disabled = true;
        btnServer.disabled = true;
        btnPauseResume.style.display = 'none';
        hintText.textContent =
          'Running in the background on the server. You can close this page. We will email the couple when done.';
      } else {
        btnPrepareHere.disabled = false;
        btnServer.disabled = false;
        btnPauseResume.style.display = 'none';
        hintText.textContent = state.defaultToServer
          ? 'On a phone, "Do it for me" runs in the background so you can close this page.'
          : 'Keep this page open while preparing in this browser.';
      }

      updateSkippedList();
    }

    function authParams(extra) {
      var out = Object.assign(
        {
          galleryId: galleryInfo.galleryId
        },
        extra || {}
      );
      if (galleryInfo.coupleKey) {
        out.coupleKey = galleryInfo.coupleKey;
      }
      return out;
    }

    async function refreshStatus() {
      var res = await global.pgApi('prepStatus', authParams());
      if (!res || res.ok === false) {
        throw new Error((res && res.error) || 'Could not check photo status');
      }
      state.total = Number(res.total) || 0;
      state.done = Number(res.done) || 0;
      state.skipped = Array.isArray(res.skipped) ? res.skipped.slice(0, 20) : [];
      state.skippedCount = Number(res.skippedCount || state.skipped.length) || 0;
      state.server = res.server || { running: false, startedAt: null };
      updateUi();
      return res;
    }

    async function waitIfPaused() {
      while (state.paused && !state.stopRequested) {
        await new Promise(function (r) {
          setTimeout(r, 200);
        });
      }
    }

    async function processOnePhoto(photo) {
      var attempts = 0;
      var lastErr = null;
      while (attempts < 2) {
        attempts++;
        try {
          var got = await global.pgApi('prepGet', authParams({ photoId: photo.id }));
          if (!got || got.ok === false || !got.data) {
            throw new Error((got && got.error) || 'Failed to get original photo');
          }
          var origBlob = base64ToBlob(got.data, got.mime || 'image/jpeg');
          var webBlob = await global.PGPrep.makeWebCopy(origBlob);
          var webBase64 = await blobToBase64(webBlob);
          var putRes = await global.pgApi(
            'prepPut',
            authParams({
              photoId: photo.id,
              fileName: got.name || photo.name || (photo.id + '.jpg'),
              data: webBase64
            })
          );
          if (!putRes || putRes.ok === false) {
            throw new Error((putRes && putRes.error) || 'Failed to save web copy');
          }
          if (typeof GALLERY !== 'undefined' && GALLERY) {
            GALLERY.webMap = GALLERY.webMap || {};
            GALLERY.webMap[photo.id] = putRes.webId;
          }
          state.done += 1;
          updateUi();
          return;
        } catch (err) {
          lastErr = err;
        }
      }
      var label = photo.name || photo.id;
      if (state.skipped.indexOf(label) === -1) {
        state.skipped.push(label);
      }
      updateSkippedList();
      if (lastErr) {
        setMessage('Some photos could not be prepared and were skipped.');
      }
    }

    async function runBrowserMode() {
      if (state.runningBrowser) return;
      setError('');
      setMessage('');
      state.runningBrowser = true;
      state.paused = false;
      state.stopRequested = false;
      updateUi();

      try {
        var statusRes = await refreshStatus();
        var pending = Array.isArray(statusRes.pending) ? statusRes.pending.slice() : [];

        if (pending.length === 0) {
          setMessage(state.skippedCount > 0 ? 'No more photos are queued. Some photos were skipped; see the list below.' : 'All photos are already prepared.');
          return;
        }

        var cursor = 0;

        async function worker() {
          while (!state.stopRequested) {
            await waitIfPaused();
            if (state.stopRequested) break;
            var idx = cursor++;
            if (idx >= pending.length) break;
            await processOnePhoto(pending[idx]);
          }
        }

        var workers = [];
        for (var w = 0; w < CONCURRENCY; w++) {
          workers.push(worker());
        }
        await Promise.all(workers);

        await refreshStatus();
        if (!state.stopRequested) {
          setMessage('Finished preparing photos in this browser.');
        }
      } catch (err) {
        setError(err && err.message ? err.message : 'Something went wrong while preparing photos.');
      } finally {
        state.runningBrowser = false;
        state.paused = false;
        updateUi();
      }
    }

    async function runServerMode() {
      setError('');
      setMessage('');
      btnServer.disabled = true;
      btnPrepareHere.disabled = true;
      try {
        var res = await global.pgApi('prepServerStart', authParams());
        if (!res || res.ok === false) {
          throw new Error((res && res.error) || 'Could not start background job');
        }
        state.server = res.server || { running: true, startedAt: new Date().toISOString() };
        if (state.server.running) {
          setMessage('Background job started. You can close this page now.');
        } else {
          await refreshStatus();
          setMessage('All photos are already prepared.');
        }
        updateUi();
      } catch (err) {
        setError(err && err.message ? err.message : 'Could not start background job.');
        btnServer.disabled = false;
        btnPrepareHere.disabled = false;
      }
    }

    btnPrepareHere.addEventListener('click', runBrowserMode);
    btnPauseResume.addEventListener('click', function () {
      state.paused = !state.paused;
      updateUi();
    });
    btnServer.addEventListener('click', runServerMode);

    refreshStatus().catch(function (err) {
      setError(err && err.message ? err.message : 'Could not load photo preparation status.');
      statusText.textContent = 'Status unavailable';
    });
  }

  function initPrepPanel(targetSelectorOrEl) {
    var g = typeof GALLERY !== 'undefined' && GALLERY ? GALLERY : (global.GALLERY || {});
    var role = global.PGControl && typeof global.PGControl.role === 'function' ? global.PGControl.role() : (g.role || g.userRole || '');
    // Never show to guests; only couple or staff
    if (['couple', 'photographer', 'picgrades'].indexOf(role) === -1) return null;
    if (!g.galleryId) {
      return null;
    }

    var el =
      typeof targetSelectorOrEl === 'string'
        ? document.querySelector(targetSelectorOrEl)
        : targetSelectorOrEl;
    if (!el) return null;

    renderCard(el, {
      galleryId: g.galleryId,
      coupleKey: g.coupleKey || ''
    });
    return el;
  }

  global.PGPrepPanel = {
    init: initPrepPanel,
    render: renderCard
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', function () {
      var autoMount = document.getElementById('pg-prep-panel');
      if (autoMount) {
        initPrepPanel(autoMount);
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
