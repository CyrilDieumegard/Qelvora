import { model, sample, screen, table, resultsPath, modelPicker, modelNotice, modelTestPath } from './content.mjs';
import { bilingualEdition, guideRevision } from './shell.mjs';

import { modelStudy, modelRevision, modelMetadata } from './model-study.mjs';
const results = resultsPath(true);
const example = (input,output,label = 'Proposition') => sample(input,output,label,'Brouillon');
const route = '/fr/guides/';
const released = 'https://github.com/CyrilDieumegard/Qelvora/blob/v0.1.28/Qelvora';
const qwen25 = model('qwen2.5:3b','Qwen 2.5 3B');
const qwen3 = model('qwen3:4b-instruct','Qwen3 4B Instruct');
const topics = 'Qwen2.5:3b Qwen 2.5 3B Qwen3:4b-instruct Qwen3 4B Instruct';
const capture = 'Correct selection Accessibilité Accessibility Screen Recording OCR Option Espace ⌥ Space Select screen area Services Allow temporary Copy';
const editor = '<strong lang="en">Write or translate</strong>';

// Keep the English labels that users will see in the Mac app.
const local = {
  setup:{
    modified:guideRevision,
    slug:'installer-ollama-mac',group:'Setup',
    title:'Installer Ollama et Qelvora sur Mac',
    search:'Installer Ollama sur Mac pour corriger ses textes',
    lead:'Installe Ollama puis Qelvora, choisis un modèle local et lance une correction en français. Le premier essai fonctionne sans autoriser la capture de l’écran.',
    topics:topics+' macOS 14 Sonoma DMG Refresh Correct sample démarrage installation',
    related:['hardware','connection','grammar'],
    body:`
      <h2 id="installation">Ouvrir les deux applications</h2>
      <p>Vérifie dans le menu Pomme → À propos de ce Mac que tu utilises au moins macOS 14. Installe <a href="https://ollama.com/download/mac">Ollama pour Mac</a> et ouvre-le. Il exécute le modèle qui va relire ton texte.</p>
      <p><a href="/fr/#download">Télécharge Qelvora</a>, ouvre le fichier DMG et glisse l’application dans Applications. Lance-la depuis ce dossier. Dans la barre des menus, clique sur <a href="${route}qelvora-barre-des-menus-mac/">la plume de Qelvora</a> puis sur <strong>Start here</strong>. Utilise <strong>Refresh</strong> si Ollama vient de démarrer.</p>
      <h2>Choisir le modèle de correction</h2>
      <p>Si tu vois déjà un modèle de génération de texte installé, sélectionne-le. Sinon, clique sur <strong>Download model</strong>. Qelvora propose ${qwen25} (environ 1,9 Go) en dessous de 16 Go de mémoire et ${qwen3} (environ 2,5 Go) à partir de 16 Go.</p>
      <p>${modelNotice(true)} Sur un Mac Intel, vérifie <a href="${route}outils-ecriture-mac-intel/">les contraintes du processeur</a> avant de choisir un gros modèle.</p>
      ${screen('setup-download','Start here propose le téléchargement de Qwen3 4B Instruct, environ 2,5 Go.','All models and downloads donne accès aux autres modèles.',true)}
      <h2>Faire un premier essai</h2>
      <p>Quand <strong>Ready for writing</strong> apparaît, choisis Français puis <strong>Correct sample</strong>. Cet exemple reste hors de l’historique. Pour tester une autre phrase, ouvre ${editor}, saisis le brouillon et clique sur <strong>Correct</strong>.</p>
      ${example('Les documents sont prêt pour lundi.', 'Les documents sont prêts pour lundi.', 'Référence')}
      <p>La proposition doit conserver le jour et accorder « prêts » avec « documents ». Tu peux laisser les autorisations Accessibilité et Enregistrement de l’écran désactivées tant que tu restes dans l’éditeur.</p>
      <h2>Si la liste reste vide</h2>
      <p>Ouvre le Terminal et saisis <code>curl http://127.0.0.1:11434/api/tags</code>. Une liste vide indique qu’Ollama répond mais n’a rien à proposer. Si la connexion échoue, regarde les <a href="${route}ollama-ne-repond-pas-mac/">vérifications de connexion</a>.</p>`
  },
  hardware:{
    modified:modelRevision,
    slug:'modele-ollama-memoire-mac',group:'Models',
    title:'Quel modèle Ollama choisir pour ton Mac ?',
    search:'Modèle Ollama pour Mac selon la mémoire disponible',
    lead:'Qelvora propose Qwen 2.5 3B sous 16 Go de mémoire et Qwen3 4B Instruct à partir de 16 Go. Compare les tailles et copie la commande de téléchargement.',
    topics:topics+' Intel puce Apple RAM mémoire 8 Go 16 Go 32 Go CPU',
    related:['models','intel','connection'],
    body:`
      <h2 id="selector">Trouver le premier modèle à essayer</h2>
      ${modelPicker(true)}
      <h2>Vérifier la mémoire en conditions réelles</h2>
      <p>La taille d’un téléchargement mesure l’espace occupé sur le disque. Il faut aussi de la mémoire pour le modèle en cours d’exécution, le texte et les autres applications. Sur Mac Intel, <a href="https://docs.ollama.com/macos">Ollama utilise le processeur</a>.</p>
      <ol><li>Garde ouverts les logiciels que tu utilises d’habitude.</li><li>Corrige un premier paragraphe, puis un deuxième. Le chargement du modèle peut ralentir la première demande.</li><li>Observe la pression sur la mémoire dans le Moniteur d’activité. Vérifie que tu peux encore écrire confortablement dans ton éditeur pendant la correction.</li></ol>
      <h2>Quand changer de modèle</h2>
      <p>La <a href="${released}/Models/ModelManager.swift">suggestion au démarrage</a> suppose que tu veux faire un premier essai. Si tu as déjà un modèle de texte local, essaie-le avant d’en télécharger un autre.</p>
      <p>Si tu constates un changement de langue ou une négation oubliée, garde l’exemple sans les données personnelles. Teste exactement la même phrase avec le second modèle. Les <a href="${results}#results">24 corrections enregistrées</a> peuvent servir de point de départ.</p>`
  },
  models:{
    modified:guideRevision, dataset:modelMetadata(true),
    slug:'modele-ia-local-correction-francais',group:'Models',
    title:'Quel modèle local pour corriger le français ?',
    search:'Modèle Ollama pour le français · Qwen 1.5B ou 4B ?',
    lead:'Compare Qwen 2.5 1.5B et Qwen3 4B sur Mac à partir de 72 exemples, dont quatre messages bilingues. Vérifie les accords, les changements de langue et les licences.',
    topics:topics+' LLM orthographe français ton accords qwen2.5:1.5b 986 Mo exemple',
    related:['hardware','evaluation','families'],
    body:`
      ${modelStudy(true)}
      <h2>Commencer par les erreurs de tes propres textes</h2>
      <p>Note une erreur que tu fais souvent, une phrase qui devrait rester intacte et une phrase qui contient une contrainte. Retire les informations personnelles. Utilise ces trois entrées dans ${editor} en choisissant <strong>Correct</strong>.</p>
      ${table('Trois vérifications rapides',['Brouillon','Ce qu’il faut vérifier'],[
        ['Les documents sont prêt pour lundi.','L’accord devient « prêts » et le lundi reste inchangé.'],
        ['Le colis n° 482 part vendredi.','Le numéro et la date restent intacts.'],
        ['Nous n’avons pas encore signé le contrat.','La négation et « encore » doivent rester.']
      ])}
      <h2>Choisir deux candidats comparables</h2>
      <p>Pour <a href="${route}qwen-gemma-deepseek-redaction-mac/">comparer Qwen, Gemma et DeepSeek</a> sur ton Mac, note les noms complets et les réglages. Donne la même phrase à chaque modèle dans une nouvelle demande. Vérifie la <a href="${route}modele-ollama-memoire-mac/">mémoire de ton Mac</a> avant de choisir. Commence par le modèle qui laisse assez de mémoire à tes autres applications.</p>
      <h2>Ce que montre l’essai de Qwen3</h2>
      <p>Dans <a href="${results}">notre série de 24 corrections</a>, les dix phrases françaises ont conservé leur sens. Une apostrophe courbe a été remplacée par une droite. Dans un message bilingue, une consigne anglaise a été traduite malgré la demande de correction.</p>
      <p>Pour un texte bilingue, corrige chaque langue séparément. Compare le résultat au message de départ avant de remplacer le texte.</p>`
  },
  families:{
    modified:guideRevision,
    slug:'qwen-gemma-deepseek-redaction-mac',group:'Models',
    title:'Comparer Qwen, Gemma et DeepSeek pour écrire',
    search:'Qwen, Gemma ou DeepSeek pour écrire sur Mac',
    lead:'Compare une version précise de chaque modèle sur la même phrase. Contrôle les négations, le ton, les références et le temps d’attente après chargement.',
    topics:topics+' gemma4:e4b deepseek-r1:7b comparaison LLM local',
    related:['models','prompts','evaluation'],
    body:`
      <h2>Noter la version complète</h2>
      <p>Un nom de famille comme « Qwen » couvre plusieurs tailles. Dans les réglages, relève le nom complet. Notre <a href="${modelTestPath(true)}">test de deux modèles Qwen</a> compare les versions 1.5B et 4B. Pour un autre type de modèle, consulte les fiches de ${model('gemma4:e4b','Gemma 4 E4B')} et de ${model('deepseek-r1:7b','DeepSeek R1 7B')} avant de télécharger quoi que ce soit.</p>
      <h2>Tester le respect du texte</h2>
      ${example('Je peux relire la PR #54 lundi, mais je ne peux pas la valider.', 'La relecture est possible. La validation ne l’est pas. Le lundi et le numéro doivent rester.', 'À vérifier')}
      <p>Commence avec <strong>Correct</strong>. Refuse une proposition qui supprime la négation ou ajoute une explication dans le message. Pour un modèle de raisonnement, vérifie particulièrement que la sortie contient seulement le texte à envoyer.</p>
      <h2>Comparer l’effort de relecture</h2>
      <p>Relève séparément le délai de la première réponse, celui de la suivante et le nombre de retouches que tu ferais avant l’envoi. Refais le test avec <strong>Shorter</strong> pour vérifier que le modèle raccourcit le passage sans effacer la réserve. Vérifie aussi la langue. Dans <a href="${route}prompts-correction-reformulation-ollama/#french-prompt">notre essai avec Qwen3 4B Instruct</a>, ce mode a rendu 12 réponses en anglais sur 36 demandes en français.</p>
      <p>Reprends <a href="${results}#method">les 24 messages de référence</a> avec un autre modèle installé sur ton Mac. Nous n’avons pas mesuré les résultats de Gemma et de DeepSeek.</p>`
  },
  connection:{
    modified:guideRevision,
    slug:'ollama-ne-repond-pas-mac',group:'Setup',
    title:'Ollama ne répond pas sur Mac, que vérifier ?',
    search:'Ollama sur Mac, connexion refusée ou modèle absent',
    lead:'Vérifie que le serveur local répond et qu’un modèle de texte est installé. Si l’exemple fonctionne, teste la sélection dans ton application.',
    topics:'Refresh connexion refusée 127.0.0.1 11434 api/tags localhost liste vide modèle impossible cloud',
    related:['setup','capture','hardware'],
    body:`
      <h2>Relancer la détection</h2>
      <p>Ouvre Ollama sur ce Mac, puis choisis <strong>Start here → Refresh</strong> dans Qelvora. Pour une correction simple, sélectionne un modèle installé et clique sur <strong>Correct sample</strong>. Si tu reçois une proposition en anglais après une demande en français, la connexion fonctionne. Pour une correction en français, commence par <strong>Correct</strong> et consulte <a href="${route}prompts-correction-reformulation-ollama/#french-prompt">les résultats par mode de rédaction</a>.</p>
      <h2>Lire la réponse du serveur local</h2>
      <p>Dans le Terminal, lance <code>curl http://127.0.0.1:11434/api/tags</code>. La commande <a href="https://docs.ollama.com/api/tags">demande la liste des modèles</a> sans transmettre de brouillon.</p>
      ${table('Interpréter le premier résultat',['Résultat','Prochaine action'],[
        ['Connexion refusée','Ouvre Ollama, attends le démarrage et réessaie.'],
        ['Liste models vide','Télécharge un modèle de texte dans Start here.'],
        ['Modèle présent mais refusé','Vérifie que le modèle peut générer du texte et que ses fichiers sont locaux.'],
        ['Une phrase courte passe mais le texte long échoue','Découpe le texte par paragraphe et surveille la mémoire disponible.']
      ])}
      <h2>Quand le modèle fonctionne</h2>
      <p>Essaie « Les fichiers est prêt. » dans l’éditeur. Si la correction apparaît mais que <strong>Correct selection</strong> échoue, vérifie <a href="${route}corriger-texte-selectionne-mac/">l’accès au texte sélectionné</a>. Réinstaller Ollama ne changera pas les droits de l’application source.</p>
      <p>Si une phrase échoue même dans l’éditeur, relève la version de Qelvora, le modèle et le message exact. Pour un signalement, remplace le texte privé par un exemple fictif.</p>`
  },
  menu:{
    slug:'qelvora-barre-des-menus-mac',group:'Setup',
    title:'Retrouver Qelvora dans la barre des menus',
    search:'Qelvora dans la barre des menus de macOS',
    lead:'Après le lancement, cherche la plume près de l’horloge. Elle ouvre l’éditeur, les commandes de capture, les traductions, les réglages et le choix du modèle.',
    topics:capture+' raccourci plume Write or translate',
    related:['setup','capture','connection'],
    body:`
      <h2>Pourquoi aucune fenêtre ne s’ouvre-t-elle ?</h2>
      <p>Qelvora est une application de barre des menus. Lance-la depuis Applications, puis regarde la partie droite de la barre tout en haut de l’écran. Si tu es en plein écran, déplace d’abord le pointeur vers le haut.</p>
      <p>Au premier démarrage, <strong>Start here</strong> permet de vérifier Ollama et de choisir un modèle. Tu peux rouvrir cet assistant depuis la plume. Fermer le brouillon laisse Qelvora disponible.</p>
      <h2>Retrouver la bonne commande</h2>
      ${table('Commandes de la plume',['Besoin','Commande'],[
        ['Écrire ou reformuler','Write or translate'],
        ['Relire une sélection','Correct selection'],
        ['Lire une image','Select screen area ou ⌥ Espace par défaut'],
        ['Traduire sans corriger','Translate original, puis Selected text ou Screen area'],
        ['Vérifier le modèle','Start here ou Settings → Model']
      ])}
      <h2>Quand le raccourci affiche un rectangle</h2>
      <p>Tu as lancé une capture. Appuie sur Échap pour l’annuler. Surligne la phrase dans ton application et utilise <a href="${route}corriger-texte-selectionne-mac/">Correct selection</a>. Si une commande reste indisponible, vérifie le modèle actif et l’autorisation nécessaire dans Settings.</p>
      <p>Pour quitter complètement l’application, choisis <strong>Quit</strong> dans le menu de Qelvora.</p>`
  },
  capture:{
    modified:guideRevision,
    slug:'corriger-texte-selectionne-mac',group:'Setup',
    title:'Corriger le texte sélectionné dans une app Mac',
    search:'Corriger un texte sélectionné sur Mac avec Ollama',
    lead:'Surligne la phrase, ouvre la plume et choisis Correct selection. Relis les changements. Le remplacement est possible si Qelvora peut vérifier la sélection.',
    topics:capture+' Replace selection texte en place presse-papiers',
    related:['screenTranslation','copy','menu'],
    body:`
      <h2 id="choices">Quelle autorisation donner ?</h2>
      ${table('Choisir la source du texte',['Source','Commande','Accès nécessaire'],[
        ['Brouillon','Write or translate','Aucun accès de capture'],
        ['Sélection','Correct selection','Accessibilité'],
        ['Image','Select screen area','Enregistrement de l’écran'],
        ['App avec Services','Correct with Qelvora','Texte transmis par l’app source']
      ])}
      <h2>Faire un essai sans risquer un document</h2>
      <p>Ouvre une note d’essai, écris « Les fichiers est prêt. » et sélectionne la phrase. Choisis <strong>Correct selection</strong>. Qelvora lit normalement la sélection via Accessibilité. Relis le résultat et utilise <strong>Replace selection</strong> uniquement si la sélection est toujours celle que tu voulais corriger.</p>
      <p>Si tu as modifié le brouillon entre-temps, relance la correction sur la nouvelle version. Pour <a href="${route}corriger-sans-copier-coller-mac/">éviter le presse-papiers</a>, essaie d’abord la sélection dans une note de test. Dans un champ en lecture seule, copie le résultat vers un éditeur.</p>
      <h2>Quand l’application masque le texte</h2>
      <p>Colle le passage dans ${editor} ou choisis <strong>Services → Correct with Qelvora</strong> si l’application le propose. Le service distinct <strong>Replace with Qelvora</strong> demande un remplacement direct. Le <a href="${released}/App/QelvoraServiceProvider.swift">code des deux services</a> détaille cette différence.</p>
      <p><strong>Settings → Capture → Allow temporary Copy</strong> permet d’essayer la commande Copier de l’app. Cette option est désactivée par défaut. Un gestionnaire de presse-papiers peut retenir la copie. Si cette méthode a fonctionné, reporte le texte relu manuellement.</p>
      <h2>Pour un texte dans une image</h2>
      <p>Appuie sur <kbd>⌥</kbd> <kbd>Espace</kbd> et encadre une colonne. Compare les mots reconnus avec l’image et copie le résultat. Pour <a href="${route}correcteur-discord-mac/">un message Discord</a>, vérifie les mentions et le nom du salon dans l’application. Pour changer directement la langue, passe par <a href="${route}traduire-capture-ecran-mac/">Translate original → Screen area</a>.</p>`
  },
  spelling:{
    slug:'orthographe-mots-contexte-mac',group:'Proofreading',
    title:'Corriger les mots qui passent le contrôle d’orthographe',
    search:'Repérer les homophones et fautes de sens sur Mac',
    lead:'« Envoi » et « envoie » existent tous les deux. Donne au modèle la phrase entière et vérifie le rôle du mot avant de retenir la correction.',
    topics:'homophones orthographe mots envoi envoie contexte dictionnaire Mac your you’re',
    related:['grammar','bilingual','discord'],
    body:`
      <p>Si les fautes de frappe ne sont plus soulignées, commence par <a href="/fr/guides/activer-correcteur-orthographique-mac/">vérifier les réglages d’orthographe de macOS</a>. Si le mot existe, c’est la phrase qui permet de trancher.</p>
      <h2>Donner au modèle ce qui précède le mot</h2>
      <p>Dans ${editor}, choisis <strong>Correct</strong>. Essaie d’abord la phrase contenant le verbe. Recommence ensuite avec une phrase où le nom est juste.</p>
      ${example('Je vous envoi le devis avant 14 h.', 'Je vous envoie le devis avant 14 h.', 'Résultat')}
      <p>Dans <a href="${results}#results">l’essai avec Qwen3</a>, le modèle a conservé le vouvoiement et l’heure. Dans « Merci pour votre envoi », ajouter un « e » serait une erreur. Vérifie que la seconde phrase reste telle quelle.</p>
      <h2>Refaire le test en anglais</h2>
      <p>Dans <span lang="en">“Your going to need ticket #381.”</span>, le premier mot doit être la contraction de <span lang="en">“you are”</span>. En revanche, dans <span lang="en">“I need your ticket.”</span>, « your » est le bon choix. Le numéro de ticket doit rester identique.</p>
      <h2>Distinguer une faute d’un nom propre</h2>
      <p>Si macOS souligne un nom de produit ou une personne, vérifie la graphie à la source. Pour les mots qui reviennent souvent, regarde les <a href="https://support.apple.com/fr-fr/guide/mac-help/mchlp2299/mac">options du dictionnaire de macOS</a>. Un modèle peut ajouter un accent à un prénom qui n’en a pas.</p>
      <p>Pour une <a href="${route}traduire-capture-ecran-mac/">image</a>, agrandis le texte avant la lecture. Les lettres « rn » peuvent être confondues avec un « m » dès la reconnaissance.</p>`
  },
  bilingual:{
    modified:guideRevision,
    slug:'correction-francais-anglais-mac',group:'Translation',
    title:'Relire un message en français et en anglais',
    search:'Correcteur français et anglais sur Mac avec Ollama',
    lead:'Pour garder les deux langues dans un mail, utilise Correct. Relis chaque passage séparément si le modèle traduit une phrase ou modifie sa ponctuation.',
    topics:'bilingue français anglais tu vous horaires traduction ponctuation',
    related:['evaluation','translation','grammar'],
    body:`
      <h2>Conserver la langue de chaque phrase</h2>
      <p>Un message peut commencer en français et donner une consigne en anglais à une autre équipe. Colle seulement les deux phrases utiles dans ${editor}. Choisis <strong>Correct</strong> et relis aussi la phrase qui ne contenait aucune faute.</p>
      ${example('Merci pour ton aide. <span lang="en">The train leave at 6 pm.</span>', 'Merci pour ton aide. <span lang="en">The train leaves at 6 pm.</span>', 'Résultat')}
      <p>Avec Qwen3 4B Instruct, les deux langues sont restées à leur place dans cet essai. Sur <a href="${route}modele-ia-local-correction-francais/#model-test">la même phrase avec Qwen 2.5 1.5B</a>, la seconde partie est passée en français. Dans <a href="${results}#bilingual">un autre message du même test</a>, une instruction en anglais est passée en français. Dans le <a href="${results}#split">second essai sur les quatre messages</a>, les huit phrases traitées séparément ont toutes conservé leur langue.</p>
      <h2>Garder le niveau de politesse</h2>
      <p>Dans « Tu peux me confirmer la date ? », passer à « Pourriez-vous » modifie la relation avec le destinataire. Pour une simple faute d’accord, garde le mode Correct. Tu peux aussi <a href="${route}correcteurs-hors-ligne-mac/#test">comparer les corrections de trois outils sur douze phrases</a>.</p>
      <p>Si tu souhaites aussi modifier le ton, relis le résultat dans la langue de départ. Dans <a href="${route}prompts-correction-reformulation-ollama/#french-prompt">notre essai avec Qwen3 4B Instruct</a>, <strong>More professional</strong> a rendu 33 réponses en anglais sur 36 demandes en français.</p>
      <h2>Vérifier les délais</h2>
      <p>« Avant 14 h » correspond à <span lang="en">“before 2 pm”</span>. <span lang="en">“At 2 pm”</span> désigne une heure précise. Pour envoyer une seule version dans l’autre langue, passe ensuite à <a href="${route}traduire-hors-ligne-mac/">la traduction du texte corrigé</a>.</p>`
  },
  translation:{
    slug:'traduire-hors-ligne-mac',group:'Translation',
    title:'Traduire un texte hors ligne sur Mac',
    search:'Traduction hors ligne sur Mac avec Ollama',
    lead:'Dans Qelvora, traduis le brouillon ou la correction vers l’une des sept langues proposées. Après téléchargement du modèle, la traduction fonctionne localement.',
    topics:'Translate original Translate corrected text Translate rewritten text Screen area Selected text français anglais allemand espagnol italien chinois japonais',
    related:['bilingual','translationPrivacy','screenTranslation'],
    body:`
      <h2>Utiliser la traduction intégrée à macOS</h2>
      <p>Dans une application compatible, sélectionne le texte, maintiens Contrôle, clique sur la sélection et choisis Traduire. Pour préparer un trajet sans Internet, ouvre Réglages Système → Général → Langue et région → Langues pour la traduction. Télécharge les deux langues, puis active le mode « Sur l’appareil ».</p>
      <p><a href="https://support.apple.com/fr-fr/guide/mac-help/mchldd8b3c15/mac">Apple précise que Siri et Safari passent toujours par Internet</a> pour cette fonction. Pour traduire une version déjà corrigée ou reformulée, ouvre plutôt ton brouillon dans Qelvora.</p>
      <h2>Choisir le texte de départ dans Qelvora</h2>
      <p>Ouvre ${editor}. Saisis le message puis choisis <strong>Translate original</strong>. Les langues cibles sont l’anglais, le français, l’espagnol, l’allemand, l’italien, le chinois et le japonais. La qualité dépend du modèle local et des langues utilisées.</p>
      <p>Après une correction, ouvre <strong>Translate → Translate corrected text</strong>. Après une reformulation, choisis <strong>Translate rewritten text</strong>. Tu peux aussi revenir au brouillon avec <strong>Translate original</strong>.</p>
      ${screen('translate','La traduction française de la phrase anglaise affiche 14 heures pour 2 pm.','Le bouton Correction revient à la version corrigée.',true)}
      <h2>Relire la demande et son destinataire</h2>
      ${example('<span lang="en">Could you send two signed copies by Friday?</span>', 'Pourriez-vous m\'envoyer deux exemplaires signés d\'ici vendredi ?', 'Résultat')}
      <p>Dans <a href="${results}#translations">cet essai</a>, « m’envoyer » ajoute un destinataire implicite. Si les documents doivent aller à une collègue, précise son nom dans le texte de départ. Vérifie le nombre de copies et la date limite.</p>
      <h2>Traduire dans une autre application</h2>
      <p>Sélectionne une phrase, puis choisis <strong>Translate original → Selected text</strong> dans le menu de la plume. Si le texte se trouve dans une image, utilise <a href="${route}traduire-capture-ecran-mac/">Screen area</a>. Pour une traduction confidentielle, vérifie aussi <a href="${route}traduction-locale-confidentialite/">ce qui peut rester dans le presse-papiers</a>.</p>`
  },
  translationPrivacy:{
    slug:'traduction-locale-confidentialite',group:'Privacy',
    title:'Que reste-t-il après une traduction locale ?',
    search:'Confidentialité des traductions locales sur Mac',
    lead:'Qelvora exclut les traductions de son historique. Vérifie aussi la correction qui a précédé la traduction, la copie du résultat et l’app de destination.',
    topics:'données traduction confidentialité historique presse-papiers Ollama modèle cloud',
    related:['translation','privacy','screenTranslation'],
    body:`
      <h2>Réduire le texte de départ</h2>
      <p>Pour demander une date de livraison, tu peux traduire uniquement la question. Garde l’adresse et les coordonnées à part. Remplace les noms par des repères suffisamment distincts pour pouvoir les rétablir.</p>
      ${example('Pouvez-vous confirmer la livraison à [VILLE] avant le [DATE] ?', '<span lang="en">Could you confirm delivery to [VILLE] before [DATE]?</span>')}
      <p>Vérifie que tous les repères restent présents dans le bon ordre. Insère les valeurs réelles uniquement dans le message final, si leur utilisation est autorisée.</p>
      <h2>Éviter une copie intermédiaire</h2>
      <p>Si le brouillon convient, lance <strong>Translate original</strong>. Lorsque tu passes d’abord par une correction et que l’historique est activé, la correction peut être enregistrée. La traduction qui suit reste exclue de l’historique de Qelvora.</p>
      <p>Ollama propose aussi des <a href="https://docs.ollama.com/cloud">modèles distants</a>. Qelvora vérifie les métadonnées et écarte les modèles distants ou invérifiables. Utilise une installation locale de confiance.</p>
      <h2>Contrôler le dernier transfert</h2>
      <p>Si tu copies la traduction, vérifie les outils qui mémorisent le presse-papiers. Si tu la colles dans une messagerie, celle-ci peut synchroniser le brouillon. Consulte les <a href="${route}confidentialite-qelvora/">réglages de confidentialité de Qelvora</a> pour distinguer ces étapes.</p>`
  },
  privacy:{
    modified:guideRevision,
    slug:'confidentialite-qelvora',group:'Privacy',
    title:'Que fait Qelvora de tes textes ?',
    search:'Confidentialité de Qelvora sur Mac et historique',
    lead:'Qelvora transmet le texte à Ollama sur ton Mac. L’historique est désactivé par défaut. Les téléchargements et la recherche de mises à jour utilisent Internet.',
    topics:capture+' confidentialité historique désactiver supprimer données Sparkle DataFast',
    related:['offline','checklist','translationPrivacy'],
    body:`
      <h2>Du brouillon au modèle</h2>
      <p>L’application communique avec Ollama sur <code>127.0.0.1:11434</code>. Comme <a href="https://docs.ollama.com/cloud">Ollama peut aussi utiliser des modèles distants</a>, Qelvora vérifie le nom et les métadonnées du modèle avant d’envoyer le texte. Elle refuse les modèles distants ou impossibles à vérifier. Utilise une installation locale que tu connais.</p>
      <p>Tu passes habituellement par un chat pour corriger un message ? Regarde <a href="${route}alternative-chatgpt-correction-mac/#recorded-edit">comment le modèle a relu une question sur une réservation</a> avant de lui confier un vrai brouillon.</p>
      <h2>Les autorisations dépendent de ton usage</h2>
      <ul><li>${editor} utilise uniquement le texte que tu fournis.</li>
      <li><strong>Correct selection</strong> lit la sélection via Accessibilité. L’option <strong>Allow temporary Copy</strong> est désactivée par défaut. Un gestionnaire de presse-papiers peut conserver cette copie si tu l’actives.</li>
      <li><strong>Select screen area</strong> utilise l’enregistrement de l’écran pour lire le rectangle que tu dessines à la demande.</li></ul>
      <h2>Supprimer les corrections enregistrées</h2>
      <p>Dans <strong>Settings → History</strong>, tu peux conserver localement jusqu’à 20 corrections, avec le texte original, le résultat et l’application source lorsqu’elle est connue. Les traductions et les exemples de démarrage sont exclus.</p>
      <p>Désactiver l’historique ne supprime pas les anciennes entrées. Vérifie la liste, en particulier après une mise à jour. Supprime les entrées voulues ou utilise <strong>Clear history</strong> si tu veux tout effacer.</p>
      <h2>Ce qui utilise le réseau</h2>
      <p>Les modèles sont téléchargés avant utilisation et Sparkle recherche les mises à jour de l’application. Le site public utilise <a href="https://datafa.st/">DataFast</a> pour mesurer les visites et des actions comme le clic sur un lien de téléchargement. L’application Mac n’intègre pas ce suivi. Les exemples du site sont préenregistrés.</p>
      <p>Consulte le <a href="${released}/Models/LocalModelCheck.swift">contrôle du modèle</a> et le <a href="${released}/Workflow/CorrectionHistory.swift">code de l’historique</a>. Pour tester ton installation, <a href="${route}verifier-correction-hors-ligne/">essaie une nouvelle phrase sans connexion</a>.</p>`
  },
  offline:{
    slug:'verifier-correction-hors-ligne',group:'Privacy',
    title:'Vérifier qu’une correction fonctionne hors ligne',
    search:'Tester son correcteur sans Internet sur Mac',
    lead:'Télécharge le modèle et laisse Ollama ouvert. Sans connexion, saisis une phrase inédite avec un nombre facile à vérifier puis lance Correct.',
    topics:'wifi internet déconnecté cloud hors ligne local Ollama',
    related:['privacy','connection','alternatives'],
    body:`
      <h2>Établir un point de comparaison</h2>
      <p>Tant que tu as accès à Internet, <a href="${route}installer-ollama-mac/">installe les outils</a> et sélectionne un modèle de texte local. Fais corriger une phrase très courte. Si elle échoue déjà, règle le problème de connexion à Ollama avant de poursuivre.</p>
      <h2>Essayer une phrase inédite</h2>
      <p>Quand tu peux interrompre la connexion sans gêner une autre activité, déconnecte le Mac du Wi-Fi, du réseau filaire et de tout partage de connexion. Laisse Ollama ouvert. Dans ${editor}, change le nombre ou la couleur dans l’exemple, puis lance <strong>Correct</strong>.</p>
      ${example('Les 17 chemises bleu sont sur le bureau.', 'Les 17 chemises bleues sont sur le bureau.', 'Référence')}
      <p>L’accord doit changer, le nombre doit rester. Une réponse obtenue dans ces conditions indique que ce modèle a pu traiter cette demande sans accès à Internet. Elle ne dit rien des autres applications qui pourraient synchroniser tes documents après la reconnexion.</p>
      <h2>Si la demande échoue</h2>
      <p>Vérifie le téléchargement et le modèle sélectionné. Ollama doit toujours fonctionner sur le Mac. Consulte <a href="${route}ollama-ne-repond-pas-mac/">la procédure de diagnostic</a>. Une mise à jour indisponible hors ligne ne signifie pas que la correction a échoué.</p>`
  },
  checklist:{
    slug:'checklist-texte-confidentiel-mac',group:'Privacy',
    title:'Relire un document confidentiel sur Mac',
    search:'Vérifications avant une correction locale sur Mac',
    lead:'Avant un vrai document, essaie une phrase fictive. Vérifie le modèle, limite le passage à relire puis contrôle l’historique et l’endroit où tu colles le texte.',
    topics:'confidentialité données équipe texte sensible local historique',
    related:['privacy','teams','offline'],
    body:`
      <h2>Avant le premier brouillon</h2>
      <ol><li>Vérifie que ton équipe autorise l’outil et le type de texte concerné.</li><li>Pars du <a href="/fr/#download">téléchargement officiel</a>. Compare la somme du fichier reçu à la valeur indiquée.</li><li>Relève le nom du modèle et <a href="${route}verifier-correction-hors-ligne/">essaie une correction hors ligne</a>.</li></ol>
      <h2>Limiter ce qui entre dans l’éditeur</h2>
      <p>Utilise ${editor} si tu peux te passer de capture. Écarte les anciennes réponses, les noms et les identifiants. Pour vérifier la structure d’un message, une phrase avec des repères suffit souvent.</p>
      ${example('Nous avons reçu [DOCUMENT] le [DATE]. Prochain examen prévu le [JOUR].', 'Conserver deux dates distinctes et ne pas annoncer de décision.', 'Contrôle')}
      <h2>Retrouver les copies éventuelles</h2>
      <p>Si l’historique est activé, cherche la correction d’essai. Supprime-la puis rouvre la liste. Désactiver l’enregistrement laisse les entrées précédentes en place. Si tu as copié la réponse, vérifie le gestionnaire de presse-papiers et l’application où tu l’as collée.</p>
      <p>Un traitement local ne garantit pas à lui seul que l’usage convient à ton équipe. Si une étape reste incertaine, garde le brouillon fictif et vérifie la procédure applicable.</p>`
  },
  copy:{
    slug:'corriger-sans-copier-coller-mac',group:'Privacy',
    title:'Corriger un paragraphe sans copier tout le mail',
    search:'Corriger sur Mac sans copier le texte dans un chat',
    lead:'Surligne le passage et choisis Correct selection. Qelvora essaie de lire le texte par Accessibilité. La copie temporaire reste désactivée par défaut.',
    topics:capture+' presse-papiers copie mail',
    related:['capture','offline','privacy'],
    body:`
      <h2>Isoler le passage qui porte la demande</h2>
      <p>Pour proposer un rendez-vous, sélectionne la question et l’heure envisagée. Les signatures et les dix échanges précédents sont rarement utiles à la correction.</p>
      ${example('Mercredi matin me conviens. Est-ce que 10 h 30 te va ?', 'Mercredi matin me convient. Est-ce que 10 h 30 te va ?')}
      <h2>Éviter le presse-papiers</h2>
      <p>Dans un éditeur compatible, choisis <strong>Correct selection</strong>. Relis le résultat puis clique sur <strong>Replace selection</strong> si Qelvora peut encore vérifier le passage. Si l’application masque le texte, essaie <strong>Services → Correct with Qelvora</strong> ou saisis la phrase dans ${editor}.</p>
      <p>Pour garder le contrôle, laisse <strong>Settings → Capture → Allow temporary Copy</strong> désactivé. L’activer permet d’essayer la commande Copier de l’application, mais un utilitaire peut mémoriser le texte.</p>
      <h2>Vérifier la destination</h2>
      <p>Une capture d’écran donne un résultat à copier. Si tu souhaites éviter toute copie, ce parcours risque de ne pas convenir. Ton client mail peut aussi synchroniser un brouillon. Vérifie <a href="${route}confidentialite-qelvora/">les limites de chaque méthode</a> avant de choisir.</p>`
  },
  prompts:{
    slug:'prompts-correction-reformulation-ollama',group:'Proofreading',
    title:'Demander une correction ou une reformulation à Ollama',
    search:'Prompts Ollama pour corriger et reformuler un texte',
    lead:'Corrige ou raccourcis un texte sur Mac. Copie la consigne testée avec Qwen3 4B pour garder le français et compare les résultats sur 24 brouillons.',
    topics:'prompt instruction LLM local Shorter More natural More professional More playful',
    related:['grammar','models','codingPrompts'],
    body:`
      <h2>Corriger le strict nécessaire</h2>
      <p>Si tu interroges directement un modèle, place cette consigne au-dessus de ton texte. Dans Qelvora, colle seulement le brouillon dans ${editor} et choisis <strong>Correct</strong>. L’application fournit déjà <a href="${released}/CorrectionEngine/CorrectionPrompt.swift">une consigne</a>.</p>
      <blockquote>Corrige l’orthographe, la grammaire et la ponctuation. Garde le ton, les noms, les nombres et les retours à la ligne. Renvoie seulement le texte corrigé.</blockquote>
      ${example('Merci Jo, les deux fichier sont dans A-14.', '« Fichier » doit prendre un s. Jo, le nombre de fichiers et A-14 doivent rester.', 'Contrôle')}
      <h2>Raccourcir une mise à jour</h2>
      <blockquote>Ramène ce message à deux phrases. Garde la cause du retard, la personne qui doit intervenir et la date convenue. Conserve les réserves.</blockquote>
      <p>Dans l’application, essaie <strong>Shorter</strong>. Relis les mots « si », « sauf » et « peut-être ». Une formule plus courte peut effacer une condition.</p>
      <h2>Ajuster le ton sans changer de langue</h2>
      <blockquote>Rends le message plus naturel. Garde le tutoiement et la langue de chaque phrase. N’ajoute aucune promesse.</blockquote>
      <p>Pour une simple faute, choisis <strong>Correct</strong>. Pour changer le ton, consulte <a href="#french-prompt">le test de reformulation en français</a>. Si le brouillon contient déjà deux langues, traite les deux passages séparément, comme dans <a href="${results}#bilingual">l’exemple bilingue</a>.</p>`
  },
  discord:{
    slug:'correcteur-discord-mac',group:'Proofreading',
    title:'Corriger un message Discord sur Mac',
    search:'Correcteur pour Discord sur Mac et lecture d’écran',
    lead:'Relis un brouillon Discord dans l’éditeur de Qelvora. Si tu ne peux pas sélectionner un message, encadre-le à l’écran. Vérifie les mentions avant l’envoi.',
    topics:capture+' Discord salon message mention notification avatar',
    related:['screenTranslation','capture','developers'],
    body:`
      <h2>Relire une réponse en cours</h2>
      <p>Ouvre ${editor} et écris ton message. Lance <strong>Correct</strong>, vérifie les retouches puis colle le résultat dans Discord. Tu décides quand l’envoyer. Pour des commandes ou du code, garde le bloc original à part.</p>
      <h2>Lire seulement le message utile</h2>
      <p>Pour du texte que tu ne peux pas sélectionner, agrandis-le et choisis <strong>Select screen area</strong> ou <kbd>⌥</kbd> <kbd>Espace</kbd>. Autorise l’enregistrement de l’écran si macOS le demande. Encadre les mots sans les avatars, horaires ou messages des autres personnes. Échap annule la capture.</p>
      ${example('Est-ce que @Jo peut relire #release-qa à 15:00 ?', 'Conserve le nom, le salon et l’heure. Vérifie dans Discord qui sera averti.', 'Contrôle')}
      <p>Après reconnaissance, une mention peut n’être qu’une suite de caractères. Vérifie son destinataire dans Discord. Compare les tirets, les chiffres et les noms avec le message d’origine.</p>
      <h2>Pour comprendre une réponse dans une autre langue</h2>
      <p>Choisis <strong>Translate original → Screen area</strong> puis la langue. Le raccourci de capture par défaut lance une correction. Pour lire l’original sans le reformuler, suis le <a href="${route}traduire-capture-ecran-mac/">parcours de traduction d’une capture</a>.</p>`
  },
  compare:{
    modified:guideRevision,
    slug:'alternative-grammarly-mac',group:'Proofreading',
    title:'Qelvora ou Grammarly pour relire un texte sur Mac ?',
    search:'Alternative gratuite à Grammarly sur Mac hors ligne',
    lead:'Qelvora propose une correction à la demande avec un modèle Ollama installé sur le Mac. Grammarly a besoin d’une connexion pour proposer des modifications.',
    topics:'alternative gratuite Grammarly sans internet correcteur local',
    related:['alternatives','offline','grammar'],
    body:`
      <h2>Choisir le moment de la relecture</h2>
      ${table('Deux façons de travailler',['Question','Qelvora','Grammarly'],[
        ['Quand intervient l’outil ?', 'Quand tu demandes la correction.', 'Pendant la frappe dans les applications compatibles.'],
        ['De quoi as-tu besoin ?', 'macOS 14 ou plus, Ollama et un modèle téléchargé.', 'Un éditeur pris en charge et une connexion Internet.'],
        ['Premier essai', 'Relire un court paragraphe puis comparer.', 'Vérifier si des suggestions apparaissent dans ton éditeur.']
      ])}
      <p>Le <a href="https://support.grammarly.com/hc/en-us/articles/115000091011-Can-I-use-Grammarly-offline">support de Grammarly</a> précise la nécessité d’une connexion. Consulte aussi ses <a href="https://support.grammarly.com/hc/en-us/articles/360041105652-Grammarly-with-other-apps-Slack-Skype-Apple-Mail-Discord-etc">indications sur les applications compatibles</a>. Le téléchargement de Qelvora est gratuit. Il faut prévoir de la place pour le modèle et de la mémoire pour l’exécuter.</p>
      <h2>Faire le même essai dans chaque éditeur</h2>
      ${example('Les deux prochaines réunion sont facultatives. Le délai n’a pas changé.', 'Vérifier le pluriel, le caractère facultatif des réunions et le maintien du délai.', 'Contrôle')}
      <p>Pour <a href="/blog/correcteur-orthographique-local-llm/">tester les accords avec Qelvora</a>, vérifie d’abord que « réunion » passe au pluriel. Essaie ensuite une phrase déjà correcte. Observe le nombre de modifications que tu accepterais et le temps de retour dans ton document. Pour obtenir des suggestions locales pendant la frappe, compare <a href="${route}correcteurs-hors-ligne-mac/">d’autres correcteurs sur Mac</a>.</p>
      <p class="source-note">Fonctions documentées au 26 décembre 2026. Nous n’avons pas mesuré la précision de Grammarly face au modèle local.</p>`
  },
  alternative:{
    modified:guideRevision,
    slug:'alternative-chatgpt-correction-mac',group:'Privacy',
    title:'Quand un éditeur local suffit pour remplacer un chat',
    search:'Alternative locale à ChatGPT pour relire sur Mac',
    lead:'Pour corriger ou raccourcir un brouillon déjà écrit, un modèle local peut suffire. Qelvora travaille sur le texte fourni et ne recherche pas de sources.',
    topics:'ChatGPT alternatif gratuit local modèle conversation reformuler',
    related:['privacy','models','copy'],
    body:`
      <h2>Partir d’un message dont tu connais le sens</h2>
      <p>Ouvre ${editor}. Choisis <strong>Correct</strong> pour réparer les fautes ou <strong>Shorter</strong> pour supprimer les répétitions. Ne donne que les phrases que tu veux retravailler.</p>
      ${example('Je voulais simplement te dire que nous sommes toujours dans l’attente du retour de Jo.', 'Nous attendons toujours la réponse de Jo.')}
      <p>« Jo répondra aujourd’hui » serait une promesse inventée. La version courte garde la même incertitude que la phrase initiale.</p>
      <h2>Reconnaître les autres besoins</h2>
      <p>Vérifier une actualité, rechercher une source ou discuter de plusieurs hypothèses demande un autre outil. Le mode de correction de Qelvora traite même une question comme du texte à éditer. Vérifie les faits avant de les lui confier.</p>
      <h2>Passer d’une consigne à un mode</h2>
      <p>Pour un brouillon en français, commence par <strong>Correct</strong>. Avec Qwen3 4B Instruct, <strong>More natural</strong> a conservé le français dans 13 de nos 36 essais. Pour travailler le ton, essaie plutôt <a href="${route}prompts-correction-reformulation-ollama/#french-prompt">la consigne française dans Ollama</a>. Si tu travailles sans réseau, <a href="${route}verifier-correction-hors-ligne/">vérifie d’abord une correction hors ligne</a>.</p>`
  },
  email:{
    modified:guideRevision,
    slug:'corriger-mail-mac-ollama',group:'Writing',
    title:'Relire un mail sans changer la demande',
    search:'Corriger un mail sur Mac avec Ollama',
    lead:'Isole ta réponse et vérifie le destinataire, l’action attendue et l’échéance. Pour corriger l’accord, conserve la formulation de départ autant que possible.',
    topics:'courriel mail email Outlook texte demande date vendredi',
    related:['grammar','supportTone','translation'],
    body:`
      <h2>Séparer la réponse du fil de discussion</h2>
      <p>Écarte la signature et les messages cités. Dans ${editor}, colle seulement ta réponse et choisis <strong>Correct</strong>. Tu peux aussi <a href="${route}corriger-texte-selectionne-mac/">sélectionner le passage</a> dans un éditeur compatible.</p>
      ${example('Bonjour Ana, peux-tu m’envoyé le projet vendredi ? Je vérifierai les chiffres lundi.', 'Bonjour Ana, peux-tu m’envoyer le projet vendredi ? Je vérifierai les chiffres lundi.')}
      <p>Le premier verbe concerne Ana. Le contrôle des chiffres est à ta charge. Une version plus concise doit conserver les deux personnes et les deux dates.</p>
      <h2>Garder la question ouverte</h2>
      <p>« Vendredi te conviendrait ? » demande une décision. « À vendredi » suppose un accord. Si <strong>Shorter</strong> transforme la question en rendez-vous, conserve ta demande initiale. Pour un mail de suivi, compare les dates avec <a href="${route}reformuler-notes-reunion-mac/">les décisions consignées en réunion</a>. Vérifie aussi la langue de la réponse.</p>
      <h2>Revenir dans la messagerie</h2>
      <p>Vérifie le destinataire, l’objet, la pièce jointe mentionnée et les jours de la semaine dans le brouillon final. Pour écrire dans une autre langue, pars du <a href="${route}traduire-hors-ligne-mac/">texte corrigé</a> puis contrôle à nouveau l’échéance.</p>`
  },
  supportTone:{
    modified:guideRevision,
    slug:'reformuler-reponse-client-mac',group:'Writing',
    title:'Répondre à un client sans promettre un délai',
    search:'Reformuler une réponse client avec une IA locale',
    lead:'Pars du problème observé, de ce que tu as vérifié et de la prochaine action utile. Ajuste le ton sans transformer une estimation en engagement.',
    topics:'support relation client ton professionnel message réponse attente',
    related:['supportCheck','email','translationPrivacy'],
    body:`
      <h2>Écrire le constat avant de modifier le ton</h2>
      <p>Imaginons un export en attente. Tu sais qu’il figure dans la file et que le client doit éviter de recommencer. Tu ignores quand le fichier sera disponible. Dans ${editor}, commence par <strong>Correct</strong> puis relis les délais et le statut. Avec Qwen3 4B Instruct, <strong>More natural</strong> a gardé le français dans 13 de nos 36 essais. Pour changer le ton, tu peux aussi <a href="${route}prompts-correction-reformulation-ollama/#french-prompt">essayer la consigne française dans Ollama</a>.</p>
      ${example('Export en file. Ne relancez rien. Pas de délai.', 'Votre export est toujours en attente. Laissez la demande en cours pour éviter un doublon. Nous n’avons pas encore d’heure de fin.')}
      <h2>Adapter la suite à l’état réel</h2>
      <p>Si l’export est toujours en attente, garde cette formulation. Si tu as vérifié que le fichier est prêt, indique le chemin de téléchargement exact dans le produit. La phrase « tout sera réglé sous peu » n’aide dans aucun des deux cas.</p>
      <h2>Vérifier une dernière fois le ticket</h2>
      <p>Regarde si le statut a changé pendant la relecture. Si tu réponds par mail, <a href="${route}corriger-mail-mac-ollama/">relis ta réponse sans les anciens messages du fil</a>. La <a href="${route}relire-ticket-support/">vérification du ticket</a> sert à confronter chaque verbe à une action effectivement réalisée.</p>`
  },
  supportCheck:{
    slug:'relire-ticket-support',group:'Writing',
    title:'Vérifier une réponse de support avant envoi',
    search:'Relire un ticket de support avec un modèle local',
    lead:'Confronte les verbes au statut du ticket. Une demande reçue, acceptée ou exécutée appelle trois formulations différentes, même après une correction de style.',
    topics:'support client ticket remboursement statut conditions négation',
    related:['supportTone','teams','checklist'],
    body:`
      <h2>Marquer les mots qui impliquent une décision</h2>
      <p>Avant de lancer <strong>Correct</strong>, note ce que le dossier permet d’affirmer. Travaille sur une réponse fictive sans identifiants si tu règles le flux pour la première fois.</p>
      ${table('Trois statuts à distinguer',['Dossier','Formulation possible'],[
        ['Demande enregistrée','Nous avons bien reçu votre demande.'],
        ['Demande en cours d’examen','Nous vérifions encore les conditions applicables.'],
        ['Action confirmée','Le remboursement a été émis.']
      ])}
      <p>La dernière phrase n’a de sens qu’après confirmation de l’opération. Un dossier approuvé peut encore attendre son exécution.</p>
      <h2>Relire la version traduite</h2>
      <p>Vérifie les verbes, les montants, les délais et la négation. Si une phrase équivalant à « nous pourrions » devient « nous allons », reviens à la version initiale. Pour une autre langue, <a href="${route}traduction-locale-confidentialite/">masque les données du dossier</a> avant l’essai.</p>
      <h2>Garder un jeu d’essai pour l’équipe</h2>
      <p>Prépare trois tickets fictifs et recommence après un changement de modèle. Fais relire les sorties par la personne qui connaît la procédure. Une <a href="${route}reformuler-reponse-client-mac/">reformulation plus chaleureuse</a> reste une étape distincte.</p>`
  },
  notes:{
    modified:guideRevision,
    slug:'reformuler-notes-reunion-mac',group:'Writing',
    title:'Transformer des notes de réunion en suivi clair',
    search:'Résumer des notes de réunion en local sur Mac',
    lead:'Classe les décisions, les propositions et les tâches avant de raccourcir tes notes. Qelvora traite un texte fourni et ne rejoint pas les réunions.',
    topics:'compte rendu résumé synthèse réunion suivi décisions actions',
    related:['email','teams','founders'],
    body:`
      <h2>Marquer ce qui reste à décider</h2>
      <p>Écris une ligne par sujet. Ajoute un responsable et une date seulement si la personne et l’échéance ont été convenues. Si tu pars d’une transcription autorisée, prends le passage utile et retire les discussions sans rapport.</p>
      ${example('Jo propose vendredi pour le pilote. Aucune date fixée. Ana vérifie la capacité mercredi.', 'Ana vérifiera la capacité mercredi. Vendredi reste une option pour le pilote.')}
      <h2>Raccourcir un sujet à la fois</h2>
      <p>Colle le passage dans ${editor}. Après <strong>Shorter</strong>, vérifie que la réponse reste en français. Repère ensuite les mots « si », « sous réserve » et « à confirmer ». Ana est responsable de la vérification. Rien n’indique qu’elle a accepté de lancer le pilote. Si tu réutilises cette décision dans <a href="${route}reviser-bilan-startup-mac/">un bilan d’activité</a>, conserve la condition de départ.</p>
      <h2>Terminer par la question utile</h2>
      <p>« Nous déciderons mercredi » serait un nouvel engagement. Si la réunion n’a pas fixé le moment de la décision, demande plutôt « Quand pourrons-nous confirmer la date du pilote ? ». Dans le <a href="${route}corriger-mail-mac-ollama/">mail de suivi</a>, relis les destinataires et les responsabilités.</p>`
  },
  teams:{
    modified:guideRevision,
    slug:'redaction-ia-locale-equipe-mac',group:'Writing',
    title:'Partager une méthode de relecture dans une équipe',
    search:'Organiser la relecture avec une IA locale sur Mac',
    lead:'Choisissez un exemple fictif, un modèle précis et les critères de relecture. Comparez les versions avant de décider quels textes l’équipe pourra traiter.',
    topics:'équipe processus méthode essais relecture critères local modèle',
    related:['checklist','models','supportCheck'],
    body:`
      <h2>Commencer par un seul usage</h2>
      <p>Partez d’une tâche fréquente, par exemple une réponse liée à une livraison. Chacun travaille sur son Mac avec le même modèle local, le même mode et le même texte fictif. Sur un poste partagé, <a href="${route}checklist-texte-confidentiel-mac/">vérifiez aussi les copies conservées</a> avant d’utiliser un message client.</p>
      ${example('La pièce pourra partir après [DATE] si le composant arrive.', 'Refuser une version qui annonce un départ le [DATE] ou enlève la condition.', 'Critère')}
      <h2>Comparer ce que chacun garderait</h2>
      <p>Relevez le nom complet du modèle, le mode, les modifications acceptables et la raison des refus. « Remplace pourra par partira » permet de refaire l’essai. « Le ton est mauvais » laisse trop de place à l’interprétation.</p>
      <h2>Prévoir les exceptions</h2>
      <p>Décidez qui vérifie les cas ambigus et quels documents restent exclus selon vos règles. Pour un nouveau modèle, reprenez les <a href="${results}#results">exemples bilingues</a>. Pour le service client, prévoyez aussi un <a href="${route}relire-ticket-support/">ticket en attente de décision</a>.</p>`
  },
  founders:{
    modified:guideRevision,
    slug:'reviser-bilan-startup-mac',group:'Writing',
    title:'Raccourcir un bilan sans exagérer les résultats',
    search:'Relire un bilan de startup avec une IA locale',
    lead:'Distingue les invitations, les essais et les demandes de prix. Raccourcis le bilan dans Qelvora puis vérifie que chaque nombre désigne toujours la même chose.',
    topics:'fondateur startup bilan chiffres diffusion essais résultats',
    related:['notes','release','checklist'],
    body:`
      <h2>Associer chaque chiffre à une action</h2>
      <p>Sur une copie de ton bilan, note ce qui a été livré, ce que les personnes ont fait et ce qui reste à confirmer. Utilise des chiffres fictifs pendant l’essai. Dans ${editor}, essaie <strong>Shorter</strong>. Si le résultat change de langue, garde l’original et <a href="${route}prompts-correction-reformulation-ollama/#french-prompt">précise la langue directement dans Ollama</a>.</p>
      ${example('Nous avons invité 12 équipes. Quatre ont essayé la version. Deux ont demandé les tarifs.', 'Quatre des 12 équipes invitées ont essayé la version. Deux ont demandé les tarifs.')}
      <p>Une demande de tarifs ne prouve pas une vente. Si tu ignores si les deux équipes appartiennent aux quatre qui ont testé la version, évite une phrase comme « parmi elles, deux ont demandé les tarifs ».</p>
      <h2>Vérifier ce qui a vraiment été livré</h2>
      <p>Relie le changement à une <a href="${route}notes-version-mac/">version accessible aux lecteurs</a>. Une correction en cours de test ne doit pas apparaître comme disponible pour tous.</p>
      <h2>Finir par une demande précise</h2>
      <p>« Peux-tu me présenter à une équipe qui rédige en français et en anglais ? » donne au lecteur une action claire. Si le bilan circule largement, réserve les détails individuels à un <a href="${route}corriger-mail-mac-ollama/">mail séparé</a>.</p>`
  },
  developers:{
    slug:'relire-documentation-technique-mac',group:'Development',
    title:'Corriger une documentation sans modifier le code',
    search:'Relire une documentation technique en local sur Mac',
    lead:'Isole les explications des commandes et des chemins. Corrige les phrases dans Qelvora, puis compare les identifiants caractère par caractère dans ton éditeur.',
    topics:'code développement documentation technique commandes identifiants tirets',
    related:['issue','codingPrompts','release'],
    body:`
      <h2>Séparer la prose et les fragments littéraux</h2>
      <p>Conserve le bloc de code, les commandes et la sortie du Terminal dans leur format d’origine. Sélectionne uniquement la phrase qui les explique. Dans ${editor}, utilise <strong>Correct</strong>.</p>
      ${example('L’option <code>--dry-run</code> indiquent les fichiers concernés.', 'L’option <code>--dry-run</code> indique les fichiers concernés.')}
      <p>Vérifie que les deux tirets restent deux tirets simples. Compare aussi les majuscules, les barres obliques, les guillemets et le numéro de version. Une commande qui semble correcte à l’œil peut être différente.</p>
      <h2>Conserver les erreurs qui font partie de l’exemple</h2>
      <p>Un bouton affiche « Conect » alors qu’il devrait afficher « Connect ». Dans le <a href="${route}rediger-issue-github/">signalement</a>, garde le premier libellé tel qu’il apparaît. Si le modèle corrige les deux mots, il efface la preuve.</p>
      <h2>Quand le texte vient d’une image</h2>
      <p>Utilise la capture pour comprendre un message, puis recopie les éléments techniques depuis la source. Une confusion entre « O » et « 0 » suffit à casser une référence. Avant publication, relis les différences dans l’éditeur de code.</p>`
  },
  issue:{
    modified:guideRevision,
    slug:'rediger-issue-github',group:'Development',
    title:'Rédiger un signalement GitHub reproductible',
    search:'Rédiger une issue GitHub avec une IA locale',
    lead:'Note la version, les étapes, le résultat observé et le résultat attendu. Relis l’explication avec Qelvora et conserve tes preuves intactes.',
    topics:'issue GitHub bug reproduction incident correctif version test',
    related:['release','developers','codingPrompts'],
    body:`
      <h2>Reproduire le problème sur un exemple fictif</h2>
      <p>Imagine un site de démonstration où le bouton Copier conserve le texte de la langue précédente. Au lieu d’écrire « la copie est cassée », décris l’état initial et l’action qui provoque le problème.</p>
      <ol><li>Version du site et navigateur utilisés.</li><li>Afficher l’exemple anglais, passer au français puis cliquer sur Copier.</li><li>Coller dans un document vide et noter la langue obtenue.</li><li>Préciser que le texte collé devrait correspondre à la version française affichée.</li></ol>
      <h2>Corriger seulement l’explication</h2>
      <p>Dans ${editor}, choisis <strong>Correct</strong>. Comme pour <a href="${route}relire-documentation-technique-mac/">la relecture d’une documentation technique</a>, garde les extraits de journaux et les libellés exacts en dehors de la correction. Relis l’ordre des étapes. Si la panne n’arrive qu’une fois sur trois, conserve cette fréquence.</p>
      <h2>Après la correction</h2>
      <p>Refais la manipulation sur la version corrigée. Pour un problème réel de Qelvora, consulte les <a href="https://github.com/CyrilDieumegard/Qelvora/issues">signalements ouverts</a> et utilise une phrase que tu peux partager. Lors de la publication, résume le comportement visible dans les <a href="${route}notes-version-mac/">notes de version</a>.</p>`
  },
  release:{
    modified:guideRevision,
    slug:'notes-version-mac',group:'Development',
    title:'Écrire des notes de version à partir de changements vérifiés',
    search:'Rédiger des notes de version en local sur Mac',
    lead:'Pars de la version disponible et indique ce que l’utilisateur peut faire. Contrôle le numéro, les prérequis et les exceptions après chaque reformulation.',
    topics:'publication version changelog mise à jour release notes logiciel',
    related:['issue','developers','founders'],
    body:`
      <h2>Vérifier la version disponible</h2>
      <p>Pars du fichier proposé au téléchargement. Pour chaque changement, note une action visible et laisse les travaux en cours dans une autre liste. Relis la description dans ${editor}, puis essaie <strong>Shorter</strong> si elle est longue. Assure-toi que la langue reste la même et que le verbe indique toujours ce qui a été corrigé.</p>
      ${example('Correction du problème où la fenêtre d’export oubliait parfois le dossier choisi précédemment.', 'La fenêtre d’export garde en mémoire le dernier dossier choisi.')}
      <h2>Préciser la commande concernée</h2>
      <p>Dans <a href="https://github.com/CyrilDieumegard/Qelvora/releases/tag/v0.1.28">Qelvora 0.1.28</a>, la commande <strong>Correct selection</strong> permet de relire la correction avant le remplacement. Dire « Qelvora demande toujours confirmation » serait trop large. Le service macOS <strong>Replace with Qelvora</strong> demande explicitement un remplacement direct.</p>
      <h2>Conserver les limites utiles</h2>
      <p>Si une fonction nécessite une autorisation, indique-la ou renvoie vers un <a href="${route}corriger-texte-selectionne-mac/#choices">tableau des accès</a>. Vérifie le lien et le numéro de version après la dernière modification. N’annonce pas une disponibilité générale pour une version réservée à un essai.</p>`
  },
  codingPrompts:{
    slug:'reformuler-prompt-assistant-code',group:'Development',
    title:'Préciser une demande à un assistant de programmation',
    search:'Reformuler un prompt de développement avec Ollama',
    lead:'Décris le problème, les limites du changement et le test attendu. Conserve les chemins, les commandes et les messages d’erreur à l’identique.',
    topics:'prompt développeur IA code assistant test mobile',
    related:['developers','issue','prompts'],
    body:`
      <h2>Donner un exemple que l’on peut vérifier</h2>
      ${example('Améliore la recherche sur mobile.', 'À 320 pixels de large, garde le champ de recherche visible en entier. Si aucun guide ne correspond, affiche une commande pour effacer les filtres. Conserve la disposition sur ordinateur.')}
      <p>La seconde formulation donne une largeur, une action et une limite. Ajoute un exemple qui pose réellement problème dans ton projet. Une phrase précise ne remplace pas la vérification.</p>
      <h2>Faire relire la demande</h2>
      <p>Choisis <strong>Correct</strong> dans ${editor}. Compare les termes « seulement », « sauf » et « ne pas » au brouillon. Le modèle local qui relit la demande n’inspecte pas le dépôt et n’exécute pas tes tests.</p>
      <h2>Essayer le scénario dans une vraie interface</h2>
      <p>Ouvre les <a href="/fr/guides/">guides Qelvora</a>. Cherche <code>qwen3:4b-instruct</code>, puis ajoute un mot inventé. Efface les filtres et vérifie que tous les guides reviennent. Recommence sur ordinateur. Si un résultat diffère de ce que tu attendais, décris-le dans un <a href="${route}rediger-issue-github/">signalement reproductible</a>.</p>`
  }
};

export const frenchGuides = Object.fromEntries(Object.entries(local).map(([key,value])=>[
  key, { ...value, fr:true, date:bilingualEdition }
]));
