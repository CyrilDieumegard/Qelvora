import { model, sample, table, resultsPath, modelTestPath } from './content.mjs';
import { modelRevision } from './model-study.mjs';
import { screenStudy, screenRevision, screenMetadata } from './screen-study.mjs';
import { evaluation } from './evaluation.mjs';
import { pairedTest, pairMetadata, grammalecte } from './paired-study.mjs';
import { repo, guideRevision, editingRevision, bilingualEdition as published } from './shell.mjs';

// The comparisons use the vendors' stated requirements, never inferred test scores.
const mac = 'https://docs.ollama.com/macos';
const apple = 'https://support.apple.com/en-us/121115';
const spelling = 'https://support.apple.com/guide/mac-help/typing-suggestions-correct-mistakes-mac-mchlp2299/mac';
const spellingFR = 'https://support.apple.com/fr-fr/guide/mac-help/mchlp2299/mac';
const ltApp = 'https://languagetool.org/mac-desktop';
const ltHelp = 'https://help.languagetool.org/hc/en-us/articles/39254499343383-Where-can-I-access-the-LanguageTool-Writing-Assistant';
const ltServer = 'https://dev.languagetool.org/http-server';
const history = repo+'/blob/v0.1.28/Qelvora/Workflow/CorrectionCoordinator.swift';
const antidote = 'https://www.antidote.info/fr/antidote-12';
const requirements = antidote+'/compatibilites/mac';
const web = 'https://www.antidote.info/fr/antidote-web';
const grammarly = 'https://support.grammarly.com/hc/en-us/articles/115000091011-Can-I-use-Grammarly-offline';

function comparison(fr) {
  return table(fr?'Comment chaque outil intervient sur Mac':'How each Mac tool checks text',
    fr?['Outil','Usage','À prévoir']:['Tool','When to use it','What to plan for'], [
      [`<a href="${fr?spellingFR:spelling}">macOS</a>`,
        fr?'Vérifier les mots pendant la frappe dans une app compatible.':'Flag spelling issues as you type in a supported app.',
        fr?'La grammaire dépend de la langue et de la région.':'Grammar support varies by language and region.'],
      [`<a href="${grammalecte}">Grammalecte</a>`,
        fr?'Vérifier un texte en français et consulter les explications.':'Get grammar and spelling feedback in French.',
        fr?'Choisir l’extension pour LibreOffice ou le module Python selon son usage.':'Choose the LibreOffice extension or the Python package.'],
      ['<a href="https://writewithharper.com/">Harper</a>',
        fr?'Relire un texte anglais sans modèle génératif.':'Get local feedback in English without a generative model.',
        fr?'Choisir la version de bureau ou une extension adaptée à son éditeur.':'Choose the desktop version or an extension for your editor.'],
      ['<a href="https://refine.sh/">Refine</a>',
        fr?'Voir des suggestions pendant la frappe avec un modèle intégré.':'See as-you-type suggestions with a bundled model.',
        fr?'Vérifier la compatibilité de son Mac et de ses applications.':'Check Mac and app compatibility for the workflow you use.'],
      ['<a href="https://gramboapp.com/offline-grammar-checker">Grambo</a>',
        fr?'Corriger localement avec une app pour puce Apple.':'Run an offline AI checker on Apple silicon.',
        fr?'L’éditeur indique macOS 14 ou plus récent et une période d’essai.':'The vendor lists macOS 14 or later and a trial.'],
      [`<a href="${fr?'/fr/':'/'}">Qelvora</a>`,
        fr?'Relire à la demande, choisir son modèle Ollama ou traduire une zone de l’écran.':'Check on demand, select an Ollama model or translate a screen region.',
        fr?'Installer Ollama et un modèle. Relire avant de coller.':'Install Ollama and a model. Review the proposed text before pasting.']
    ], {shortLabels:true});
}

export function fieldGuides(fr) {
  const sources = fr
    ? 'Comparaison des fonctions annoncées par les éditeurs, consultées le 26 décembre 2026. Les liens du tableau ouvrent les sources. L’essai ci-dessous porte sur trois moteurs locaux accessibles gratuitement.'
    : 'Feature comparison based on vendor documentation checked December 26, 2026. Each name links to the source. The separate test below covers three freely available local engines.';
  return {
    evaluation: evaluation(fr),
    macSpelling: {
      date:published, modified:editingRevision, group:'Proofreading',fr, related:['spelling','bilingual','alternatives'],
      slug:fr?'activer-correcteur-orthographique-mac':'turn-on-spell-check-mac',
      title:fr?'Comment activer le correcteur d’orthographe sur Mac ?':'How do I turn on spell check on my Mac?',
      search:fr?'Activer le correcteur orthographique sur Mac':'Turn on spell check and fix autocorrect on Mac',
      lead:fr?'Ouvre Réglages Système → Clavier → Entrée de texte → Modifier. Choisis les langues à vérifier. Si une seule app pose problème, regarde son menu Édition.':'Open System Settings → Keyboard → Text Input → Edit. Pick the spelling languages. If only one Mac app misses typos, check its Edit menu.',
      topics:'Apple Pages macOS TextEdit autocorrect spell check not working red underline dictionnaire langue orthographe automatique ne fonctionne plus clavier',
      body:fr?`
      <h2>Une faute passe inaperçue dans une seule app</h2>
      <p>Dans un nouveau document TextEdit, écris « Je réponds à votre messsage. » avec trois s. Dans Édition → Orthographe et grammaire, demande une vérification du document. Essaie ensuite la même faute dans l’application qui te pose problème.</p>
      ${table('Ce que le test permet de distinguer',['Observation','Réglage à vérifier'],[
        ['Le mot est souligné.','Le correcteur le repère déjà. Fais un clic en maintenant Contrôle pour voir les propositions.'],
        ['Le mot se répare tout seul.','La correction automatique est active. Tu peux la couper si tu préfères choisir les modifications.'],
        ['Seul TextEdit réagit.','Ouvre le menu Édition de la seconde app. Elle peut utiliser son propre correcteur.'],
        ['Les mots français sont tous soulignés.','Choisis temporairement le français comme seule langue et recommence le test.']
      ])}
      <h2 id="pages">Comment vérifier l’orthographe dans Pages sur Mac ?</h2>
      <p>Dans Pages, ouvre <strong>Édition → Orthographe et grammaire</strong>. Coche « Vérifier la grammaire et l’orthographe », puis choisis « Vérifier le document maintenant ». Tu peux relire un texte déjà écrit, même si le remplacement automatique est désactivé.</p>
      <p>Reprends « messsage » dans un document d’essai. Appuie sur <kbd>⌘</kbd> et la touche point-virgule pour passer au mot signalé suivant. Maintiens Contrôle en cliquant sur le mot pour examiner les suggestions. Si Pages ignore un terme par erreur, vérifie la liste « Mots ignorés » sous Pages → Réglages → Correction automatique. Le <a href="https://support.apple.com/fr-fr/guide/pages/tanf3d8c3e49/mac">guide d’Apple pour Pages</a> explique comment le retirer de la liste.</p>
      <h2>Activer ou désactiver le remplacement automatique</h2>
      <p>Dans le réglage Clavier indiqué en haut de cette page, active « Corriger l’orthographe automatiquement » pour laisser macOS remplacer les mots. Si tu veux garder la main dans un éditeur particulier, change aussi l’option dans son menu Orthographe et grammaire.</p>
      <p>Un nom propre revient souvent ? Après avoir vérifié sa graphie, fais un clic avec Contrôle et choisis « Mémoriser l’orthographe ». Pour une exception limitée à ce document, utilise « Ignorer l’orthographe ».</p>
      <h2>Vérifier le français et l’anglais</h2>
      <p>Dans le menu Orthographe des réglages de saisie, choisis Configurer. Sélectionne les deux langues. Compare « Merci pour votre message » et <span lang="en">“Thank you for your message.”</span> dans deux paragraphes distincts. La vérification grammaticale dépend de la langue et de la région.</p>
      <p>Pour savoir quoi attendre du correcteur, <a href="/fr/guides/correcteurs-hors-ligne-mac/#test">compare les alertes de macOS et de Grammalecte</a> sur les mêmes phrases.</p>
      <p>Les intitulés peuvent varier avec macOS. Consulte les <a href="${spellingFR}">réglages décrits par Apple</a> pour ta version.</p>
      <h2>Le mot existe, mais la phrase reste fausse</h2>
      <p>« Envoi » est juste dans « Merci pour votre envoi ». Dans « Je vous envoi le devis », le verbe doit s’écrire « envoie ». Pour ce genre de doute, sélectionne la phrase entière et utilise <a href="/fr/guides/orthographe-mots-contexte-mac/">la correction en contexte</a>. Qelvora intervient à ta demande et nécessite un modèle Ollama installé sur le Mac.</p>`:`
      <h2>Test the same typo in two apps</h2>
      <p>In a blank TextEdit document, type “Thanks for the messsage.” Keep the extra s. Under Edit → Spelling and Grammar, run Check Document Now. Try the same sentence in the app where checking stopped working.</p>
      ${table('How to interpret the result',['What happens','Where to look'],[
        ['The word has a red underline.','Spell check already found it. Control-click the word to see suggestions.'],
        ['The extra s disappears.','Autocorrect is replacing mistakes as you type. Turn it off if you want to approve each change.'],
        ['Only TextEdit flags the word.','Check the second app’s Edit menu and preferences. It may have its own checker.'],
        ['Every French word is underlined.','Choose French alone as the spelling language and repeat the test.']
      ])}
      <h2 id="pages">How do I check spelling and grammar in Apple Pages?</h2>
      <p>In Pages, open <strong>Edit → Spelling and Grammar</strong>. Enable “Check Grammar With Spelling” and run “Check Document Now”. This lets you review an existing draft with autocorrect turned off.</p>
      <p>Try “messsage” in a disposable document. Press <kbd>Command</kbd> and the semicolon key to jump to the next flagged word. Control-click it to see suggestions. If Pages skips a word you previously ignored, open Pages → Settings → Auto-Correction and review Ignored Words. <a href="https://support.apple.com/guide/pages/check-spelling-tanf3d8c3e49/mac">Apple’s guide to spelling in Pages</a> shows how to remove a word from that list.</p>
      <h2>Turn automatic replacements on or off</h2>
      <p>In the Keyboard settings above, look for “Correct spelling automatically.” Enable it to replace mistakes as you type. If you prefer to review each edit in one particular app, check the same option under Spelling and Grammar in that app.</p>
      <p>If a surname keeps getting flagged, verify the spelling first. Control-click it and choose Learn Spelling for future documents or Ignore Spelling for this one.</p>
      <p><a href="/blog/offline-grammar-checkers-mac/#test">Compare macOS and Harper on the same twelve sentences</a> to see which words each checker flagged.</p>
      <h2>Check English and French together</h2>
      <p>In the Spelling menu under Text Input, choose Set Up and select both languages. Type “Thank you for your message” and <span lang="fr">“Merci pour votre message.”</span> in separate paragraphs. The grammar check is a separate option. Availability varies by language and region.</p>
      <p>Menu wording can vary by system version. See <a href="${spelling}">Apple’s spelling settings</a> for the controls on your Mac.</p>
      <h2>The word is valid but the sentence is wrong</h2>
      <p>“Your” is right in “your ticket” and wrong in “Your going to need a ticket.” For this kind of mistake, try a <a href="/blog/local-spell-checker-llm-mac/">check with the full sentence</a>. With Qelvora, you choose what to review and when. You need Ollama and a downloaded model.</p>`
    },
    alternatives: {
      date:published, modified:guideRevision, group:'Proofreading',fr, related:['compare','evaluation','offline'],
      dataset:pairMetadata(fr),
      slug:fr?'correcteurs-hors-ligne-mac':'offline-grammar-checkers-mac',
      title:fr?'Quel correcteur hors ligne choisir sur Mac ?':'Which offline grammar checker fits your Mac?',
      search:fr?'Correcteurs hors ligne sur Mac · 12 exemples en français':'Offline grammar checkers for Mac · 12 examples',
      topics:'Grammarly LanguageTool Harper Refine Grambo Grammalecte NSSpellChecker macOS Ollama Qwen3 local open source gratuit système alternatives fautes témoin French English',
      lead:fr?'Compare six outils pour Mac. Découvre les résultats de macOS, de Grammalecte et de Qelvora sur 12 phrases en français, avec et sans faute.':'Compare six Mac tools. See what macOS and Harper flagged and how Qelvora edited 12 English sentences, each with a clean version.',
      body:fr?`
      <h2>Commencer dans son éditeur</h2>
      <p>Dans une application compatible, ouvre Édition → Orthographe et grammaire. Active la vérification pendant la frappe. Saisis une faute de frappe puis une erreur d’accord. Si les deux sont repérées et si tu comprends la correction, tu as peut-être déjà tout ce qu’il te faut.</p>
      <p><a href="#test">Voir les douze phrases françaises et les résultats</a></p>
      ${comparison(true)}
      <p class="source-note">${sources}</p>
      <p>Si les fautes ne sont soulignées que dans certaines apps, <a href="/fr/guides/activer-correcteur-orthographique-mac/">vérifie les réglages du clavier et de l’éditeur</a> avant de changer de logiciel.</p>
      ${pairedTest(true)}
      <h2 id="languagetool">Peut-on utiliser LanguageTool hors ligne ?</h2>
      <p>Les pages officielles donnent deux indications à distinguer. Le <a href="${ltHelp}">centre d’aide</a> évoque un usage hors ligne de l’application de bureau. La <a href="${ltApp}">FAQ pour Mac</a> précise qu’une connexion est nécessaire aux vérifications avancées. Avant de partir en voyage, essaie la fonction dont tu as besoin sur une phrase inédite, une fois hors ligne.</p>
      <p>Pour un usage technique, le <a href="${ltServer}">serveur local de LanguageTool</a> traite les textes sur ta machine avec ses règles de base. Les règles d’IA du service en ligne en sont exclues. Qelvora utilise, lui, un modèle de langue local et te propose une phrase à relire.</p>
      <h2>Choisir entre suggestion et réécriture</h2>
      <p>Harper est open source et ne demande pas de grand modèle de langue. Refine annonce une vérification pendant la frappe. Avec Qelvora, tu déclenches la correction sur la phrase choisie. Le modèle propose un texte complet, qu’il faut comparer à l’original.</p>
      <p>Le code de Qelvora est sous licence MIT. Le modèle a sa propre licence et prend de la place sur le disque. Si ta priorité est de comprendre une règle d’accord, compare aussi <a href="/fr/guides/alternative-antidote-mac/">les outils linguistiques d’Antidote</a>.</p>
      <h2>Essayer un message que tu pourrais envoyer</h2>
      ${sample('Les deux pièces jointe ne sont pas définitives.', 'Les deux pièces jointes ne sont pas définitives.', 'Référence', 'Brouillon')}
      <p>Vérifie l’accord, puis regarde si la négation est restée. Relance la vérification sur la phrase correcte. Un outil qui la réécrit sans nécessité peut te coûter du temps. Pour l’usage hors ligne, refais l’essai une fois les téléchargements terminés et Internet coupé.</p>
      <p><a href="${grammarly}">Grammarly indique avoir besoin d’une connexion</a>. Avant de choisir <a href="/fr/guides/alternative-grammarly-mac/">une alternative à Grammarly</a>, vérifie son fonctionnement dans l’application où tu rédiges tes messages.</p>`:`
      <h2>Try the built-in check first</h2>
      <p>In an app that supports it, open Edit → Spelling and Grammar and enable checking as you type. Enter a misspelled word and a sentence with a wrong verb. If the editor catches what matters and gives you a useful suggestion, you may already have enough.</p>
      <p><a href="#test">See the twelve English examples and results</a></p>
      ${comparison(false)}
      <p class="source-note">${sources}</p>
      <p>If only one app ignores typos, <a href="/blog/turn-on-spell-check-mac/">check the app and keyboard settings</a> before switching tools.</p>
      ${pairedTest(false)}
      <h2 id="languagetool">Can I use LanguageTool offline?</h2>
      <p>LanguageTool’s <a href="${ltHelp}">help center</a> mentions offline desktop use. The <a href="${ltApp}">Mac product FAQ</a> says advanced checks need an internet connection. Test the feature you rely on with a fresh sentence while disconnected before a trip.</p>
      <p>For technical users, the <a href="${ltServer}">local LanguageTool server</a> supports basic rules. The vendor’s cloud AI rules are excluded. Qelvora uses a local generative model instead and returns a complete edit for you to review.</p>
      <h2>Choose between a suggestion and a full edit</h2>
      <p>Harper is open source and works without a large language model. Refine offers feedback while typing. With Qelvora, you decide when to run a check. A downloaded model returns a complete passage, which makes reviewing the changes important.</p>
      <p>Qelvora is free under the MIT license. Each model has its own license and needs separate disk space. If you frequently edit French and want grammar explanations, also consider <a href="/blog/antidote-alternative-mac-french/">Antidote’s dictionaries and guides</a>.</p>
      <h2>Use the same draft in each app</h2>
      ${sample('The two attachments is not final.', 'The two attachments are not final.', 'Reference')}
      <p>Check that the verb changes and the negative survives. Next, run the corrected version through the tool. Does it leave the sentence alone? To check offline use, repeat with a new sentence after all downloads have finished and your Mac is disconnected.</p>
      <p><a href="${grammarly}">Grammarly requires a connection</a>. Before choosing <a href="/blog/local-grammar-checker-vs-grammarly/">a local alternative to Grammarly</a>, try it in the editor where you usually write.</p>`
    },
    screenTranslation: {
      date:published,modified:screenRevision,dataset:screenMetadata(fr),fr,group:'Translation',related:['translation','discord','capture'],
      slug:fr?'traduire-capture-ecran-mac':'translate-screenshot-mac-offline',
      title:fr?'Traduire une zone de l’écran sur Mac':'Translate text in a screenshot on Mac',
      search:fr?'Traduire une capture d’écran hors ligne sur Mac':'Translate a screenshot offline on Mac with OCR',
      topics:'OCR image screenshot Select screen area Translate original capture écran texte non sélectionnable PDF macOS',
      lead:fr?'Pour traduire une capture hors ligne, ouvre Translate original → Screen area dans Qelvora et choisis la langue. Vérifie les codes dans le texte reconnu.':'To translate a screenshot offline, choose Translate original → Screen area in Qelvora and pick a language. Check the codes in the recognized text.',
      body:fr?`
      <h2>Partir de l’image ou du texte sélectionné</h2>
      <p>Si le texte est sélectionnable, surligne-le et choisis <strong>Translate original → Selected text</strong>. Tu évites ainsi une erreur de reconnaissance. Dans une image, une vidéo en pause ou un PDF numérisé, utilise plutôt une zone de l’écran.</p>
      <ol><li><a href="/fr/guides/installer-ollama-mac/">Installe le modèle</a> et laisse Ollama ouvert. Agrandis le texte si les lettres sont petites.</li>
        <li>Depuis la plume de Qelvora, choisis <strong>Translate original → Screen area</strong> et la langue cible. Autorise l’enregistrement de l’écran si macOS le demande.</li>
        <li>Encadre une seule colonne. Évite les avatars, la barre de menu et les messages voisins.</li>
        <li>Compare le résultat à l’image, puis copie le passage traduit. Qelvora ne modifie pas l’image.</li></ol>
      <h2>Repérer une erreur avant de la traduire</h2>
      <p>Le Mac lit les caractères avant que le modèle ne traduise la phrase. Compare les noms, les horaires et les numéros à l’image. Agrandir le texte peut aider. Dans <a href="#ocr-test">notre essai sur douze lignes</a>, la même confusion a persisté aux trois tailles.</p>
      <h2>Pourquoi le raccourci corrige-t-il le texte ?</h2>
      <p>Par défaut, <kbd>⌥</kbd> <kbd>Espace</kbd> lance une correction de zone. Pour obtenir directement la traduction de l’original, utilise le menu décrit ci-dessus. Le <a href="${history}">code du parcours de capture</a> distingue ces deux actions.</p>
      ${screenStudy(true)}`:`
      <h2>Start with the original words</h2>
      <p>If you can select the text, highlight it and use <strong>Translate original → Selected text</strong>. This avoids recognition errors. For a screenshot, a paused video or a scanned PDF, use screen capture.</p>
      <ol><li><a href="/blog/ollama-setup-writing-assistant-macos/">Download a writing model</a> and leave Ollama running. Zoom in on small type.</li>
        <li>Open the Qelvora feather. Choose <strong>Translate original → Screen area</strong>, then the target language. Allow Screen Recording if macOS asks.</li>
        <li>Draw a rectangle around a single column. Keep avatars, menus and nearby messages out of the box.</li>
        <li>Compare the result with the image, then copy the translated text. The original image stays untouched.</li></ol>
      <h2>Separate recognition errors from translation errors</h2>
      <p>Your Mac reads the text before the model translates it. Compare names, times and numbers with the image. Zooming in can help. In <a href="#ocr-test">our twelve-line test</a>, one mix-up persisted at all three sizes.</p>
      <h2>Why did the shortcut correct my screenshot?</h2>
      <p>By default, <kbd>⌥</kbd> <kbd>Space</kbd> starts a correction. Use the translation menu above to translate the original directly. The <a href="${history}">capture workflow in the app source</a> shows the two separate actions.</p>
      ${screenStudy(false)}`
    },
    intel: {
      modified:modelRevision,
      date:published,fr,group:'Setup',related:['hardware','setup','alternatives'],
      slug:fr?'outils-ecriture-mac-intel':'writing-tools-intel-mac',
      title:fr?'Corriger et reformuler sur Mac Intel':'Writing tools for an Intel Mac',
      search:fr?'Outils d’écriture pour Mac Intel avec Ollama':'Writing tools for Intel Mac without Apple Intelligence',
      topics:'iMac MacBook Pro CPU mémoire Apple Intelligence Apple silicon Sonoma x86',
      lead:fr?'Sur un Mac Intel avec macOS 14 ou plus récent, Qelvora peut utiliser un modèle Ollama sur le processeur. Commence par un message court et un petit modèle.':'On an Intel Mac running macOS 14 or later, Qelvora can use an Ollama model on the CPU. Start small and test one paragraph before committing to a large download.',
      body:fr?`
      <h2>Vérifier le Mac avant de télécharger</h2>
      <p>Dans le menu Pomme, ouvre <strong>À propos de ce Mac</strong>. Note le processeur, la mémoire et la version de macOS. Les <a href="${apple}">Mac compatibles avec Apple Intelligence</a> n’incluent pas les modèles Intel. <a href="${mac}">Ollama prend en charge le processeur x86</a> sous macOS Sonoma 14 et versions ultérieures.</p>
      <p>Sur un système plus ancien, commence par <a href="${spelling}">le correcteur intégré de macOS</a> dans une application compatible. La version actuelle de Qelvora nécessite macOS 14 au minimum.</p>
      <h2>Évaluer le temps d’attente</h2>
      <ol><li>Installe Ollama et Qelvora. Pour limiter le téléchargement, essaie ${model('qwen2.5:1.5b','Qwen 2.5 1.5B')} (environ 986 Mo). Vérifie ses <a href="${modelTestPath(true)}">résultats sur des phrases bilingues</a>.</li>
      <li>Dans <strong>Write or translate</strong>, lance <strong>Correct</strong> sur un court message. La première demande peut inclure le chargement du modèle.</li>
      <li>Recommence avec une deuxième phrase. Observe la réactivité de ton éditeur et la pression sur la mémoire dans le Moniteur d’activité.</li></ol>
      <h2>Si le résultat tarde</h2>
      <p>Essaie une phrase au lieu du fil de discussion complet. Si la saisie devient pénible, réserve le modèle à une relecture finale et garde le correcteur système pour la frappe. Les tailles indiquées sont celles des téléchargements. Nous n’avons pas mesuré la vitesse sur ton processeur.</p>`:`
      <h2>Check compatibility before downloading</h2>
      <p>Open Apple menu → About This Mac. Note the processor, memory and macOS version. Apple’s <a href="${apple}">Apple Intelligence requirements</a> exclude Intel Macs. <a href="${mac}">Ollama supports x86 CPU inference</a> on macOS Sonoma 14 or later.</p>
      <p>On an older operating system, try <a href="${spelling}">the spelling tools built into macOS</a> in a supported editor. The current version of Qelvora requires macOS 14 or later.</p>
      <h2>Find out how long an edit takes on your Mac</h2>
      <ol><li>Install Ollama and Qelvora. Try ${model('qwen2.5:1.5b','Qwen 2.5 1.5B')} (about 986 MB) for a compact download. Check its <a href="${modelTestPath(false)}">edits on bilingual samples</a>.</li>
      <li>In <strong>Write or translate</strong>, run <strong>Correct</strong> on a short paragraph. The first request can include loading the model.</li>
      <li>Run a second sentence and see whether typing in your usual editor still feels comfortable. Check Memory Pressure in Activity Monitor.</li></ol>
      <h2>When corrections feel slow</h2>
      <p>Try one sentence instead of a whole thread. If the editor is sluggish, save the model for a final pass and use the built-in spell checker as you type. Download size measures disk use. We haven’t measured how fast the model runs on your processor.</p>`
    },
    antidote: {
      date:published,modified:editingRevision,fr,group:'Proofreading',related:['grammar','bilingual','evaluation'],
      slug:fr?'alternative-antidote-mac':'antidote-alternative-mac-french',
      title:fr?'Antidote ou Qelvora pour corriger le français ?':'Antidote or Qelvora for French proofreading?',
      search:fr?'Quelle alternative gratuite à Antidote sur Mac ?':'Antidote and Qelvora for French grammar on Mac',
      topics:'Antidote 12 Web essai gratuit free trial dictionnaires accord participe passé langue française French grammar offline',
      lead:fr?'Qelvora corrige gratuitement avec Ollama. Antidote va plus loin pour expliquer les règles, consulter un dictionnaire ou vérifier la typographie.':'Qelvora offers free local edits with Ollama. Choose Antidote if you need dictionaries, typography checks or explanations of French grammar rules.',
      body:fr?`
      <h2>Une faute, deux besoins</h2>
      ${sample('Les photos que j’ai envoyé hier sont floues.', 'Les photos que j’ai envoyées hier sont floues.','Résultat','Brouillon')}
      <p>Le complément direct « que » reprend « les photos » et précède le verbe. Le participe « envoyées » s’accorde donc au féminin pluriel. Dans <a href="${resultsPath(true)}#results">notre essai avec Qwen3 4B</a>, Qelvora a produit la seconde phrase. L’explication de la règle est ajoutée ici. Le mode Correct renvoie le texte corrigé seul.</p>
      <h2>Choisir selon ce qui manque au moment d’écrire</h2>
      <p>Pour retravailler un mail avant de l’envoyer ou traduire une courte réponse, essaie <a href="/fr/#download">Qelvora avec un modèle téléchargé</a>. Le projet est gratuit et open source. Tu dois installer Ollama et vérifier toi-même la proposition.</p>
      <p>Pour explorer les synonymes, contrôler les répétitions ou consulter un guide de langue, regarde <a href="${antidote}">Antidote 12</a>. Ces outils de référence n’ont pas d’équivalent direct dans Qelvora.</p>
      <h2 id="trial">Existe-t-il une version gratuite d’Antidote ?</h2>
      <p>Druide propose un <a href="https://www.antidote.info/fr/essai-gratuit">essai gratuit de 30 jours</a> avec création de compte. Cette offre est limitée dans le temps. Qelvora reste gratuit après l’installation.</p>
      <p>Pour comparer les deux outils, essaie la phrase des photos dans chaque application, puis recommence avec la phrase déjà corrigée. Regarde si l’outil repère la faute, s’il laisse la bonne version intacte et si tu comprends pourquoi « envoyées » prend un s.</p>
      <h2>Peut-on travailler sans connexion ?</h2>
      <p>Il faut distinguer l’application installée et le service en ligne. Les <a href="${requirements}">prérequis d’Antidote 12</a> mentionnent Internet à l’installation et pour certaines fonctions d’abonnement, dont la reformulation. <a href="${web}">Antidote Web</a> demande une connexion permanente. Qelvora peut corriger et reformuler hors ligne une fois Ollama et le modèle installés.</p>
      <p class="source-note">Fonctions documentées par Druide, consultées le 26 décembre 2026. Nous n’avons pas testé la même phrase dans Antidote.</p>`:`
      <h2>One agreement error, two different needs</h2>
      ${sample('<span lang="fr">Les photos que j’ai envoyé hier sont floues.</span>','<span lang="fr">Les photos que j’ai envoyées hier sont floues.</span>','Output')}
      <p>The direct object refers to <span lang="fr">“les photos”</span> and comes before the verb. The French past participle takes the feminine plural ending. Qelvora returned the second sentence in <a href="${resultsPath(false)}#results">our Qwen3 4B run</a>. We added the explanation here. Correct mode returns the edited text alone.</p>
      <h2>What do you need while writing?</h2>
      <p>For a final email edit or a short translation, try <a href="/#download">Qelvora with a downloaded model</a>. It’s a free, open-source Mac app. You need to install Ollama and check the proposed text yourself.</p>
      <p>For dictionaries, repetition filters or language guides, look at <a href="${antidote}" hreflang="fr">Antidote 12</a>. Qelvora has no direct equivalent to those reference tools.</p>
      <h2 id="trial">Can I use Antidote for free?</h2>
      <p>Druide offers a <a href="https://www.antidote.info/en/free-trial">30-day free trial</a> with an account. The offer has a time limit. Qelvora remains free after setup.</p>
      <p>To compare the tools, try the French sentence about the photos in each app. Repeat with the corrected version. Check which tools flag the error, leave the correct sentence alone and help you explain the final “s” in <span lang="fr">“envoyées”</span>.</p>
      <h2>Which features work offline?</h2>
      <p>The <a href="${requirements}" hreflang="fr">requirements for the installed Antidote 12 app</a> list internet access for installation and certain subscription features, including rephrasing. <a href="${web}" hreflang="fr">Antidote Web</a> needs an active connection. Qelvora can correct and rewrite offline once Ollama and the model are installed.</p>
      <p class="source-note">Based on Druide’s product documentation, checked December 26, 2026. We haven’t tested this sentence in Antidote.</p>`
    }
  };
}
