import { page, icon, mark, download, dmg, repo, origin, release, homeFor, libraryFor, publisher, developer, softwareId, website } from './shell.mjs';
import { resultsPath } from './content.mjs';

const english = {
  title: 'Qelvora for Mac — Offline grammar checker and translator',
  description: 'Check spelling, rewrite drafts and translate selected or on-screen text locally with Ollama. Qelvora is free and open source for macOS 14 and later.',
  heading: 'Proofread and <span>translate locally.</span>',
  lead: 'Qelvora is a free, open-source grammar checker for Mac. Fix spelling, rewrite drafts and translate text offline with Ollama.',
  methods: [
    ['Write', 'Choose Write or translate in the menu bar. Type or paste a draft without granting capture permissions.'],
    ['Correct a selection', 'Highlight text and choose <a href="/blog/macos-text-correction-workflow-any-app/">Correct selection</a>. Review the result, then copy it or use Replace selection if available.'],
    ['Read the screen', 'With Screen Recording enabled, press <kbd><span class="sr-only">Option</span><span aria-hidden="true">⌥</span></kbd> <kbd>Space</kbd> and draw around the words. You can also <a href="/blog/translate-screenshot-mac-offline/">translate a screen area</a>.']
  ],
  setup: [
    ['Start Ollama','Install <a href="https://ollama.com/download/mac">Ollama for Mac</a>. Open it and leave it running so Qelvora can use your local model.'],
    ['Open Qelvora','Open the DMG, drag Qelvora to Applications and launch it there. Choose Start here from the feather menu.'],
    ['Try a local model','Choose an installed model or download the suggestion (about 1.9–2.5 GB). Then click Correct sample. <a href="/blog/ollama-setup-writing-assistant-macos/">Setup help</a>']
  ],
  reading: [
    ['Models','Choose an Ollama model for your Mac','/blog/best-ollama-models-for-mac-writing/'],
    ['Proofreading','Check grammar in a draft','/blog/local-grammar-checker-macos/'],
    ['Translation','Translate a message without losing the tone','/blog/local-ai-translation-macos/'],
    ['Comparison','Compare six Mac checkers and try the examples','/blog/offline-grammar-checkers-mac/'],
    ['Test','See 24 English and French corrections with Qwen3',resultsPath(false)]
  ],
  questions: [
    ['Can I use Qelvora offline?', 'Yes. Download Qelvora, Ollama and a local writing model first. Then keep Ollama running and <a href="/blog/macos-ai-text-correction-without-cloud/">try a correction offline</a>. Model downloads and software updates need a connection.'],
    ['Does it work on an Intel Mac?', 'Yes, on macOS 14 or later. Ollama runs on the CPU on Intel Macs. <a href="/blog/writing-tools-intel-mac/">Start with a small model</a> and try a short email. You don’t need Apple Intelligence.'],
    ['Which Ollama model works for bilingual proofreading?', 'In <a href="/blog/best-local-llms-for-writing/#model-test">our comparison of 72 texts</a>, Qwen3 4B Instruct kept both languages in three out of four mixed drafts. Qwen 2.5 1.5B translated part of all four. Check <a href="/blog/best-local-llms-for-writing/#model-licenses">the license for your exact model</a> before downloading.'],
    ['Can I use it instead of Grammarly?', 'For a draft you want to check on demand, yes. Qelvora shows a proposed edit after you ask for it. If you prefer suggestions while typing, <a href="/blog/local-grammar-checker-vs-grammarly/">compare the two workflows</a>.'],
    ['What can Qelvora read?', 'Write or translate uses text you type or paste. Correct selection uses Accessibility without the clipboard by default. Screen Recording lets Qelvora recognize text in a rectangle you draw, including in <a href="/blog/local-discord-spell-checker-macos/">Discord</a>.'],
    ['Which languages can I translate into?', 'English, French, Spanish, German, Italian, Chinese and Japanese. Quality depends on the model. Check names, tone and deadlines. For a <a href="/blog/local-spell-checker-french-english-macos/">bilingual draft</a>, try one language at a time.'],
    ['Why did the language change when I rewrote my draft?', 'A local model can translate a sentence while changing its tone. Try Correct first and check the language before copying. See <a href="/blog/best-prompts-local-llm-text-correction/#editing-modes">what changed in a test of three writing modes</a> with Qwen3 4B Instruct.'],
    ['What if Ollama can’t connect?', 'Open Ollama on this Mac and choose Start here → Refresh in Qelvora. If the model list stays empty, run the <a href="/blog/local-ollama-text-correction/">connection checks</a>.'],
    ['Does Qelvora work on Windows?', 'The app requires macOS 14 or later. On Windows, Linux or a phone, choose Copy Mac link above and open it on your Mac.']
  ]
};
const french = {
  title:'Qelvora pour Mac — Correcteur orthographique hors ligne',
  description:'Corrige le français et l’anglais, reformule et traduis tes textes sur Mac avec Ollama. Qelvora est gratuit et open source dès macOS 14.',
  heading:'Corrige et <span>traduis sur Mac.</span>',
  lead:'Qelvora corrige l’orthographe et la grammaire, reformule et traduit tes textes hors ligne avec Ollama.',
  methods:[
    ['Écrire','Ouvre Write or translate dans la barre des menus. Tape ou colle ton brouillon sans donner accès aux autres applications.'],
    ['Corriger une sélection','Surligne une phrase et lance <a href="/fr/guides/corriger-texte-selectionne-mac/">Correct selection</a>. Relis la correction avant de la copier ou de choisir Replace selection si le bouton est disponible.'],
    ['Lire à l’écran','Autorise l’enregistrement de l’écran. Appuie sur <kbd><span class="sr-only">Option</span><span aria-hidden="true">⌥</span></kbd> <kbd>Espace</kbd> puis encadre les mots. Tu peux aussi <a href="/fr/guides/traduire-capture-ecran-mac/">traduire une zone de l’écran</a>.']
  ],
  setup:[
    ['Démarre Ollama','Installe <a href="https://ollama.com/download/mac">Ollama pour Mac</a>. Ouvre-le et laisse-le tourner pour que Qelvora puisse utiliser ton modèle local.'],
    ['Ouvre Qelvora','Ouvre le DMG, glisse Qelvora dans Applications et lance-le depuis ce dossier. Clique sur la plume dans la barre des menus puis sur Start here.'],
    ['Essaie un modèle local','Sélectionne un modèle déjà installé ou télécharge la suggestion (environ 1,9 à 2,5 Go). Choisis Français puis Correct sample. <a href="/fr/guides/installer-ollama-mac/">Aide à l’installation</a>']
  ],
  reading:[
    ['Modèles','Choisir un modèle Ollama pour son Mac','/fr/guides/modele-ollama-memoire-mac/'],
    ['Correction','Corriger un texte en français','/blog/correcteur-orthographique-local-llm/'],
    ['Traduction','Traduire un message sans perdre le ton','/fr/guides/traduire-hors-ligne-mac/'],
    ['Comparatif','Comparer six correcteurs et essayer les exemples','/fr/guides/correcteurs-hors-ligne-mac/'],
    ['Essai','Voir 24 corrections en français et en anglais avec Qwen3',resultsPath(true)]
  ],
  questions:[
    ['Peut-on utiliser Qelvora hors ligne ?', 'Oui. Télécharge d’abord Qelvora, Ollama et un modèle local. Laisse ensuite Ollama ouvert et <a href="/fr/guides/verifier-correction-hors-ligne/">essaie une correction sans connexion</a>. Les téléchargements et les mises à jour utilisent Internet.'],
    ['Qelvora fonctionne-t-il sur un Mac Intel ?', 'Oui, à partir de macOS 14. Ollama utilise le processeur sur Mac Intel. <a href="/fr/guides/outils-ecriture-mac-intel/">Commence par un petit modèle</a> et un mail court. Apple Intelligence n’est pas nécessaire.'],
    ['Est-ce une alternative gratuite à Grammarly ?', 'Oui, pour relire un brouillon à la demande. Qelvora affiche sa proposition après le lancement de la correction. Si tu préfères les suggestions pendant la frappe, <a href="/fr/guides/alternative-grammarly-mac/">compare les deux méthodes</a>.'],
    ['À quoi Qelvora a-t-il accès ?', 'Write or translate traite ce que tu saisis ou colles. Correct selection passe par Accessibilité sans utiliser le presse-papiers par défaut. Pour <a href="/fr/guides/correcteur-discord-mac/">lire un message dans Discord</a>, tu peux aussi capturer une zone de l’écran à la demande.'],
    ['Quel modèle Ollama choisir pour relire un texte bilingue ?', 'Dans <a href="/fr/guides/modele-ia-local-correction-francais/#model-test">notre essai sur 72 textes</a>, Qwen3 4B Instruct a gardé les deux langues de trois messages bilingues sur quatre. Qwen 2.5 1.5B en a traduit une partie à chaque fois. Vérifie <a href="/fr/guides/modele-ia-local-correction-francais/#model-licenses">la licence du modèle choisi</a> avant le téléchargement.'],
    ['Vers quelles langues peut-on traduire ?', 'Vers l’anglais, le français, l’espagnol, l’allemand, l’italien, le chinois et le japonais. La qualité dépend du modèle. Vérifie les noms, le ton et les dates. Pour <a href="/fr/guides/correction-francais-anglais-mac/">un texte bilingue</a>, essaie une langue à la fois.'],
    ['Pourquoi mon texte en français ressort-il en anglais ?', 'Le modèle peut changer de langue en reformulant. Repars du brouillon et choisis Correct pour une correction simple. Pour travailler le ton, voici <a href="/fr/guides/prompts-correction-reformulation-ollama/#french-prompt">une consigne française testée directement dans Ollama</a>.'],
    ['Que faire si Ollama ne répond pas ?', 'Ouvre Ollama sur le même Mac et choisis Start here → Refresh dans Qelvora. Si la liste reste vide, <a href="/fr/guides/ollama-ne-repond-pas-mac/">vérifie le serveur et le modèle</a>.'],
    ['Peut-on installer Qelvora sur Windows ?', 'L’application nécessite macOS 14 ou une version plus récente. Depuis Windows, Linux ou ton téléphone, utilise Copier le lien Mac et ouvre ce lien sur ton Mac.']
  ]
};

// Both the static default and the interactive switch use the same recorded text.
function example(fr) {
  const examples = {
    en:['The meeting <mark>start</mark> at 2 pm. Please bring your notes.', 'The meeting <mark>starts</mark> at 2 pm. Please bring your notes.', 'La réunion commence à 14 heures. Veuillez apporter vos notes.'],
    fr:['Je vous <mark>envoi</mark> les documents avant <span class="unit">14 h.</span>', 'Je vous <mark>envoie</mark> les documents avant <span class="unit">14 h.</span>', "I'm sending you the documents before 2 p.m."]
  };
  const [draft,corrected] = examples[fr?'fr':'en'];
  return `<section id="demo" class="example" aria-label="${fr?'Exemple de correction et de traduction':'Recorded correction and translation'}" data-placement="demo">
    <div class="window-bar">
      <span class="window-lights" aria-hidden="true"><i></i><i></i><i></i></span>
      ${mark}Qelvora
    </div>
    <div class="example-body">
      <div class="example-toolbar js-only">
        <div role="group" aria-label="${fr?'Action':'Example action'}">
          <button type="button" data-mode="correct" aria-pressed="true">${icon('pencil')}${fr?'Corriger':'Correct'}</button>
          <button type="button" data-mode="translate" aria-pressed="false">${icon('languages')}${fr?'Traduire':'Translate'}</button>
        </div>
        <label class="language">
          <span class="sr-only">${fr?'Langue de départ':'Original language'}</span>
          <select id="example-language">
            <option value="en" lang="en">English</option>
            <option value="fr" lang="fr"${fr?' selected':''}>Français</option>
          </select>${icon('chevron')}
        </label>
      </div>
      <div class="passage original">
        <h2 id="source-title">Original</h2>
        <p id="source-line">${draft}</p>
      </div>
      <div class="passage result">
        <div class="result-heading">
          <h2>${icon('check')}<span id="result-title">${fr?'Correction':'Corrected'}</span></h2>
          <button type="button" class="js-only" data-copy="result">${icon('copy')}<span>${fr?'Copier':'Copy'}</span></button>
        </div>
        <p id="result-line" aria-live="polite" aria-atomic="true">${corrected}</p>
      </div>
      <p class="caption">${fr?'Exemple enregistré':'Recorded example'} · Qwen3 4B Instruct</p>
    </div>
    ${Object.entries(examples).map(([key,[before,after,result]])=>`<template id="example-${key}"><p>${before}</p><p>${after}</p><p lang="${key==='en'?'fr':'en'}">${result}</p></template>`).join('\n    ')}
  </section>`;
}

function hero(fr, copy) {
  return `<div class="intro">
    <picture class="landscape">
      <source media="(max-width: 760px)" srcset="/assets/alps-small.webp">
      <img src="/assets/alps.webp" alt="" width="1536" height="1024" fetchpriority="high">
    </picture>
    <div class="container hero" data-placement="hero">
      <div class="offer">
        <h1>${copy.heading}</h1>
        <p class="lead">${copy.lead}</p>
        <div class="hero-actions">
          ${download({ adaptive:true,fr })}
          <a class="text-link" href="#download">${fr?'Installation':'Setup guide'} ${icon('down')}</a>
        </div>
        <p class="requirements">${fr?'Gratuit':'Free'} <span>·</span> macOS 14+ <span>·</span> ${fr?'Modèle local requis':'Local model required'}</p>
      </div>
      ${example(fr)}
    </div>
  </div>`;
}

function workflow(fr, copy) {
  const attrs = [' id="local-spell-checker" data-fast-scroll="scroll_to_local_spell_checker"','',' id="screen-text" data-placement="discord_ocr" data-fast-scroll="scroll_to_screen_text"'];
  return `<section class="container workflow" id="workflow" aria-labelledby="how-title" data-fast-scroll="scroll_to_why">
    <h2 id="how-title">${fr?'Trois façons de commencer.':'Three ways to start.'}</h2>
    <div class="methods" id="why">
      ${copy.methods.map(([title,line],i)=>`<div${attrs[i]}>
        ${icon(['write','cursor','screen'][i])}
        <h3>${title}</h3><p>${line}</p>
      </div>`).join('\n      ')}
    </div>
    <div class="privacy" id="privacy" data-placement="privacy">
      <h3>${icon('lock')}${fr?'Que garde ton Mac ?':'What stays on your Mac?'}</h3>
      <p>${fr?'Qelvora vérifie le modèle local avant de lui transmettre le texte. L’historique est désactivé par défaut. Tu peux garder jusqu’à 20 corrections dans Settings → History.':'Qelvora checks your local model before sending it text. History is off by default. Save up to 20 corrections in Settings → History.'}</p>
      <a class="text-link" href="${fr?'/fr/guides/confidentialite-qelvora/':'/blog/private-ai-writing-assistant-macos/'}">${fr?'Confidentialité':'Privacy guide'} ${icon('right')}</a>
    </div>
  </section>`;
}

function installation(fr, copy) {
  const mb = (release.bytes / 1e6).toFixed(1);
  return `<section class="installation" id="download" aria-labelledby="setup-title" data-placement="release" data-fast-scroll="scroll_to_download">
    <div class="container installation-grid">
      <div class="release">
        <h2 id="setup-title">${fr?'Installer Qelvora.':'Set up Qelvora.'}</h2>
        ${download({ adaptive:true,fr })}
        <p>v${release.version} · ${fr?mb.replace('.',',')+' Mo':mb+' MB'} · ${fr?'Puce Apple et Intel':'Apple silicon and Intel'}</p>
        <p>${fr?'Signée et notariée · Mises à jour Sparkle':'Signed and notarized · Sparkle updates'}</p>
        <p><a href="${repo}/blob/v${release.version}/LICENSE">${fr?'Licence MIT':'MIT license'}</a> · <a href="${repo}/tree/v${release.version}">${fr?'Code source':'Source code'}</a></p>
        <details>
          <summary>${fr?'DMG et vérification':'Direct DMG and verification'} ${icon('chevron')}</summary>
          <a href="${dmg}" rel="noopener noreferrer" data-placement="release_details">${fr?'Télécharger':'Download'} Qelvora ${release.version} (.dmg) ${icon('external')}</a>
          <p>${fr?'Signée avec l’identifiant Apple Developer de':'Signed with the Apple Developer ID of'} Cyril Dieumegard (923MBLC4X4).</p>
          <p>${fr?'Compare la somme SHA-256 du DMG avant ouverture avec celle indiquée ci-dessous.':'Compare the SHA-256 checksum of the unopened disk image with the one below.'}</p>
          <code>shasum -a 256 ~/Downloads/Qelvora-${release.version}.dmg</code>
          <code id="checksum-line">${release.sha256}</code>
          <button class="text-link js-only" type="button" data-copy="checksum">${icon('copy')}<span>${fr?'Copier la somme':'Copy checksum'}</span></button>
          <a href="${repo}/releases/tag/v${release.version}">${fr?'Version sur GitHub':'View release on GitHub'} ${icon('external')}</a>
        </details>
      </div>
      <ol id="stack" data-fast-scroll="scroll_to_stack">
        ${copy.setup.map(([title,body])=>`<li><h3>${title}</h3><p>${body}</p></li>`).join('\n        ')}
      </ol>
    </div>
  </section>`;
}

function reading(fr, copy) {
  return `<section class="container reading" id="learn" data-fast-scroll="scroll_to_blog_guides" data-placement="guides" aria-labelledby="reading-title">
    <div class="section-heading">
      <h2 id="reading-title">${fr?'Guides pratiques.':'Writing guides.'}</h2>
      <a class="text-link" href="${libraryFor(fr)}">${fr?'Tous les guides':'All guides'} ${icon('right')}</a>
    </div>
    <ul class="guide-list">
      ${copy.reading.map(([category,name,url])=>`<li><a href="${url}"><span>${category}</span><strong>${name}</strong>${icon('right')}</a></li>`).join('\n      ')}
    </ul>
  </section>
  <section class="container faq" id="faq" data-placement="faq" data-fast-scroll="scroll_to_faq" aria-labelledby="faq-title">
    <h2 id="faq-title">${fr?'Questions fréquentes.':'Common questions.'}</h2>
    <div>
      ${copy.questions.map(([question,answer])=>`<details><summary>${question}<span aria-hidden="true"></span></summary><p>${answer}</p></details>`).join('\n      ')}
    </div>
  </section>`;
}

export function home(fr=false) {
  const copy = fr ? french : english;
  const {title,description} = copy;
  const path = homeFor(fr);
  const url = origin + path;
  const graph = [publisher, website, developer,
    { '@type':'WebPage','@id':url+'#page',url,name:title,description,inLanguage:fr?'fr':'en',
      isPartOf:{'@id':website['@id']},mainEntity:{'@id':softwareId} },
    { '@type':'SoftwareApplication', '@id':softwareId, name:'Qelvora', alternateName:'Qelvora for Mac',
      url:origin+'/', downloadUrl:dmg, operatingSystem:'macOS 14 or later',
      applicationCategory:'UtilitiesApplication', softwareVersion:release.version,
      softwareRequirements:'Ollama and a local writing model', description,
      author:{'@id':developer['@id']},publisher:{'@id':publisher['@id']}, sameAs:[repo],
      releaseNotes:repo+'/releases/tag/v'+release.version, license:repo+'/blob/v'+release.version+'/LICENSE',
      image:origin+'/assets/qelvora-preview.png',fileSize:release.bytes+' bytes',
      screenshot:['review','translate','write'].map(name=>origin+'/assets/qelvora-'+name+'-0.1.28.png'),
      offers:{'@type':'Offer',price:'0',priceCurrency:'USD',url:url+'#download'} }
  ];
  return page({ title, description, path, kind:'home', graph, fr, alternate:homeFor(!fr),
    content: `<main id="main" tabindex="-1">
    ${hero(fr,copy)}
    ${workflow(fr,copy)}
    ${installation(fr,copy)}
    ${reading(fr,copy)}
  </main>` });
}
