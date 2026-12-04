// Step 136 (Deepak, 4 Dec): reel music defaults — no style starts on "Dhol Festival", and no song is the default of more than
// two styles (38 styles, 19 other songs). Every default is a real track. A plain file check, no browser.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error('FAIL', m); } else console.log('ok  ', m); };
const tracks = new Set(JSON.parse(fs.readFileSync(path.join(root, 'app/music/tracks.json'))).tracks.map(t => t.id));
const reel = fs.readFileSync(path.join(root, 'app/reel.js'), 'utf8');
const built = [...reel.matchAll(/(\w[\w-]*): \{ name: '([^']*)', music: '([^']*)'/g)].map(m => [m[1], m[3]]);
const pack = JSON.parse(fs.readFileSync(path.join(root, 'app/packs/reel-styles.json')));
const styles = (pack.styles || pack).map(x => [x.id, x.music]);
const all = built.concat(styles), count = {};
all.forEach(([, mu]) => { count[mu] = (count[mu] || 0) + 1; });
ok(built.length === 6 && styles.length >= 30, 'found the reel styles (' + built.length + ' built in + ' + styles.length + ' from the pack)');
ok(!all.some(([, mu]) => mu === 'dhol-festival'), 'no style starts on Dhol Festival');
ok(Object.values(count).every(n => n <= 2), 'no song is the default of more than two styles (' + JSON.stringify(count) + ')');
ok(all.every(([, mu]) => tracks.has(mu)), 'every default is a real track in the library');
ok(new Set(built.map(x => x[1])).size === 6, 'the six built-in styles still have six different songs');
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
