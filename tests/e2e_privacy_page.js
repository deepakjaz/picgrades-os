// Browser check: every Privacy & Consent entry point opens the branded PicGrades policy page.
const http = require('http');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

const gallery = fs.readFileSync(path.join(root, 'app/gallery.html'), 'utf8');
const client = fs.readFileSync(path.join(root, 'app/index.html'), 'utf8');
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
const redirect = (vercel.redirects || []).find(x => x.source === '/docs/privacy.md');
if (!gallery.includes('href="/privacy.html"') || !client.includes('href="/privacy.html"') || !home.includes('href="/privacy.html"')) {
  throw new Error('All PicGrades privacy links must open /privacy.html');
}
if (gallery.includes('href="/docs/privacy.md"') || client.includes('href="/docs/privacy.md"')) {
  throw new Error('A user-facing page still links directly to the raw Markdown file');
}
if (!redirect || redirect.destination !== '/privacy.html') throw new Error('The old privacy URL must redirect to the branded page');

const srv = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  const file = path.join(root, url === '/' ? 'index.html' : decodeURIComponent(url));
  fs.readFile(file, (err, data) => {
    if (err) { res.statusCode = 404; res.end('Not found'); return; }
    const ext = path.extname(file);
    res.setHeader('Content-Type', ({'.html':'text/html','.png':'image/png','.svg':'image/svg+xml','.css':'text/css','.js':'text/javascript'})[ext] || 'application/octet-stream');
    res.end(data);
  });
}).listen(8962, '127.0.0.1', async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const errors = [];
  try {
    const viewports = [{ width: 375, height: 667 }, { width: 390, height: 844 }, { width: 430, height: 932 }, { width: 1280, height: 800 }];
    for (const viewport of viewports) {
      const width = viewport.width;
      const page = await browser.newPage({ viewport });
      page.on('pageerror', e => errors.push(e.message));
      await page.goto('http://127.0.0.1:8962/privacy.html');
      await page.waitForSelector('h1');
      const result = await page.evaluate(() => ({
        title: document.title,
        bg: getComputedStyle(document.body).backgroundColor,
        accent: getComputedStyle(document.querySelector('.eyebrow')).color,
        logo: document.querySelector('.brand img').naturalWidth,
        width: document.documentElement.scrollWidth,
        viewport: innerWidth,
        headings: [...document.querySelectorAll('main h2')].map(x => x.textContent.trim())
      }));
      if (result.bg !== 'rgb(11, 11, 11)' || result.accent !== 'rgb(250, 233, 0)') throw new Error('PicGrades black and yellow brand colours are missing: ' + JSON.stringify(result));
      if (!result.logo || result.width > result.viewport + 1) throw new Error('Logo did not load or page overflows at ' + width + 'px: ' + JSON.stringify(result));
      if (result.headings.length !== 5 || !/Find me/.test(result.headings.join(' ')) || !/Photos with children/.test(result.headings.join(' '))) throw new Error('The full privacy policy sections are not shown: ' + result.headings.join(', '));
      console.log('ok   branded privacy page at ' + width + 'px');
      await page.close();
    }
    if (errors.length) throw new Error('page errors: ' + JSON.stringify(errors));
    console.log('page errors: []');
  } finally {
    await browser.close();
    srv.close();
  }
});
