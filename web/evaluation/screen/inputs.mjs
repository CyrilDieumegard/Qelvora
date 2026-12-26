import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';

export const spec = JSON.parse(read(new URL('lines.json',import.meta.url)));
export function translations(reads) {
  const records = [];
  let i = 0;
  for (const px of [0, ...spec.pixels]) {
    for (const row of spec.cases) {
      let input = row.input;
      if (px !== 0) {
        const recognition = reads[i++];
        assert(recognition && recognition.id === row.id && recognition.px === px);
        input = recognition.text;
      }
      if (input) {
        const translateTo = row.id.startsWith('en') ? 'french' : 'english';
        records.push({id: row.id + '-' + px, input, translateTo});
      }
    }
  }
  assert.equal(i, reads.length);
  return records;
}
