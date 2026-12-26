import { packet, path, scores } from './evaluation/models/recording.mjs';
import { tags } from './evaluation/models/trials.mjs';
import { model, table, researchLicense } from './content.mjs';
import { escapeHTML as escape, icon, repo } from './shell.mjs';

export const modelRevision='2026-12-26T13:37:21+01:00'; // 75c9119, both runs and scoring.
const version='75c9119f0150bf3778b7ec4baa3fc21347467018';
const method=repo+'/tree/'+version+'/web/evaluation/models';
const small=model(tags[0],'Qwen 2.5 1.5B');
const large=model(tags[1],'Qwen3 4B Instruct');
const suggested=model('qwen2.5:3b','Qwen 2.5 3B');
const rowsById=new Map(packet.cases.map(t=>[t.id,t]));

export const modelMetadata=fr=>({
  anchor:'model-test',files:[path],license:repo+'/blob/'+version+'/LICENSE',
  name:fr?'Qwen 2.5 1.5B et Qwen3 4B sur Mac · 72 textes de correction':'Qwen 2.5 1.5B and Qwen3 4B on Mac · 72 proofreading inputs',
  description:fr?'Deux passages par modèle avec Qelvora 0.1.28. Les 72 textes comprennent 24 messages, 24 phrases fautives et 24 témoins corrects. Références et réponses en français et en anglais.':
    'Two passes per model in Qelvora 0.1.28 on 24 drafts, 24 sentences with errors and 24 clean controls. English and French inputs, references and outputs.'
});

function examples(fr,group,title,ids) {
  const items=ids.map(id=>{
    const row=rowsById.get(id);
    const key='model-'+id;
    const lang=row.lang==='mixed'?'':` lang="${row.lang}"`;
    const display=text=>`<dd class="test-line"${lang}>${escape(text)}</dd>`;
    return `<li>
          <div class="trial"><span class="test-line" id="${key}-line"${lang}>${escape(row.input)}</span>
            <button class="js-only text-link" type="button" data-copy="${key}" aria-describedby="${key}-line">${icon('copy')}<span>${fr?'Copier':'Copy'}</span></button>
          </div>
          <dl class="sample">
            <dt>Qwen 2.5 1.5B</dt>${display(row.results[tags[0]][0].text)}
            <dt>Qwen3 4B</dt>${display(row.results[tags[1]][0].text)}
            <dt>${fr?'Référence':'Reference'}</dt>${display(row.reference)}
          </dl>
        </li>`;
  });
  return `<details class="contents pair-set" id="models-${group}">
        <summary>${title} ${icon('chevron')}</summary>
        <ol>${items.join('\n        ')}</ol>
      </details>`;
}

export function modelStudy(fr){
  const labels=fr?
    ['Français','Anglais','Bilingues','24 messages','Avec faute','Témoins']:
    ['French','English','Mixed','All drafts','With errors','Controls'];
  const cells=scores.map((row,i)=>[labels[i],...row.map(({exact,n})=>exact+' / '+n)]);
  const summary=table(fr?'Résultats identiques à la référence au premier passage':'Exact matches on the first pass',
    [fr?'Série':'Set','Qwen 2.5 1.5B','Qwen3 4B'],cells);
  const focus=fr
    ? examples(true,'grammar','Accord, temps et phrase déjà correcte',['sample-fr3','fault-fr07','control-fr07','control-fr01'])
    : examples(false,'grammar','Word choice, spelling and clean sentences',['sample-en3','fault-en09','control-en09','control-en07']);
  const mixed=examples(fr,'bilingual',fr?'Les quatre messages bilingues':'All four mixed-language messages',
    ['sample-mix1','sample-mix2','sample-mix3','sample-mix4']);
  const lead=fr ? `
      <h2 id="model-test">Qwen 2.5 1.5B ou Qwen3 4B pour corriger un texte ?</h2>
      <p>Pour relire des messages en français et en anglais, commence par ${large} si ton Mac peut le faire tourner. Il a reproduit exactement <strong>20 des 24 références</strong>, contre 13 pour ${small}. Sur « On a oublier le fichier joint », le petit modèle a supprimé l’auxiliaire. Qwen3 a proposé « On a oublié le fichier joint ».</p>
      <p>Nous avons utilisé <strong>Correct</strong> dans le moteur de Qelvora 0.1.28. Après les 24 messages, chaque modèle a reçu 24 phrases contenant une faute, puis les 24 mêmes phrases déjà corrigées. Ces phrases témoins servent à vérifier si le modèle laisse intact un texte déjà correct.</p>
      ${summary}
      <p>Une apostrophe droite à la place d’une apostrophe courbe suffit à manquer la référence. C’est la seule différence pour deux messages avec la version 1.5B et trois avec la version 4B. Sur les quatre messages bilingues, la version 1.5B a traduit une partie du texte quatre fois, la version 4B une fois.</p>
      <p>Le temps du verbe peut aussi changer. À partir de « Nous partons à huit heures », la version 1.5B donne « Nous partirons à huit heures ». À l’inverse, la version 4B transforme « votre message de lundi » en « votre message du lundi ». Ouvre les exemples pour comparer les sorties et copier les textes de départ.</p>` : `
      <h2 id="model-test">Qwen 2.5 1.5B or Qwen3 4B for proofreading?</h2>
      <p>For English and French drafts, start with ${large} if it runs comfortably on your Mac. It matched <strong>20 of 24 references</strong> exactly. ${small} matched 13. The smaller model left “Your going to need ticket #381” unchanged. Qwen3 fixed “Your” to “You're” and kept the ticket number.</p>
      <p>We used <strong>Correct</strong> in the Qelvora 0.1.28 engine. After the 24 drafts, we gave each model 24 sentences with one intended correction each, then the same 24 sentences already corrected. These clean controls check whether the model leaves good writing alone.</p>
      ${summary}
      <p>A straight apostrophe in place of a curly one counts as a difference. That alone explains two misses for 1.5B and three for 4B in the draft set. The small model translated part of all four mixed-language messages. The 4B model did so once.</p>
      <p>A change can be harmless. “May 12” and “12 May” mean the same thing. But 1.5B also added “o’clock” while missing the difference between “everyday” and “every day”. Open the examples to compare the full output or copy a draft into your editor.</p>`;
  const tail=fr?`
      <p>Les 72 entrées proviennent de nos deux essais précédents. Nous avions déjà vu les résultats de Qwen3. En inversant l’ordre, chaque modèle a rendu ses 72 réponses à l’identique. Ce deuxième passage vérifie la répétabilité. La famille du modèle et sa taille varient ensemble. Ces exemples ne suffisent pas pour prévoir les résultats sur d’autres textes.</p>
      <p><a href="${path}" download>Voir les 288 réponses et les références en JSON</a> · <a href="${method}">Reproduire le test sur Mac</a></p>
      <h2 id="model-licenses">Quelle version télécharger ?</h2>
      <p>Les deux modèles testés sont proposés sous Apache 2.0. Le téléchargement représente environ 986 Mo pour ${small} et 2,5 Go pour ${large}. Pour essayer le plus petit, lance <code>ollama pull qwen2.5:1.5b</code> dans le Terminal, puis utilise <strong>Refresh</strong> dans Qelvora. La taille du fichier ne mesure ni la mémoire nécessaire ni le temps de réponse.</p>
      <p>Sous 16 Go de mémoire, Qelvora propose par défaut ${suggested} (environ 1,9 Go), un troisième modèle absent du test. Sa <a href="${researchLicense}">licence de recherche</a> prévoit de demander une licence pour un usage commercial. Vérifie le nom complet du modèle avant de choisir.</p>`:`
      <p>These 72 inputs come from our earlier tests. We had seen the Qwen3 results before. Both models repeated all 72 of their answers in reverse order. The second pass checks repeatability. Model family and size both change, so we cannot isolate the effect of size or predict results on other writing.</p>
      <p><a href="${path}" download>Download all 288 responses and references as JSON</a> · <a href="${method}">Reproduce the test on a Mac</a></p>
      <h2 id="model-licenses">Which model tag should I download?</h2>
      <p>Both tested models carry the Apache 2.0 license. ${small} is about 986 MB to download. ${large} is about 2.5 GB. To try the smaller build, run <code>ollama pull qwen2.5:1.5b</code> in Terminal, then choose <strong>Refresh</strong> in Qelvora. File size alone cannot tell you how much memory you need or how long a correction will take.</p>
      <p>On a Mac with less than 16 GB of memory, Qelvora suggests ${suggested}, about 1.9 GB to download. This third model was outside the test. Its <a href="${researchLicense}">research license</a> covers research and evaluation and calls for a license request for commercial use. Check the full model tag before choosing.</p>`;
  return [lead,focus,mixed,tail].join('\n      ');
}
