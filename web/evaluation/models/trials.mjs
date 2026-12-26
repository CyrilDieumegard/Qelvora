import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { pairs } from '../pairs/pairs.mjs';

// Reuse the complete pre-existing example and paired sets. Do not include the translation tasks.
const sample = JSON.parse(readFileSync(new URL('../cases.json', import.meta.url)));
export const trials = [
  ...sample.filter(r=>!r.translateTo).map(({id,input,reference})=>({
    id:'sample-'+id,lang:id.startsWith('mix')?'mixed':id.slice(0,2),group:'sample',input,reference
  })),
  ...['fault','control'].flatMap(group=>pairs.map(({id,input,reference})=>({
    id:group+'-'+id,lang:id.slice(0,2),group,input:group==='fault'?input:reference,reference
  })))
];
assert.equal(trials.length,72);
assert.equal(new Set(trials.map(t=>t.id)).size,72);
assert(trials.every(t=>t.input && t.reference && ['en','fr','mixed'].includes(t.lang)));
export const tags = ['qwen2.5:1.5b','qwen3:4b-instruct'];
export const fingerprint = createHash('sha256').update(JSON.stringify(trials)).digest('hex');
export function inputs(pass){
  assert([1,2].includes(pass));
  const order = pass===1 ? trials : [...trials].reverse();
  return order.map(({id,input})=>({id,input}));
}
export function joinTrials(runs){
  assert.equal(runs.length,tags.length);
  const byModel=runs.map(passes=>{
    assert.equal(passes.length,2);
    return passes.map((out,i)=>{
      assert.deepEqual(out.map(({output,issue,...rest})=>rest),inputs(i+1));
      for (const r of out) {
        if(r.issue)assert(r.output===undefined&&['implausibleCorrection','invalidResponse','incompleteResponse'].includes(r.issue));
        else assert(typeof r.output==='string'&&r.output.trim());
      }
      return new Map(out.map(r=>[r.id,r.issue?{issue:r.issue}:{text:r.output}]));
    });
  });
  return trials.map(t=>({...t,results:Object.fromEntries(tags.map((tag,i)=>[tag,byModel[i].map(pass=>pass.get(t.id))]))}));
}
export function tally(entries,tag,group,lang) {
  const rows=entries.filter(t=>t.group===group&&(!lang||t.lang===lang));
  const counts={n:rows.length,exact:0,apostrophe:0,different:0,blocked:0,reproduced:0};
  for(const {reference,results} of rows){
    const [first,second]=results[tag];
    if(first.text===second.text && first.issue===second.issue)counts.reproduced++;
    if(first.issue)counts.blocked++;
    else if(first.text===reference)counts.exact++;
    else if(first.text.replaceAll('’',"'")===reference.replaceAll('’',"'"))counts.apostrophe++;
    else counts.different++;
  }
  return counts;
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [action,...files]=process.argv.slice(2);
  if (action==='inputs')console.log(JSON.stringify(inputs(Number(files[0])),null,2));
  else if(action==='score'){
    assert.equal(files.length,4);
    const runs=files.map(p=>JSON.parse(readFileSync(p)));
    const entries=joinTrials([runs.slice(0,2),runs.slice(2)]);
    for (const tag of tags) for (const group of ['sample','fault','control']) {
      console.log(tag,group,tally(entries,tag,group));
    }
  } else if(action==='fingerprint')console.log(fingerprint);
  else throw Error('Use inputs 1, inputs 2, fingerprint or score <small1> <small2> <large1> <large2>');
}
