import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const inputs = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url)));
const results = JSON.parse(readFileSync(process.argv[2]));
const straight = text => text.replaceAll('’',"'");
const totals = { exact:0, apostropheOnly:0, other:0, errors:0, unscoredTranslations:0 };
assert.equal(inputs.length, results.length);
for (const [i, {output,issue,...item}] of results.entries()) {
  assert.deepEqual(item, inputs[i]);
  if (issue || !output) { totals.errors++; console.error(item.id,issue || 'No output'); }
  else if (item.translateTo) totals.unscoredTranslations++;
  else if (output === item.reference) totals.exact++;
  else if (straight(output)===straight(item.reference)) totals.apostropheOnly++;
  else { totals.other++; console.log(item.id, { expected:item.reference, output }); }
}
console.log(totals);
if (totals.errors) process.exitCode = 1;
