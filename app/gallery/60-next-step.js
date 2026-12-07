(function () {
  'use strict';

  var STYLE_ID = 'pg-nextstep-css';

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.pgns-card{background:var(--bg-box);border:1px solid var(--border-hairline);border-radius:16px;padding:16px;margin:0 0 12px;color:var(--ink);box-sizing:border-box;max-width:100%;}',
      '.pgns-card *,.pgns-card *::before,.pgns-card *::after{box-sizing:border-box;}',
      '.pgns-header{font-size:13px;font-weight:600;color:var(--ink-soft);margin:0 0 8px;line-height:1.4;}',
      '.pgns-track{width:100%;height:6px;background:var(--border-hairline);border-radius:999px;overflow:hidden;margin:0 0 14px;}',
      '.pgns-fill{height:100%;background:var(--cta-peach);border-radius:999px;width:0%;}',
      '@media (prefers-reduced-motion:no-preference){.pgns-fill{transition:width 0.3s ease;}}',
      '.pgns-main{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:0 0 14px;}',
      '.pgns-copy{flex:1 1 200px;min-width:0;}',
      '.pgns-next-title{font-size:15px;font-weight:600;color:var(--ink);margin:0 0 2px;line-height:1.35;}',
      '.pgns-next-desc{font-size:13px;color:var(--ink-soft);margin:0;line-height:1.4;}',
      '.pgns-cta{display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:0 18px;border-radius:999px;border:none;background:var(--cta-peach);color:var(--ink);font:inherit;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap;flex-shrink:0;}',
      '.pgns-cta:focus-visible,.pgns-pill:focus-visible,.pgns-close:focus-visible{outline:2px solid var(--ink);outline-offset:2px;}',
      '.pgns-steps{display:flex;flex-wrap:wrap;gap:6px 12px;padding-top:12px;border-top:1px solid var(--border-hairline);}',
      '.pgns-pill{display:inline-flex;align-items:center;gap:5px;background:none;border:none;padding:4px 2px;margin:0;font:inherit;font-size:12px;color:var(--ink-soft);cursor:pointer;text-align:left;line-height:1.3;}',
      '.pgns-pill.is-done{color:var(--ink);}',
      '.pgns-icon{font-weight:700;color:var(--ink-soft);}',
      '.pgns-pill.is-done .pgns-icon,.pgns-ready-icon{color:var(--accent-terracotta);font-weight:700;}',
      '.pgns-ready{display:flex;align-items:center;justify-content:space-between;gap:12px;}',
      '.pgns-ready-text{display:inline-flex;align-items:center;gap:8px;font-size:14px;font-weight:600;color:var(--ink);line-height:1.4;}',
      '.pgns-close{display:inline-flex;align-items:center;justify-content:center;min-width:32px;min-height:32px;border:none;background:none;color:var(--ink-soft);font:inherit;font-size:18px;line-height:1;cursor:pointer;border-radius:999px;padding:0;flex-shrink:0;}'
    ].join('\\n');
    document.head.appendChild(style);
  }

  function getGalleryId() {
    return typeof GALLERY_ID !== 'undefined' ? String(GALLERY_ID) : '';
  }

  function storageKey() {
    return 'pg_nextstep_hidden_' + getGalleryId();
  }

  function isHidden() {
    try {
      return window.localStorage.getItem(storageKey()) === '1';
    } catch (e) {
      return false;
    }
  }

  function setHidden() {
    try {
      window.localStorage.setItem(storageKey(), '1');
    } catch (e) {}
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function btn(className, text, onClick) {
    var b = el('button', className, text);
    b.type = 'button';
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }

  function evaluateState(hasInvites) {
    var hasPicksApi = !!(window.PGStoryPicks && typeof window.PGStoryPicks.picks === 'function');
    var picks = null;
    if (hasPicksApi) {
      try {
        picks = window.PGStoryPicks.picks();
      } catch (e) {
        picks = null;
      }
    }

    var step1Done = !!(
      picks &&
      typeof picks.bride === 'string' && picks.bride.trim().length > 0 &&
      typeof picks.groom === 'string' && picks.groom.trim().length > 0
    );

    var step2Done = !!(picks && Array.isArray(picks.wh) && picks.wh.length > 0);
    var step3Done = !!(typeof GALLERY !== 'undefined' && GALLERY && GALLERY.status !== 'Draft');
    var step4Done = !!hasInvites;

    return [
      {
        id: 1,
        shortLabel: 'Bride & groom photos',
        nextTitle: 'Bride & groom photos',
        desc: 'Pick one photo of the bride and one of the groom.',
        ctaLabel: 'Choose',
        done: step1Done,
        hideAction: !hasPicksApi
      },
      {
        id: 2,
        shortLabel: 'Highlights',
        nextTitle: 'Choose your Wedding Highlights',
        desc: 'The best photos for the first screen guests see.',
        ctaLabel: 'Choose',
        done: step2Done,
        hideAction: !hasPicksApi
      },
      {
        id: 3,
        shortLabel: 'Publish',
        nextTitle: 'Publish',
        desc: 'Open the app to your guests.',
        ctaLabel: 'Publish',
        done: step3Done,
        hideAction: false
      },
      {
        id: 4,
        shortLabel: 'Invite guests',
        nextTitle: 'Invite guests',
        desc: 'Make a link for family or friends and share it.',
        ctaLabel: 'Invite',
        done: step4Done,
        hideAction: false
      }
    ];
  }

  function openStep(stepId, opts) {
    if (stepId === 1 || stepId === 2) {
      if (opts && typeof opts.goTo === 'function') {
        opts.goTo('story');
      }
    } else if (stepId === 3) {
      var pubStrip = document.querySelector('.pgpub');
      if (pubStrip && typeof pubStrip.scrollIntoView === 'function') {
        pubStrip.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } else if (stepId === 4) {
      if (window.PGAccess && typeof window.PGAccess.open === 'function') {
        window.PGAccess.open();
      }
    }
  }

  function card(opts) {
    injectStyles();
    opts = opts || {};

    var root = el('div');
    var hasInvites = false;
    var alive = true;

    function render() {
      if (!alive) return;
      root.textContent = '';

      var steps = evaluateState(hasInvites);
      var doneCount = 0;
      var nextStep = null;

      for (var i = 0; i < steps.length; i++) {
        if (steps[i].done) {
          doneCount++;
        } else if (!nextStep) {
          nextStep = steps[i];
        }
      }

      if (doneCount === 4) {
        if (isHidden()) {
          root.className = '';
          return;
        }
        root.className = 'pgns-card';

        var readyRow = el('div', 'pgns-ready');
        var readyText = el('div', 'pgns-ready-text');
        readyText.appendChild(el('span', 'pgns-ready-icon', '✓'));
        readyText.appendChild(document.createTextNode('Your wedding app is ready'));

        var closeBtn = btn('pgns-close', '×', function () {
          setHidden();
          alive = false;
          root.textContent = '';
          root.className = '';
        });
        closeBtn.setAttribute('aria-label', 'Hide');

        readyRow.appendChild(readyText);
        readyRow.appendChild(closeBtn);
        root.appendChild(readyRow);
        return;
      }

      root.className = 'pgns-card';

      var header = el('div', 'pgns-header', 'Your wedding app · ' + doneCount + ' of 4 done');
      root.appendChild(header);

      var track = el('div', 'pgns-track');
      var fill = el('div', 'pgns-fill');
      fill.style.width = ((doneCount / 4) * 100) + '%';
      track.appendChild(fill);
      root.appendChild(track);

      if (nextStep) {
        var main = el('div', 'pgns-main');
        var copy = el('div', 'pgns-copy');
        copy.appendChild(el('div', 'pgns-next-title', 'Next: ' + nextStep.nextTitle));
        copy.appendChild(el('div', 'pgns-next-desc', nextStep.desc));
        main.appendChild(copy);

        if (!nextStep.hideAction) {
          var stepIdForCta = nextStep.id;
          var ctaBtn = btn('pgns-cta', nextStep.ctaLabel, function () {
            openStep(stepIdForCta, opts);
          });
          main.appendChild(ctaBtn);
        }

        root.appendChild(main);
      }

      var stepRow = el('div', 'pgns-steps');
      for (var j = 0; j < steps.length; j++) {
        (function (step) {
          var pill = btn('pgns-pill' + (step.done ? ' is-done' : ''), null, function () {
            openStep(step.id, opts);
          });
          pill.appendChild(el('span', 'pgns-icon', step.done ? '✓' : '○'));
          pill.appendChild(document.createTextNode(step.shortLabel));
          stepRow.appendChild(pill);
        })(steps[j]);
      }
      root.appendChild(stepRow);
    }

    render();

    if (typeof window.pgApi === 'function') {
      try {
        var req = window.pgApi('inviteList');
        if (req && typeof req.then === 'function') {
          req.then(function (res) {
            if (!alive || !root.isConnected) return;
            var links = res && (Array.isArray(res.links) ? res.links : (Array.isArray(res) ? res : null));
            if (links && links.length > 0) {
              hasInvites = true;
              render();
            }
          }, function () {});
        }
      } catch (e) {}
    }

    return root;
  }

  window.PGNextStep = {
    card: card
  };
})();

