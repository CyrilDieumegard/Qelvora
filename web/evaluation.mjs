import { readFileSync } from 'node:fs';
import { escapeHTML as escape, repo, bilingualEdition, writingStudy } from './shell.mjs';
import { sample, table } from './content.mjs';

const dataURL = '/data/qwen3-4b-qelvora-0.1.28.json';
const followUp = '/data/qwen3-4b-split-0.1.28.json';
const rows = JSON.parse(readFileSync(new URL('../site'+dataURL,import.meta.url)));
const fixes = rows.filter(x=>!x.translateTo);
const translations = rows.filter(x=>x.translateTo);
const matches = x=>x.output === x.reference;
const straight = s=>s.replaceAll('’',"'");
const punctuation = x=>!matches(x) && straight(x.output)===straight(x.reference);
const difference = x=>!matches(x) && !punctuation(x);
const index = Object.fromEntries(rows.map(row=>[row.id,row]));
if (fixes.length !== 24 || translations.length !== 4 || rows.some(x=>!x.output || x.issue) ||
    fixes.filter(matches).length !== 20 || fixes.filter(punctuation).length !== 3 ||
    fixes.filter(difference)[0]?.id !== 'mix1') throw new Error('Review the published evaluation before changing the recorded run.');

function present(row, fr) {
  const label = matches(row) ? (fr ? 'Identique' : 'Exact') : punctuation(row) ? (fr ? 'Apostrophe' : 'Apostrophe') : (fr ? 'Langue modifiée' : 'Language changed');
  const lang = row.id.startsWith('en') ? 'en' : row.id.startsWith('fr') ? 'fr' : '';
  const line = text => `<span class="test-line"${lang ? ` lang="${lang}"` : ''}>${escape(text)}</span>`;
  return [line(row.input),line(row.output),escape(label)];
}

export function evaluation(fr = false) {
  const failed = index.mix1;
  const corrected = fr ? 'Sortie' : 'Output';
  const source = fr ? 'Entrée' : 'Input';
  const headings = [source,corrected,fr ? 'Écart' : 'Match'];
  const part = (prefix,caption) => table(caption, headings,
      fixes.filter(x=>x.id.startsWith(prefix)).map(x=>present(x,fr)));
  const translationTable = table(fr ? 'Traductions directes, sans correction préalable' : 'Direct translations from the original',
    [source,corrected],translations.map(x=>[
      `<span lang="${x.translateTo==='french'?'en':'fr'}">${escape(x.input)}</span>`,
      `<span lang="${x.translateTo==='french'?'fr':'en'}">${escape(x.output)}</span>`
    ]));
  const methodLinks = fr
    ? `<a href="${dataURL}" download>Télécharger les entrées, références et sorties (JSON)</a> · <a href="${repo}/tree/main/web/evaluation">Reproduire le test sur GitHub</a>`
    : `<a href="${dataURL}" download>Download inputs, references and outputs (JSON)</a> · <a href="${repo}/tree/main/web/evaluation">Run the test from GitHub</a>`;
  const original = sample(escape(failed.input),escape(failed.output),corrected,source);
  const tables = [
    part('en',fr ? '10 phrases en anglais' : '10 English sentences'),
    part('fr',fr ? '10 phrases en français' : '10 French sentences'),
    part('mix',fr ? '4 messages bilingues' : '4 mixed-language messages')
  ].join('\n      ');
  return {
    slug:fr ? 'test-correction-qwen3-4b' : 'qwen3-4b-proofreading-test',
    date:bilingualEdition, modified:writingStudy, group:'Models', fr,
    dataset:{
      anchor:'results', files:[dataURL,followUp],
      name:fr ? 'Qwen3 4B Instruct et Qelvora · 24 corrections bilingues' : 'Qwen3 4B Instruct and Qelvora · 24 bilingual proofreading cases',
      description:fr ? 'Entrées, références et réponses de Qelvora 0.1.28 sur 24 textes en anglais, en français ou dans les deux langues. Quatre traductions et un second essai sur huit phrases sont comptés séparément.' :
        'Inputs, references and Qelvora 0.1.28 outputs for 24 English, French and mixed-language texts. Four translations and a follow-up with eight individual sentences are counted separately.'
    },
    title:fr ? 'Qwen3 4B corrige-t-il sans traduire ?' : 'Can Qwen3 4B proofread without translating?',
    search:fr ? 'Test de Qwen3 4B sur 24 textes français et anglais' : 'Qwen3 4B proofreading test in English and French',
    lead:fr ? 'Sur 24 corrections avec Qelvora, 20 correspondent exactement à la référence. Trois diffèrent par une apostrophe. Une phrase a changé de langue.' :
      'Qwen3 4B Instruct matched 20 of 24 references exactly in Qelvora. Three differed only by an apostrophe. One sentence changed languages.',
    topics:'Qwen3:4b-instruct Ollama bilingual proofreading translation test français anglais exemples résultats benchmark',
    related:['bilingual','models','translation'],
    body:fr ? `
      <h2 id="bilingual">Quand la correction devient une traduction</h2>
      <p>Le modèle a corrigé l’accord en français, puis traduit une consigne anglaise déjà correcte. Voici sa réponse en mode <strong>Correct</strong>.</p>
      ${original}
      <p>La référence était « ${escape(failed.reference)} ». Une personne qui vérifie seulement l’accord risque de passer à côté de ce changement de langue.</p>
      <h2 id="split">Et si on corrige les deux phrases séparément ?</h2>
      <p>Nous avons repris les quatre messages bilingues après avoir constaté l’erreur. En une seule sélection, trois messages sur quatre correspondaient à la référence. En envoyant chaque phrase séparément au même modèle, les huit sorties correspondaient mot pour mot aux références. Une fois les espaces et sauts de ligne d’origine rétablis, les quatre messages étaient conformes.</p>
      <p>Dans l’exemple des clés, <span lang="en">« Please check the door. »</span> est resté en anglais. Ce <a href="${followUp}" download>second essai sur huit phrases (JSON)</a> reprend les mêmes cas après coup. Il est exclu du total de 24 et ne permet pas de généraliser à tous les textes bilingues.</p>
      <p>Pour <a href="/fr/guides/correction-francais-anglais-mac/">relire un message bilingue</a>, sélectionne un passage à la fois. Avant de remplacer le texte, relis aussi les passages qui étaient déjà justes.</p>
      <h2 id="method">Ce que mesure ce test</h2>
      <p>Le 26 décembre 2026, un programme Swift a appelé directement le moteur de Qelvora 0.1.28 sur macOS 26.6.2, avec Ollama 0.40.26 et <a href="https://ollama.com/library/qwen3:4b-instruct">qwen3:4b-instruct</a> (0edcdef34593). Chaque entrée fictive a été traitée une fois, à température zéro en correction. Aucun texte personnel, aucune capture et aucune saisie dans l’interface.</p>
      <p>Les 24 références ont été écrites avant le test. Cinq entrées devaient rester intactes. On compare les chaînes sans modifier la casse, les espaces, les retours à la ligne ou la ponctuation. Pour isoler les trois écarts typographiques, on remplace uniquement l’apostrophe courbe par l’apostrophe droite dans les deux chaînes.</p>
      <p>Ces phrases courtes, choisies pour illustrer des difficultés précises, ne mesurent ni la précision générale, ni la vitesse, ni la supériorité d’un modèle. D’autres formulations peuvent convenir. Changer de version ou de modèle peut modifier la sortie.</p>
      <p>${methodLinks}</p>
      <h2 id="results">Les 24 corrections enregistrées</h2>
      ${tables}
      <h2 id="translations">Quatre exemples de traduction</h2>
      <p>Ces demandes ont été lancées séparément en mode traduction. Elles sont exclues du décompte. Dans le premier exemple, le modèle ajoute « m’ » et suppose ainsi que la personne qui écrit recevra les copies. Dans le deuxième, « Ne fermez pas le ticket #481 avant confirmation de Maya » serait plus naturel.</p>
      ${translationTable}
      <p>Pour ton propre essai, compare la consigne, le destinataire et l’échéance avec le texte de départ dans <a href="/fr/guides/traduire-hors-ligne-mac/">le panneau de traduction</a>.</p>
      <p>Pour les reformulations, un autre <a href="/fr/guides/prompts-correction-reformulation-ollama/#editing-modes">essai avec trois modes d’écriture</a> vérifie si la langue, les noms et les dates sont préservés.</p>` : `
      <h2 id="bilingual">The sentence that switched languages</h2>
      <p>The model fixed the French agreement and translated a correct English sentence into French. The request was <strong>Correct</strong>. Here is the full input and output.</p>
      ${original}
      <p>The reference was “${escape(failed.reference)}” A reader who checks just the corrected word might miss that an English-speaking colleague can no longer read the instruction.</p>
      <h2 id="split">What changed when we split the messages?</h2>
      <p>Three of the four mixed-language messages matched the reference in one pass. After spotting the error, we sent each sentence separately to the same model. All eight outputs matched their references. Joining them with the original spaces and line breaks gave four matching messages, including “Please check the door.” in English.</p>
      <p>We chose this follow-up after seeing the first result. The <a href="${followUp}" download>eight separate outputs (JSON)</a> reuse the same material, are excluded from the 24-case count and cannot predict results on other bilingual messages.</p>
      <p>When <a href="/blog/local-spell-checker-french-english-macos/">proofreading a bilingual message</a>, try separate selections for each language. Read the sentences that were already correct before you replace anything.</p>
      <h2 id="method">How the test worked</h2>
      <p>On December 26, 2026, a Swift program called the Qelvora 0.1.28 engine directly on macOS 26.6.2 with Ollama 0.40.26 and <a href="https://ollama.com/library/qwen3:4b-instruct">qwen3:4b-instruct</a> (0edcdef34593). Each synthetic input ran once. Correction used temperature zero. The run excluded the UI, screen recognition and personal documents.</p>
      <p>The 24 references were written before the run. Five inputs were meant to stay unchanged. An exact match requires identical strings, including punctuation, whitespace and line breaks. A second check replaced only curly apostrophes with straight ones on both sides to identify typography-only differences.</p>
      <p>This small set of short, hand-picked cases cannot estimate accuracy on your documents, measure speed or rank models. Other edits can be valid. Different model and app versions may produce different answers.</p>
      <p>${methodLinks}</p>
      <h2 id="results">All 24 recorded corrections</h2>
      ${tables}
      <h2 id="translations">Four translation examples</h2>
      <p>These ran separately in translation mode and are excluded from the count. In the first answer, “m’envoyer” assumes the sender wants the copies sent to them. In the second, a reader might prefer <span lang="fr">“Ne fermez pas le ticket #481 avant confirmation de Maya.”</span></p>
      ${translationTable}
      <p>When you <a href="/blog/local-ai-translation-macos/">translate your own messages</a>, compare the request, recipient and deadline with the source.</p>
      <p>For rewrites, see the separate <a href="/blog/best-prompts-local-llm-text-correction/#editing-modes">comparison of three writing modes</a> for changes to language, names and dates.</p>`
  };
}
