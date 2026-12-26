import { escapeHTML as escape, icon, writingStudy } from './shell.mjs';
import { sample, table } from './content.mjs';
import { labels, recording, recordingPath, totals } from './evaluation/recording.mjs';

const promptPath=fr=>fr ? '/fr/guides/prompts-correction-reformulation-ollama/' : '/blog/best-prompts-local-llm-text-correction/';

// Individual observations from the first pass. The synthetic drafts, model
// outputs and language labels come from the same file as the aggregate table.
const en = {
  email:['professional','When a time changes format',
    '“4 pm” became “4 p.m.”. The deadline stayed the same, but a search for the exact string would miss it. Both Correct and More professional fixed “attachements”. If you only want the spelling fix, Correct keeps the original wording around it.'],
  supportTone:['concise','A shorter answer can sound colder',
    'Jo and the ticket number survived. The opening lost “I know”, and “no refund guaranteed” sounds like a policy notice. For this reply, More professional kept the acknowledgement and the limit on what the agent could promise.'],
  supportCheck:['concise','Look for the reason behind a request',
    'The exchange is still pending and the date is intact. The shorter message drops why the customer should send the photo. Retain “to review it” if the customer needs to understand what happens next.'],
  notes:['correction','Does a task read like a promise?',
    'The note “Mia to send” became “Mia will send”. That can sound like a commitment. If Mia has yet to accept the action, label it “Proposed owner” before editing. Both versions correctly leave the launch unapproved.'],
  teams:['concise','Try two placeholders before your first shared review',
    'This revision kept the brackets, the condition and the request to wait. Compare it with a version that drops “may”. Even if both placeholders match, a definite shipping date needs a separate decision by the person responsible.'],
  founders:['concise','Check the unit behind a number',
    'The figures 50 and 12 are still there, but “teams” disappeared. An investor could read them as individual users. Put the unit back before sharing the update. A count without its unit can pass a literal check.'],
  developers:['correction','Check a command-line flag character by character',
    'All three editing modes gave the same first result here. The verb now agrees with “flag”, the option still begins with two hyphens and the path still ends in a slash. Keep the actual command outside the selection.'],
  issue:['correction','When fixing spelling hides the bug',
    'Both labels now say “Connect”. The proposed edit removes the information needed to reproduce the defect. Keep the observed and expected strings on separate lines outside the paragraph you send for proofreading.'],
  release:['concise','Keep the frequency of an intermittent bug',
    'The version number and operating system both survived. The word “sometimes” disappeared. Restore it when the distinction between an intermittent failure and a failure on every export matters to the reader.'],
  codingPrompts:['concise','Compare what is allowed to change',
    'The edit drops the repeated “please” and keeps the test target and the file that must stay untouched. Check the verb next to each file name as well. A request to edit both files would pass a name-only check.'],
  discord:['correction','Verify the mention and the channel together',
    'The model changed “is” to “are”. It also kept the @ before Mia and the # before the channel. In Discord, check who the client actually resolves the mention to before posting. A text preview cannot show that.'],
  alternative:['professional','Watch who is expected to confirm',
    'The draft asks whether Noah has confirmed the room. The rewrite asks the recipient to confirm its availability with Noah. Those are different tasks even though the name and room are unchanged. Use the original question when the distinction matters.']
};

const frenchExamples = {
  email:['correction','Corriger un verbe en gardant l’heure',
    'Le modèle remplace « pouvais » par « pouvait » et conserve la demande à Ana avant 16 h. Avec More professional, le même message est ressorti en anglais. Pour cette simple faute d’accord, la première correction suffit.'],
  supportTone:['direct','Exprimer de l’empathie sans promettre un remboursement',
    'Le texte garde le numéro du ticket et la réserve sur le remboursement. Le geste proposé se limite à rouvrir le dossier. Cette version vient du test direct dans Ollama. Le mode More professional avait changé de langue pour ce même brouillon.'],
  supportCheck:['concise','Vérifier le motif de la demande',
    'Le modèle conserve la référence et la date limite, mais retire « pour étudier la demande ». Si le client risque d’interpréter l’envoi de la photo comme une validation automatique, garde cette précision.'],
  notes:['concise','Distinguer une tâche d’une décision',
    'La première puce garde le nom et l’échéance. Dans la seconde, « non encore donné » indique bien que le lancement reste en attente. Avant de partager le compte rendu, préfère une formulation directe comme « Le client doit encore approuver le lancement. »'],
  teams:['direct','Repérer une promesse dans un verbe',
    'Les deux champs et la condition sont présents. Pourtant, « nous expédions » est plus affirmatif que « nous pourrions expédier ». Si l’équipe attend encore une décision, rétablis le conditionnel avant de remplacer les champs.'],
  founders:['direct','Distinguer les inscriptions des ventes',
    'Le texte conserve les 50 équipes invitées, les 12 inscriptions et l’incertitude sur les futures clientes. Une relecture qui remplace « inscrites » par « clientes » fausserait le bilan même si les deux nombres restent exacts.'],
  developers:['correction','Vérifier une option et un chemin',
    'Le verbe passe au singulier. Les deux tirets de --dry-run et la barre finale de docs/fr/ restent à leur place. Pour contrôler ce point sur ton exemple, cherche les deux chaînes exactes dans la sortie avant de réintégrer la phrase.'],
  issue:['correction','Quand la correction masque le défaut',
    'Le bouton erroné « Conect » devient « Connexion ». L’anomalie réelle disparaît. Dans un rapport de bug, place le libellé constaté et le libellé attendu sur deux lignes séparées, puis corrige uniquement les étapes de reproduction.'],
  release:['concise','Conserver le fait qu’un problème est corrigé',
    'La version et macOS 14 sont toujours là, mais le résultat décrit la panne sans dire qu’elle a été réparée. Pour une note de version, garde un verbe qui signale le changement, par exemple « Correction de la perte intermittente du dernier dossier d’export sur macOS 14. »'],
  codingPrompts:['direct','Garder le fichier à exclure dans la consigne',
    'Les deux noms de fichiers sont intacts, mais « Laissé » est fautif. Une version relue peut dire « Ajoute un test du cas vide dans ListView.swift. Ne modifie pas App.swift. » La seconde phrase rend la limite explicite.'],
  discord:['correction','Relire le pseudo et le nom du salon',
    'La correction remplace « est » par « sont » et conserve @Mia et #design-review. Dans Discord, confirme ensuite que le pseudo pointe vers la bonne personne. Une chaîne de caractères correcte ne suffit pas à vérifier le destinataire.'],
  alternative:['direct','Vérifier que la question reste ouverte',
    'La réponse porte toujours sur la confirmation de la salle B-12 par Noah. Le modèle n’a pas répondu à la question à la place de Noah. Pour savoir si la salle est disponible, consulte le calendrier ou la personne responsable.']
};


// Preserve Markdown line-end spaces from the raw answer through HTML source trimming.
const quote = (value,lang)=>`<span class="test-line" lang="${lang}">${escape(value).replace(/ (?= *\n)/g,'&#32;')}</span>`;

function modeTable(fr, lang) {
  const title=fr ? (lang==='fr'?'12 textes français, chacun soumis trois fois':'12 textes anglais, chacun soumis trois fois') :
    (lang==='fr'?'12 French drafts, three runs each':'12 English drafts, three runs each');
  const headers=fr ? ['Mode','Langue conservée','Deux éléments intacts'] : ['Mode','Same language','Both details intact'];
  const rows=totals.filter(row=>row.language===lang).map(r=>[
    r.mode==='direct'?(fr?'Consigne directe dans Ollama':'Direct Ollama prompt'):`<span lang="en">${labels[r.mode]}</span>`,
    `${r.keptLanguage} / ${r.answers}`, `${r.keptBoth} / ${r.answers}`
  ]);
  return table(title,headers,rows);
}

function results(fr) {
  const prompt=`<blockquote id="french-line" lang="fr">${escape(recording.directPrompt)}</blockquote>
      <p><button type="button" class="button js-only" data-copy="french">${icon('copy')}<span>${fr?'Copier la consigne':'Copy French prompt'}</span></button></p>`;
  const links=`<a href="${recordingPath}" download>${fr?'Télécharger les 288 sorties (JSON)':'Download all 288 outputs (JSON)'}</a> · <a href="${recording.protocol}">${fr?'Reproduire les essais sur GitHub':'Reproduce the runs on GitHub'}</a>`;
  return fr ? `
      <h2 id="french-prompt">Garder le français avec Qwen3 4B Instruct</h2>
      <p>Pour une faute d’accord, commence par <strong>Correct</strong>. Pour revoir le ton, vérifie la langue avant de copier. Dans notre essai, <strong>More professional</strong> a renvoyé de l’anglais pour 11 des 12 textes français à chacun des trois passages.</p>
      <p>Si le résultat change de langue, garde l’original. Pour essayer la consigne ci-dessous, ouvre une nouvelle conversation directement dans Ollama avec <code>qwen3:4b-instruct</code>. Colle la consigne, laisse une ligne vide, puis ajoute le brouillon. Dans l’éditeur de Qelvora, colle uniquement ton texte.</p>
      ${prompt}
      <p>Dans l’essai direct, les 36 réponses sont restées en français. L’une d’elles contenait pourtant une <a href="/fr/guides/reformuler-prompt-assistant-code/#recorded-edit">erreur de grammaire</a>. Relis aussi les engagements. Dans <a href="/fr/guides/redaction-ia-locale-equipe-mac/#recorded-edit">un message d’équipe</a>, « nous pourrions expédier » est devenu « nous expédions ».</p>
      <h2 id="editing-modes">Qu’est-ce qui reste intact après une reformulation ?</h2>
      <p>Nous avons préparé 12 paires de brouillons fictifs. Pour chaque texte, nous avons choisi à l’avance deux éléments à repérer tels quels, par exemple un nom et une heure. Nous avons relu la langue de chaque réponse séparément.</p>
      ${modeTable(true,'fr')}
      ${modeTable(true,'en')}
      <p><strong>Shorter</strong> a gardé les deux éléments dans les 72 sorties et a raccourci le texte dans 62 cas. Pourtant, 12 des 36 sorties de ce mode en français sont passées en anglais. Même avec la bonne langue, vérifie le sens. Le <a href="/fr/guides/notes-version-mac/#recorded-edit">résumé d’une correction de bug</a> a perdu la mention de sa résolution.</p>
      <p>Une différence de typographie suffit à changer le décompte. En anglais, « 4 pm » est devenu « 4 p.m. » sans modifier l’heure. À l’inverse, remplacer « Conect » par un autre mot <a href="/fr/guides/rediger-issue-github/#recorded-edit">efface le libellé à signaler</a>.</p>
      <h2 id="protocol">Reproduire les essais</h2>
      <p>Le 26 décembre 2026, le moteur de Qelvora 0.1.28 a traité les mêmes textes trois fois avec Ollama 0.40.26 et Qwen3 4B Instruct. Après les trois premiers modes, nous avons ajouté deux essais sur les seuls brouillons français, avec More natural puis avec une consigne envoyée directement à Ollama. Seul ce dernier essai se déroule hors de Qelvora.</p>
      <p>Les répétitions portent sur les mêmes 24 brouillons. Le choix du modèle, des textes et de la consigne influence le résultat. Les deux contrôles du tableau ne mesurent ni la qualité du style ni l’exactitude de toute la phrase.</p>
      <p>${links}</p>` : `
      <h2 id="editing-modes">What survived a rewrite in 24 drafts?</h2>
      <p>We ran 12 English drafts and 12 French counterparts through three Qelvora modes, three times each. For every draft we chose two details in advance, such as a name and a deadline. We checked for the original strings and reviewed the language of each answer separately.</p>
      ${modeTable(false,'en')}
      <p><strong>Shorter</strong> kept both details in all 36 English outputs and reduced the character count in 33. In one <a href="/blog/private-ai-writing-for-founders-macos/#recorded-edit">pilot update</a>, it kept the numbers but dropped the word “teams”. In a <a href="/blog/github-issues-release-notes-ai-writing/#recorded-edit">bug report</a>, Correct fixed a typo in the quoted label that the developer needed to see.</p>
      <p>Literal checks can also flag harmless changes. In the <a href="/blog/local-llm-email-assistant-mac/#recorded-edit">email example</a>, “4 pm” became “4 p.m.”. It was still the same deadline.</p>
      <h2 id="french-prompt">When a French draft comes back in English</h2>
      <p>In each pass, More professional returned English for 11 of the 12 French drafts. We followed up with More natural and a separate French prompt sent directly to the same local model.</p>
      ${modeTable(false,'fr')}
      <p>For a simple French spelling or agreement fix, try <strong>Correct</strong> first. To try the alternative wording below, start a fresh conversation in Ollama with <code>qwen3:4b-instruct</code>. Paste the prompt, a blank line and the original French draft. In Qelvora’s editor, paste just the draft.</p>
      ${prompt}
      <p>All 36 direct replies were in French. The wording still needed review. One reply changed a tentative shipping date into a firmer commitment, even though the two placeholders were intact.</p>
      <h2 id="protocol">Reproduce this comparison</h2>
      <p>The December 26, 2026 runs used the Qelvora 0.1.28 engine with Ollama 0.40.26 and Qwen3 4B Instruct. We tested Correct, Shorter and More professional in both languages. The two follow-ups only used the French drafts. Only the direct prompt ran outside Qelvora.</p>
      <p>The sample contains 24 hand-picked, fictional drafts. Repeating the same drafts checks consistency. These counts do not measure overall writing quality or predict results with other models.</p>
      <p>${links}</p>`;
}

export function withWritingEvidence(guide) {
  const {fr,key}=guide;
  if(key==='prompts') return {...guide,modified:writingStudy,body:guide.body+results(fr),
    dataset:{
      anchor:'editing-modes', files:[recordingPath],
      name:fr ? 'Qwen3 4B Instruct · 288 réponses à 24 brouillons' : 'Qwen3 4B Instruct · 288 responses to 24 drafts',
      description:fr ? 'Trois modes de Qelvora 0.1.28, trois passages sur 24 textes français et anglais, puis deux essais complémentaires sur les 12 textes français. Les réponses incluent la langue observée.' :
        'Three Qelvora 0.1.28 modes, three passes over 24 English and French drafts, plus two follow-ups on the 12 French drafts. The responses include reviewed language labels.'
    },
    topics:guide.topics+' Qwen3 4B Instruct qwen3:4b-instruct '+(fr?'rester en français traduction involontaire langue réponse anglais':'keep original language French rewrite preserve names')};
  const story=(fr?frenchExamples:en)[key];
  if(!story) return guide;
  const [mode,heading,note]=story;
  const lang=fr?'fr':'en';
  const record=recording.cases.find(c=>c.id===key+'-'+lang);
  const edited=record.outputs[mode][0];
  const source=mode==='direct'?'Ollama':'Qelvora 0.1.28';
  const label=mode==='direct'?'Ollama':`<span lang="en">${labels[mode]}</span>`;
  const anchor=mode==='direct'?'french-prompt':'editing-modes';
  const action=mode==='direct'?'Voir la consigne française testée':fr?'Comparer les modes sur 24 textes':'Compare the modes on 24 drafts';
  const added=`
      <h2 id="recorded-edit">${escape(heading)}</h2>
      ${sample(quote(record.input,lang),quote(edited.text,edited.language),label,fr?'Brouillon':'Draft')}
      <p>${escape(note)}</p>
      <p class="byline">${fr?'Premier essai':'First run'} · ${source} · Qwen3 4B Instruct · <a href="${promptPath(fr)}#${anchor}">${action}</a></p>`;
  // A later editorial correction to a guide should keep its own timestamp.
  const modified = Date.parse(guide.modified) > Date.parse(writingStudy) ? guide.modified : writingStudy;
  return {...guide, modified, body:guide.body+added};
}
