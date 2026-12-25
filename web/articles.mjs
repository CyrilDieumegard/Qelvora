import { page, icon, escapeHTML, download, origin, updated } from './shell.mjs';
import { guides } from './guides.mjs';

export const articles = Object.values(guides);
export const linkFor = guide => `/blog/${guide.slug}/`;
// Include model tags and in-app labels that aren't always in the title or lead.
export const searchTopics = guide => [guide.search, guide.lead, guide.topics].filter(Boolean).join(' ');
const directory = origin + '/blog/';
const order = ['Setup', 'Models', 'Proofreading', 'Translation', 'Privacy', 'Writing', 'Development', 'Français'];

function articleLink(guide) {
  return `<a href="${linkFor(guide)}" lang="${guide.fr ? 'fr' : 'en'}">${escapeHTML(guide.title)}</a>`;
}

function rail(guide) {
  const { fr, related } = guide;
  return `<aside class="guide-rail" data-placement="article_cta" aria-label="${fr ? 'Découvrir Qelvora' : 'Get Qelvora'}">
    <div class="rail-contents">
      ${icon('feather')}
      <h2>${fr ? 'Essayer Qelvora' : 'Try Qelvora'}</h2>
      <p>${fr ? 'Gratuit sur macOS 14 ou une version plus récente. Ollama et un modèle local sont nécessaires.' : 'Free for macOS 14+. Requires Ollama and a local model.'}</p>
      ${download({ adaptive: true, fr })}
      <a class="text-link" href="${fr ? '#installation' : '/#download'}">${fr ? 'Installation' : 'Setup guide'} ${icon('right')}</a>
      <nav class="related" data-placement="related" aria-label="${fr ? 'À lire aussi' : 'Related guides'}">
        <h3>${fr ? 'À lire en anglais' : 'Related guides'}</h3>
        ${related.map(key => articleLink(guides[key])).join('\n        ')}
      </nav>
    </div>
  </aside>`;
}

export function article(guide) {
  const { fr, title, search, lead, body, date } = guide;
  const path = linkFor(guide);
  const url = origin + path;
  const graph = [
    { '@type': 'Article', headline: title, description: lead, image: origin+'/assets/qelvora-preview.png',
      datePublished: date, dateModified: updated, author: { '@type': 'Person', name: 'Cyril Dieumegard', url: 'https://github.com/CyrilDieumegard' },
      publisher: { '@type': 'Organization', name: 'Qelvora', logo: { '@type': 'ImageObject', url: origin+'/assets/qelvora-logo.png' } },
      mainEntityOfPage: url, inLanguage: fr ? 'fr' : 'en', isPartOf: { '@type': 'Blog', name: 'Qelvora guides', url: directory } },
    { '@type': 'BreadcrumbList', itemListElement: ['Qelvora','Guides',title].map((name,i)=>({
      '@type':'ListItem', position:i+1, name, item:[origin+'/',directory,url][i]
    })) }
  ];
  return page({ title: search + ' | Qelvora', description: lead, kind:'article', path, fr, graph,
    content: `<main id="main" class="container article-layout" tabindex="-1">
    <article class="article-body" data-placement="article">
      <a class="text-link back" href="/blog/">${icon('left')}${fr ? 'Tous les guides' : 'All guides'}</a>
      <h1>${escapeHTML(title)}</h1>
      <p class="article-lead">${escapeHTML(lead)}</p>
      ${body}
    </article>
    ${rail(guide)}
  </main>`
  });
}

export function library() {
  const sorted = order.flatMap(group => articles.filter(guide => guide.group === group));
  if (sorted.length !== articles.length) throw new Error('Add the new guide category to the directory order.');
  const graph = [
    { '@type':'CollectionPage', name: 'Qelvora writing guides', url: directory,
      mainEntity:{ '@type':'ItemList', itemListElement: sorted.map((guide,i)=>({
        '@type':'ListItem', position:i+1, name:guide.title, url:origin+linkFor(guide)
      })) } }
  ];
  return page({
    title: 'Writing guides for Mac — local models, grammar and privacy | Qelvora',
    description: 'Find a local Ollama model, proofread an email, translate a message and check what stays on your Mac. Practical Qelvora guides in English and French.',
    kind: 'library', path: '/blog/', graph,
    content: `<main id="main" class="container library-content" tabindex="-1" data-placement="library">
    <div class="directory-heading">
      <h1>Writing guides.</h1>
      <div class="library-search js-only">
        <label>
          <span class="sr-only">Search guides by topic</span>${icon('search')}
          <input id="guide-search" type="search" placeholder="Search guides" autocomplete="off" spellcheck="false" aria-controls="guide-list">
        </label>
      </div>
    </div>
    <p>New to Qelvora? <a href="${linkFor(guides.setup)}">Set up Ollama</a> or <a href="${linkFor(guides.models)}">choose a model</a>.</p>
    <p id="no-results" hidden>No matching guides. <button type="button" class="text-link">Clear search</button></p>
    <ul class="guide-list" id="guide-list">
      ${sorted.map(guide => `<li data-topics="${escapeHTML(searchTopics(guide))}"><a href="${linkFor(guide)}" lang="${guide.fr?'fr':'en'}"><span>${guide.group}</span><strong>${escapeHTML(guide.title)}</strong>${icon('right')}</a></li>`).join('\n      ')}
    </ul>
  </main>`
  });
}

export function notFound() {
  return page({ title: 'Page not found | Qelvora', description: 'Find Qelvora for Mac or browse the writing guides.',
    path: '/404.html', kind:'not-found', content: `<main id="main" class="container missing" tabindex="-1">
    <h1>Page not found.</h1>
    <p>Try the <a href="/">Qelvora home page</a> or <a href="/blog/">browse the writing guides</a>.</p>
  </main>` });
}
