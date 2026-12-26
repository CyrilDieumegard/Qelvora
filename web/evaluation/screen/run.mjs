import {readFileSync} from 'node:fs';
import {translations} from './inputs.mjs';
import {build,score} from './score.mjs';

const read = file=>JSON.parse(readFileSync(file));
const [command,a,b]=process.argv.slice(2);
const print = value=>console.log(JSON.stringify(value,null,2));
switch (command) {
  case 'inputs':
    print(translations(read(a)));
    break;
  case 'combine': {
    const data=build(read(a),read(b));
    score(data);
    print(data);
    break;
  }
  case 'score':
    print(score(read(a || new URL('../../../site/data/mac-screen-translation-0.1.28.json',import.meta.url))));
    break;
  default:
    throw new Error('Use inputs reads.json, combine reads.json messages.json, or score [recording.json]');
}
