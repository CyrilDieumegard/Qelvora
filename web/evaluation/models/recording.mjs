import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { tags, trials, fingerprint, tally } from './trials.mjs';

export const path='/data/qwen-local-comparison-0.1.28.json';
export const packet=JSON.parse(readFileSync(new URL('../../../site'+path,import.meta.url)));
assert.equal(packet.release,'0.1.28');
assert.equal(packet.mode,'Correct');
assert.equal(packet.trialsSHA256,fingerprint);
assert.equal(fingerprint,'05cdf0b0fe95b36baed70533967164fb8c614887fd021e4d8c22155dc1e9c534');
assert.deepEqual(packet.cases.map(({results,...r})=>r),trials);
assert.deepEqual(packet.models.map(m=>m.tag),tags);
assert.deepEqual(packet.models.map(m=>m.digest),[
  '65ec06548149b04c096a120e4a6da9d4017ea809c91734ea5631e89f96ddc57b',
  '0edcdef34593eac1aa2be9c7d06c432dcf81945adca5eca2f27662c18f168ba0'
]);
assert.deepEqual(packet.models.map(m=>m.size),[986061892,2497293803]);
for (const row of packet.cases){
  assert.deepEqual(Object.keys(row.results),tags);
  for (const tag of tags){
    const runs=row.results[tag];
    assert.equal(runs.length,2);
    assert(runs.every(r=>r.text?.trim()&&!r.issue));
    assert.deepEqual(runs[0],runs[1]);
  }
}
export const groups=[['sample','fr'],['sample','en'],['sample','mixed'],['sample'],['fault'],['control']];
export const scores=groups.map(([group,lang])=>tags.map(tag=>tally(packet.cases,tag,group,lang)));
assert.deepEqual(scores.map(row=>row.map(c=>[c.exact,c.n])),[
  [[7,10],[9,10]],[[6,10],[8,10]],[[0,4],[3,4]],[[13,24],[20,24]],[[22,24],[24,24]],[[20,24],[22,24]]
]);
assert.deepEqual(scores[3].map(c=>c.apostrophe),[2,3]);
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.table(scores.flatMap(([small,large],i)=>[small,large].map((result,j)=>({
    model:tags[j],group:groups[i].join(' '),...result
  }))));
}
