// From the repository root, node web/evaluation/pairs/run.mjs inputs or
// node web/evaluation/pairs/run.mjs combine /path/to/local/results
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { pairs, requests } from './pairs.mjs';

const [command,folder] = process.argv.slice(2);
const text = JSON.stringify(requests(),null,2)+'\n';
assert.equal(createHash('sha256').update(text).digest('hex'),'6adeb3570db5ca94d66ac01f7904070c42f96743737122d912a20f468269621d');
if(command==='inputs') {
  process.stdout.write(text);
} else if(command==='combine' && folder) {
  const read=name=>JSON.parse(readFileSync(join(folder,name+'.json'),'utf8'));
  const map=(rows,ids)=>{
    assert.deepEqual(rows.map(r=>r.id),ids);
    return new Map(rows.map(row=>[row.id,row]));
  };
  const ids=requests().map(r=>r.id);
  const model=map(read('qelvora'),ids);
  const mac=map(read('mac'),ids);
  const extra=new Map(['en','fr'].flatMap(lang=>[...map(read(lang),ids.filter(id=>id.startsWith(lang)))]));
  const rows = pairs.map(pair=>{
    function record(id,original) {
      const { input, output, issue }=model.get(id);
      assert.equal(original,input);
      assert(!issue && output,'Incomplete model run for '+id);
      return { qelvora:output, mac:mac.get(id).flags, other:extra.get(id).flags };
    }
    const {id,input,reference}=pair;
    return {...pair,test:record(id+'-test',input),control:record(id+'-control',reference)};
  });
  console.log(JSON.stringify(rows,null,2));
} else {
  throw Error('Use inputs or combine <folder>');
}
