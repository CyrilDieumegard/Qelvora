// Generate the eight inputs for the follow-up without modifying the original four messages.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const inputs = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url)));
export const pairs = inputs.filter(row => row.id.startsWith('mix')).map(({id,input,reference}) => {
  const split = text => text.split(/(?<=[.!?])(\s+)/);
  const [first,separator,second,...extra] = split(input);
  const [a,sep,b,...overflow] = split(reference);
  assert.equal(extra.length + overflow.length, 0);
  assert.equal(separator, sep);
  assert.equal(a+sep+b,reference);
  assert.equal(first+separator+second,input);
  return {id,separator,entries:[{id:id+'a',input:first,reference:a},{id:id+'b',input:second,reference:b}]};
});
export const splitInputs = pairs.flatMap(row => row.entries);
export function scoreFollowUp(results) {
  assert.equal(results.length,splitInputs.length);
  for(const [i,{output,issue,...item}] of results.entries()) {
    assert.deepEqual(item,splitInputs[i]);
    assert.ok(output && !issue,item.id);
  }
  let rejoined=0;
  const exact=results.filter(row=>row.output===row.reference).length;
  for (const {id,separator,entries} of pairs) {
    const combined=entries.map(e=>results.find(r=>r.id===e.id).output).join(separator);
    if(combined===inputs.find(r=>r.id===id).reference) rejoined++;
  }
  return {exact,rejoined};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if(process.argv[2]) console.log(scoreFollowUp(JSON.parse(readFileSync(process.argv[2]))));
  else console.log(JSON.stringify(splitInputs,null,2));
}
