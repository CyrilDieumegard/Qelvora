import { page, icon, escapeHTML, download, origin, bilingualEdition, libraryFor, homeFor, repo,
  release, developer, publisher, softwareId, website } from './shell.mjs';
import { guides } from './guides.mjs';
import { frenchGuides } from './fr-guides.mjs';
import { fieldGuides } from './field-guides.mjs';
import { withWritingEvidence } from './rewrites.mjs';

// Stable copy of the project's existing license alongside the published JSON.
const dataLicense = repo+'/blob/0726c2c6f287301ded8a162333294eceb9876e3b/LICENSE';
const categories = {
  Setup:'Installation', Models:'Modèles', Proofreading:'Correction', Translation:'Traduction',
  Privacy:'Confidentialité', Writing:'Rédaction', Development:'Développement'
};
const category = guide => guide.fr ? categories[guide.group] : guide.group;
const { french, ...legacy } = guides;
const english = { ...legacy, ...fieldGuides(false) };
// The original French entry keeps its indexed /blog/ URL.
const localized = { ...frenchGuides, grammar:{ ...french,group:'Proofreading',legacyRoute:true }, ...fieldGuides(true) };
const catalog = fr => fr ? localized : english;
const registered = [english,localized].flatMap((group,lang)=>Object.entries(group).map(([key,g])=>{
  if (!categories[g.group] || !catalog(!lang)[key]) throw new Error('Missing category or translation for '+key);
  return withWritingEvidence({...g,key,fr:!!lang,modified:g.modified || bilingualEdition});
}));
export const articles = registered;
export const linkFor = g => (g.fr && !g.legacyRoute && g.slug !== french.slug ? libraryFor(true) : libraryFor(false)) + g.slug + '/';
const peer = guide => linkFor(catalog(!guide.fr)[guide.key]);
export const searchTopics = g => [g.search,g.lead,g.topics,g.fr?'français':'English'].filter(Boolean).join(' ');
const byKey = (fr,key) => {
  const target = articles.find(g=>g.fr===!!fr && g.key===key);
  if (!target) throw new Error('Missing related article '+key);
  return target;
};

function rail(guide) {
  const {fr,related} = guide;
  const installation = guide.body.includes('id="installation"') ? '#installation' : homeFor(fr)+'#download';
  return `<aside class="guide-rail" data-placement="article_cta" aria-label="${fr?'Découvrir Qelvora':'Get Qelvora'}">
    <div class="rail-contents">
      ${icon('feather')}
      <h2>${fr?'Essayer Qelvora':'Try Qelvora'}</h2>
      <p>${fr?'Gratuit dès macOS 14. Ollama et un modèle local sont nécessaires.':'Free for macOS 14+. Requires Ollama and a local model.'}</p>
      ${download({adaptive:true,fr})}
      <a class="text-link" href="${installation}">${fr?'Installation':'Setup guide'} ${icon('right')}</a>
      <nav class="related" data-placement="related" aria-label="${fr?'À lire aussi':'Related guides'}">
        <h3>${fr?'À lire aussi':'Related guides'}</h3>
        ${related.map(key=>{
          const next=byKey(fr,key);
          return `<a href="${linkFor(next)}">${escapeHTML(next.title)}</a>`;
        }).join('\n        ')}
      </nav>
    </div>
  </aside>`;
}

// Heading links work with no JavaScript. Preserve every explicit or historical ID.
function sections(body,fr) {
  const headings = [];
  const linked = body.replace(/<h2(?: id="([^"]+)")?>([^<]+)<\/h2>/g,(_,explicit,text)=>{
    const id = explicit || text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
      .replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').replace(/^(?=\d)/,'step-');
    headings.push({text,id});
    return `<h2 id="${id}">${text}</h2>`;
  });
  if (headings.length<3) return linked;
  return `<details class="contents"><summary>${fr?'Dans ce guide':'On this page'} ${icon('chevron')}</summary>
      <ol>${headings.map(({id,text})=>`<li><a href="#${id}">${text}</a></li>`).join('')}</ol>
      </details>
      ${linked}`;
}

export function article(guide) {
  const {fr,title,search,lead,body,date,modified,dataset} = guide;
  const path = linkFor(guide);
  const url = origin+path;
  const directory = origin+libraryFor(fr);
  const lang = fr?'fr':'en';
  const screenshots = Array.from(body.matchAll(/<img src="(\/assets\/[^"]+)"/g),m=>origin+m[1]);
  const citations = [...new Set(Array.from(body.matchAll(/<a href="(https:\/\/[^"]+)"/g), m=>m[1]))];
  const author = (guide.legacyRoute || (!fr && Object.hasOwn(legacy, guide.key))) ? developer : publisher;
  const name = fr?'Guides Qelvora':'Qelvora guides';
  const graph = [
    { '@type':'Article','@id':url+'#article',headline:title,description:lead,url,
      image:screenshots.length?screenshots:[origin+'/assets/qelvora-preview.png'],
      datePublished:date,dateModified:modified,author,publisher,articleSection:category(guide),
      mainEntityOfPage:url,inLanguage:lang,isPartOf:{'@type':'CollectionPage','@id':directory+'#guides',name,url:directory},
      about:{'@id':softwareId},
      ...(citations.length?{citation:citations}:{}),
      ...(dataset?{hasPart:{'@type':'Dataset','@id':url+'#'+dataset.anchor,name:dataset.name,
        description:dataset.description,url,license:dataset.license || dataLicense,inLanguage:['en','fr'],isAccessibleForFree:true,
        creator:publisher,distribution:dataset.files.map(path=>({'@type':'DataDownload',contentUrl:origin+path,encodingFormat:'application/json'}))}}:{}) },
    { '@type':'BreadcrumbList','@id':url+'#breadcrumbs',itemListElement:['Qelvora','Guides',title].map((name,i)=>({
      '@type':'ListItem',position:i+1,name,item:[origin+homeFor(fr),directory,url][i]
    })) }
  ];
  const dateText = new Intl.DateTimeFormat(fr?'fr-FR':'en-US',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Zurich'}).format(new Date(modified));
  const byline = author === developer ? `<a href="${developer.url}">${developer.name}</a>` : `<a href="${repo}">Qelvora</a>`;
  return page({ title:search+' | Qelvora',description:lead,kind:'article',path,fr,graph,alternate:peer(guide),date,modified,
    content:`<main id="main" class="container article-layout" tabindex="-1">
    <article class="article-body" data-placement="article">
      <a class="text-link back" href="${libraryFor(fr)}">${icon('left')}${fr?'Tous les guides':'All guides'}</a>
      <h1>${escapeHTML(title)}</h1>
      <p class="article-lead">${escapeHTML(lead)}</p>
      <p class="byline">${byline} · ${fr?'Mis à jour le':'Updated'} <time datetime="${modified}">${dateText}</time> · <a href="${repo}/releases/tag/v${guide.dataset?'0.1.28':release.version}">v${guide.dataset?'0.1.28':release.version}</a></p>
      ${sections(body,fr)}${dataset?`
      <p class="byline"><a href="${dataset.license || dataLicense}" rel="license">${fr?'Licence MIT des fichiers du projet':'MIT license for project files'}</a> · ${fr?'Le modèle possède sa propre licence.':'The model has its own license.'}</p>`:''}
    </article>
    ${rail(guide)}
  </main>` });
}

export function library(fr=false) {
  const names = Object.keys(categories);
  const sorted = names.flatMap(group=>articles.filter(g=>g.fr===fr && g.group===group));
  const path = libraryFor(fr);
  const directory = origin+path;
  const name = fr?'Guides Qelvora':'Qelvora guides';
  const graph = [
    { '@type':'CollectionPage','@id':directory+'#guides',name,url:directory,inLanguage:fr?'fr':'en',
      isPartOf:{'@id':website['@id']}, publisher,
      mainEntity:{'@type':'ItemList',numberOfItems:sorted.length,itemListElement:sorted.map((g,i)=>({
        '@type':'ListItem',position:i+1,name:g.title,url:origin+linkFor(g)
      })) } },
    { '@type':'BreadcrumbList',itemListElement:['Qelvora',name].map((label,i)=>({
      '@type':'ListItem',position:i+1,name:label,item:[origin+homeFor(fr),directory][i]
    })) }
  ];
  const urlFor = key=>linkFor(byKey(fr,key));
  return page({
    title:fr?'Guides Mac pour corriger et traduire avec Ollama | Qelvora':'Mac writing guides for proofreading with Ollama | Qelvora',
    description:fr?'Installe Ollama, choisis un modèle adapté à ton Mac et apprends à corriger ou traduire tes textes hors ligne. Exemples, réglages et tests de Qelvora.':'Set up Ollama, choose a local model and proofread, rewrite or translate on Mac. Follow real Qelvora examples, privacy checks and troubleshooting steps.',
    kind:'library',path,fr,graph,alternate:libraryFor(!fr),
    content:`<main id="main" class="container library-content" tabindex="-1" data-placement="library">
    <div class="directory-heading">
      <h1>${fr?'Guides pour Mac.':'Mac writing guides.'}</h1>
      <div class="library-search js-only">
        <label>
          <span class="sr-only">${fr?'Rechercher par sujet':'Search guides by topic'}</span>${icon('search')}
          <input id="guide-search" type="search" placeholder="${fr?'Rechercher un guide':'Search guides'}" autocomplete="off" spellcheck="false" aria-controls="guide-list">
        </label>
      </div>
    </div>
    <p>${fr?`Pour commencer, <a href="${urlFor('setup')}">installe Ollama</a>, <a href="${urlFor('hardware')}">choisis ton modèle</a> ou <a href="${urlFor('evaluation')}">consulte les corrections enregistrées</a>.`:`New to Qelvora? <a href="${urlFor('setup')}">Set up Ollama</a>, <a href="${urlFor('hardware')}">pick a model</a> or <a href="${urlFor('evaluation')}">inspect the recorded edits</a>.`}</p>
    <div class="topics js-only" role="group" aria-label="${fr?'Filtrer par sujet':'Filter by topic'}">
      ${['',...names].map(key=>`<button type="button" data-group-filter="${key}" aria-pressed="${!key}" aria-controls="guide-list">${key?(fr?categories[key]:key):(fr?'Tous':'All')}</button>`).join('\n      ')}
    </div>
    <p id="no-results" hidden>${fr?'Aucun guide trouvé.':'No matching guides.'} <button type="button" class="text-link">${fr?'Effacer les filtres':'Clear filters'}</button></p>
    <ul class="guide-list" id="guide-list">
      ${sorted.map(g=>`<li data-group="${g.group}" data-topics="${escapeHTML(searchTopics(g))}"><a href="${linkFor(g)}"><span>${category(g)}</span><strong>${escapeHTML(g.title)}</strong>${icon('right')}</a></li>`).join('\n      ')}
    </ul>
  </main>`
  });
}

export function notFound() {
  return page({ title:'Page not found | Qelvora',description:'Find Qelvora for Mac or browse the writing guides.',
    path:'/404.html',kind:'not-found',content:`<main id="main" class="container missing" tabindex="-1">
    <h1>Page not found.</h1>
    <p>Try the <a href="/">Qelvora home page</a> or <a href="/blog/">browse the writing guides</a>.</p>
    <p lang="fr">Retrouve <a href="/fr/">Qelvora pour Mac</a> et <a href="/fr/guides/">les guides en français</a>.</p>
  </main>` });
}
