import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {spec, translations} from './inputs.mjs';

export const inputHash = createHash('sha256').update(readFileSync(new URL('lines.json',import.meta.url))).digest('hex');
const nfc = value => (value || '').normalize('NFC');

// A time may be localized correctly and still fail this literal comparison.
export function preserves(text,row) {
  return row.details.every(item => {
    const literal = item.replace(/[.*+?^\${}()|[\]\\]/g,'\\$&');
    return new RegExp('(?:^|[^\\p{L}\\p{N}])' + literal + '(?=$|[^\\p{L}\\p{N}])', 'u').test(nfc(text));
  });
}

export function build(reads, rendered) {
  const calls = translations(reads);
  assert.equal(calls.length,rendered.length);
  const output = new Map();
  rendered.forEach((row,i)=>{
    const {id,input,translateTo} = calls[i];
    assert.equal(row.id,id);
    assert.equal(row.input,input,id);
    assert.equal(row.translateTo,translateTo,id);
    assert(!output.has(id),id);
    // Do not publish a machine path or an error message.
    const value = row.output || null;
    assert(value === null || typeof value === 'string');
    output.set(id, value);
  });
  const cases = spec.cases.map(row=>({
    ...row,
    target:row.id.startsWith('en') ? 'french' : 'english',
    fromText:output.get(row.id+'-0'),
    images:reads.filter(r=>r.id===row.id).map(r=>({
      px:r.px,width:r.width,height:r.height,read:r.text || null,
      translated:output.get(row.id+'-'+r.px) || null
    }))
  }));
  return {inputSHA256:inputHash, font:spec.font, padding:spec.padding, cases};
}

export function score(data) {
  assert.equal(data.inputSHA256,inputHash);
  assert.equal(data.font,spec.font);
  assert.equal(data.padding,spec.padding);
  assert.deepEqual(data.cases.map(({id,input,details})=>({id,input,details})),spec.cases);
  for (const row of data.cases) {
    assert.equal(row.details.length,2);
    assert(preserves(row.input,row));
    assert.equal(row.target,row.id.startsWith('en')?'french':'english');
    assert.deepEqual(row.images.map(r=>r.px),spec.pixels);
    for (const r of row.images) {
      assert(Number.isSafeInteger(r.width) && r.width>0 && Number.isSafeInteger(r.height) && r.height>0);
      assert(!r.translated || r.read);
    }
  }
  const n = data.cases.length;
  const count = f => data.cases.filter(f).length;
  return {
    lines:n, direct:count(r=>r.fromText), directDetails:count(r=>preserves(r.fromText,r)),
    sizes:spec.pixels.map((px,i)=>({
      px, reads:count(r=>r.images[i].read),
      identical:count(r=>nfc(r.images[i].read)===nfc(r.input)),
      ocrDetails:count(r=>preserves(r.images[i].read,r)),
      outputs:count(r=>r.images[i].translated),
      translatedDetails:count(r=>preserves(r.images[i].translated,r))
    }))
  };
}
