// Browser test: the Hub Template Studio opens all 14 requested templates on phone and laptop.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const port = 8998;
const ids = ["v1r","v7r","v8r","v9r","g1","g2","g3","g4","g5","g6","g7","w1","w2","w3"];

const server = http.createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch (_) { res.statusCode = 400; return res.end(); }
  if (pathname === '/app/demo-studio/' || pathname === '/app/demo-studio') pathname = '/app/demo-studio/index.html';
  const file = path.resolve(root, '.' + pathname);
  if (!file.startsWith(root + path.sep)) { res.statusCode = 403; return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.statusCode = 404; return res.end('Not found'); }
    const ext = path.extname(file).toLowerCase();
    res.setHeader('Content-Type', ({
      '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8', '.json': 'application/json',
      '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml'
    })[ext] || 'application/octet-stream');
    res.end(data);
  });
});

server.listen(port, '127.0.0.1', async () => {
  let browser;
  const errors = [];
  let failed = false;
  try {
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('http://127.0.0.1:' + port + '/app/demo-studio/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof sel === 'function' && Array.isArray(TPL) && document.querySelector('#vp'));
    for (const id of ids) {
      for (const mode of ['mob', 'desk']) {
        await page.locator('[data-vw="' + mode + '"]').click();
        await page.evaluate(id => {
          const index = TPL.findIndex(template => template.id === id);
          if (index < 0) throw new Error('Template not found: ' + id);
          sel(index);
        }, id);
        await page.waitForTimeout(100);
        const result = await page.evaluate(() => {
          const vp = document.querySelector('#vp');
          vp.scrollTop = vp.scrollHeight;
          return { top: vp.scrollTop, height: vp.scrollHeight, client: vp.clientHeight };
        });
        await page.waitForTimeout(80);
        const reached = await page.evaluate(() => {
          const vp = document.querySelector('#vp');
          return vp.scrollTop + vp.clientHeight >= vp.scrollHeight - 2;
        });
        if (!reached) throw new Error(id + ' did not reach the bottom in ' + mode + ': ' + JSON.stringify(result));
        console.log('ok ' + id + ' · ' + (mode === 'mob' ? 'Mobile' : 'Desktop') + ' · bottom reached');
      }
    }
  } catch (error) {
    failed = true;
    console.error(error && error.stack || error);
  } finally {
    console.log('page errors:', JSON.stringify(errors));
    if (browser) await browser.close();
    server.close();
  }
  if (failed || errors.length) process.exitCode = 1;
});
