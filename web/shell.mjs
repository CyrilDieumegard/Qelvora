import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

export const origin = 'https://qelvora.app';
export const repo = 'https://github.com/CyrilDieumegard/Qelvora';
export const release = JSON.parse(readFileSync(new URL('release.json', import.meta.url)));
export const dmg = `${repo}/releases/download/v${release.version}/Qelvora-${release.version}.dmg`;
// Editorial timestamps from the source history. Never use the build clock.
// 1ee5d82 published the bilingual edition, 0726c2c added the writing experiment.
export const bilingualEdition = '2026-12-26T01:03:25+01:00';
export const writingStudy = '2026-12-26T01:36:16+01:00';
// Contextual guide links and precautions for the French writing modes.
export const guideRevision = '2026-12-26T13:58:27+01:00';
// Task-specific selection and history examples, plus the Pages spelling workflow.
export const editingRevision = '2026-12-26T14:17:10+01:00';
// Home FAQs and the two guide lists now include the December model comparison.
export const updated = '2026-12-26T13:37:21+01:00';
export const homeFor = fr => fr ? '/fr/' : '/';
export const libraryFor = fr => fr ? '/fr/guides/' : '/blog/';
export const developer = { '@type': 'Person', '@id': origin + '/#developer', name: 'Cyril Dieumegard', url: 'https://github.com/CyrilDieumegard' };
export const publisher = { '@type': 'Organization', '@id': origin + '/#organization', name: 'Qelvora', url: origin+'/',
  logo: { '@type':'ImageObject', url: origin+'/assets/qelvora-logo.png' }, sameAs: [repo] };
export const website = { '@type': 'WebSite', '@id': origin+'/#website', name: 'Qelvora', alternateName: 'Qelvora for Mac',
  url: origin+'/', inLanguage: ['en','fr'], publisher: { '@id': publisher['@id'] } };
export const softwareId = origin+'/#software';
const assets = new Map(['styles.css','site.js','analytics.js'].map(name => {
  const revision = createHash('sha256').update(readFileSync(new URL('../site/'+name,import.meta.url))).digest('hex').slice(0,10);
  return [name, '/'+name+'?v='+revision];
}));
export const frenchGuide = '/blog/correcteur-orthographique-local-llm/';
const artwork = origin + '/assets/qelvora-preview.png';

export const escapeHTML = input => String(input).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
export const structured = value => `<script type="application/ld+json">${JSON.stringify(value).replaceAll('<', '\\u003c')}</script>`;

// A small shared set of interface icons. The app icon and Apple mark are the original project assets.
const symbols = {
  down: '<path d="M12 3v17m-7-7 7 7 7-7"/>',
  right: '<path d="M3 12h18m-7-7 7 7-7 7"/>',
  left: '<path d="M21 12H3m7-7-7 7 7 7"/>',
  external: '<path d="M5 19 19 5M6 5h13v13"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="m3 12 6 6L21 6"/>',
  copy: '<rect x="8" y="7" width="12" height="15" rx="2"/><path d="M5 17H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2"/>',
  link: '<path d="M9 15l6-6M14 5l1-1a4.24 4.24 0 1 1 6 6l-4 4a4.25 4.25 0 0 1-6 0M10 19l-1 1a4.24 4.24 0 1 1-6-6l4-4a4.25 4.25 0 0 1 6 0"/>',
  pencil: '<path d="m3 21 5-1.5L21 6.4a2.7 2.7 0 0 0-3.8-3.8L4.4 15.7 3 21ZM14 6l3.8 3.8M12 21h9"/>',
  languages: '<path d="M1 5h12M7 2v3m4 0c-1 5-4.5 10-9 12m2-9c2 4 4 6 7.5 8M12 22l5-13 5 13m-8.5-4h7"/>',
  write: '<path d="M13 3H5a3 3 0 0 0-3 3v13a2 2 0 0 0 2 2h13a3 3 0 0 0 3-3v-7M9 16l4-1 9-9a2.75 2.75 0 0 0-4-4l-8 9-1 5Z"/>',
  cursor: '<rect x="1" y="5" width="22" height="14" rx="1" fill="currentColor" opacity=".14" stroke="none"/><path d="M3 2h6M6 2v20m-3 0h6"/>',
  screen: '<path d="M2 7V4a2 2 0 0 1 2-2h3m10 0h3a2 2 0 0 1 2 2v3M2 17v3a2 2 0 0 0 2 2h3m10 0h3a2 2 0 0 0 2-2v-3"/>',
  lock: '<rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3"/>',
  feather: '<path d="m2 22 12-12M5 19C3 12 12 2 21 2c1 3-2 8-5 10l-4 1 2 1c-2 3-6 5-9 5Z"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="M16 16l5 5"/>'
};

export function icon(name) {
  if (!symbols[name]) throw new Error('Missing icon ' + name);
  return `<svg class="icon icon-${name}" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[name]}</svg>`;
}

export const mark = '<img class="mark" src="/assets/feather.webp" width="56" height="56" alt="">';
const brand = fr => `<a class="brand" href="${homeFor(fr)}" aria-label="${fr ? 'Accueil Qelvora' : 'Qelvora home'}">${mark}Qelvora</a>`;

export function header({ home = false, fr = false, guides = false, alternate } = {}) {
  const prefix = home ? '' : homeFor(fr);
  const languageLink = alternate || homeFor(!fr);
  return `<header class="site-header" data-placement="nav">
    <div class="container header-row">
      ${brand(fr)}
      <nav aria-label="${fr ? 'Navigation principale' : 'Primary'}">
        <a href="${prefix}#workflow">${fr ? 'Utilisation' : 'How it works'}</a>
        <a href="${prefix}#privacy">${fr ? 'Confidentialité' : 'Privacy'}</a>
        <a href="${libraryFor(fr)}"${guides ? ' aria-current="location"' : ''}>Guides</a>
        <a class="switch" href="${languageLink}" lang="${fr ? 'en' : 'fr'}" aria-label="${fr ? 'EN · English' : 'FR · Français'}">${fr ? 'EN' : 'FR'}</a>
      </nav>
      <a class="setup-link" href="${prefix}#download">${fr ? 'Installer sur Mac' : 'Set up on Mac'} ${icon('down')}</a>
    </div>
  </header>`;
}

export function download({ adaptive = false, fr = false } = {}) {
  return `<span class="download-action${adaptive ? ' adaptive' : ''}">
    <a class="button download" href="${dmg}" rel="noopener noreferrer"><img src="/assets/logo-apple.svg" width="24" height="24" alt="">${fr ? 'Télécharger pour Mac' : 'Download for Mac'}</a>${adaptive ? `
    <button type="button" class="button transfer" data-copy="mac">${icon('link')}<span>${fr ? 'Copier le lien Mac' : 'Copy Mac link'}</span></button>` : ''}
  </span>`;
}

export function footer(fr = false, alternate) {
  return `<footer class="site-footer" data-placement="footer">
    <div class="container footer-row">
      ${brand(fr)}
      <nav aria-label="${fr ? 'Pied de page' : 'Footer'}">
        <a href="${repo}">GitHub ${icon('external')}</a>
        <a href="${repo}/issues">${fr ? 'Signaler un problème' : 'Report an issue'} ${icon('external')}</a>
        <a href="${libraryFor(fr)}">Guides</a>
        ${alternate === homeFor(!fr)
          ? `<a href="${libraryFor(!fr)}" lang="${fr ? 'en' : 'fr'}">${fr ? 'English guides' : 'Guides en français'}</a>`
          : `<a href="${alternate || homeFor(!fr)}" lang="${fr ? 'en' : 'fr'}">${fr ? 'English' : 'Français'}</a>`}
      </nav>
    </div>
    <div class="footer-ridge"><img src="/assets/ridge.webp" width="1800" height="600" loading="lazy" fetchpriority="low" decoding="async" alt=""></div>
  </footer>`;
}

function alternateLinks(path, fr, alternate) {
  if (!alternate) return '';
  const english = origin + (fr ? alternate : path);
  const french = origin + (fr ? path : alternate);
  return `<link rel="alternate" hreflang="en" href="${english}">
  <link rel="alternate" hreflang="fr" href="${french}">
  <link rel="alternate" hreflang="x-default" href="${english}">
  <meta property="og:locale:alternate" content="${fr ? 'en_US' : 'fr_FR'}">`;
}

export function page({ title, description, path, content, graph, fr = false, alternate, kind = 'page', date, modified }) {
  const url = origin + path;
  const indexable = kind !== 'not-found';
  const home = kind === 'home';
  const htmlTitle = escapeHTML(title);
  const htmlDescription = escapeHTML(description);
  return `<!DOCTYPE html>
<html lang="${fr ? 'fr' : 'en'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${htmlTitle}</title>
  <meta name="description" content="${htmlDescription}">
  <meta name="robots" content="${indexable ? 'index,follow,max-image-preview:large' : 'noindex,follow'}">
  <meta name="theme-color" content="#e6f4ff">
  ${indexable ? `<link rel="canonical" href="${url}">
  ${alternateLinks(path,fr,alternate)}
  ${date ? `<meta property="article:published_time" content="${date}">
  <meta property="article:modified_time" content="${modified}">` : ''}
  <meta property="og:type" content="${kind === 'article' ? 'article' : 'website'}">
  <meta property="og:site_name" content="Qelvora">
  <meta property="og:title" content="${htmlTitle}">
  <meta property="og:description" content="${htmlDescription}">
  <meta property="og:locale" content="${fr ? 'fr_FR' : 'en_US'}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${artwork}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${fr ? 'Qelvora corrige une phrase en anglais sur Mac' : 'Qelvora correcting the verb in a meeting reminder on Mac'}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${htmlTitle}">
  <meta name="twitter:description" content="${htmlDescription}">
  <meta name="twitter:image" content="${artwork}">
  <meta name="twitter:image:alt" content="${fr ? 'Qelvora corrige une phrase en anglais sur Mac' : 'Qelvora correcting the verb in a meeting reminder on Mac'}">` : ''}
  <link rel="icon" href="/assets/feather.webp">
  <link rel="apple-touch-icon" href="/assets/qelvora-logo.png">
  <link rel="stylesheet" href="${assets.get('styles.css')}">
  <script src="${assets.get('site.js')}" defer></script>
  ${indexable ? `<script src="${assets.get('analytics.js')}" defer></script>` : ''}
  ${graph ? structured({ '@context': 'https://schema.org', '@graph': graph }) : ''}
</head>
<body class="${kind}">
  <a class="skip" href="#main">${fr ? 'Aller au contenu' : 'Skip to content'}</a>
  ${header({ home, fr, alternate, guides: kind === 'article' || kind === 'library' })}
  ${content}
  ${footer(fr,alternate)}
  <div class="sr-only" role="status" id="announcement"></div>
  <dialog id="copy-dialog" aria-labelledby="copy-title">
    <form method="dialog">
      <h2 id="copy-title">${fr ? 'Copie manuelle' : 'Copy manually'}</h2>
      <p>${fr ? 'Le navigateur bloque la copie automatique. Sélectionne le texte et copie-le.' : 'Your browser blocked clipboard access. Select and copy the text below.'}</p>
      <textarea readonly aria-labelledby="copy-title" rows="3"></textarea>
      <button class="button">${fr ? 'Fermer' : 'Close'}</button>
    </form>
  </dialog>
</body>
</html>
`;
}
