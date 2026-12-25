import { page, header, icon, mark, download, dmg, repo, origin, release } from './shell.mjs';

const description = 'Check spelling and grammar, rewrite drafts and translate selected or on-screen text on macOS. Free Mac app with local OCR and a downloaded Ollama model.';
const editor = release.reviewBeforeReplace ? 'Write or translate' : 'Write';

// Fixed output from Qelvora using qwen3:4b-instruct on macOS. Keep the source and
// its result together so the example is still readable with scripts disabled.
function example() {
  return `<section id="demo" class="example" aria-label="Recorded correction and translation" data-placement="demo">
    <div class="window-bar">
      <span class="window-lights" aria-hidden="true"><i></i><i></i><i></i></span>
      ${mark}Qelvora
    </div>
    <div class="example-body">
      <div class="example-toolbar js-only">
        <div role="group" aria-label="Example action">
          <button type="button" data-mode="correct" aria-pressed="true">${icon('pencil')}Correct</button>
          <button type="button" data-mode="translate" aria-pressed="false">${icon('languages')}Translate</button>
        </div>
        <label class="language">
          <span class="sr-only">Original language</span>
          <select id="example-language">
            <option value="en">English</option>
            <option value="fr" lang="fr">Français</option>
          </select>
          ${icon('chevron')}
        </label>
      </div>
      <div class="passage original">
        <h2 id="source-title">Original</h2>
        <p id="source-line">The meeting <mark>start</mark> at 2 pm. Please bring your notes.</p>
      </div>
      <div class="passage result">
        <div class="result-heading">
          <h2>${icon('check')}<span id="result-title">Corrected</span></h2>
          <button type="button" class="js-only" data-copy="result">${icon('copy')}<span>Copy</span></button>
        </div>
        <p id="result-line" aria-live="polite" aria-atomic="true">The meeting <mark>starts</mark> at 2 pm. Please bring your notes.</p>
      </div>
      <p class="caption">Recorded example · Qwen3 4B Instruct</p>
    </div>
    <template id="example-en"><p>The meeting <mark>start</mark> at 2 pm. Please bring your notes.</p><p>The meeting <mark>starts</mark> at 2 pm. Please bring your notes.</p><p lang="fr">La réunion commence à 14 heures. Veuillez apporter vos notes.</p></template>
    <template id="example-fr"><p>Je vous <mark>envoi</mark> les documents avant <span class="unit">14 h.</span></p><p>Je vous <mark>envoie</mark> les documents avant <span class="unit">14 h.</span></p><p lang="en">I'm sending you the documents before 2 p.m.</p></template>
  </section>`;
}

function hero() {
  return `<div class="intro">
    <picture class="landscape">
      <source media="(max-width: 760px)" srcset="/assets/alps-small.webp">
      <img src="/assets/alps.webp" alt="" width="1536" height="1024" fetchpriority="high">
    </picture>
    <div class="container hero" data-placement="hero">
      <div class="offer">
        <h1>Proofread and <span>translate locally.</span></h1>
        <p class="lead">Fix a sentence, rewrite a draft or translate text from your screen. Qelvora runs on your Mac with Ollama.</p>
        <div class="hero-actions">
          ${download({ adaptive: true })}
          <a class="text-link" href="#download">Setup guide ${icon('down')}</a>
        </div>
        <p class="requirements">Free <span>·</span> macOS 14+ <span>·</span> Local model required</p>
      </div>
      ${example()}
    </div>
  </div>`;
}

function workflow() {
  return `<section class="container workflow" id="workflow" aria-labelledby="how-title" data-fast-scroll="scroll_to_why">
    <h2 id="how-title">Three ways to start.</h2>
    <div class="methods" id="why">
      <div id="local-spell-checker" data-fast-scroll="scroll_to_local_spell_checker">
        ${icon('write')}
        <h3>Write</h3>
        <p>Choose ${editor} from the menu bar. Type or paste a draft without granting capture permissions.</p>
      </div>
      <div>
        ${icon('cursor')}
        <h3>Correct a selection</h3>
        <p>${release.reviewBeforeReplace ? 'Highlight text and choose Correct selection. Review the result, then copy it or use Replace selection if available.' : 'Correct selection may automatically replace the entire active field if it can’t read the selection. Use Write to review first.'}</p>
      </div>
      <div id="screen-text" data-placement="discord_ocr" data-fast-scroll="scroll_to_screen_text">
        ${icon('screen')}
        <h3>Read the screen</h3>
        <p>With Screen Recording enabled, press <kbd aria-label="Option">⌥</kbd> <kbd>Space</kbd> and drag around the text. Review and copy the result.</p>
      </div>
    </div>
    <div class="privacy" id="privacy" data-placement="privacy">
      <h3>${icon('lock')}What stays on your Mac?</h3>
      <p>${release.reviewBeforeReplace ? 'Qelvora checks your local model before sending it text. History is off by default. Save up to 20 corrections in Settings → History.' : 'Use a downloaded Ollama model for local processing. Qelvora keeps up to 20 corrections on this Mac. Clear them in Settings → History.'}</p>
      <a class="text-link" href="/blog/private-ai-writing-assistant-macos/">Privacy guide ${icon('right')}</a>
    </div>
  </section>`;
}

function installation() {
  const mb = (release.bytes / 1e6).toFixed(1);
  // Release metadata is published only after the DMG signature and notarization checks.
  return `<section class="installation" id="download" aria-labelledby="setup-title" data-placement="release" data-fast-scroll="scroll_to_download">
    <div class="container installation-grid">
      <div class="release">
        <h2 id="setup-title">Set up Qelvora.</h2>
        ${download({ adaptive: true })}
        <p>v${release.version} · ${mb} MB · Apple silicon and Intel</p>
        <p>Signed and notarized · Sparkle updates</p>
        <p><a href="${repo}/blob/v${release.version}/LICENSE">MIT license</a> · <a href="${repo}/tree/v${release.version}">Source code</a></p>
        <details>
          <summary>Direct DMG and verification ${icon('chevron')}</summary>
          <a href="${dmg}" rel="noopener noreferrer" data-placement="release_details">Download Qelvora ${release.version} (.dmg) ${icon('external')}</a>
          <p>Signed with the Apple Developer ID of Cyril Dieumegard (923MBLC4X4).</p>
          <p>Compare the SHA-256 checksum of the unopened disk image with the one below.</p>
          <code>shasum -a 256 ~/Downloads/Qelvora-${release.version}.dmg</code>
          <code id="checksum-line">${release.sha256}</code>
          <button class="text-link js-only" type="button" data-copy="checksum">${icon('copy')}<span>Copy checksum</span></button>
          <a href="${repo}/releases/tag/v${release.version}">View release on GitHub ${icon('external')}</a>
        </details>
      </div>
      <ol id="stack" data-fast-scroll="scroll_to_stack">
        <li>
          <h3>Start Ollama</h3>
          <p>Install <a href="https://ollama.com/download/mac">Ollama for Mac</a>. Open it and leave it running so Qelvora can use your local model.</p>
        </li>
        <li>
          <h3>Open Qelvora</h3>
          <p>Open the DMG, drag Qelvora to Applications and launch it there. ${release.reviewBeforeReplace ? 'Choose Start here from the feather menu.' : 'Click the feather in the menu bar, then Refresh.'}</p>
        </li>
        <li>
          <h3>Try a local model</h3>
          <p>${release.reviewBeforeReplace ? 'Choose an installed model or download the suggested one (about 1.9–2.5 GB). Then click Correct sample.' : 'Choose an installed writing model or download Qwen 2.5 3B (about 1.9 GB). Try a sentence in Write.'} <a href="/blog/ollama-setup-writing-assistant-macos/">Setup help</a></p>
        </li>
      </ol>
    </div>
  </section>`;
}

const questions = [
  ['Can I use it offline?', 'Yes. Download Qelvora, Ollama and a local writing model first. Once the model is on your Mac, keep Ollama running and try a correction with Wi-Fi off. Model downloads and software updates need a connection.'],
  ['Does Qelvora work on Windows?', 'Qelvora runs on macOS 14 or later. On Windows, Linux or a phone, choose Copy Mac link at the top and open that link on your Mac. The disk image cannot be installed on a PC.'],
  ['What can Qelvora read?', `${editor} uses text you type or paste. ${release.reviewBeforeReplace ? 'Correct selection uses Accessibility without the clipboard by default. If an app hides the text, see the <a href="/blog/macos-text-correction-workflow-any-app/">capture options</a>. Qelvora reads a screen area only when you request it.' : 'Correct selection can fall back to the whole active field in version 0.1.27. Use Write to review before replacing anything.'} Screen Recording lets Qelvora recognize text in a rectangle, including in <a href="/blog/local-discord-spell-checker-macos/">Discord</a>.`],
  ['Which languages can I translate into?', 'Choose English, French, Spanish, German, Italian, Chinese or Japanese in the translation menu. Language quality depends on the model. Check names, tone and deadlines before you send.'],
  ['What if Ollama can’t connect?', `Open Ollama on the same Mac, then choose ${release.reviewBeforeReplace ? 'Start here → Refresh' : 'Refresh'} in Qelvora. If there’s no writing model installed, download one. The <a href="/blog/ollama-setup-writing-assistant-macos/">Ollama setup guide</a> includes a local connection test.`]
];

function reading() {
  const guides = [
    ['Models', 'Choosing a local model for writing', 'best-local-llms-for-writing'],
    ['Proofreading', 'A grammar checker that runs on your Mac', 'local-grammar-checker-macos'],
    ['Translation', 'Translate a message without losing the tone', 'local-ai-translation-macos']
  ];
  return `<section class="container reading" id="learn" data-fast-scroll="scroll_to_blog_guides" data-placement="guides" aria-labelledby="reading-title">
    <div class="section-heading">
      <h2 id="reading-title">Writing guides.</h2>
      <a class="text-link" href="/blog/">All guides ${icon('right')}</a>
    </div>
    <ul class="guide-list">
      ${guides.map(([category, name, slug]) => `<li><a href="/blog/${slug}/"><span>${category}</span><strong>${name}</strong>${icon('right')}</a></li>`).join('\n      ')}
    </ul>
  </section>
  <section class="container faq" id="faq" data-placement="faq" data-fast-scroll="scroll_to_faq" aria-labelledby="faq-title">
    <h2 id="faq-title">Common questions.</h2>
    <div>
      ${questions.map(([question, answer]) => `<details><summary>${question}<span aria-hidden="true"></span></summary><p>${answer}</p></details>`).join('\n      ')}
    </div>
  </section>`;
}

export function home() {
  const graph = [
    { '@type': 'Organization', '@id': origin+'/#organization', name: 'Qelvora', url: origin+'/',
      logo: origin+'/assets/qelvora-logo.png', sameAs: [repo] },
    { '@type': 'WebSite', '@id': origin+'/#website', name: 'Qelvora', url: origin+'/',
      publisher: { '@id': origin+'/#organization' } },
    { '@type': 'SoftwareApplication', '@id': origin+'/#software', name: 'Qelvora',
      url: origin+'/', downloadUrl: dmg, operatingSystem: 'macOS 14 or later',
      applicationCategory: 'UtilitiesApplication', softwareVersion: release.version,
      softwareRequirements: 'Ollama and a local writing model', description,
      publisher: { '@id': origin+'/#organization' }, sameAs: [repo],
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', url: origin+'/#download' } }
  ];
  return page({
    title: 'Qelvora — Local spell checker, grammar and translation for Mac',
    description, path: '/', kind: 'home', graph,
    content: `${header({ home: true })}
  <main id="main" tabindex="-1">
    ${hero()}
    ${workflow()}
    ${installation()}
    ${reading()}
  </main>`
  });
}
