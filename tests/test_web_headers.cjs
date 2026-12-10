const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = {window: {}};
vm.runInNewContext(fs.readFileSync('index.html', 'utf8').split('<script id="core">')[1].split('</script>')[0], context);
for (const column of ['rating', ' rating ', 'review_id', 'date', 'status']) {
  const csv = `review_id,product_id,rating,date,status,${column}\nr,p,1,2026-11-17,approved,5\n`;
  assert.equal(context.window.runTool(csv, {asOf: '2026-11-18'}),
    'ERROR: input has duplicate column name: ' + column.trim() + '\n');
}
const control = 'review_id,product_id,rating,date,stars,extra\nr,p,1,2026-11-17,5,value\n';
assert.ok(context.window.runTool(control, {asOf: '2026-11-18'}).includes('Average rating: 1.00'));
console.log('5 duplicate-header cases and distinct-alias/extra-column control passed.');
