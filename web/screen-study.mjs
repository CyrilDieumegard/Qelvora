import { readFileSync } from 'node:fs';
import { sample, table } from './content.mjs';
import { repo, icon, escapeHTML as escape } from './shell.mjs';
import { score } from './evaluation/screen/score.mjs';

export const screenRevision = '2026-12-26T02:20:07+01:00';
export const screenData = '/data/mac-screen-translation-0.1.28.json';
const commit = '4e24d2f08651240f26450a1794111b4fed488cb9';
const protocol = repo+'/tree/'+commit+'/web/evaluation/screen';
const recording = JSON.parse(readFileSync(new URL('../site'+screenData,import.meta.url)));
const totals = score(recording);

export const screenMetadata = fr => ({
  anchor:'ocr-test', files:[screenData], license:repo+'/blob/'+commit+'/LICENSE',
  name:fr ? 'OCR et traduction sur Mac avec Qwen3 4B · 36 images et 12 textes témoins' :
    'Mac screenshot OCR and Qwen3 4B translation · 36 images and 12 typed controls',
  description:fr ? 'Douze lignes fictives en français et en anglais aux corps de 10, 16 et 24 pixels. Lectures OCR et traductions de Qelvora 0.1.28 avec les traductions des textes saisis directement.' :
    'Twelve fictional lines in French and English rendered at 10, 16 and 24 pixels. OCR readings and translations from Qelvora 0.1.28 alongside translations of the original typed lines.'
});

const words = (text,lang) => `<span lang="${lang}">${escape(text)}</span>`;
function tryLines(fr) {
  const source = fr ? 'en' : 'fr';
  const target = fr ? 'fr' : 'en';
  const items = recording.cases.filter(row=>row.id.startsWith(source)).map(row=>{
    const {read,translated} = row.images.find(r=>r.px===16);
    const id = 'ocr-'+row.id;
    return `<li>
          <div class="trial"><span id="${id}-line" lang="${source}">${escape(row.input)}</span>
            <button type="button" class="js-only text-link" data-copy="${id}" aria-describedby="${id}-line">${icon('copy')}<span>${fr?'Copier':'Copy'}</span></button></div>
          ${sample(words(read,source),words(translated,target),fr?'Traduction':'Translation',fr?'Texte lu':'OCR')}
        </li>`;
  });
  return `<details class="contents pair-set" id="ocr-examples">
        <summary>${fr?'Voir les six traductions vers le français à 16 px':'See all six translations into English at 16 px'} ${icon('chevron')}</summary>
        <ol>${items.join('\n        ')}</ol>
      </details>`;
}

export function screenStudy(fr) {
  const example = recording.cases.find(r=>r.id===(fr?'en01':'fr01'));
  const {read,translated} = example.images.find(r=>r.px===16);
  const inputLanguage = fr?'en':'fr';
  const outputLanguage = fr?'fr':'en';
  const highlight = (text,lang) => words(text,lang).replace(/\b[O0]1\b/,'<strong><code>$&</code></strong>');
  const visible = sample(highlight(example.input,inputLanguage),highlight(read,inputLanguage),fr?'Texte lu':'OCR','Image');
  const control = sample(highlight(translated,outputLanguage),highlight(example.fromText,outputLanguage),fr?'Depuis le texte':'From text',fr?'Depuis l’image':'From image');
  const fraction = n => n+' / '+totals.lines;
  const comparison = table(fr?'Les deux détails sont-ils encore présents ?':'Did both details survive?',
    fr?['Source','Après lecture','Après traduction']:['Input','After OCR','After translation'],
    [[fr?'Texte saisi':'Typed',fr?'Sans OCR':'No OCR',fraction(totals.directDetails)],
      ...totals.sizes.map(r=>[r.px+' px',fraction(r.ocrDetails),fraction(r.translatedDetails)])], {shortLabels:true});
  const links = fr ? `<a href="${screenData}" download>Télécharger les lectures et les 48 traductions (JSON)</a> · <a href="${protocol}" hreflang="en">Reproduire l’essai</a>` :
    `<a href="${screenData}" download>Download the readings and all 48 translations (JSON)</a> · <a href="${protocol}">Reproduce the test</a>`;
  return fr?`
      <h2 id="ocr-test">Pourquoi la porte O1 devient-elle 01 ?</h2>
      <p>Sur ce panneau fictif, le code commence par la lettre O. La reconnaissance de texte (OCR) de macOS a lu le chiffre zéro. Nous avons retrouvé la même erreur aux trois tailles testées, en français et en anglais.</p>
      ${visible}
      <p>Nous avons demandé à Qwen3 4B Instruct de traduire la ligne lue sur l’image, puis comparé sa réponse à la traduction du texte saisi directement. Dans les deux cas, le modèle a repris le code qu’il avait reçu.</p>
      ${control}
      <p><strong>À faire avant de copier.</strong> Vérifie les codes dans la source, en particulier les lettres O et I à côté de chiffres. Si le texte est sélectionnable, traduis la sélection. Sinon, recopie la ligne dans l’éditeur et lance la traduction depuis le texte vérifié.</p>
      <h2>Ce que montrent les douze lignes de l’essai</h2>
      <p>Nous avons choisi deux détails par ligne avant l’essai, par exemple « B8 » et « O1 ». Chaque ligne, six en anglais et six en français, a été rendue en image aux trois tailles. Les douze mêmes lignes ont aussi été traduites sans passer par une image.</p>
      ${comparison}
      <p>À chaque taille, huit lectures sur douze reprennent la ligne entière à l’identique. Deux autres ne changent que les apostrophes. La dernière colonne exige une copie exacte des deux détails. Ainsi « 07:40 » devient « 07h40 » en français et échoue au contrôle, alors que l’heure est la même.</p>
      <p>Le sens demande une vérification à part. Dans <span lang="en">« Use lift C3 to get to floor 12 »</span>, le modèle garde « C3 » et « 12 » mais transforme l’ascenseur en escalier, même en partant du texte saisi.</p>
      ${tryLines(true)}
      <p>Pour faire ton propre essai, déplie la liste et encadre seulement la phrase qui précède le bouton « Copier ». Compare ensuite la traduction avec celle du texte copié. La police et la taille affichées dans ton navigateur peuvent donner une lecture différente.</p>
      <p class="source-note">Essai du 26 décembre 2026 avec le lecteur de zone et le moteur de traduction de Qelvora 0.1.28, macOS 26.6.2 et Ollama 0.40.26. Les images ont été créées en mémoire, en Helvetica Neue sur fond blanc. L’essai commence après le découpage de la zone et ne mesure ni la capture de l’écran ni la qualité générale d’une traduction.</p>
      <p>${links}</p>`:`
      <h2 id="ocr-test">Why did gate O1 turn into 01?</h2>
      <p>On this fictional sign, the gate code starts with the letter O. The Mac’s optical character recognition (OCR) read a zero. The same mix-up occurred at all three sizes in both French and English.</p>
      ${visible}
      <p>We compared the Qwen3 4B Instruct translation of the recognized line with the translation of the typed original. In each case the model kept the code it received.</p>
      ${control}
      <p><strong>Before you copy the translation,</strong> check codes in the source, especially an O or I next to a digit. If you can select the text, translate the selection. Otherwise, type the line into the editor and translate the verified words.</p>
      <h2>What happened across all twelve lines?</h2>
      <p>We chose two details to track in each line before running the test, such as “B8” and “O1”. We rendered the same six English and six French lines at three sizes. We also translated each original line directly as text.</p>
      ${comparison}
      <p>At each size, eight readings matched the entire line. Two others changed only apostrophes. The last column requires both details to stay identical. For example, the French rendering of “07:40” as “07h40” misses the literal check even though the time is the same.</p>
      <p>Check meaning separately. In “Use lift C3 to get to floor 12”, the model kept “C3” and “12” but turned the lift into stairs in French. This also happened with the typed input.</p>
      ${tryLines(false)}
      <p>To try this yourself, expand the list and draw around just the sentence before a Copy button. Compare your result with a translation of the copied text. The typeface and size in your browser may give different readings.</p>
      <p class="source-note">Tested December 26, 2026 with the Qelvora 0.1.28 screen area reader and translation engine, macOS 26.6.2 and Ollama 0.40.26. We rendered each line in memory in Helvetica Neue on white. This test starts after cropping. It does not measure screen capture or general translation quality.</p>
      <p>${links}</p>`;
}
