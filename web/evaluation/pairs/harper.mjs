// Run next to harper.js 3.2.0 installed in a separate temporary directory.
import { readFileSync } from 'node:fs';
import { LocalLinter, Dialect } from 'harper.js';
import { binary } from 'harper.js/binary';
const items=JSON.parse(readFileSync(0,'utf8')).filter(x=>x.id.startsWith('en'));
const texts=new Map(items.map(x=>[x.id,x.input]));
if (items.length!==24 || texts.size!==24) throw Error('Expected 12 pairs');
const linter=new LocalLinter({binary,dialect:Dialect.American});
const readings=[];
for (const {id,input} of items) {
  const flags=[];
  for (const lint of await linter.lint(input,{language:'plaintext'})) {
    const {start,end}=lint.span();
    if (lint.get_problem_text()!==input.slice(start,end)) throw Error('Offset mismatch');
    const candidates=await Promise.all(lint.suggestions().map(s=>linter.applySuggestion(input,lint,s)));
    flags.push({start,end,kind:lint.lint_kind(),restores:candidates.includes(texts.get(id.replace('-test','-control')))});
  }
  readings.push({id,flags});
}
process.stdout.write(JSON.stringify(readings)+'\n');
