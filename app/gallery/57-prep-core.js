(function (global) {
  'use strict';

  var MAX_LONG_EDGE = 2048;
  var JPEG_QUALITY = 0.80;
  var DPI = 300;
  var MAX_CANVAS_PIXELS = 16000000; // 16 MP (iPhone Safari limit)

  /**
   * Computes target dimensions without upscaling.
   */
  function targetDimensions(srcW, srcH, maxEdge) {
    var limit = typeof maxEdge === 'number' && maxEdge > 0 ? maxEdge : MAX_LONG_EDGE;
    var w = Math.max(1, Math.round(srcW));
    var h = Math.max(1, Math.round(srcH));
    var longest = Math.max(w, h);
    if (longest <= limit) {
      return { width: w, height: h, scaled: false };
    }
    var scale = limit / longest;
    return {
      width: Math.max(1, Math.round(w * scale)),
      height: Math.max(1, Math.round(h * scale)),
      scaled: true
    };
  }

  /**
   * Computes step-down dimensions: halve until width and height are strictly
   * less than 2x the target dimensions, followed by one final draw at target.
   */
  function computeResizeSteps(srcW, srcH, targetW, targetH) {
    var steps = [];
    var curW = Math.max(1, Math.round(srcW));
    var curH = Math.max(1, Math.round(srcH));
    var endW = Math.max(1, Math.round(targetW));
    var endH = Math.max(1, Math.round(targetH));

    if (curW === endW && curH === endH) {
      return [{ width: endW, height: endH, isFinal: true }];
    }

    while (curW >= endW * 2 || curH >= endH * 2) {
      var nextW = curW >= endW * 2 ? Math.max(endW, Math.floor(curW / 2)) : curW;
      var nextH = curH >= endH * 2 ? Math.max(endH, Math.floor(curH / 2)) : curH;
      if (nextW === curW && nextH === curH) break;
      steps.push({ width: nextW, height: nextH, isFinal: false });
      curW = nextW;
      curH = nextH;
    }

    var last = steps.length > 0 ? steps[steps.length - 1] : null;
    if (!last || last.width !== endW || last.height !== endH) {
      steps.push({ width: endW, height: endH, isFinal: true });
    } else {
      last.isFinal = true;
    }
    return steps;
  }

  function buildJfifApp0Segment(dpi) {
    var d = dpi || DPI;
    var hi = (d >> 8) & 0xff;
    var lo = d & 0xff;
    // Marker FFE0, length 16 (0x0010), identifier "JFIF\0", version 1.01,
    // density units = 1 (pixels per inch), Xdensity = 300, Ydensity = 300, Xthumb = 0, Ythumb = 0.
    return new Uint8Array([
      0xff, 0xe0,
      0x00, 0x10,
      0x4a, 0x46, 0x49, 0x46, 0x00,
      0x01, 0x01,
      0x01,
      hi, lo,
      hi, lo,
      0x00, 0x00
    ]);
  }

  function isJfifApp0At(bytes, pos) {
    if (pos + 18 > bytes.length) return false;
    return (
      bytes[pos] === 0xff &&
      bytes[pos + 1] === 0xe0 &&
      bytes[pos + 4] === 0x4a && // 'J'
      bytes[pos + 5] === 0x46 && // 'F'
      bytes[pos + 6] === 0x49 && // 'I'
      bytes[pos + 7] === 0x46 && // 'F'
      bytes[pos + 8] === 0x00
    );
  }

  /**
   * Patches or inserts a JFIF APP0 segment with units=1 and 300x300 DPI.
   */
  function patchDpi(inputBytes) {
    if (!(inputBytes instanceof Uint8Array)) {
      throw new TypeError('patchDpi expects a Uint8Array');
    }
    if (inputBytes.length < 2 || inputBytes[0] !== 0xff || inputBytes[1] !== 0xd8) {
      return new Uint8Array(inputBytes);
    }

    var d = DPI;
    var hi = (d >> 8) & 0xff;
    var lo = d & 0xff;

    // Scan top-level JPEG markers starting right after SOI (FF D8)
    var pos = 2;
    while (pos + 3 < inputBytes.length) {
      if (inputBytes[pos] !== 0xff) {
        break;
      }
      // Skip fill bytes 0xFF
      while (pos < inputBytes.length && inputBytes[pos] === 0xff) {
        pos++;
      }
      if (pos >= inputBytes.length) break;
      var markerByte = inputBytes[pos - 1];
      var marker = inputBytes[pos];
      if (markerByte !== 0xff) break;

      // Standalone markers without length
      if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
        pos += 1;
        continue;
      }
      // SOS starts entropy-coded scan data; stop scanning headers
      if (marker === 0xda) {
        break;
      }

      if (pos + 2 >= inputBytes.length) break;
      var segLen = (inputBytes[pos + 1] << 8) | inputBytes[pos + 2];
      if (segLen < 2 || pos + 1 + segLen > inputBytes.length) break;

      var segStart = pos - 1;
      if (isJfifApp0At(inputBytes, segStart) && segLen >= 14) {
        var out = new Uint8Array(inputBytes);
        // Offset from marker (pos): +1..2 length, +3..7 "JFIF\0", +8..9 ver,
        // +10 units, +11..12 Xdensity, +13..14 Ydensity
        out[pos + 10] = 0x01;
        out[pos + 11] = hi;
        out[pos + 12] = lo;
        out[pos + 13] = hi;
        out[pos + 14] = lo;
        return out;
      }

      pos = pos + 1 + segLen;
    }

    // No JFIF APP0 found: insert right after SOI (bytes 0..1)
    var app0 = buildJfifApp0Segment(d);
    var rest = inputBytes.subarray(2);
    var combined = new Uint8Array(2 + app0.length + rest.length);
    combined[0] = 0xff;
    combined[1] = 0xd8;
    combined.set(app0, 2);
    combined.set(rest, 2 + app0.length);
    return combined;
  }

  function createSafeCanvas(width, height) {
    var pixels = width * height;
    if (pixels > MAX_CANVAS_PIXELS) {
      throw new Error('Image dimensions exceed 16 MP canvas limit');
    }
    var canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  function drawToCanvas(source, width, height) {
    var canvas = createSafeCanvas(width, height);
    var ctx = canvas.getContext('2d', { colorSpace: 'srgb' }) || canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, width, height);
    return canvas;
  }

  function canvasToJpegBlob(canvas, quality) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(
        function (blob) {
          if (!blob) {
            reject(new Error('Could not create JPEG image'));
            return;
          }
          resolve(blob);
        },
        'image/jpeg',
        quality
      );
    });
  }

  /**
   * Produces a web copy Blob: JPEG, max long edge 2048 px (no upscaling),
   * quality 0.80, 300 DPI JFIF APP0, sRGB, EXIF orientation applied.
   */
  async function makeWebCopy(blob) {
    if (!blob) {
      throw new Error('Missing photo file');
    }

    var bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
    try {
      var target = targetDimensions(bitmap.width, bitmap.height, MAX_LONG_EDGE);
      var steps = computeResizeSteps(bitmap.width, bitmap.height, target.width, target.height);

      // Guard against exceeding 16 MP on intermediate or final canvases
      for (var i = 0; i < steps.length; i++) {
        if (steps[i].width * steps[i].height > MAX_CANVAS_PIXELS) {
          throw new Error('Photo is too large for safe browser resizing');
        }
      }

      var currentSource = bitmap;
      var tempCanvases = [];

      for (var s = 0; s < steps.length; s++) {
        var step = steps[s];
        var nextCanvas = drawToCanvas(currentSource, step.width, step.height);
        tempCanvases.push(nextCanvas);
        currentSource = nextCanvas;
      }

      var finalCanvas = tempCanvases[tempCanvases.length - 1];
      var jpegBlob = await canvasToJpegBlob(finalCanvas, JPEG_QUALITY);

      // Release intermediate canvases
      for (var c = 0; c < tempCanvases.length; c++) {
        tempCanvases[c].width = 0;
        tempCanvases[c].height = 0;
      }

      var arrayBuf = await jpegBlob.arrayBuffer();
      var patched = patchDpi(new Uint8Array(arrayBuf));
      return new Blob([patched], { type: 'image/jpeg' });
    } finally {
      if (bitmap && typeof bitmap.close === 'function') {
        bitmap.close();
      }
    }
  }

  var PGPrep = {
    makeWebCopy: makeWebCopy,
    patchDpi: patchDpi,
    // Helpers exposed for unit testing without affecting public contract
    _targetDimensions: targetDimensions,
    _computeResizeSteps: computeResizeSteps
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PGPrep;
  }
  if (global) {
    global.PGPrep = PGPrep;
  }
})(typeof window !== 'undefined' ? window : globalThis);
