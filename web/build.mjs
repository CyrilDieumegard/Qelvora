// Run with Node. Pages remain static HTML so every guide works without JavaScript.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { origin, release, dmg, repo, updated, escapeHTML } from './shell.mjs';
import { home } from './home.mjs';
import { article, articles, linkFor, library, notFound } from './articles.mjs';

const root = new URL('../site/', import.meta.url);
const check = process.argv.includes('--check');
const pages = new Map([['/',home()], ['/blog/',library()]]);
for (const guide of articles) {
  const path = linkFor(guide);
  if (pages.has(path)) throw new Error('Duplicate guide: ' + path);
  pages.set(path,article(guide));
}

function save(path,text) {
  const file = fileURLToPath(new URL(path.slice(1), root));
  const finalText = text.trimEnd().replace(/[ \t]+$/gm, '') + '\n';
  if (check) {
    if (readFileSync(file,'utf8') !== finalText) throw new Error('Stale page ' + path + '. Run npm run build:site.');
  } else {
    mkdirSync(dirname(file),{recursive:true});
    writeFileSync(file, finalText);
  }
}

for (const [path,html] of pages) save(path+'index.html', html);
save('/404.html',notFound());
save('/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...pages.keys()].map(path=>`  <url><loc>${escapeHTML(origin+path)}</loc><lastmod>${updated}</lastmod></url>`).join('\n')}
</urlset>`);
save('/llms.txt',`# Qelvora

> Qelvora is a free, open-source macOS menu bar app for correcting, rewriting and translating text. It uses Ollama and a downloaded text generation model. It can recognize words inside a rectangular screen area with macOS OCR.

## Installation and requirements

- [Qelvora for macOS 14 and later](${origin}/#download)
- [Release ${release.version} for Apple silicon and Intel](${dmg})
- [Swift source, MIT license](${repo})
- [Ollama for Mac](https://ollama.com/download/mac)

The editor works without Accessibility or Screen Recording permission. Select screen area uses Screen Recording and produces a result to copy. ${release.reviewBeforeReplace ? 'Correct selection reads via Accessibility without the clipboard by default. For hidden selections, paste manually, use Services → Correct with Qelvora or enable Settings → Capture → Allow temporary Copy to try the app’s Copy command. Screen capture runs only on request. Selections and screen areas default to correction. Review before replacing an editable selection. Use Write or translate for other writing modes. History is off by default. Enabling it saves up to 20 corrections locally, excluding translations and setup samples. Disabling it preserves earlier entries. Qelvora checks model metadata and rejects remote or unverifiable models.' : 'In version 0.1.27, Correct selection can use the clipboard, replace editable text automatically and fall back to the focused field. Use Write to review a draft first. Up to 20 corrections are stored locally. Choose a downloaded model to avoid remote inference.'}

Translation targets are English, French, Spanish, German, Italian, Chinese and Japanese. Results depend on the selected model. The website shows recorded examples, with no browser-based text submission.

## Writing guides

${articles.map(guide=>`- [${guide.title}](${origin+linkFor(guide)})`).join('\n')}`);
console.log((check ? 'Verified ' : 'Generated ') + pages.size + ' indexable pages, 404, sitemap and llms.txt.');
