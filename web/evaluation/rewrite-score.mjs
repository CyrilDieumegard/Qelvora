// A literal retention check, not a measure of factual or linguistic accuracy.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { cases, inputs, modes } from './rewrite-inputs.mjs';

const word = /[\p{L}\p{M}\p{N}_]/u;
export function retains(text, token) {
  if (!token) return false;
  // Do not count 12 inside 123, or Mia inside MiaBella. Punctuation in the
  // required fragment (e.g. --dry-run or [DATE]) must also be present.
  for(let at=text.indexOf(token); at!==-1; at=text.indexOf(token,at+1)) {
    const left = word.test(token[0]) && word.test(text[at-1] || '');
    const right = word.test(token.at(-1)) && word.test(text[at+token.length] || '');
    if (!left && !right) return true;
  }
  return false;
}

export function review(rows) {
  assert.equal(rows.length, inputs.length);
  assert.equal(new Set(rows.map(r=>r.id)).size,inputs.length);
  assert.equal(new Set(cases.map(c=>c.id)).size,cases.length);
  return cases.map(c=>{
    assert.equal(new Set(c.keep).size,2);
    assert(c.keep.every(v=>v && retains(c.input,v)), c.id);
    return { ...c, outputs:modes.map(mode=>{
      const item=rows.find(r=>r.id===c.id+'-'+mode);
      assert(item && !item.issue && item.output?.trim() && item.mode===mode && item.input===c.input, c.id+' '+mode);
      const missing=c.keep.filter(v=>!retains(item.output,v));
      return {mode,text:item.output,missing,shorter:[...item.output].length < [...c.input].length};
    }) };
  });
}
export function stats(reviewed) {
  return modes.map(mode=>{
    const edits=reviewed.flatMap(r=>r.outputs.filter(x=>x.mode===mode));
    return {
      mode, count:edits.length, both:edits.filter(x=>x.missing.length===0).length,
      shorter:edits.filter(x=>x.shorter).length,
      bothAndShorter:edits.filter(x=>x.shorter && x.missing.length===0).length
    };
  });
}
if(process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const reviewed=review(JSON.parse(readFileSync(process.argv[2] || 0,'utf8')));
  console.table(stats(reviewed));
  for (const item of reviewed) for(const o of item.outputs) if(o.missing.length) {
    console.log(item.id,o.mode,'Missing or changed:',o.missing);
  }
}
