// Step 124: make syntax failures in Apps Script and browser integration files actionable in CI.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const files = [
  'apps-script/Code.gs',
  'tests/gas_mock.js',
  'app/gallery/05-viewer-feed.js',
  'app/gallery/57-prep-core.js',
  'app/gallery/58-prep-panel.js',
  'tests/step124.test.js',
  'tests/e2e_prepare_photos.js'
];
for (const relative of files) {
  try {
    new vm.Script(fs.readFileSync(path.join(root, relative), 'utf8'), { filename: relative });
    console.log('syntax ok:', relative);
  } catch (error) {
    console.error('syntax error in', relative, error.stack || error);
    throw error;
  }
}
