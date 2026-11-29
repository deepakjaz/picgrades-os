// Privacy and consent copy stays linked to the screens where guests need it.
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const privacy = read('docs/privacy.md');
const gallery = read('app/gallery.html');
const findMe = read('app/gallery/03-find-me.js');
const signup = read('app/index.html');
const css = read('app/gallery/gallery.css');
const findConsent = "Your selfie stays on your phone. Only a face code is used to find your photos, and we keep your name and mobile number with your results.";
const momentConsent = "By adding a moment, you confirm you may share it. The couple sees it first, and anyone with the gallery link can then view it.";

assert(privacy.includes('## The gallery is unlisted, not private'));
assert(privacy.includes('Your selfie **photo never leaves your phone.**'));
assert(privacy.includes('The couple can switch Find me off.'));
assert(gallery.includes('href="/docs/privacy.md"'));
assert(gallery.includes(findConsent));
assert(gallery.includes(momentConsent));
assert(gallery.includes('id="pgcFindConsent"'));
assert(findMe.includes("consent.classList.toggle('hidden', !enabled)"));
assert(signup.includes('href="/docs/privacy.md"'));
assert(css.includes('.pg-privacy-footer'));
assert(css.includes('.pgc-consent-list'));
console.log('Privacy and consent copy is present.');
