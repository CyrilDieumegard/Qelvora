import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { cases, modes } from './rewrite-inputs.mjs';
import { instruction } from './french-followup.mjs';
import { retains } from './rewrite-score.mjs';

export const recordingPath='/data/qwen3-4b-rewrites-0.1.28.json';
export const recording=JSON.parse(readFileSync(new URL('../../site'+recordingPath,import.meta.url)));
assert.equal(recording.directPrompt,instruction);
assert.equal(recording.cases.length,24);
assert.deepEqual(recording.cases.map(({outputs,...item})=>item),cases);
export const labels={
  correction:'Correct', concise:'Shorter', professional:'More professional', natural:'More natural',
  direct:'Ollama'
};

export function countResults(language, mode) {
  const pool=recording.cases.filter(c=>c.id.endsWith('-'+language));
  const rows=pool.flatMap(({outputs,input,keep})=>outputs[mode].map(({text,language:resultLang})=>({
    exact:keep.every(t=>retains(text,t)), language:resultLang===language,
    shorter:[...text].length<[...input].length
  })));
  return {language,mode,answers:rows.length,
    keptLanguage:rows.filter(r=>r.language).length,
    keptBoth:rows.filter(r=>r.exact).length,
    shorter:rows.filter(r=>r.shorter).length};
}

export const totals=[];
for(const language of ['en','fr']){
  const methods=language==='en' ? modes : [...modes,'natural','direct'];
  for(const item of recording.cases.filter(c=>c.id.endsWith('-'+language))) {
    assert.deepEqual(Object.keys(item.outputs),methods);
    for(const outputs of Object.values(item.outputs)) {
      assert.equal(outputs.length,3);
      assert(outputs.every(o=>o.text.trim() && ['en','fr'].includes(o.language)));
    }
  }
  for (const mode of methods) totals.push(countResults(language,mode));
}
// The examples and interpretation were reviewed for this specific recording.
assert.deepEqual(totals.map(r=>[r.answers,r.keptLanguage,r.keptBoth,r.shorter]),[
  [36,36,33,3], [36,36,36,33], [36,36,30,0],
  [36,36,33,3], [36,24,36,29], [36,3,30,21], [36,13,33,18], [36,36,36,9]
]);
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) console.table(totals);
