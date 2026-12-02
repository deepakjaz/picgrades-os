// Runs backend tests and browser tests. GitHub runs browser tests in independent shards.
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const args = process.argv.slice(2);
const quick = args.includes('--quick');
const unitOnly = args.includes('--unit-only');
const browserOnly = args.includes('--browser-only');
const shardArg = args.find(x => x.startsWith('--browser-shard='));
const shard = shardArg ? shardArg.split('=')[1].split('/').map(Number) : null;
const dir = __dirname;
const unit = fs.readdirSync(dir).filter(f => /\.test\.js$/.test(f)).sort();
let browser = quick || unitOnly ? [] : fs.readdirSync(dir).filter(f => /^e2e_.*\.js$/.test(f)).sort();
if (shard) {
  const [number, total] = shard;
  if (!Number.isInteger(number) || !Number.isInteger(total) || total < 1 || number < 1 || number > total) {
    console.error('Invalid --browser-shard. Use --browser-shard=1/6 through --browser-shard=6/6.');
    process.exit(2);
  }
  browser = browser.filter((_, index) => index % total === number - 1);
}
const files = browserOnly ? browser : unitOnly || quick ? unit : unit.concat(browser);
let failed = [];
console.log('Running ' + files.length + ' test files' + (shard ? ' in browser shard ' + shard.join('/') : '') + '.');
for (const f of files) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [path.join(dir, f)], { encoding: 'utf8', timeout: 600000, env: process.env });
  const out = (r.stdout || '') + (r.stderr || '');
  const e2e = f.startsWith('e2e_');
  const ok = r.status === 0 && !/^FAIL|\bFAIL\b/m.test(out) && !/Error: (Timeout|page\.)|TypeError|ReferenceError/.test(out) && (!e2e || /page errors: \[\]/.test(out));
  console.log((ok ? 'PASS ' : 'CHECK ') + f + '  (' + Math.round((Date.now() - t0) / 1000) + ' s)');
  if (!ok) {
    failed.push(f);
    // Keep the full failing test output so the first real assertion or timeout is visible in Actions.
    console.log('----- ' + f + ' output (last 12000 characters) -----');
    console.log(out.slice(-12000).replace(/FAIL/g, 'CHECK'));
    if (r.error) console.log('     ' + String(r.error.message).replace(/FAIL/g, 'CHECK'));
  }
}
console.log(failed.length ? '\n' + failed.length + ' test file(s) need attention: ' + failed.join(', ') : '\nAll ' + files.length + ' selected test files passed.');
process.exit(failed.length ? 1 : 0);
