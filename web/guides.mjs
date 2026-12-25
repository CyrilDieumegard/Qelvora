import { release } from './shell.mjs';

// Every article has one public slug. Short, stable keys connect the reading paths.
// Content is authored here, never loaded from a visitor or a remote CMS.
const model = (tag, label) => `<a href="https://ollama.com/library/${tag}">${label}</a>`;
function sample(draft, check, label = 'Check for', first = 'Draft') {
  return `<dl class="sample"><dt>${first}</dt><dd>${draft}</dd><dt>${label}</dt><dd>${check}</dd></dl>`;
}
// Native macOS views from the 0.1.28 test fixtures. Keep the version tied to the captures.
const sizes = { 'setup-download': [920, 690], 'setup-ready': [920, 690], review: [680, 466], translate: [568, 385], write: [568, 385] };
function screen(name, alt, caption, fr = false) {
  const [width, height] = sizes[name];
  const src = `/assets/qelvora-${name}-0.1.28.png`;
  const enlarge = fr ? 'Agrandir la capture' : 'Enlarge screenshot';
  return `<figure class="app-screen">
        <a href="${src}"><img src="${src}" loading="lazy" decoding="async" alt="${alt}" width="${width}" height="${height}"><span class="sr-only"> · ${enlarge}</span></a>
        <figcaption>Qelvora 0.1.28 · ${caption}</figcaption>
      </figure>`;
}
const history = release.reviewBeforeReplace
  ? 'History is off by default. In Settings → History, you can save the last 20 corrections on this Mac. Turning it off leaves earlier entries in place. Remove them individually or choose Clear history.'
  : 'Qelvora 0.1.27 automatically stores up to 20 recent corrections on your Mac, including the original and the result. Use Settings → History → Clear history to remove them.';
const selection = release.reviewBeforeReplace
  ? '<strong>Correct selection</strong> reads highlighted text through Accessibility without using the clipboard by default. Review the correction, then copy it or choose <strong>Replace selection</strong> if available. Qelvora checks that the original selection is still there before replacing it.'
  : 'In Qelvora 0.1.27, <strong>Correct selection</strong> can use Accessibility or the clipboard. It can replace text automatically, including the whole active field if it can’t read the selection. Use Write for a preview.';
const hiddenSelection = release.reviewBeforeReplace
  ? `<p>If the app hides the selection, paste the text into <strong>Write or translate</strong> or use <strong>Services → Correct with Qelvora</strong> where available. To let Qelvora try the app’s Copy command, turn on <strong>Settings → Capture → Allow temporary Copy</strong>. A clipboard manager may keep that copy. If Qelvora reads the text this way, copy the result back manually.</p>`
  : '';
const editor = release.reviewBeforeReplace ? 'Write or translate' : 'Write';
const modelTopics = 'Qwen2.5:3b Qwen3:4b-instruct Gemma4:e4b 1.9 GB';
const captureTopics = 'Correct selection Accessibility Select screen area Screen Recording OCR shortcut ⌥ Space Option Space clipboard ' +
  (release.reviewBeforeReplace ? 'Allow temporary Copy Services Replace selection' : 'automatic replacement');

export const guides = {
  models: {
    slug: 'best-local-llms-for-writing', date: '2026-07-01', group: 'Models',
    title: 'Choosing a local model for writing',
    search: 'Best local LLMs for writing and proofreading on Mac',
    topics: modelTopics,
    lead: 'Start with a small model, then test it on the sentences you actually write.',
    related: ['setup', 'bilingual', 'families'],
    body: `
      <h2>Choose a first download</h2>
      <p>${model('qwen2.5:3b', 'Qwen 2.5 3B')} is about 1.9 GB. Pick it first if you want to try a short email or have limited room on your Mac.</p>
      <p>${model('gemma4:e4b', release.reviewBeforeReplace ? 'Gemma 4 E4B' : 'Gemma 4 4B')} is a larger option. ${release.reviewBeforeReplace ? 'Start here suggests Qwen 2.5 3B below 16 GB of memory and Qwen3 4B Instruct (about 2.5 GB) on Macs with 16 GB or more.' : 'Qelvora recommends Gemma by default. For a smaller download, choose Qwen in Settings → Model.'} Download size and memory use are different measures.</p>
      ${screen('setup-download', 'Start here suggests Qwen3 4B Instruct and shows its 2.5 GB download size.', 'Choose All models and downloads to compare sizes before downloading.')}
      <h2>Run a fair comparison</h2>
      ${sample('The meeting start at 2 pm.', 'The meeting starts at 2 pm.')}
      <p>Paste the same draft into <strong>${editor}</strong> and use <strong>Correct</strong> for each model. Check whether the model fixes the verb and keeps the time. Changing “2 pm” to “this afternoon” loses information.</p>
      <p>Now try a sentence that needs no change. “The refund has not been approved yet.” Check that the negative survives. A missed comma is easier to catch than an accidental promise.</p>
      <h2>Try one of your actual tasks</h2>
      <p>With ${model('qwen3:4b-instruct', 'Qwen3 4B Instruct')} on a Mac, Qelvora changed <span lang="fr">“Je vous envoi les documents avant 14 h.”</span> to <span lang="fr">“Je vous envoie les documents avant 14 h.”</span> The English translation kept the deadline. You can <a href="/#demo">switch between both examples</a> on the home page.</p>
      <p>Time the first request separately from the next few. Keep the smallest model that handles your recurring mistakes and leaves enough room for the applications you work in.</p>`
  },
  grammar: {
    slug: 'local-grammar-checker-macos', date: '2026-07-03', group: 'Proofreading',
    title: 'A grammar checker that runs on your Mac',
    search: 'Local grammar checker for macOS with Ollama',
    topics: 'Qwen3:4b-instruct selection screenshot More natural',
    lead: 'See what a local grammar checker changes in a draft. Start with one sentence and keep a copy of the original.',
    related: ['spelling', 'bilingual', 'setup'],
    body: `
      <h2>Try a subject and verb that disagree</h2>
      <p>Open Qelvora from the menu bar, select a downloaded Ollama model and choose <strong>${editor}</strong>. Pick <strong>Correct</strong> and try this two-sentence message.</p>
      ${sample('The meeting start at 2 pm. Please bring your notes.', 'The meeting starts at 2 pm. Please bring your notes.', 'Result')}
      <p>This is the result we got with Qwen3 4B Instruct on a Mac. Only the verb needed changing. The time and the request to bring notes stayed in place.</p>
      ${screen('review', 'Review correction highlights start in the original and starts in the corrected text.', 'One word changed. Copy the result or choose Translate.')}
      <h2>Read for meaning, then punctuation</h2>
      <p>Try “Neither of the proposed times works for me.” The negative is easy to miss. If the result accepts either time or adds a suggestion, discard it. A fluent sentence can still tell the recipient the wrong thing.</p>
      <p>For an email with several paragraphs, keep the subject with its verb. Include the sentence before a pronoun when its meaning depends on that sentence. Leave signatures and quoted conversations outside the draft.</p>
      <h2>Choose when to edit in place</h2>
      <p>${selection}</p>
      ${hiddenSelection}
      <p>If the text is in an image, press <kbd>⌥</kbd> <kbd>Space</kbd> and select the relevant lines. Compare the recognized text with the image before judging the grammar. Copy the result after review.</p>
      <p>For tone, paste the original into <strong>${editor}</strong> and choose <strong>More natural</strong>. Compare the rewrite with the smaller grammar edit.</p>`
  },
  spelling: {
    slug: 'local-spell-checker-llm-mac', date: '2026-07-03', group: 'Proofreading',
    title: 'Check spelling in context on a Mac',
    search: 'Local spell checker for Mac using an Ollama LLM',
    topics: 'Qwen3:4b-instruct screenshot OCR shortcut',
    lead: '“Your” and “you’re” are both real words. A useful spelling test checks whether the model understands the phrase around them.',
    related: ['grammar', 'setup', 'discord'],
    body: `
      <h2>Give the model a whole sentence</h2>
      <p>Choose <strong>${editor}</strong> from Qelvora’s menu. Use <strong>Correct</strong> with a downloaded text model. Here is one result from Qwen3 4B Instruct.</p>
      ${sample('Hey Lea, I’ve attached the notes. Can you send me you’re feedback by Friday?', 'Hey Lea, I’ve attached the notes. Can you send me your feedback by Friday?', 'Result')}
      <p>“Your” belongs before “feedback.” The informal greeting, the spelling of Lea’s name and the request for Friday matter just as much. A model that changes Lea to Léa has made an assumption.</p>
      ${screen('write', 'The Write panel with Correct selected and an English sample in the editor.', 'Choose Correct above the draft to check spelling and grammar while keeping your tone.')}
      <h2>Test the opposite case</h2>
      <p>Try “Let me know when you’re free.” Here the contraction means “you are.” The sentence is already correct. Keep it as written if the suggestion makes the message more formal than you want.</p>
      <h2>When a word looks wrong on screen</h2>
      <p>If you can select the text, paste it into the editor. If you have a screenshot, use <kbd>⌥</kbd> <kbd>Space</kbd> and draw a small rectangle. Zoom in first if letters touch. A misread <code>rn</code> can become an <code>m</code> before the model even sees the word.</p>
      <p>Check product names, handles and links against the original. Copy only the sentence you want to change back into your draft.</p>`
  },
  setup: {
    slug: 'ollama-setup-writing-assistant-macos', date: '2026-07-03', group: 'Setup',
    title: 'Set up Ollama on macOS',
    search: 'Set up Ollama and Qelvora for writing on macOS',
    topics: 'macOS 14 download DMG Applications Refresh Qwen2.5:3b 1.9 GB Gemma4:e4b Accessibility Screen Recording ' +
      (release.reviewBeforeReplace ? 'Start here Correct sample Download model' : 'Write'),
    lead: 'Install the two apps, select a local writing model, then check a short sentence before granting any capture permissions.',
    related: ['models', 'connection', 'privacy'],
    body: `
      <h2>1. Start both apps</h2>
      <p>On macOS 14 or later, install <a href="https://ollama.com/download/mac">Ollama for Mac</a>, open it and leave it running. Ollama runs the model. The Qelvora disk image contains the editor and does not include Ollama or the model files.</p>
      <p><a href="/#download">Download Qelvora</a>, open the DMG, drag Qelvora to Applications and launch it there. ${release.reviewBeforeReplace ? 'Open Start here from the feather menu if it isn’t already open. If Ollama is running but not connected, click Refresh.' : 'Click the feather in the menu bar and choose Refresh.'}</p>
      <h2>2. Download or choose a model</h2>
      <p>${release.reviewBeforeReplace ? 'In Start here, pick an installed writing model or click Download model. Qelvora suggests Qwen 2.5 3B below 16 GB of memory and Qwen3 4B Instruct (about 2.5 GB) at 16 GB or more. Choose All models and downloads to see the other options.' : 'In Settings → Model, pick an installed local writing model or click Download beside a model. The app recommends Gemma 4 4B. Avoid cloud models if you want to keep your text on this Mac.'}</p>
      <p>For a smaller download, choose ${model('qwen2.5:3b', 'Qwen 2.5 3B')} (about 1.9 GB). You can also install it in Terminal with <code>ollama pull qwen2.5:3b</code>. Then click Refresh in Qelvora and select that model.</p>
      <h2>3. Make your first correction</h2>
      ${release.reviewBeforeReplace ? '<p>When Start here shows Ready for writing, choose English or Français and click <strong>Correct sample</strong>. The sample runs on your chosen model and stays out of history.</p>' : ''}
      <p>For your own test, open <strong>${editor}</strong>, enter the draft below and choose <strong>Correct</strong>. You can do this without allowing Accessibility or Screen Recording.</p>
      ${sample('The files is ready.', 'The files are ready.')}
      ${screen('setup-ready', 'Start here shows Ollama connected, Qwen3 4B Instruct ready and the English sample.', 'Once both checks are green, try a sample or choose Write my own.')}
      <h2>If the list stays empty</h2>
      <p>In Terminal, run <code>curl http://127.0.0.1:11434/api/tags</code>. This requests the <a href="https://docs.ollama.com/api/tags">local model list</a> without sending a draft. If the connection fails, reopen Ollama. An empty <code>models</code> array means it is running but has no installed models.</p>`
  },
  french: {
    slug: 'correcteur-orthographique-local-llm', date: '2026-07-03', group: 'Français', fr: true,
    title: 'Corriger un texte en français sur Mac',
    search: 'Correcteur orthographique local sur Mac avec Ollama',
    topics: 'français macOS 14 installation Qwen2.5:3b Qwen3:4b-instruct Refresh historique presse-papiers accessibilité traduction anglais ' +
      (release.reviewBeforeReplace ? 'Start here Correct sample Allow temporary Copy Services Correct selection capture écran reformulation Translate original' : 'Write'),
    lead: 'Essaie une correction en français avec un modèle installé sur ton Mac, puis vérifie les accords, le ton et les horaires.',
    related: ['bilingual', 'setup', 'privacy'],
    body: `
      <h2 id="installation">Installer Qelvora et Ollama</h2>
      <p>Sur macOS 14 ou une version plus récente, installe <a href="https://ollama.com/download/mac">Ollama pour Mac</a>, ouvre-le et laisse-le tourner. Puis <a href="/#download">télécharge Qelvora</a>, ouvre le DMG, glisse Qelvora dans Applications et lance-le depuis ce dossier.</p>
      <p>${release.reviewBeforeReplace ? 'Clique sur la plume dans la barre des menus et ouvre <strong>Start here</strong>. Si Ollama reste introuvable, clique sur <strong>Refresh</strong>. Choisis un modèle local installé ou clique sur <strong>Download model</strong>. Une fois le modèle prêt, sélectionne Français et clique sur <strong>Correct sample</strong>. Cet essai reste hors de l’historique.' : 'Clique sur la plume dans la barre des menus, puis sur <strong>Refresh</strong>. Dans <strong>Settings → Model</strong>, choisis un modèle local installé ou télécharge celui que tu veux utiliser.'}</p>
      <p>Pour un téléchargement plus léger, ${model('qwen2.5:3b', 'Qwen 2.5 3B')} (environ 1,9 Go) est disponible dans <strong>Settings → Model</strong>.</p>
      <h2>Vérifier ce qui change</h2>
      <p>Ouvre <strong>${editor}</strong>, saisis la phrase et choisis <strong>Correct</strong>. Tu peux faire cet essai sans donner accès aux autres applications.</p>
      ${sample('Je vous envoi les documents avant 14 h.', 'Je vous envoie les documents avant 14 h.', 'Correction', 'Brouillon')}
      <p>Avec Qwen3 4B Instruct, Qelvora a ajouté le « e » du verbe envoyer. Le nom « envoi » existe aussi, par exemple dans « merci pour votre envoi ». Vérifie que le modèle conserve le vouvoiement et l’heure.</p>
      <h2>Passer du français à l’anglais</h2>
      <p>Dans le résultat, choisis <strong>${release.reviewBeforeReplace ? 'Translate → Translate corrected text → English' : 'Translate → English'}</strong>. Pour cette phrase, le modèle a proposé <span lang="en">“I'm sending you the documents before 2 p.m.”</span> Le mot <span lang="en">“before”</span> conserve la nuance d’« avant ». Relis les dates, la négation et les engagements avant d’envoyer.</p>
      ${release.reviewBeforeReplace ? '<p>Pour traduire directement le brouillon, choisis <strong>Translate original → English</strong> avant la correction.</p>' : ''}
      ${screen('translate', 'Dans le panneau de traduction, la réunion de 2 pm devient une réunion à 14 heures.', 'Exemple en sens inverse, de l’anglais au français. Le bouton Correction permet de revenir au texte corrigé.', true)}
      <h2>Garder la main sur tes messages</h2>
      ${release.reviewBeforeReplace ? `<p>Par défaut, <strong>Correct selection</strong> lit le texte sélectionné via Accessibilité sans passer par le presse-papiers. Relis la correction avant de choisir <strong>Replace selection</strong> si le bouton est disponible.</p>
      <p>Si l’application masque la sélection, colle le texte dans <strong>Write or translate</strong> ou utilise <strong>Services → Correct with Qelvora</strong> si ce service est disponible. Tu peux aussi activer <strong>Settings → Capture → Allow temporary Copy</strong> pour essayer la commande Copier de l’application. Si cette copie réussit, colle toi-même le résultat après relecture. Un gestionnaire de presse-papiers peut conserver la copie temporaire.</p>
      <p>La capture d’écran se fait uniquement à ta demande. Copie le résultat après relecture. La sélection et la capture lancent une correction par défaut. Pour reformuler, saisis ou colle ton texte dans <strong>Write or translate</strong> et choisis le style.</p>
      <p>L’historique est désactivé par défaut. Dans <strong>Settings → History</strong>, tu peux conserver jusqu’à 20 corrections sur ce Mac. Les traductions et les exemples de démarrage sont exclus. Désactiver l’historique conserve les anciennes entrées. Tu peux les supprimer une par une ou choisir <strong>Clear history</strong>.</p>`
      : '<p>La version 0.1.27 peut remplacer automatiquement le champ actif avec Correct selection. Pour relire avant de coller, passe par Write. Les vingt dernières corrections peuvent rester sur le Mac. Pour les effacer, ouvre Settings → History → Clear history.</p>'}
      <p>Utilise un modèle téléchargé sur le Mac. Pour vérifier que la correction fonctionne hors ligne, coupe la connexion après l’installation et essaie une phrase sans données personnelles.</p>`
  },
  translation: {
    slug: 'local-ai-translation-macos', date: '2026-07-02', group: 'Translation',
    title: 'Translate a message without losing the tone',
    search: 'Local AI translation on macOS with Ollama',
    topics: 'Qwen3:4b-instruct English French Spanish German Italian Chinese Japanese ' +
      (release.reviewBeforeReplace ? 'Translate original Selected text Screen area Translate corrected text Translate rewritten text' : ''),
    lead: 'Keep the original nearby. When you translate a short message, a change in politeness can matter as much as a wrong word.',
    related: ['bilingual', 'translationPrivacy', 'models'],
    body: `
      <h2>Decide what must stay the same</h2>
      <p>Mark the request, the deadline and the relationship with the reader. A colleague asking a favor and a customer requesting an update may use the same verb in English and different pronouns in French.</p>
      ${sample('Could you confirm the delivery date for order #7281?', '<span lang="fr">Pourriez-vous confirmer la date de livraison de la commande n°7281 ?</span>', 'French')}
      <p>In this local test, Qwen3 4B Instruct kept the order number. <span lang="fr">“Pourriez-vous”</span> also keeps the request polite. For a close colleague, <span lang="fr">“Tu peux me confirmer…”</span> may sound more like you.</p>
      <h2>Pick the text you want translated</h2>
      <p>In Qelvora, choose <strong>${editor}</strong> and paste the sentence. ${release.reviewBeforeReplace ? 'Choose <strong>Translate original</strong> and pick a language.' : 'Choose Correct, check the result and use Translate from the result panel.'} The seven targets are English, French, Spanish, German, Italian, Chinese and Japanese.</p>
      ${release.reviewBeforeReplace ? `<p>After a correction or rewrite, open <strong>Translate</strong>. Choose <strong>Translate corrected text</strong> or <strong>Translate rewritten text</strong> to use the result. Choose <strong>Translate original</strong> to use the draft.</p>
      <p>To skip correction in another app, open <strong>Translate original</strong> in the feather menu. Choose <strong>Selected text</strong> or <strong>Screen area</strong>, then the language. For a screen area, draw a rectangle, review the translation and copy it.</p>` : ''}
      ${screen('translate', 'The English correction with 2 pm becomes a French translation with 14 heures.', 'Use Correction to return to the previous result.')}
      <h2>Compare with the original</h2>
      <p>Read the request aloud. Has “could you” become an instruction? Has “by Friday” become “before Friday”? Check each date, link, name and negative separately. ${release.reviewBeforeReplace ? 'Each new translation starts from the source you choose, even when you switch languages.' : 'If you try another language, start again with the source message to avoid carrying an earlier mistake into it.'}</p>`
  },
  privacy: {
    slug: 'private-ai-writing-assistant-macos', date: '2026-07-01', group: 'Privacy',
    title: 'What stays on your Mac with Qelvora?',
    search: 'Private AI writing on macOS — Qelvora privacy guide',
    topics: 'Accessibility Screen Recording local model cloud permissions clear history ' +
      (release.reviewBeforeReplace ? 'Allow temporary Copy Services opt in' : 'automatic replacement'),
    lead: 'Follow a draft from the menu bar to Ollama, including what happens to the clipboard, local history and website analytics.',
    related: ['offline', 'checklist', 'capture'],
    body: `
      <h2>Where the words go</h2>
      <p>Qelvora connects to Ollama at <code>${release.reviewBeforeReplace ? '127.0.0.1' : 'localhost'}:11434</code> on your Mac. A downloaded local model processes the passage there. <a href="https://docs.ollama.com/cloud">Ollama also supports cloud inference</a>. ${release.reviewBeforeReplace ? 'Before sending a draft, Qelvora checks the model name and Ollama’s metadata. It refuses models identified as remote or unverifiable.' : 'In version 0.1.27, choose a downloaded model yourself and avoid cloud tags. A local server address alone does not establish where the model runs.'}</p>
      <h2>What you allow</h2>
      <ul>
        <li><strong>${editor}</strong> uses the text you type or paste. No capture permission is required.</li>
        <li>${selection}</li>
        <li><strong>Select screen area</strong> requires Screen Recording. ${release.reviewBeforeReplace ? 'Qelvora captures a rectangle only when you ask. Review the recognized words and copy the result yourself.' : 'Qelvora uses macOS text recognition in the area you choose. Review the recognized text for anything unintended.'}</li>
      </ul>
      ${hiddenSelection}
      <h2>What may remain</h2>
      <p>${history}</p>
      ${release.reviewBeforeReplace ? '<p>Saved entries include the original text, the result and the source app when available. Translations and setup samples are excluded. If you upgraded, earlier entries can still be there even with history off.</p>' : ''}
      <p>Clearing Qelvora’s history does not remove copies held by other apps, backups or clipboard managers. Check those separately on a shared Mac.</p>
      <h2>What uses the network</h2>
      <p>Software updates and model downloads use the network. This website uses <a href="https://datafa.st/">DataFast</a> for visits, link clicks, example interactions and crawler activity. The example is prerecorded. The website never asks you to type a draft, and the Mac app has no DataFast integration.</p>
      <p>To check your setup, finish downloading a model, disconnect the Mac from the network and run a new, harmless sentence through the app. This checks offline operation for that model.</p>`
  },
  families: {
    slug: 'qwen-deepseek-gemma-writing-mac', date: '2026-07-03', group: 'Models',
    title: 'Compare Qwen, Gemma and DeepSeek on your drafts',
    search: 'Qwen, Gemma and DeepSeek for writing on Mac',
    topics: 'Qwen2.5:3b Gemma4:e4b DeepSeek-R1:7b 1.9 GB',
    lead: 'Compare specific model tags. Two versions of the same family can have very different download sizes and writing habits.',
    related: ['models', 'hardware', 'prompts'],
    body: `
      <h2>Choose comparable downloads</h2>
      <p>Start with the file size and the task. The model names below go to Ollama’s listings. Sizes can change as builds are updated.</p>
      <ul>
        <li>${model('qwen2.5:3b','Qwen 2.5 3B')} is a 1.9 GB starting point for short drafts.</li>
        <li>${model('gemma4:e4b','Gemma 4 E4B')} has different packages depending on hardware. Check the listing for your Mac.</li>
        <li>${model('deepseek-r1:7b','DeepSeek R1 7B')} is a reasoning model with a download of about 4.7 GB. For proofreading, check whether you get a usable sentence without extra explanation.</li>
      </ul>
      <h2>Use the same constraints</h2>
      ${sample('I can review PR #54 on Monday, but I can’t approve it.', 'The number, the day and the distinction between review and approval must survive.')}
      <p>Copy this sentence into Qelvora and run Correct with each model you have installed. The sentence needs no edit. Repeat with “I can reviews PR #54…” and see if the verb is the only meaningful change.</p>
      <h2>Keep a small scorecard</h2>
      <p>For each tag, record whether it fixed the mistake, preserved the facts, returned only usable text and felt responsive with your usual apps open. A model you have to supervise on every line is expensive even if the download was small.</p>`
  },
  hardware: {
    slug: 'best-ollama-models-for-mac-writing', date: '2026-07-02', group: 'Models',
    title: 'Pick an Ollama model that fits your Mac',
    search: 'Best Ollama models for writing on your Mac',
    topics: modelTopics + ' macOS 14 Intel Apple silicon RAM memory',
    lead: 'Match model size to the memory left over when your browser, editor and meeting apps are already open.',
    related: ['models', 'families', 'connection'],
    body: `
      <h2>Leave room for the rest of your work</h2>
      <p>Check your Mac’s memory in About This Mac. <a href="https://docs.ollama.com/macos">Ollama supports Apple silicon and Intel on macOS 14 or later</a>. Intel uses the CPU. On either platform, try a short message with a compact model first.</p>
      <p>${model('qwen2.5:3b','Qwen 2.5 3B')} downloads about 1.9 GB. ${model('qwen3:4b-instruct','Qwen3 4B Instruct')} downloads about 2.5 GB. Model files use disk storage, while inference needs working memory for the model and your text.</p>
      ${release.reviewBeforeReplace ? '<p>In Start here, Qelvora suggests Qwen 2.5 3B below 16 GB of RAM and Qwen3 4B Instruct from 16 GB. You can choose another installed model or open All models and downloads.</p>' : ''}
      <h2>Test with a realistic workload</h2>
      <ol>
        <li>Leave your usual apps open. Select the local model in Qelvora.</li>
        <li>Correct one short email, then repeat with another. The first request may include loading the model.</li>
        <li>Open Activity Monitor and check Memory Pressure while correcting a longer passage. Try typing in another app during the request.</li>
      </ol>
      <h2>When to try a larger model</h2>
      <p>Keep a small list of errors your first model makes, such as lost negations or changes to formal address. Try a second tag on those exact lines. Keep the change only if the improvement is worth the extra waiting time on your machine.</p>`
  },
  connection: {
    slug: 'local-ollama-text-correction', date: '2026-07-01', group: 'Setup',
    title: 'Find out why Ollama isn’t correcting text',
    search: 'Local Ollama text correction on Mac — connection checks',
    topics: 'Refresh connection refused localhost port 11434 api/tags missing model ' +
      (release.reviewBeforeReplace ? 'Start here unverified cloud' : ''),
    lead: 'Check the connection, the installed model and the writing task separately. Each failure has a different fix.',
    related: ['setup', 'offline', 'hardware'],
    body: `
      <h2>Can Qelvora reach Ollama?</h2>
      <p>Open Ollama on your Mac and choose ${release.reviewBeforeReplace ? 'Start here → Refresh' : 'Refresh'} in Qelvora. To check the local service in Terminal, run <code>curl http://127.0.0.1:11434/api/tags</code>. This <a href="https://docs.ollama.com/api/tags">lists model metadata</a> and requires no message text.</p>
      <ul>
        <li><strong>Connection refused.</strong> Relaunch Ollama and let it finish starting. Qelvora expects its local service on port 11434.</li>
        <li><strong>Empty list.</strong> Download a writing model under Settings → Model.</li>
        <li><strong>Other models listed.</strong> Pick an installed text generation model. An embedding model alone will not produce a corrected sentence.</li>
        ${release.reviewBeforeReplace ? '<li><strong>Model unavailable.</strong> Qelvora filters cloud models and checks local model details before sending text. If it cannot verify a model, choose a downloaded writing model in Start here.</li>' : ''}
      </ul>
      <h2>Does the model finish a short request?</h2>
      <p>Open ${editor} and use Correct on a line you can inspect. This removes capture permissions and screen recognition from the test.</p>
      ${sample('She have the notes.', 'She has the notes.')}
      <p>If the first run is slow, let the model load. If short passages work but a long one stops mid-sentence, split the draft at a paragraph boundary. If the editor works but another app does not, check the <a href="/blog/macos-text-correction-workflow-any-app/">capture method</a>.</p>`
  },
  prompts: {
    slug: 'best-prompts-local-llm-text-correction', date: '2026-07-03', group: 'Proofreading',
    title: 'Ask for a small correction or a deliberate rewrite',
    search: 'Prompts for local LLM text correction and rewriting',
    topics: 'Shorter More professional More natural More playful writing mode',
    lead: 'A good editing instruction tells the model which parts it may change and which facts have to survive.',
    related: ['grammar', 'models', 'codingPrompts'],
    body: `
      <h2>For a minimal edit</h2>
      <p>Type or paste your draft in <strong>${editor}</strong> and choose <strong>Correct</strong>. ${release.reviewBeforeReplace ? 'Selections and screen captures start with a correction. For a different style, use the writing mode menu in the editor.' : ''} When comparing a model directly in Ollama, you can try this instruction with the draft on the next line.</p>
      <blockquote>Fix spelling, grammar and punctuation. Keep the tone, names, numbers and line breaks. Return just the edited text.</blockquote>
      ${sample('Thanks Jo, the two files is in folder A-14.', '“Files” needs “are”. Jo, the number of files and A-14 must stay.')}
      <h2>For a shorter message</h2>
      <p>Try <strong>Shorter</strong> when you want to remove repetition. In a direct model test, make the constraint specific.</p>
      <blockquote>Shorten this update to two sentences. Keep the reason for the delay, who owns the next step and the promised date. Leave uncertainty intact.</blockquote>
      <h2>For a more natural voice</h2>
      <p>With <strong>More natural</strong>, keep a sample of your usual greeting and closing. If a familiar “Hi Jo” turns into “Dear valued colleague”, revert. For formal replies, try More professional and check that it adds no commitments.</p>
      <p>Qelvora’s editor is for the draft itself. Put these instructions in a separate model test when comparing prompts. Including them in the draft can cause the model to edit the instructions too.</p>`
  },
  bilingual: {
    slug: 'local-spell-checker-french-english-macos', date: '2026-07-03', group: 'Translation',
    title: 'Proofread a bilingual message',
    search: 'French and English spell checking on macOS',
    lead: 'Keep each sentence in its own language, especially when French and English share the same line.',
    related: ['french', 'translation', 'grammar'],
    body: `
      <h2>Try a French sentence first</h2>
      ${sample('<span lang="fr">Bonjour Léa, est ce que tu peut relire le devis avant 14 h ?</span>', '<span lang="fr">Bonjour Léa, est-ce que tu peux relire le devis avant 14 h ?</span>', 'Result')}
      <p>This Qwen3 4B Instruct result fixed the hyphens and verb while keeping <span lang="fr">“tu”</span>. Check that a correction does not quietly switch to the more formal <span lang="fr">“vous”</span>.</p>
      <h2>Watch the boundary between languages</h2>
      <p>Try <span lang="fr">“Je serai là à 18 h.</span> See you tomorrow!” in <strong>Correct</strong>. In a local test the model inserted a space before the English exclamation mark. Even a correct sentence can pick up punctuation rules from the adjacent language.</p>
      <p>If that happens, run the two sentences separately. Leave names, product identifiers and links intact. Translate the message only when the recipient needs one language throughout.</p>
      <h2>Check time expressions</h2>
      <p>French <span lang="fr">“avant 14 h”</span> means “before 2 pm.” Dropping “before” changes the agreement. Read deadlines, quantities and negatives again after any translation.</p>
      <p lang="fr"><a href="/blog/correcteur-orthographique-local-llm/">Lire le guide en français</a></p>`
  },
  translationPrivacy: {
    slug: 'local-ai-translation-privacy-guide', date: '2026-07-03', group: 'Privacy',
    title: 'Keep a translation local from draft to paste',
    search: 'Local AI translation and privacy on Mac',
    topics: 'clipboard history local cloud model',
    lead: 'The model is one part of a translation workflow. Check what you select, what gets saved and where the answer is pasted.',
    related: ['translation', 'privacy', 'offline'],
    body: `
      <h2>Limit the input to the question</h2>
      <p>If a customer asks for an updated delivery time, you may only need the question and the product name. Leave the address, tracking number and earlier replies out of your translation draft.</p>
      ${sample('Could you confirm delivery to [CITY] before [DATE]?', '<span lang="fr">Pourriez-vous confirmer la livraison à [CITY] avant le [DATE] ?</span>', 'Possible wording')}
      <p>Replace identifying details with clear markers before you begin. Check that none were lost or translated. Restore their values only in the final message.</p>
      <h2>Choose the model deliberately</h2>
      <p>Use a downloaded text model with Ollama. A <a href="https://docs.ollama.com/cloud">cloud model</a> can be accessible through a local Ollama app. ${release.reviewBeforeReplace ? 'Qelvora blocks models it identifies as remote or cannot verify. In Write or translate, choose <strong>Translate original</strong> to translate the draft directly.' : 'Verify the exact tag and run a harmless offline test first.'}</p>
      <h2>Check the copies left behind</h2>
      <p>${release.reviewBeforeReplace ? 'Translations are excluded from Qelvora history. If you correct first, that correction can be saved when history is on. ' : ''}${history}</p>
      <p>${release.reviewBeforeReplace ? 'Correct selection reads via Accessibility without the clipboard by default. Leave <a href="/blog/macos-text-correction-workflow-any-app/">Allow temporary Copy</a> off for sensitive text. ' : ''}If a clipboard manager records copied translations, it may hold a second copy. Check whether the destination editor syncs drafts automatically before pasting anything private.</p>
      <p>For an important message, ask someone fluent in both languages to review a version with the personal details removed.</p>`
  },
  capture: {
    slug: 'macos-text-correction-workflow-any-app', date: '2026-07-03', group: 'Setup',
    title: 'Choose how to capture text from a Mac app',
    search: 'Correct selected or on-screen text in Mac apps',
    topics: captureTopics,
    lead: 'Start with the way the source app treats text. A message you can edit, a read-only page and a screenshot call for different approaches.',
    related: ['discord', 'menu', 'privacy'],
    body: `
      <h2>For an important draft, use the editor</h2>
      <p>Choose <strong>${editor}</strong> in the Qelvora menu. Paste a paragraph and leave the original in place. Review the result and copy back just the lines you accept. This also works if you prefer to leave capture permissions off.</p>
      <h2>For editable text, check the selection</h2>
      <p>Try a disposable sentence in a plain text editor first. Highlight a few words and choose <strong>Correct selection</strong>. Allow Accessibility only if you want to use this route.</p>
      <p>${selection}</p>
      ${hiddenSelection}
      <h2>For a screenshot, draw around the words</h2>
      <p>Press <kbd>⌥</kbd> <kbd>Space</kbd> or choose <strong>Select screen area</strong>. The default shortcut opens a rectangular selector. If another app uses those keys, change the shortcut in Qelvora settings.</p>
      <p>The screen route needs Screen Recording permission. Keep the selection to a single text column and exclude names in sidebars. Check the first and last words of every line. A cropped word can turn an accurate edit into a misleading suggestion.</p>
      <p>${release.reviewBeforeReplace ? 'Qelvora captures a screen area only on request. Selections and screen areas default to correction. Review the screen result and choose <strong>Copy</strong>. For a different writing style, type or paste the text in <strong>Write or translate</strong> and select a writing mode. For <a href="/blog/local-ai-translation-macos/">direct translation</a>, choose <strong>Translate original</strong> in the feather menu.' : 'Screen recognition gives you text to copy. It cannot change the words in an image.'}</p>`
  },
  discord: {
    slug: 'local-discord-spell-checker-macos', date: '2026-07-16', group: 'Proofreading',
    title: 'Proofread Discord text on your Mac',
    search: 'Local Discord spell checker for Mac with screen OCR',
    topics: 'Screen Recording shortcut Option Space screenshot',
    lead: 'Use a small rectangle to read a message you can’t select, or check your own reply in the Qelvora editor before sending it.',
    related: ['capture', 'bilingual', 'privacy'],
    body: `
      <h2>Read a message without copying the channel</h2>
      <ol>
        <li>Make the message large enough to read comfortably. Keep avatars, timestamps and adjacent replies outside the area.</li>
        <li>Choose <strong>Select screen area</strong> or press <kbd>⌥</kbd> <kbd>Space</kbd>. macOS may ask you to allow Screen Recording.</li>
        <li>Drag a rectangle around the message. Press Escape to cancel, or release the mouse button to read it.</li>
        <li>Compare the recognized words with the original message. Review the correction and choose Copy to take the result back to Discord.</li>
      </ol>
      <h2>Look closely at Discord-specific text</h2>
      ${sample('Can @Jo review the notes in #release-qa at 15:00?', 'Keep the handle, channel name and exact time unchanged.')}
      <p>Mentions can look like normal words after text recognition. A copied handle may be plain text when pasted. Check who will be notified in Discord. For code blocks, copy the text directly so indentation and punctuation survive.</p>
      <h2>Check a reply you’re still writing</h2>
      <p>Open <strong>${editor}</strong>, paste your unsent draft and use <strong>Correct</strong>. Copy it back after review. Nothing in this flow sends a message to the channel.</p>
      <p>${history}</p>`
  },
  menu: {
    slug: 'macos-ai-writing-menu-bar-app', date: '2026-07-03', group: 'Setup',
    title: 'Find Qelvora in the Mac menu bar',
    search: 'Use the Qelvora AI writing menu bar app on macOS',
    topics: 'feather Refresh shortcut Option Space Settings ' + editor,
    lead: 'After installation, look for the feather at the top of your screen. The menu is where you start writing, change models and reach settings.',
    related: ['setup', 'capture', 'connection'],
    body: `
      <h2>The app opened but I don’t see a document</h2>
      <p>Open Qelvora from Applications. Look along the right side of the macOS menu bar for its feather. If the menu bar is hidden in full screen, move the pointer to the top edge. ${release.reviewBeforeReplace ? 'On first launch, Start here walks you through connecting Ollama, choosing a model and correcting a sample. You can reopen it from the feather menu.' : 'Click the feather and choose Write to open the editor.'}</p>
      <h2>Pick an entry point</h2>
      <ul>
        <li><strong>${editor}</strong> lets you type or paste a draft and choose a writing mode.</li>
        <li>${selection}</li>
        <li><strong>Select screen area</strong> starts a rectangular capture on request. Its default shortcut is <kbd>⌥</kbd> <kbd>Space</kbd>. Review and copy the result.</li>
        ${release.reviewBeforeReplace ? '<li><strong>Translate original</strong> lets you choose Selected text or Screen area and a language to translate without correcting first.</li>' : ''}
      </ul>
      ${hiddenSelection}
      <h2>Check the active model</h2>
      <p>If you see an Ollama warning, open Ollama and refresh Qelvora. A model name can be a saved preference even if its files are missing. Check Settings → Model for an installed tag and run a test on a single line.</p>
      <p>Closing the editor leaves the menu bar utility available. To exit the app, choose Quit in the Qelvora menu.</p>`
  },
  offline: {
    slug: 'macos-ai-text-correction-without-cloud', date: '2026-07-02', group: 'Privacy',
    title: 'Check that proofreading works offline',
    search: 'AI text correction on macOS without cloud inference',
    topics: 'offline Wi-Fi Refresh Qwen2.5:3b',
    lead: 'A short offline test can verify that your current model answers on your Mac after the initial downloads.',
    related: ['setup', 'privacy', 'connection'],
    body: `
      <h2>Prepare while connected</h2>
      <p>Install Qelvora and Ollama. Download a text generation model such as <code>qwen2.5:3b</code> and select it. Run a simple correction while connected so you know the editor and model are working.</p>
      <h2>Run a new sentence without a network</h2>
      <ol>
        <li>Leave Ollama running. Disconnect Wi-Fi and any wired or tethered internet connection when convenient.</li>
        <li>In <strong>${editor}</strong>, type a different sentence with a made-up name or number. Use <strong>Correct</strong>.</li>
        <li>Compare the result with the original. Check that the number still matches.</li>
      </ol>
      ${sample('The 17 blue folders is on my desk.', 'The 17 blue folders are on my desk.')}
      <p>If this works, that particular model can complete the request offline. It does not establish how every other model, clipboard manager or email client on your Mac behaves.</p>
      <h2>If the test fails</h2>
      <p>Make sure the model finished downloading. ${release.reviewBeforeReplace ? 'Qelvora rejects cloud models and models it cannot verify. Choose a local writing model in Start here.' : 'Check whether you chose an <a href="https://docs.ollama.com/cloud">Ollama cloud model</a> or a local one.'} If Qelvora cannot reach Ollama, reopen Ollama and refresh the model list before repeating the test.</p>`
  },
  checklist: {
    slug: 'local-ai-writing-security-checklist', date: '2026-07-03', group: 'Privacy',
    title: 'Before you proofread a confidential draft',
    search: 'Local AI writing security checklist for Mac users',
    topics: 'signature DMG checksum SHA-256 clipboard history permissions',
    lead: 'Check the model, the text you supply and the places a correction can remain. Start with a fictional example.',
    related: ['privacy', 'offline', 'teams'],
    body: `
      <h2>Before the first real message</h2>
      <ul>
        <li>Check that the text is allowed in your organization’s chosen tools. Use a fictional substitute if that is unclear.</li>
        <li>Use the <a href="/#download">official download</a>. Compare the disk image checksum with the published value to check the file you received.</li>
        <li>Confirm the exact model tag. <a href="https://docs.ollama.com/cloud">Ollama offers remote inference</a> as well as local models. Run a fresh sentence offline.</li>
        <li>Start with <strong>${editor}</strong>. Enable access to selections or the screen only when you need those features. ${release.reviewBeforeReplace ? 'For sensitive text, leave Settings → Capture → Allow temporary Copy off. <a href="/blog/macos-text-correction-workflow-any-app/">Correct selection</a> uses Accessibility without the clipboard by default.' : ''}</li>
      </ul>
      <h2>When drafting</h2>
      <p>Remove individual names, account numbers and unrelated quoted text. If you need a structure for a reply, a sentence like the one below may be sufficient.</p>
      ${sample('We received [DOCUMENT] on [DATE]. The next review is scheduled for [DAY].', 'Keep both dates distinct. Avoid adding a decision or an expected outcome.')}
      <h2>After copying the result</h2>
      <p>Check the destination, including any recipients on the thread. Review the clipboard history settings on shared devices. ${history}</p>
      <p>Local processing is one property of the workflow. Whether a particular draft belongs in it depends on its contents and the rules that apply to your team.</p>`
  },
  copy: {
    slug: 'ai-writing-without-copy-paste-cloud', date: '2026-07-03', group: 'Privacy',
    title: 'Edit a paragraph without opening a cloud chat',
    search: 'Local AI writing on Mac without a cloud chat',
    topics: 'clipboard Accessibility selection screen area ' + (release.reviewBeforeReplace ? 'Allow temporary Copy Services' : ''),
    lead: 'Work on the paragraph you want to improve without pasting an entire email thread into a browser.',
    related: ['capture', 'offline', 'privacy'],
    body: `
      <h2>Choose the smallest useful passage</h2>
      <p>A request for a meeting usually needs the question and the proposed time. It rarely needs the previous ten emails, signatures or attachment names. Type or paste those two lines in <strong>${editor}</strong> and select a downloaded model.</p>
      ${sample('Wednesday morning work for me. Would 10:30 suit you?', 'Wednesday morning works for me. Would 10:30 suit you?', 'Possible edit')}
      <h2>When you want to skip a manual copy</h2>
      <p>${selection}</p>
      ${hiddenSelection}
      <p>To read a screenshot, choose Select screen area and draw a rectangle around the words. Leave contact names and notifications outside. Check the recognized text against the image, then copy the result.</p>
      <h2>Consider the destination too</h2>
      <p>An email client can save a draft remotely while you are typing. An independent clipboard tool can store copied text. Review where those copies go if you are trying to keep a draft within one device.</p>
      <p>${history}</p>`
  },
  compare: {
    slug: 'local-grammar-checker-vs-grammarly', date: '2026-07-03', group: 'Proofreading',
    title: 'Qelvora or Grammarly for my Mac?',
    search: 'Local grammar checker vs. Grammarly on Mac',
    lead: 'Decide when you want suggestions, whether you work offline and how much setup you are willing to do.',
    related: ['grammar', 'offline', 'setup'],
    body: `
      <h2>Start with the connection requirement</h2>
      <p><a href="https://support.grammarly.com/hc/en-us/articles/115000091011-Can-I-use-Grammarly-offline">Grammarly’s support page</a> says its suggestions require an internet connection. Qelvora can run without one after you install Ollama and download a local model. The model takes disk space and uses your Mac’s memory.</p>
      <h2>Choose when the check happens</h2>
      <p>If you want suggestions in a particular application as you type, check <a href="https://support.grammarly.com/hc/en-us/articles/360041105652-Grammarly-with-other-apps-Slack-Skype-Apple-Mail-Discord-etc">Grammarly’s app guidance</a>. Qelvora works on demand. You open a draft, select text or draw a rectangle when you want a second pass.</p>
      <h2>Compare with the same sample</h2>
      ${sample('The next two meetings is optional. We haven’t changed the deadline.', 'Fix the verb, keep the negative and preserve the distinction between the meetings and the deadline.')}
      <p>Try one sentence you know is already correct and one that contains a typical mistake. Count how many suggested edits you would keep. Then repeat in the app where you write most. Include setup, unwanted rewrites and the work of moving the result back in your comparison.</p>`
  },
  alternative: {
    slug: 'private-chatgpt-alternative-mac', date: '2026-07-02', group: 'Privacy',
    title: 'When a local editor is enough',
    search: 'A local alternative to ChatGPT for editing text on Mac',
    lead: 'If the task is to clean up a paragraph you already wrote, a short local edit can take the place of a chat prompt.',
    related: ['privacy', 'models', 'copy'],
    body: `
      <h2>Start with a finished thought</h2>
      <p>A local editor is useful when you know what you want to say. Open Qelvora and choose <strong>${editor}</strong>. Paste a paragraph, then pick <strong>Correct</strong> for a minimal edit or <strong>Shorter</strong> to remove repetition.</p>
      ${sample('I just wanted to let you know that we’re still waiting for feedback from Jo.', 'We’re still waiting for feedback from Jo.', 'Possible shorter version')}
      <p>The shorter sentence keeps the same status. “Jo will reply today” would introduce a deadline that was never agreed.</p>
      <h2>Know when the task is bigger</h2>
      <p>Qelvora has no browser research step, conversation thread or access to your project files. If you need sources, a factual answer or a decision about missing information, work that out first. Bring the resulting draft back for a language pass.</p>
      <h2>Check the local part</h2>
      <p>Use a downloaded Ollama model, try a fresh sentence offline and review the history settings. ${history}</p>`
  },
  email: {
    slug: 'local-llm-email-assistant-mac', date: '2026-07-03', group: 'Writing',
    title: 'Edit an email without changing the request',
    search: 'Local AI email editing on Mac with Ollama',
    lead: 'A clear email leaves the reader in no doubt about the action, who owns it and when it is due.',
    related: ['grammar', 'supportTone', 'translation'],
    body: `
      <h2>Separate your reply from the thread</h2>
      <p>Copy just the new message into <strong>${editor}</strong>. Leave old replies and signatures behind. For a reply with a deadline, keep the request and deadline in the same selection.</p>
      ${sample('Hi Ana, can you sends the updated draft by Friday? I’ll check the figures on Monday.', 'Hi Ana, can you send the updated draft by Friday? I’ll check the figures on Monday.', 'Possible correction')}
      <h2>Make one change at a time</h2>
      <p>Run Correct first. Check that Ana still sends the draft and that you still check the figures. If you also want a different tone, try More professional on the original and compare the two messages.</p>
      <p>Notice the difference between “by Friday” and “on Friday”. One allows an earlier delivery. “I’ll check” also carries a different commitment from “I’ll approve”. Keep the version that reflects the conversation.</p>
      <h2>Before sending</h2>
      <p>Copy only the revised paragraph back. Check the name, recipients, attachment and actual date in your email app. Qelvora edits the selected text and cannot confirm that the document you mentioned is attached.</p>`
  },
  supportTone: {
    slug: 'improve-customer-support-replies-ai-mac', date: '2026-07-02', group: 'Writing',
    title: 'Write a clearer reply to a frustrated customer',
    search: 'Improve customer support replies with local AI on Mac',
    lead: 'Start with what happened, say what you have checked and give one next step the customer can actually take.',
    related: ['supportCheck', 'email', 'translationPrivacy'],
    body: `
      <h2>Write the verified facts yourself</h2>
      <p>Imagine that a customer has tried to export a file twice. You can see that the job is still queued. You do not know when it will finish. Keep those boundaries in the draft you give Qelvora.</p>
      ${sample('We see the export is still queued. Do not start a new export for now. We have no completion time.', 'I can see your export is still queued. Please leave it running. We don’t have an estimated finish time yet.', 'Possible wording')}
      <h2>Check the tone without adding a promise</h2>
      <p>Paste the draft into <strong>${editor}</strong> and try More natural for a straightforward reply. Read it from the customer’s point of view. If it asks them to repeat an action they already tried or promises a resolution “shortly”, remove that line.</p>
      <p>When you have a confirmed follow-up time, state it explicitly and include the time zone. When you have none, explain what signal the customer should watch for.</p>
      <h2>Return to the ticket</h2>
      <p>Copy the message back, check the latest status and read the newest customer reply. Use the ticket itself to verify account details. Keep internal notes, customer identifiers and other conversations out of the draft you proofread.</p>`
  },
  supportCheck: {
    slug: 'local-ai-proofreading-for-customer-support', date: '2026-07-03', group: 'Writing',
    title: 'Proofread support replies before they leave the queue',
    search: 'Local AI proofreading for customer support teams',
    lead: 'A final language pass should preserve ticket status, eligibility and the exact action already taken.',
    related: ['supportTone', 'teams', 'checklist'],
    body: `
      <h2>Mark the words that carry a decision</h2>
      <p>Before editing, identify which events have happened. “Received”, “approved”, “issued” and “arrived” describe four different stages of a refund. Changing any one of them can give the customer the wrong expectation.</p>
      ${sample('We has received your request. Your refund is still under review.', 'We have received your request. Your refund is still under review.', 'Possible correction')}
      <p>In <strong>${editor}</strong>, use Correct. If the output says “Your refund has been processed”, discard it even if every word is spelled correctly.</p>
      <h2>Review a translated reply separately</h2>
      <ul>
        <li>Compare the negative, conditional language and waiting period in both versions.</li>
        <li>Keep account identifiers out of the working copy. Restore them in the ticketing system after checking the wording.</li>
        <li>Confirm whether each link points to a customer-facing page.</li>
      </ul>
      <h2>Build a shared practice set</h2>
      <p>Use fictional tickets for a pending request, a denied request and a confirmed action. Whenever you change models, compare how each stage is expressed. Have the person responsible for the ticket approve the final answer in the original system.</p>`
  },
  notes: {
    slug: 'local-ai-notes-meeting-summaries-mac', date: '2026-07-03', group: 'Writing',
    title: 'Turn meeting notes into a short follow-up',
    search: 'Edit meeting notes and summaries locally on Mac',
    lead: 'Separate decisions from suggestions before shortening your notes. A model can make an open question sound settled.',
    related: ['email', 'teams', 'founders'],
    body: `
      <h2>Label the status of each line</h2>
      <p>Use one line for each confirmed decision, action or unresolved question. Add an owner and date only when they were agreed. If the notes are incomplete, leave a question for the participants.</p>
      ${sample('Jo suggested Friday for a pilot. No date agreed. Ana will confirm capacity on Wednesday.', 'Keep Friday tentative. Ana owns the capacity check, not the launch.')}
      <h2>Shorten one topic at a time</h2>
      <p>Open <strong>${editor}</strong>. Select Shorter for a repeated explanation, then compare it with your original. Keep related constraints together, especially “if”, “after” and “subject to approval”. Use Correct if your bullet points are already concise.</p>
      <p>Qelvora works on written text. Bring your own notes or a permitted transcript excerpt. It does not join meetings or identify speakers.</p>
      <h2>Send a useful follow-up</h2>
      <p>A clear version of the example would read “Ana will confirm capacity on Wednesday. Friday is a possible pilot date, pending confirmation.” Check this against your notes, then invite corrections on the open question. Leave private side conversations out of the shared summary.</p>`
  },
  teams: {
    slug: 'local-llm-writing-workflow-small-teams', date: '2026-07-03', group: 'Writing',
    title: 'Agree on a writing workflow for a small team',
    search: 'A local LLM writing workflow for small Mac teams',
    lead: 'A team can share editing rules and examples while each writer runs their own local model.',
    related: ['checklist', 'models', 'supportCheck'],
    body: `
      <h2>Use one task for the first trial</h2>
      <p>Pick a recurring message, such as an update about a delayed shipment. Write three fictional drafts. Include a missing date, a negative and an order reference. Agree on the facts that every acceptable edit must preserve.</p>
      ${sample('The replacement can ship after [DATE] if [PART] arrives.', 'Reject a rewrite that says it will ship on [DATE].')}
      <h2>Make the trial repeatable</h2>
      <ul>
        <li>Record the Qelvora version, exact Ollama model tag and editing mode.</li>
        <li>Try the same examples on the least powerful Mac the team uses.</li>
        <li>Compare outputs for changes to dates, duties, negative wording and preferred terminology.</li>
        <li>Keep the final review in the system where the message is sent.</li>
      </ul>
      <h2>Agree on exceptions</h2>
      <p>Choose who reviews unusual cases and which material must stay out of editing tools. Qelvora is a utility on each Mac. It has no shared approval queue. Keep your team’s policy, sample set and approval record in the tools you already use.</p>
      <p>${history} Include this check when setting up a shared workstation.</p>`
  },
  founders: {
    slug: 'private-ai-writing-for-founders-macos', date: '2026-07-03', group: 'Writing',
    title: 'Edit a founder update without inflating progress',
    search: 'Private AI writing for founders on macOS',
    lead: 'A useful update separates what shipped, what customers tried and what still needs a decision.',
    related: ['notes', 'release', 'checklist'],
    body: `
      <h2>Tag each claim before you edit</h2>
      <p>Write the source of each number in your working notes. Distinguish a signup from an active user, a pilot from a paying customer and a date under discussion from a commitment.</p>
      ${sample('We have invited 12 teams. Four have tried the build. Two asked for pricing.', 'Four of the 12 invited teams tried the build. Two asked about pricing.', 'Possible shorter version')}
      <p>“Six customers are interested” would combine groups that may overlap. “Two conversions” would claim something you have not observed.</p>
      <h2>Ask for one kind of help</h2>
      <p>In <strong>${editor}</strong>, use Correct to clean up the draft. Try Shorter on the original for a second version. Compare quantities and the words around them. Leave unpublished names and detailed financial tables out of the text if the point is simply to improve a paragraph.</p>
      <h2>Make the request explicit</h2>
      <p>End with the specific introduction, feedback or decision you need. Review the final draft against your source notes. A local model can tighten a request but cannot verify the business metrics behind it.</p>`
  },
  developers: {
    slug: 'private-ai-writing-for-developers', date: '2026-07-03', group: 'Development',
    title: 'Proofread technical writing without changing identifiers',
    search: 'Private AI writing for developers on Mac',
    lead: 'Edit the explanation around a command, stack trace or code sample while keeping machine-readable fragments intact.',
    related: ['issue', 'codingPrompts', 'release'],
    body: `
      <h2>Separate prose from literal text</h2>
      <p>Copy the explanation into <strong>${editor}</strong>. Leave code fences, terminal output and configuration files in your editor. Remove secrets, customer data and private hostnames from the working sample.</p>
      ${sample('The flag <code>--dry-run</code> show which files would change.', 'The flag <code>--dry-run</code> shows which files would change.', 'Possible correction')}
      <p>Check that both hyphens are ASCII hyphens and that “would” remains conditional. A typographic dash or a claim that files “will” change alters how a reader understands the command.</p>
      <h2>Review changes in your editor</h2>
      <p>Run Correct first, paste back only the prose and read the document diff. Check inline function names, capitalization, paths and version numbers. A fluent explanation can still be wrong about the software.</p>
      <h2>When text comes from a screenshot</h2>
      <p>Use rectangular capture for a paragraph in a screenshot. For an exact error code or a command, obtain the original text whenever possible. Character recognition can confuse a zero with the letter O or lose indentation.</p>`
  },
  issue: {
    slug: 'github-issues-release-notes-ai-writing', date: '2026-07-02', group: 'Development',
    title: 'Write a GitHub issue someone can reproduce',
    search: 'Use local AI to edit GitHub issues and fix notes',
    lead: 'Keep the observed failure, the intended result and the proposed fix separate so a maintainer can test the report.',
    related: ['release', 'developers', 'codingPrompts'],
    body: `
      <h2>Record the smallest reproduction</h2>
      <p>Write the app version, operating system, starting state and exact steps. Copy the error message separately from your own explanation. Remove personal file paths and private data before preparing a public issue.</p>
      ${sample('When I switch the example to French and press Copy, the clipboard still contains the English text.', 'The report names the starting action and observable result. Add the version and whether it happens every time.')}
      <p>This is a fictional example of an issue report. “The language selector is broken” gives a maintainer much less to test.</p>
      <h2>Edit just the explanation</h2>
      <p>Use Correct in Qelvora, then compare the sequence of steps with the original. Preserve menu labels exactly. Put any guessed cause under a separate heading and label it as a hypothesis.</p>
      <h2>After a fix is verified</h2>
      <p>Use the same steps to check the patch. A release note for the example could say “Copy now uses the currently displayed translation.” Publish a fix note only after you can reproduce the corrected behavior in the version you are describing.</p>`
  },
  release: {
    slug: 'local-ai-for-release-notes-changelogs', date: '2026-07-03', group: 'Development',
    title: 'Turn verified changes into release notes',
    search: 'Use local AI for release notes and changelogs on Mac',
    lead: 'Start with the build people can actually download. Write one user-visible change per line before asking for a shorter version.',
    related: ['issue', 'developers', 'founders'],
    body: `
      <h2>Sort changes by what has shipped</h2>
      <p>Check the version, release tag and installation file. Keep unreleased work, internal refactors and experiments in separate notes. If a feature is available only on a particular Mac or only after enabling a setting, include that condition.</p>
      ${sample('Fixed an issue where the export dialog sometimes forgot the folder selected for the previous export.', 'The export dialog remembers your last folder.', 'Example release note')}
      <h2>Choose the right level of detail</h2>
      <p>Paste a small group of verified items into <strong>${editor}</strong> and try Shorter. Keep one behavior per bullet. If the result combines unrelated fixes into “Improved performance and reliability”, return to the original descriptions.</p>
      <h2>Protect migration details</h2>
      <p>Check the old and new setting names, the minimum system version and the action required of existing users. Leave commands and version strings outside broad rewrites. Explain what happens to stored data if the default changes.</p>
      <p>Read each final bullet against the installed build. A passing test in a development branch is useful evidence for the next release, but readers of the current changelog need to know what they can use today.</p>`
  },
  codingPrompts: {
    slug: 'polish-coding-assistant-prompts-local-ai', date: '2026-07-03', group: 'Development',
    title: 'Make a coding request easier to verify',
    search: 'Polish coding assistant prompts with local AI',
    lead: 'State the behavior you want, the part of the project that may change and how you will check the outcome.',
    related: ['developers', 'issue', 'prompts'],
    body: `
      <h2>Replace a broad request with an example</h2>
      ${sample('Improve search on mobile.', 'At 320 pixels wide, keep the search field inside the page. Show a clear reset action when there are no matches. Keep the desktop layout unchanged.', 'Possible brief')}
      <p>The second version gives a developer a viewport, an action and a boundary. Add a concrete failing example from your own project before you ask for help.</p>
      <h2>Edit the request as prose</h2>
      <p>Use <strong>Correct</strong> in <strong>${editor}</strong>. Keep filenames, commands and expected output separate from the sentences you want cleaned up. A local writing model cannot inspect your checkout or verify a command.</p>
      <h2>Check what changed</h2>
      <ul>
        <li>Confirm that “only”, “except” and “do not” still constrain the same behavior.</li>
        <li>Compare paths and numbers exactly. Keep the original reproduction steps.</li>
        <li>Remove private data before pasting the request into another tool. That destination has its own data handling rules.</li>
      </ul>
      <p>Ask for the result of the check that matters. For the search example, that means the small-screen layout and the empty-results action, alongside a desktop regression check.</p>`
  },
};
