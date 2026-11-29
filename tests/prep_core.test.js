'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const PGPrep = require('../app/gallery/57-prep-core.js');

function makeMinimalJpeg(includeApp0, densityUnits, dpi) {
  const soi = [0xff, 0xd8];
  const segments = [];

  if (includeApp0) {
    const u = densityUnits === undefined ? 1 : densityUnits;
    const d = dpi === undefined ? 72 : dpi;
    const hi = (d >> 8) & 0xff;
    const lo = d & 0xff;
    // APP0 JFIF segment: length 16 (0x0010)
    segments.push(
      0xff, 0xe0,
      0x00, 0x10,
      0x4a, 0x46, 0x49, 0x46, 0x00,
      0x01, 0x01,
      u,
      hi, lo,
      hi, lo,
      0x00, 0x00
    );
  }

  // Minimal SOF0 / SOS / EOI markers so structure resembles a JPEG
  const tail = [0xff, 0xda, 0x00, 0x03, 0x01, 0x00, 0x02, 0x11, 0x03, 0x11, 0x00, 0x3f, 0x00, 0xff, 0xd9];
  return new Uint8Array([...soi, ...segments, ...tail]);
}

function readJfifDpi(bytes) {
  assert.equal(bytes[0], 0xff);
  assert.equal(bytes[1], 0xd8);
  assert.equal(bytes[2], 0xff);
  assert.equal(bytes[3], 0xe0);
  // JFIF identifier at bytes 6..10
  assert.equal(String.fromCharCode(bytes[6], bytes[7], bytes[8], bytes[9]), 'JFIF');
  assert.equal(bytes[10], 0x00);
  const units = bytes[13];
  const xDensity = (bytes[14] << 8) | bytes[15];
  const yDensity = (bytes[16] << 8) | bytes[17];
  return { units, xDensity, yDensity };
}

test('patchDpi updates existing APP0 with non-300 DPI to units=1 and 300x300', () => {
  const orig = makeMinimalJpeg(true, 1, 72);
  const patched = PGPrep.patchDpi(orig);
  const info = readJfifDpi(patched);
  assert.equal(info.units, 1);
  assert.equal(info.xDensity, 300);
  assert.equal(info.yDensity, 300);
});

test('patchDpi inserts JFIF APP0 when missing and sets units=1 and 300x300', () => {
  const orig = makeMinimalJpeg(false);
  const patched = PGPrep.patchDpi(orig);
  const info = readJfifDpi(patched);
  assert.equal(info.units, 1);
  assert.equal(info.xDensity, 300);
  assert.equal(info.yDensity, 300);
});

test('patchDpi keeps units=1 and 300x300 when already 300 DPI', () => {
  const orig = makeMinimalJpeg(true, 1, 300);
  const patched = PGPrep.patchDpi(orig);
  const info = readJfifDpi(patched);
  assert.equal(info.units, 1);
  assert.equal(info.xDensity, 300);
  assert.equal(info.yDensity, 300);
});

test('step-resize maths scales 6000x4000 to 2048x1365 in steps', () => {
  const target = PGPrep._targetDimensions(6000, 4000, 2048);
  assert.equal(target.width, 2048);
  assert.equal(target.height, 1365);
  assert.equal(target.scaled, true);

  const steps = PGPrep._computeResizeSteps(6000, 4000, target.width, target.height);
  assert.ok(steps.length >= 2, 'Expected intermediate halving steps before final draw');
  const last = steps[steps.length - 1];
  assert.equal(last.width, 2048);
  assert.equal(last.height, 1365);
  assert.equal(last.isFinal, true);
});

test('step-resize maths keeps 1500x1000 at 1500x1000 without upscaling', () => {
  const target = PGPrep._targetDimensions(1500, 1000, 2048);
  assert.equal(target.width, 1500);
  assert.equal(target.height, 1000);
  assert.equal(target.scaled, false);

  const steps = PGPrep._computeResizeSteps(1500, 1000, target.width, target.height);
  assert.equal(steps.length, 1);
  assert.equal(steps[0].width, 1500);
  assert.equal(steps[0].height, 1000);
});
