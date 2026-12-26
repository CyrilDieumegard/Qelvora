import { load, score } from './score.mjs';
const saved=new URL('../../../site/data/mac-proofreading-pairs-0.1.28.json',import.meta.url);
const rows=load(process.argv[2]||saved);
console.log(JSON.stringify(score(rows),null,2));
for (const row of rows) {
  if (row.test.qelvora!==row.reference) console.log(row.id,'test',row.test.qelvora);
  if (row.control.qelvora!==row.reference) console.log(row.id,'control',row.control.qelvora);
}
