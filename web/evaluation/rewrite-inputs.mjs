// Inputs are fixed in advance. Only the draft is sent to Qelvora.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export const cases = JSON.parse(readFileSync(new URL('rewrite-cases.json',import.meta.url)));
export const modes = ['correction','concise','professional'];
export const inputs = cases.flatMap(({id,input})=>modes.map(mode=>({id:id+'-'+mode, input, mode})));
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // Repeats change request order. Each call uses an independent prompt.
  const pass = Number(process.argv[2] || 1);
  if (![1,2,3].includes(pass)) throw new Error('Choose pass 1, 2 or 3');
  const order = pass === 1 ? inputs : pass === 2 ? inputs.toReversed()
    : modes.flatMap(mode => inputs.filter(x => x.mode === mode));
  process.stdout.write(JSON.stringify(order,null,2)+'\n');
}
