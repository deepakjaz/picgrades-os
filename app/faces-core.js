/* PicGrades face reading core — shared by the face-reading page (faces.html) and the gallery (Find me).
   Uses face-api (MIT, /app/vendor/face-api.js) with models in /app/models. Faces are read in the browser:
   photos and selfies are never uploaded. For Find me only the selfie's face code (128 numbers) is sent, and the
   PicGrades server matches it, so nobody can download the face codes of everyone in a wedding. */
(function () {
  'use strict';
  var MODEL_URL = '/app/models';
  var SCALE = 250;               // descriptor value × 250 → int8
  var SURE = 0.5, MAYBE = 0.58;  // face distance limits for "Your photos" / "Maybe you"

  // Tuning settings (adjust after real wedding tests)
  var WEAK_Q = 35;               // quality score (0..100) below this counts as a weak face
  var SHARP_DIV = 350;           // Laplacian variance divisor for 1.0 sharpness score

  var ready = null;

  function loadScript(src) {
    return new Promise(function (res, rej) {
      if (window.faceapi) return res();
      var s = document.createElement('script'); s.src = src; s.onload = res;
      s.onerror = function () { rej(new Error('Could not load face search. Check the internet and try again.')); };
      document.head.appendChild(s);
    });
  }

  /** Load the library + the three models once. Resolves with the backend name (webgl is fast, cpu is slow). */
  function load() {
    if (!ready) {
      ready = loadScript('/app/vendor/face-api.js').then(function () {
        var tf = faceapi.tf;
        return tf.setBackend('webgl').catch(function () { return false; }).then(function (ok) {
          if (!ok || tf.getBackend() !== 'webgl') return tf.setBackend('cpu');
        }).then(function () { return tf.ready(); });
      }).then(function () {
        return Promise.all([
          faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
        ]);
      }).then(function () { return faceapi.tf.getBackend(); });
      ready.catch(function () { ready = null; });
    }
    return ready;
  }

  function yawFromLandmarks(L) {
    if (!L) return 0;
    var c = function (pts) {
      var x = 0, y = 0;
      pts.forEach(function (q) { x += q.x; y += q.y; });
      return { x: x / pts.length, y: y / pts.length };
    };
    var le = c(L.getLeftEye()), re = c(L.getRightEye()), tip = L.getNose()[3];
    var span = Math.abs(re.x - le.x) || 1;
    return (tip.x - (le.x + re.x) / 2) / span;
  }

  /** Sharpness via Laplacian variance on a 48x48 grayscale crop of the face. */
  var sharpCanvas = null, sharpCtx = null;
  function sharpnessScore(input, box) {
    try {
      if (!sharpCanvas) {
        sharpCanvas = document.createElement('canvas');
        sharpCanvas.width = sharpCanvas.height = 48;
        sharpCtx = sharpCanvas.getContext('2d', { willReadFrequently: true });
      }
      var S = 48;
      sharpCtx.clearRect(0, 0, S, S);
      sharpCtx.drawImage(input, box.x, box.y, box.width, box.height, 0, 0, S, S);
      var data = sharpCtx.getImageData(0, 0, S, S).data;
      var gray = new Float32Array(S * S);
      for (var i = 0, p = 0; i < gray.length; i++, p += 4) {
        gray[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
      }
      var sum = 0, sumSq = 0, cnt = 0;
      for (var y = 1; y < S - 1; y++) {
        for (var x = 1; x < S - 1; x++) {
          var idx = y * S + x;
          var lap = 4 * gray[idx] - gray[idx - 1] - gray[idx + 1] - gray[idx - S] - gray[idx + S];
          sum += lap;
          sumSq += lap * lap;
          cnt++;
        }
      }
      var mean = sum / cnt;
      var variance = (sumSq / cnt) - mean * mean;
      return Math.max(0, Math.min(1, variance / SHARP_DIV));
    } catch (e) {
      return 0.6;
    }
  }

  /** Compute 0..100 quality score from detection confidence, pixel size, front-facing yaw, sharpness, and edge margin. */
  function scoreFace(input, r, imgW, imgH) {
    var box = r.detection.box;
    var det = r.detection.score;

    var sDet = Math.max(0, Math.min(1, (det - 0.35) / 0.6));
    var minDim = Math.min(box.width, box.height);
    var sSize = Math.max(0, Math.min(1, (minDim - 20) / 90));
    var absYaw = Math.abs(yawFromLandmarks(r.landmarks));
    var sPose = Math.max(0, Math.min(1, 1 - (absYaw / 0.42)));
    var sSharp = sharpnessScore(input, box);

    var padX = box.width * 0.08, padY = box.height * 0.08;
    var leftOk = Math.min(1, Math.max(0, box.x / (padX || 1)));
    var topOk = Math.min(1, Math.max(0, box.y / (padY || 1)));
    var rightOk = Math.min(1, Math.max(0, (imgW - (box.x + box.width)) / (padX || 1)));
    var botOk = Math.min(1, Math.max(0, (imgH - (box.y + box.height)) / (padY || 1)));
    var sEdge = Math.min(leftOk, topOk, rightOk, botOk);

    var raw = 100 * (0.28 * sDet + 0.24 * sSize + 0.22 * sPose + 0.16 * sSharp + 0.10 * sEdge);
    if (absYaw > 0.35) raw *= 0.65;
    if (sEdge < 0.25) raw *= 0.75;
    if (sSharp < 0.15) raw *= 0.70;

    return Math.max(1, Math.min(100, Math.round(raw)));
  }

  /** All faces in an image/canvas/video: [{box:{x,y,width,height}, score, quality, descriptor}] */
  function detect(input, minConfidence) {
    var w = input.naturalWidth || input.videoWidth || input.width || 1;
    var h = input.naturalHeight || input.videoHeight || input.height || 1;
    return faceapi.detectAllFaces(input, new faceapi.SsdMobilenetv1Options({ minConfidence: minConfidence || 0.5, maxResults: 80 }))
      .withFaceLandmarks().withFaceDescriptors()
      .then(function (list) {
        return list.map(function (r) {
          return {
            box: r.detection.box,
            score: r.detection.score,
            quality: scoreFace(input, r, w, h),
            yaw: yawFromLandmarks(r.landmarks),   // step 182: Find me checks "looking straight" without a second face reading
            descriptor: r.descriptor
          };
        });
      });
  }

  /** Only find faces (no descriptor) — fast, used for the live camera box. */
  function locate(input, minConfidence) {
    return faceapi.detectAllFaces(input, new faceapi.SsdMobilenetv1Options({ minConfidence: minConfidence || 0.5, maxResults: 5 }));
  }

  /** Step 60 live check: the biggest face and which way it is turned. */
  function pose(input, minConfidence) {
    return faceapi.detectSingleFace(input, new faceapi.SsdMobilenetv1Options({ minConfidence: minConfidence || 0.5 })).withFaceLandmarks().then(function (r) {
      if (!r) return null;
      return { box: r.detection.box, score: r.detection.score, yaw: yawFromLandmarks(r.landmarks) };
    });
  }

  function pack(desc) {
    var b = new Int8Array(128);
    for (var i = 0; i < 128; i++) b[i] = Math.max(-127, Math.min(127, Math.round(desc[i] * SCALE)));
    var u = new Uint8Array(b.buffer), s = '';
    for (var j = 0; j < u.length; j++) s += String.fromCharCode(u[j]);
    return btoa(s);
  }
  function unpack(str, scale) {
    var bin = atob(str), out = new Float32Array(128), sc = scale || SCALE;
    for (var i = 0; i < 128; i++) { var v = bin.charCodeAt(i); out[i] = (v > 127 ? v - 256 : v) / sc; }
    return out;
  }
  function dist(a, b) { var t = 0; for (var i = 0; i < 128; i++) { var d = a[i] - b[i]; t += d * d; } return Math.sqrt(t); }

  /** Faces of one photo → stored entry {w,h,f:[[x,y,w,h (0..1000)], packed, quality]} (tiny faces skipped). */
  function toEntry(faces, w, h, minPx) {
    return {
      w: w, h: h,
      f: faces.filter(function (fc) { return fc.box.width >= (minPx || 24); }).map(function (fc) {
        var b = fc.box;
        var q = typeof fc.quality === 'number' ? fc.quality : 50;
        return [
          [Math.round(b.x / w * 1000), Math.round(b.y / h * 1000), Math.round(b.width / w * 1000), Math.round(b.height / h * 1000)],
          pack(fc.descriptor),
          q
        ];
      })
    };
  }

  function iou(a, b) {
    var x1 = Math.max(a[0], b[0]), y1 = Math.max(a[1], b[1]), x2 = Math.min(a[0] + a[2], b[0] + b[2]), y2 = Math.min(a[1] + a[3], b[1] + b[3]);
    var inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
    return inter / (a[2] * a[3] + b[2] * b[3] - inter || 1);
  }

  /** Pass 2: if same face found again (IoU > 0.3), keep the higher-quality one; new faces kept only if not weak (q >= WEAK_Q). */
  function mergeEntry(oldE, newE) {
    if (!oldE) {
      return {
        w: newE.w, h: newE.h,
        f: (newE.f || []).filter(function (n) { return (typeof n[2] === 'number' ? n[2] : 50) >= WEAK_Q; })
      };
    }
    var f = (oldE.f || []).slice();
    (newE.f || []).forEach(function (n) {
      var nq = typeof n[2] === 'number' ? n[2] : 50;
      var bestIdx = -1, bestIou = 0.3;
      for (var i = 0; i < f.length; i++) {
        var ov = iou(f[i][0], n[0]);
        if (ov > bestIou) { bestIou = ov; bestIdx = i; }
      }
      if (bestIdx >= 0) {
        var oq = typeof f[bestIdx][2] === 'number' ? f[bestIdx][2] : 50;
        if (nq > oq) f[bestIdx] = n;
      } else if (nq >= WEAK_Q) {
        f.push(n);
      }
    });
    return { w: oldE.w || newE.w, h: oldE.h || newE.h, f: f };
  }

  /** Remap saved people keys (faces and out, manual and auto) after a Read again by best box IoU >= 0.5 in the same photo. */
  function remapPeople(savedList, oldPhotos, newPhotos) {
    savedList = savedList || [];
    oldPhotos = oldPhotos || {};
    newPhotos = newPhotos || {};

    var remapKey = function (k) {
      var idx = k.lastIndexOf(':');
      if (idx < 0) return null;
      var pid = k.slice(0, idx);
      var oldIdx = Number(k.slice(idx + 1));
      var oldEntry = oldPhotos[pid];
      var newEntry = newPhotos[pid];
      if (!oldEntry || !oldEntry.f || !oldEntry.f[oldIdx] || !newEntry || !newEntry.f || !newEntry.f.length) return null;
      var oldBox = oldEntry.f[oldIdx][0];
      var bestNew = -1, bestOv = 0.5 - 1e-9;
      for (var i = 0; i < newEntry.f.length; i++) {
        var ov = iou(oldBox, newEntry.f[i][0]);
        if (ov >= bestOv) { bestOv = ov; bestNew = i; }
      }
      return bestNew >= 0 ? pid + ':' + bestNew : null;
    };

    var remapArr = function (arr) {
      var out = [], seen = {};
      (arr || []).forEach(function (k) {
        var nk = remapKey(k);
        if (nk && !seen[nk]) { seen[nk] = 1; out.push(nk); }
      });
      return out;
    };

    return savedList.map(function (p) {
      var rec = Object.assign({}, p);
      rec.faces = remapArr(p.faces);
      rec.out = remapArr(p.out);
      return rec;
    }).filter(function (p) { return p.faces.length || p.out.length; });
  }

  /** Unpack a faces file into a flat list [{pid, k, key, box, d, q, w, h}] */
  function flatten(faces) {
    var out = [];
    Object.keys(faces.photos || {}).forEach(function (pid) {
      var e = faces.photos[pid];
      (e.f || []).forEach(function (fc, k) {
        var q = typeof fc[2] === 'number' ? fc[2] : 50;
        out.push({ pid: pid, k: k, key: pid + ':' + k, box: fc[0], d: unpack(fc[1], faces.scale), q: q, w: e.w, h: e.h });
      });
    });
    return out;
  }

  /** Photos of the person in `desc`: { sure:[pid…], maybe:[pid…] } sorted by closeness. */
  function match(desc, flat) {
    var best = {};
    flat.forEach(function (x) { var d = dist(desc, x.d); if (best[x.pid] === undefined || d < best[x.pid]) best[x.pid] = d; });
    var ids = Object.keys(best).sort(function (a, b) { return best[a] - best[b]; });
    return {
      sure: ids.filter(function (id) { return best[id] <= SURE; }),
      maybe: ids.filter(function (id) { return best[id] > SURE && best[id] <= MAYBE; }),
      best: best
    };
  }

  // Fast, order-independent clustering (target < 5s for 6,000 faces):
  // 1. Only good faces (q >= WEAK_Q) form initial groups.
  // 2. Link two good faces only if dist <= 0.45, different photos, AND >= 2 mutual neighbors <= 0.45.
  // 3. Connected components form initial clusters (respecting no-two-faces-from-same-photo) with running mean vector.
  // 4. Find candidate cluster pairs once with centroid (mean) dist <= 0.52 (the step 73 rule), sort by centroid dist, and check once in order:
  //    merge only if the average face distance is also <= 0.55 (with early exit) and no shared photo.
  // 5. Attach weak faces (q < WEAK_Q) to clusters with centroid <= 0.50 and avg good-face dist <= 0.42 (early exit);
  //    unattached weak faces go into `unclear`.
  var LINK_D = 0.45, MEAN_CAND = 0.52, MERGE_AVG = 0.55, WEAK_ATTACH = 0.42;   // step 73 rule kept: group centres <= 0.52 join (side poses); average face distance <= 0.55 is a safety net

  function distUpTo(a, b, lim) {
    var t = 0, l2 = lim * lim;
    for (var i = 0; i < 128; i++) { var d = a[i] - b[i]; t += d * d; if (t > l2) return 1e9; }
    return Math.sqrt(t);
  }

  function avgClusterDistUpTo(facesA, facesB, limit) {
    var cnt = facesA.length * facesB.length;
    if (!cnt) return 1e9;
    var maxSum = limit * cnt;
    var sum = 0;
    for (var i = 0; i < facesA.length; i++) {
      var da = facesA[i].d;
      for (var j = 0; j < facesB.length; j++) {
        sum += dist(da, facesB[j].d);
        if (sum > maxSum) return 1e9; // early exit
      }
    }
    return sum / cnt;
  }

  function makeGroupsWithUnclear(flat) {
    var good = [], weak = [];
    flat.forEach(function (x) {
      if ((typeof x.q === 'number' ? x.q : 50) >= WEAK_Q) good.push(x);
      else weak.push(x);
    });

    // Canonical sort by key makes the entire pipeline 100% independent of photo order
    good.sort(function (a, b) { return a.key < b.key ? -1 : a.key > b.key ? 1 : 0; });
    weak.sort(function (a, b) { return a.key < b.key ? -1 : a.key > b.key ? 1 : 0; });

    var n = good.length;
    var adj = new Array(n);
    var adjSet = new Array(n);
    for (var i = 0; i < n; i++) { adj[i] = []; adjSet[i] = {}; }

    // 1. Close-neighbor graph (<= 0.45, different photos)
    for (var i = 0; i < n; i++) {
      var di = good[i].d, pidi = good[i].pid;
      for (var j = i + 1; j < n; j++) {
        if (pidi === good[j].pid) continue;
        if (distUpTo(di, good[j].d, LINK_D) <= LINK_D) {
          adj[i].push(j); adj[j].push(i);
          adjSet[i][j] = 1; adjSet[j][i] = 1;
        }
      }
    }

    // 2. Mutual-neighbor edges (>= 2 shared close neighbors)
    var mutualEdges = [];
    for (var i = 0; i < n; i++) {
      var ai = adj[i];
      for (var idx = 0; idx < ai.length; idx++) {
        var j = ai[idx];
        if (j <= i) continue;
        var aj = adj[j];
        var shared = 0;
        var shorter = ai.length < aj.length ? ai : aj;
        var otherSet = ai.length < aj.length ? adjSet[j] : adjSet[i];
        for (var k = 0; k < shorter.length; k++) {
          if (otherSet[shorter[k]]) {
            shared++;
            if (shared >= 2) break;
          }
        }
        if (shared >= 2) {
          mutualEdges.push([dist(good[i].d, good[j].d), i, j]);
        }
      }
    }
    mutualEdges.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1] || a[2] - b[2]; });

    // 3. Initial components with running mean vector
    var clusters = good.map(function (x, idx) {
      var pids = {}; pids[x.pid] = 1;
      return { id: idx, faces: [x], goodFaces: [x], mean: Float32Array.from(x.d), pids: pids, into: undefined };
    });
    var compOf = new Array(n);
    for (var i = 0; i < n; i++) compOf[i] = i;

    mutualEdges.forEach(function (e) {
      var ca = compOf[e[1]], cb = compOf[e[2]];
      if (ca === cb) return;
      var A = clusters[ca], B = clusters[cb];
      for (var pid in B.pids) if (A.pids[pid]) return; // two faces in the same photo are two different people
      var na = A.faces.length, nb = B.faces.length, tot = na + nb;
      for (var k = 0; k < 128; k++) A.mean[k] = (A.mean[k] * na + B.mean[k] * nb) / tot;
      A.faces = A.faces.concat(B.faces);
      A.goodFaces = A.goodFaces.concat(B.goodFaces);
      for (var pid in B.pids) A.pids[pid] = 1;
      B.into = ca;
      for (var m = 0; m < n; m++) if (compOf[m] === cb) compOf[m] = ca;
    });

    var active = clusters.filter(function (c) { return c.into === undefined; });
    for (var i = 0; i < active.length; i++) active[i].into = undefined;

    // 4. Candidate pairs by centroid (mean) distance <= 0.52, sorted once, verified by average face distance <= 0.55
    var pairs = [];
    for (var i = 0; i < active.length; i++) {
      var mi = active[i].mean;
      for (var j = i + 1; j < active.length; j++) {
        var md = distUpTo(mi, active[j].mean, MEAN_CAND);
        if (md <= MEAN_CAND) pairs.push([md, i, j]);
      }
    }
    pairs.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1] || a[2] - b[2]; });

    var root = function (idx) {
      while (active[idx].into !== undefined) idx = active[idx].into;
      return idx;
    };

    for (var p = 0; p < pairs.length; p++) {
      var a = root(pairs[p][1]), b = root(pairs[p][2]);
      if (a === b) continue;
      var A = active[a], B = active[b];
      if (distUpTo(A.mean, B.mean, MEAN_CAND) > MEAN_CAND) continue;
      var conflict = false;
      for (var pid in B.pids) {
        if (A.pids[pid]) { conflict = true; break; }
      }
      if (conflict) continue;
      if (avgClusterDistUpTo(A.goodFaces, B.goodFaces, MERGE_AVG) > MERGE_AVG) continue;

      var na = A.goodFaces.length, nb = B.goodFaces.length, tot = na + nb;
      for (var k = 0; k < 128; k++) A.mean[k] = (A.mean[k] * na + B.mean[k] * nb) / tot;
      A.faces = A.faces.concat(B.faces);
      A.goodFaces = A.goodFaces.concat(B.goodFaces);
      for (var pid in B.pids) A.pids[pid] = 1;
      B.into = a;
    }

    var finalGroups = active.filter(function (c) { return c.into === undefined; });

    // 5. Attach weak faces only if very close (avg dist <= 0.42) to a good cluster; never start or join groups
    var unclear = [];
    for (var wi = 0; wi < weak.length; wi++) {
      var w = weak[wi];
      var bestCluster = null, bestD = WEAK_ATTACH;
      for (var i = 0; i < finalGroups.length; i++) {
        var c = finalGroups[i];
        if (c.pids[w.pid]) continue;
        // Fast centroid pre-filter before exact average distance
        if (distUpTo(w.d, c.mean, WEAK_ATTACH + 0.12) > WEAK_ATTACH + 0.12) continue;
        var gList = c.goodFaces;
        var maxSum = bestD * gList.length;
        var sum = 0, ok = true;
        for (var k = 0; k < gList.length; k++) {
          sum += dist(w.d, gList[k].d);
          if (sum > maxSum) { ok = false; break; }
        }
        if (ok && gList.length) {
          var avg = sum / gList.length;
          if (avg <= bestD) { bestD = avg; bestCluster = c; }
        }
      }
      if (bestCluster) {
        bestCluster.faces.push(w);
        bestCluster.pids[w.pid] = 1;
      } else {
        unclear.push(w);
      }
    }

    return { groups: finalGroups, unclear: unclear };
  }

  function makeGroups(flat) {
    return makeGroupsWithUnclear(flat).groups;
  }

  /** Best-quality face that does not overlap any other face in the same photo. */
  function pickCover(faces, allByPid) {
    var nonOverlapping = faces.filter(function (fc) {
      var others = (allByPid && allByPid[fc.pid]) || [];
      return !others.some(function (o) { return o.key !== fc.key && iou(o.box, fc.box) > 0.02; });
    });
    var pool = nonOverlapping.length ? nonOverlapping : faces;
    return pool.slice().sort(function (a, b) {
      var qa = typeof a.q === 'number' ? a.q : 50;
      var qb = typeof b.q === 'number' ? b.q : 50;
      if (qb !== qa) return qb - qa;
      return (b.box[2] * b.w) - (a.box[2] * a.w);
    })[0];
  }

  function describe(faces, allByPid) {
    var seen = {}, photos = [];
    faces.forEach(function (x) { if (!seen[x.pid]) { seen[x.pid] = 1; photos.push(x.pid); } });
    return { faces: faces, photos: photos, cover: pickCover(faces, allByPid) };
  }

  /** Group faces into people. Returns [{faces:[…], photos:[pid…], cover:face}] biggest first. */
  function cluster(flat, minPhotos) {
    var allByPid = {};
    flat.forEach(function (x) { (allByPid[x.pid] = allByPid[x.pid] || []).push(x); });
    return makeGroups(flat).map(function (c) { return describe(c.faces, allByPid); })
      .filter(function (c) { return c.photos.length >= (minPhotos || 2); })
      .sort(function (a, b) { return b.photos.length - a.photos.length; });
  }

  /** Apply saved manual & auto records onto pre-computed (or freshly computed) base groups.
   *  Passing `cachedBase` (from `makeGroupsWithUnclear(flat)`) skips re-clustering on UI edits. */
  function peopleWithUnclear(flat, saved, minPhotos, cachedBase) {
    saved = saved || [];
    var byKey = {}, allByPid = {}, manualOwner = {}, outOf = {};
    flat.forEach(function (x) {
      byKey[x.key] = x;
      (allByPid[x.pid] = allByPid[x.pid] || []).push(x);
    });

    var manual = saved.filter(function (p) { return !p.auto; });
    var autoSaved = saved.filter(function (p) { return !!p.auto; });

    manual.forEach(function (p, i) {
      (p.faces || []).forEach(function (k) { manualOwner[k] = i; });
      (p.out || []).forEach(function (k) { outOf[i + '|' + k] = 1; });
    });

    var autoOut = {};
    autoSaved.forEach(function (p) {
      (p.out || []).forEach(function (k) { autoOut[p.id + '|' + k] = 1; });
    });

    var res = cachedBase || makeGroupsWithUnclear(flat);
    var extra = manual.map(function () { return []; }), auto = [];

    res.groups.forEach(function (c) {
      var votes = {}, best = -1, bv = 0;
      c.faces.forEach(function (x) {
        var o = manualOwner[x.key];
        if (o !== undefined) votes[o] = (votes[o] || 0) + 1;
      });
      Object.keys(votes).forEach(function (o) {
        if (votes[o] > bv) { bv = votes[o]; best = +o; }
      });
      if (best >= 0) {
        c.faces.forEach(function (x) {
          if (manualOwner[x.key] === undefined) extra[best].push(x);
        });
      } else {
        auto.push(c.faces);
      }
    });

    var out = [];
    manual.forEach(function (p, i) {
      var faces = [], seen = {};
      (p.faces || []).concat(extra[i].map(function (x) { return x.key; })).forEach(function (k) {
        if (seen[k] || outOf[i + '|' + k] || !byKey[k]) return;
        seen[k] = 1;
        faces.push(byKey[k]);
      });
      if (!faces.length) return;
      var d = describe(faces, allByPid);
      d.id = p.id; d.name = p.name || ''; d.role = p.role || ''; d.hide = !!p.hide; d.auto = false; d.out = (p.out || []).slice();
      out.push(d);
    });

    auto.forEach(function (faces) {
      var fSet = {};
      faces.forEach(function (x) { fSet[x.key] = 1; });
      var matchedAuto = null, bestOverlap = 0;
      autoSaved.forEach(function (ap) {
        var ov = 0;
        (ap.faces || []).forEach(function (k) { if (fSet[k]) ov++; });
        if (ov > bestOverlap) { bestOverlap = ov; matchedAuto = ap; }
      });
      var cleanFaces = matchedAuto
        ? faces.filter(function (x) { return !autoOut[matchedAuto.id + '|' + x.key]; })
        : faces;
      if (!cleanFaces.length) return;
      var d = describe(cleanFaces, allByPid);
      if (d.photos.length < (minPhotos || 1)) return;
      d.id = matchedAuto ? matchedAuto.id : null;
      d.name = '';
      d.role = '';
      d.hide = matchedAuto ? !!matchedAuto.hide : false;
      d.auto = true;
      d.out = matchedAuto ? (matchedAuto.out || []).slice() : [];
      out.push(d);
    });

    var unclear = res.unclear.filter(function (x) { return manualOwner[x.key] === undefined; });

    out.sort(function (a, b) {
      return (b.name ? 1 : 0) - (a.name ? 1 : 0) || b.photos.length - a.photos.length;
    });
    return { people: out, unclear: unclear, base: res };
  }

  function people(flat, saved, minPhotos, cachedBase) {
    return peopleWithUnclear(flat, saved, minPhotos, cachedBase).people;
  }

  /** Step 73: what a GUEST gets from Find me. */
  var G_LIM = 0.42, G_MIN = 3, G_TIGHT = 0.08, G_BAND = 0.12, G_OTHER = 0.55;
  function guestMatch(desc, flat, saved) {
    var near = [];
    flat.forEach(function (x) { var d = distUpTo(desc, x.d, G_LIM + G_BAND); if (d <= G_LIM + G_BAND) near.push({ x: x, d: d }); });
    near.sort(function (a, b) { return a.d - b.d; });
    if (!near.length || near[0].d > G_LIM) return { status: 'none', ids: [] };
    var d1 = near[0].d, band = near.filter(function (n) { return n.d <= d1 + G_BAND; }).slice(0, 16);
    for (var i = 0; i < band.length; i++) for (var j = i + 1; j < band.length; j++) {
      if (band[i].x.pid === band[j].x.pid || (band[i].x.pid !== band[j].x.pid && dist(band[i].x.d, band[j].x.d) > G_OTHER)) return { status: 'unclear', ids: [] };
    }
    var keep = Math.min(G_LIM, d1 + G_TIGHT), ids = [];
    near.forEach(function (n) { if (n.d <= keep && ids.indexOf(n.x.pid) < 0) ids.push(n.x.pid); });
    var plain = ids.length;
    personPhotos(saved, near[0].x.key).forEach(function (pid) { if (ids.indexOf(pid) < 0) ids.push(pid); });
    return { status: ids.length >= G_MIN ? 'ok' : 'close', ids: ids, plain: plain };
  }

  /** Photos of the person (manual or auto-saved) a face belongs to (not hidden ones). */
  function personPhotos(saved, key) {
    var p = (saved || []).filter(function (p) { return !p.hide && (p.faces || []).indexOf(key) >= 0 && (p.out || []).indexOf(key) < 0; })[0];
    if (!p) return [];
    var seen = {}, out = [];
    p.faces.forEach(function (k) { if ((p.out || []).indexOf(k) >= 0) return; var pid = k.slice(0, k.lastIndexOf(':')); if (!seen[pid]) { seen[pid] = 1; out.push(pid); } });
    return out;
  }

  /** CSS for a round face crop from a Drive image (looser pad=1.8 for covers). */
  function cropStyle(x, size, imgUrl, padOverride) {
    var bw = x.box[2] / 1000, bh = x.box[3] / 1000, bx = x.box[0] / 1000, by = x.box[1] / 1000;
    var pad = padOverride || 1.8, Wi = size / (bw * pad), Hi = Wi * (x.h / x.w);
    var cx = (bx + bw / 2) * Wi, cy = (by + bh / 2) * Hi;
    return 'background-image:url("' + imgUrl + '");background-size:' + Wi.toFixed(1) + 'px ' + Hi.toFixed(1) + 'px;background-position:' +
      (size / 2 - cx).toFixed(1) + 'px ' + (size / 2 - cy).toFixed(1) + 'px;background-repeat:no-repeat';
  }

  window.PGFaces = {
    load: load, detect: detect, locate: locate, pose: pose, pack: pack, unpack: unpack, dist: dist,
    toEntry: toEntry, mergeEntry: mergeEntry, remapPeople: remapPeople, flatten: flatten, match: match,
    cluster: cluster, makeGroupsWithUnclear: makeGroupsWithUnclear, people: people, peopleWithUnclear: peopleWithUnclear,
    guestMatch: guestMatch, personPhotos: personPhotos, cropStyle: cropStyle,
    SURE: SURE, MAYBE: MAYBE, WEAK_Q: WEAK_Q, SHARP_DIV: SHARP_DIV
  };
})();

