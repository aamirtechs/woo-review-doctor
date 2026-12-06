// Run from the repository root: node tests/test_web_verified.cjs
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const context = {window: {}};
const html = fs.readFileSync('index.html', 'utf8');
vm.runInNewContext(html.split('<script id="core">')[1].split('</script>')[0], context);
for (const file of ['reviews', 'clean', 'warnings-only']) {
  const path = `examples/${file}.csv`;
  const result = context.window.runTool(fs.readFileSync(path, 'utf8'), {asOf: '2026-11-18'});
  const cli = execFileSync('python3', ['woo_review_doctor.py', path, '--as-of', '2026-11-18'], {encoding: 'utf8'});
  assert.equal(result, cli);
}
for (const [value, expected] of [['yes', 1], ['TRUE', 1], ['1', 1], ['y', 1], ['', 0], ['no', 0], ['maybe', 0]]) {
  const csv = `review_id,product_id,rating,date,status,verified_owner\n1,p,1,2026-11-17,approved,${value}\n`;
  assert.ok(context.window.runTool(csv, {asOf: '2026-11-18'}).includes(`unreplied negatives: 1 (${expected} verified)`));
}
const missing = 'review_id,product_id,rating,date,status\n1,p,1,2026-11-17,approved\n';
assert.ok(context.window.runTool(missing, {asOf: '2026-11-18'}).includes('unreplied negatives: 1 (0 verified)'));
console.log('3 CLI/web sample parity checks and 8 verified-value cases passed.');
