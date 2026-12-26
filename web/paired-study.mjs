import { readFileSync } from 'node:fs';
import { score, overlap } from './evaluation/pairs/score.mjs';
import { sample, table } from './content.mjs';
import { repo, icon, escapeHTML as escape } from './shell.mjs';

export const pairRevision = '2026-12-26T02:00:56+01:00'; // c32e154, recorded test and protocol.
export const pairData = '/data/mac-proofreading-pairs-0.1.28.json';
const record = JSON.parse(readFileSync(new URL('../site'+pairData,import.meta.url)));
const totals = score(record.cases);
const spellingAPI = 'https://developer.apple.com/documentation/appkit/nsspellchecker';
export const grammalecte = 'https://www.grammalecte.net/';
const harper = 'https://writewithharper.com/docs/harperjs/node';

export const pairMetadata = fr => ({
  anchor:'test', files:[pairData],
  license:repo+'/blob/c32e1546b3adb7a2c40747fc2cfa90a966367d75/LICENSE',
  name:fr ? 'Correction sur Mac · 24 paires de phrases avec Qwen3 4B et des correcteurs locaux' :
    'Mac proofreading · 24 sentence pairs with Qwen3 4B and local checkers',
  description:fr ? '24 phrases fautives et leurs 24 témoins corrects en français et en anglais. Alertes du service macOS, de Grammalecte en français et de Harper en anglais, avec les réponses intégrales de Qelvora 0.1.28.' :
    '24 sentences with errors and 24 clean controls in English and French. Ranges flagged by the macOS service, Harper in English and Grammalecte in French, plus complete outputs from Qelvora 0.1.28.'
});

function reading(row,key,fr) {
  const flags=row.test[key];
  if (flags.some(flag=>overlap(row,flag)&&flag.restores)) return fr?'Proposé':'Suggested';
  if (flags.some(flag=>overlap(row,flag))) return fr?'Signalé':'Flagged';
  if (flags.length) return fr?'Ailleurs':'Elsewhere';
  return fr?'Aucune alerte':'No alert';
}

function examples(rows,other,fr) {
  const labels = fr ?
    {typo:'Quatre fautes de frappe',agreement:'Quatre erreurs d’accord',context:'Quatre mots mal choisis'} :
    {typo:'Four typing errors',agreement:'Four agreement errors',context:'Four words in the wrong context'};
  return Object.entries(labels).map(([key,title])=>{
    const group = rows.filter(r=>r.group===key);
    const items = group.map(row=>{
      const before=row.input.slice(0,row.start);
      const after=row.input.slice(row.start+row.error.length);
      const id='trial-'+row.id;
      return `<li>
          <div class="trial"><span id="${id}-line">${escape(before)}<strong>${escape(row.error)}</strong>${escape(after)}</span>
          <button type="button" class="js-only text-link" data-copy="${id}" aria-describedby="${id}-line">${icon('copy')}<span>${fr?'Copier':'Copy'}</span></button></div>
          <dl class="trial-info">
            <div><dt>${fr?'Attendu':'Expected'}</dt><dd>${escape(row.expected)}</dd></div>
            <div><dt>macOS</dt><dd>${reading(row,'mac',fr)}</dd></div>
            <div><dt>${other}</dt><dd>${reading(row,'other',fr)}</dd></div>
          </dl>
        </li>`;
    });
    return `<details class="contents pair-set" id="pair-${key}">
        <summary>${title} ${icon('chevron')}</summary>
        <ol>${items.join('\n        ')}</ol>
      </details>`;
  }).join('\n      ');
}

export function pairedTest(fr) {
  const lang = fr?'fr':'en';
  const rows = record.cases.filter(r=>r.id.startsWith(lang));
  const info = totals.find(r=>r.lang===lang);
  const other = fr?'Grammalecte':'Harper';
  const changed = rows.find(r=>r.control.qelvora!==r.reference);
  if(info.exact!==12 || info.unchanged!==11 || info.mac.anyControl || info.other.anyControl) {
    throw Error('Review the new pairs before publishing a different result');
  }
  const overview=table(fr?'Douze phrases avec une erreur chacune':'Twelve sentences with one intended error each',
    fr?['Service','Mot signalé','Correction proposée']:['Checker','Target flagged','Matching suggestion'],[
      ['macOS',info.mac.target+' / 12',info.mac.proposal+' / 12'],
      [other,info.other.target+' / 12',info.other.proposal+' / 12']
    ]);
  const links=`<a href="${pairData}" download>${fr?'Les 24 paires et les réponses (JSON)':'All 24 pairs and outputs (JSON)'}</a> · <a href="${record.protocol}">${fr?'Reproduire le test sur GitHub':'Reproduce the test on GitHub'}</a>`;
  return fr?`
      <h2 id="test">Que repèrent les correcteurs sur douze phrases françaises ?</h2>
      <p>Nous avons soumis une fois les mêmes phrases au service de vérification de macOS, à Grammalecte et à Qelvora. Après les douze phrases fautives, nous leur avons présenté les douze phrases corrigées, une à une. Les textes sont fictifs et les corrections attendues ont été écrites avant le test.</p>
      <p>Pour les quatre fautes de frappe, macOS et Grammalecte proposent le mot attendu. Pour « Les clients on reçu le colis », Grammalecte propose « ont » et le service macOS ne signale rien sur cette machine. Qelvora avec Qwen3 4B Instruct renvoie « Les clients ont reçu le colis. »</p>
      ${overview}
      <p>Un mot compte comme signalé si une alerte couvre au moins un de ses caractères. Une correction compte comme proposée si l’une des suggestions suffit à retrouver la phrase attendue. Dans « La liste des invités restent confidentielle », Grammalecte signale « confidentielle ». La correction visée porte sur « restent », qui doit devenir « reste ».</p>
      <p><strong>Qelvora renvoie une phrase entière.</strong> En mode Correct, les douze réponses correspondent exactement aux références. En revanche, sur les douze phrases déjà justes, le modèle en a modifié une. Aucune des douze n’a déclenché d’alerte dans les deux autres services.</p>
      ${sample(escape(changed.reference),escape(changed.control.qelvora),'Réponse','Phrase correcte')}
      <p>« De lundi » peut désigner un message précis. « Du lundi » peut suggérer une habitude. Si tu viens de corriger une simple faute de frappe, relis aussi les mots voisins avant de valider.</p>
      <h2 id="cases">Refaire l’essai, phrase par phrase</h2>
      <p>Le mot en gras est la cible. « Proposé » indique que la correction attendue figure dans les suggestions. « Signalé » indique une alerte sur la cible sans la correction exacte. « Ailleurs » indique une alerte sur une autre partie de la phrase.</p>
      ${examples(rows,other,fr)}
      <p class="source-note">Le 26 décembre 2026 sur macOS 26.6.2, nous avons interrogé les fonctions d’orthographe et de grammaire de <a href="${spellingAPI}">NSSpellChecker</a> en français. Nous n’avons pas pu confirmer la prise en charge grammaticale du français sur cette configuration. L’essai ne couvre ni Apple Intelligence ni les correcteurs propres à chaque éditeur.</p>
      <p class="source-note">Nous avons utilisé le module Python de <a href="${grammalecte}">Grammalecte 2.3.0</a> avec les réglages français par défaut et les suggestions orthographiques activées, ainsi que le moteur de Qelvora 0.1.28 avec Ollama 0.40.26. Ces exemples choisis ne suffisent pas à classer les outils. Pour l’anglais, consulte <a href="/blog/offline-grammar-checkers-mac/#test" hreflang="en">les douze essais incluant Harper</a>.</p>
      <p>${links}</p>`:`
      <h2 id="test">What did the checkers catch in twelve English sentences?</h2>
      <p>We ran the same sentences once through the macOS checking service, Harper and Qelvora. First we submitted twelve sentences with errors. We then sent the twelve corrected sentences as separate requests. We wrote these examples and the expected corrections before running the test.</p>
      <p>Both macOS and Harper offered the expected word for all four typing errors. In “The clients received there package,” Harper suggested “their” and the macOS service returned no alert on this machine. Qelvora with Qwen3 4B Instruct returned “The clients received their package.”</p>
      ${overview}
      <p>A flag counts if it overlaps at least one character in the target word. A matching suggestion means that applying one of the choices alone produces the expected sentence. A different suggestion can still be useful.</p>
      <p><strong>Qelvora returns a whole sentence.</strong> In Correct mode, all twelve outputs matched the references exactly. It also changed one of the twelve sentences that were already correct. The two other services returned no alerts on the twelve clean inputs.</p>
      ${sample(escape(changed.reference),escape(changed.control.qelvora),'Output','Clean input')}
      <p>The train still leaves at eight. The writer may prefer the shorter version. If you ask for a spelling fix, check the words around it before accepting a complete replacement.</p>
      <h2 id="cases">Try the same sentences yourself</h2>
      <p>The bold word marks the target. “Suggested” means one proposal gave the exact correction. “Flagged” means an alert covered the target without the expected suggestion.</p>
      ${examples(rows,other,fr)}
      <p class="source-note">On December 26, 2026 we called <a href="${spellingAPI}">NSSpellChecker</a> for spelling and grammar in English on macOS 26.6.2. Language services and dictionaries differ. We did not test Apple Intelligence or individual editors.</p>
      <p class="source-note">We used <a href="${harper}">harper.js 3.2.0</a> locally in plain text with the American dialect, and Qelvora 0.1.28 with Ollama 0.40.26. This small, hand-picked set cannot establish a general ranking. See the <a href="/fr/guides/correcteurs-hors-ligne-mac/#test" hreflang="fr">French sample with Grammalecte</a> for twelve different examples.</p>
      <p>${links}</p>`;
}
