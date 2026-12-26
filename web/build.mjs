// Run with Node. Pages remain static HTML so every guide works without JavaScript.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { origin, release, repo, updated, escapeHTML, homeFor, libraryFor } from './shell.mjs';
import { resultsPath } from './content.mjs';
import { home } from './home.mjs';
import { article, articles, linkFor, library, notFound } from './articles.mjs';

const root = new URL('../site/', import.meta.url);
const check = process.argv.includes('--check');
const pages = new Map();
function register(path,html,modified) {
  if (!/^\/(?:[a-z0-9-]+\/)*$/.test(path) || pages.has(path)) throw new Error('Invalid or duplicate path '+path);
  pages.set(path,{html,modified});
}
for (const fr of [false,true]) {
  register(homeFor(fr),home(fr),updated);
  register(libraryFor(fr),library(fr),updated);
  for (const g of articles.filter(a=>a.fr===fr)) register(linkFor(g),article(g),g.modified);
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

for (const [path,{html}] of pages) save(path+'index.html', html);
save('/404.html',notFound());
save('/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...pages].map(([path,{modified}])=>`  <url><loc>${escapeHTML(origin+path)}</loc><lastmod>${modified.slice(0,10)}</lastmod></url>`).join('\n')}
</urlset>`);

const readingList = fr => articles.filter(g=>g.fr===fr)
  .map(g=>`- [${g.title}](${origin+linkFor(g)}): ${g.lead}`).join('\n');
save('/llms.txt',`# Qelvora for Mac

> Qelvora is a free, open-source macOS menu bar app by Cyril Dieumegard. It checks spelling and grammar, rewrites drafts and translates text on demand with a downloaded Ollama model. Its official site is qelvora.app.

## Product and installation

- [Qelvora for Mac](${origin}/): Current version ${release.version} for macOS 14 or later on Apple silicon and Intel.
- [Qelvora en français](${origin}/fr/): Correction, reformulation et traduction locales sur Mac.
- [Install and verify](${origin}/#download): Signed DMG, checksum and setup steps.
- [Release notes](${repo}/releases/tag/v${release.version}): Official files for this version.
- [Swift source code and MIT license](${repo}): The Mac application and website.
- [Ollama requirements](https://docs.ollama.com/macos): A separate local service and model are required.

## How the current version works

The editor does not require capture permissions. Correct selection uses Accessibility and shows a proposed correction. Replace selection is offered when Qelvora can verify the original selection. The separate macOS Service Replace with Qelvora explicitly requests a direct edit. Temporary Copy is off by default. Screen Recording permits a user-requested rectangle with macOS text recognition. Screen results are for review and copying.

Translation targets are English, French, Spanish, German, Italian, Chinese and Japanese. Quality depends on the model. Correction history is optional and off by default. Up to 20 corrections can be saved locally. Disabling history leaves previous entries in place. Translations and setup samples are excluded.

Qelvora checks Ollama model details before sending text and rejects remote or unverifiable models. Local edits can run offline after setup. Downloads and update checks use the network. The site measures visits and actions such as download clicks. The examples are recorded. The website does not submit user drafts.

## Recorded examples

- [Qwen 2.5 1.5B vs Qwen3 4B Instruct on Mac](${origin}/blog/best-local-llms-for-writing/#model-test): Same Qelvora Correct setting on 24 drafts, 24 faulty sentences and 24 clean controls. Both models repeated their 72 results in reverse order. The Qwen 2.5 3B setup suggestion was outside this test.
- [Choisir un modèle Ollama pour le français](${origin}/fr/guides/modele-ia-local-correction-francais/#model-test): Sorties comparées sur 72 textes. Les deux modèles testés et la version 3B suggérée n’ont pas tous la même licence.
- [Reproduce the model comparison](${repo}/tree/main/web/evaluation/models): Original cases, model digests, scoring method and 288 recorded responses.

- [Qwen3 4B proofreading test](${origin+resultsPath(false)}): 24 corrections, four translations and a separate follow-up on four mixed-language messages, with original inputs and outputs.
- [Résultats et méthode en français](${origin+resultsPath(true)}): Une phrase a changé de langue pendant la correction.
- [Reproduction instructions](${repo}/tree/main/web/evaluation): Swift runner and scoring script.
- [Ollama rewriting tests](${origin}/blog/best-prompts-local-llm-text-correction/#editing-modes): 24 drafts in two languages. Compare three writing modes for literal details and language changes. Two separate French follow-ups are included.
- [Garder le français avec Ollama](${origin}/fr/guides/prompts-correction-reformulation-ollama/#french-prompt): Consigne testée, exemples relus et sorties en JSON.

- [Offline Mac grammar checkers](${origin}/blog/offline-grammar-checkers-mac/#test): What macOS and Harper flagged, and what Qelvora changed in 12 faulty and 12 clean English inputs.
- [Correcteurs pour le français](${origin}/fr/guides/correcteurs-hors-ligne-mac/#test): Alertes de macOS et de Grammalecte et modifications de Qelvora sur douze paires de phrases.
- [Reproduce the paired tests](${repo}/tree/main/web/evaluation/pairs): Source, input hash, tool versions, scoring and limitations.

- [Mac screen OCR and translation](${origin}/blog/translate-screenshot-mac-offline/#ocr-test): Compare 36 OCR readings with translations of 12 typed originals. The gate code O1 became 01 before translation at all three sizes.
- [Traduction de captures sur Mac](${origin}/fr/guides/traduire-capture-ecran-mac/#ocr-test): Comment isoler une erreur de lecture avec les douze mêmes lignes en texte et en image.
- [Reproduce the OCR test](${repo}/tree/main/web/evaluation/screen): The release recognizer runs on generated text in memory without capturing the screen.

## [Mac writing guides](${origin}/blog/)

${readingList(false)}

## [Guides en français](${origin}/fr/guides/)

${readingList(true)}`);
console.log((check ? 'Verified ' : 'Generated ') + pages.size + ' indexable pages, 404, sitemap and llms.txt.');
