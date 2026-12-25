// Run after stapling and appcast generation. The signed files must be final.
import assert from 'node:assert/strict';
import { createHash, createPublicKey, verify } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { release, dmg, repo } from './shell.mjs';

const archiveDir = resolve(process.argv[2] || 'dist');
const feed = readFileSync(new URL('../site/appcast.xml', import.meta.url), 'utf8');
const plist = readFileSync(new URL('../Qelvora/Resources/Info.plist', import.meta.url), 'utf8');
const key = name => {
  const match = plist.match(new RegExp(`<key>${name}</key>\\s*<string>([^<]+)</string>`));
  assert(match, 'Missing Info.plist key ' + name);
  return match[1];
};
const build = key('CFBundleVersion');
assert.equal(release.version, key('CFBundleShortVersionString'));
assert.equal(key('SUFeedURL'), 'https://qelvora.app/appcast.xml');
const rawKey = Buffer.from(key('SUPublicEDKey'), 'base64');
assert.equal(rawKey.length,32);
const publicKey = createPublicKey({format:'jwk',key:{kty:'OKP',crv:'Ed25519',x:rawKey.toString('base64url')}});
const item = feed.match(/<item>([\s\S]+?)<\/item>/)?.[1];
assert(item, 'Missing current release');
for(const [field,value] of Object.entries({version:build,shortVersionString:release.version,minimumSystemVersion:key('LSMinimumSystemVersion')})) {
  assert(item.includes(`<sparkle:${field}>${value}</sparkle:${field}>`), field);
}
const enclosures = [...item.matchAll(/<enclosure\s+([^>]+)>/g)];
assert(enclosures.length>0);
const seen = new Set();
for (const [,text] of enclosures) {
  const attrs = Object.fromEntries([...text.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
  const from = attrs['sparkle:deltaFrom'];
  if (from) assert(/^\d+$/.test(from) && Number(from)<Number(build),'Unexpected source build');
  const name = from ? `Qelvora${build}-${from}.delta` : `Qelvora-${release.version}.dmg`;
  assert(!seen.has(name),'Duplicate asset '+name);
  seen.add(name);
  assert.equal(attrs.url,from?`${repo}/releases/download/v${release.version}/${name}`:dmg);
  const contents = readFileSync(resolve(archiveDir, name));
  assert.equal(contents.length,Number(attrs.length),name+' length');
  const signature = Buffer.from(attrs['sparkle:edSignature'],'base64');
  assert(verify(null,contents,publicKey,signature),name+' Sparkle signature');
  if (!from) {
    assert.equal(contents.length,release.bytes);
    assert.equal(createHash('sha256').update(contents).digest('hex'),release.sha256);
  }
  console.log('Verified',name,contents.length,'bytes');
}
assert(seen.has('Qelvora-'+release.version+'.dmg'),'No full package');
console.log('Version, build, download URL, SHA-256 and Sparkle signatures agree.');
