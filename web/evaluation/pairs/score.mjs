import { pairs } from './pairs.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

export function score(rows) {
  assert.equal(rows.length,pairs.length);
  for (const [i,{test,control,...pair}] of rows.entries()) {
    assert.deepEqual(pair,pairs[i]);
    for (const [sample,input] of [[test,pair.input],[control,pair.reference]]) {
      assert(sample.qelvora && typeof sample.qelvora==='string');
      for (const flags of [sample.mac,sample.other]) {
        assert(Array.isArray(flags));
        for (const {start,end,kind,restores} of flags) {
          assert(Number.isInteger(start) && Number.isInteger(end) && 0<=start && start<=end && end<=input.length);
          assert(kind && typeof restores==='boolean');
        }
      }
    }
  }
  return ['fr','en'].map(lang=>{
    const group=rows.filter(r=>r.id.startsWith(lang));
    const count=predicate=>group.filter(predicate).length;
    const marks=key=>({
      target:count(row=>row.test[key].some(flag=>overlap(row,flag))),
      proposal:count(row=>row.test[key].some(flag=>overlap(row,flag)&&flag.restores)),
      otherOnly:count(row=>row.test[key].length && !row.test[key].some(flag=>overlap(row,flag))),
      controls:count(row=>row.control[key].some(flag=>overlap(row,flag,true))),
      anyControl:count(row=>row.control[key].length>0)
    });
    return {lang,total:group.length,mac:marks('mac'),other:marks('other'),
      exact:count(row=>row.test.qelvora===row.reference),
      unchanged:count(row=>row.control.qelvora===row.reference)};
  });
}

export function overlap(row,flag,clean=false) {
  const limit=row.start+(clean?row.expected:row.error).length;
  return Math.max(row.start,flag.start)<Math.min(limit,flag.end);
}
export function load(path) {
  const packet=JSON.parse(readFileSync(path,'utf8'));
  return Array.isArray(packet)?packet:packet.cases;
}
