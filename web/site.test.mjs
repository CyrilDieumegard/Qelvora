import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { articles, linkFor, searchTopics } from './articles.mjs';
import { recording, recordingPath, totals } from './evaluation/recording.mjs';
import { retains } from './evaluation/rewrite-score.mjs';
import { escapeHTML } from './shell.mjs';
import { scoreFollowUp } from './evaluation/split.mjs';
import { score as pairedScore, overlap } from './evaluation/pairs/score.mjs';
import { score as screenScore, preserves } from './evaluation/screen/score.mjs';
import { screenData } from './screen-study.mjs';
import { pairData } from './paired-study.mjs';
import { packet, scores as modelScores, path as comparisonPath } from './evaluation/models/recording.mjs';
import { tags as compared, tally as modelTally } from './evaluation/models/trials.mjs';
import { modelTestPath, researchLicense } from './content.mjs';
import { guides } from './guides.mjs';
import { pageRedirect } from './page-redirect.mjs';
import { release, dmg, origin, libraryFor, homeFor } from './shell.mjs';

const root = new URL('../site/', import.meta.url);
const file = path => new URL(path.replace(/^\//,''),root);
const read = path => readFileSync(file(path),'utf8');
const catalogs = [libraryFor(false),libraryFor(true)];
const paths = ['/', '/fr/', ...catalogs, ...articles.map(linkFor)];
const byPath = new Map(articles.map(g => [linkFor(g),g]));
const pages = new Map(paths.map(path=>[path, read(path+'index.html')]));
const home = pages.get('/');
const ids = html => Array.from(html.matchAll(/\sid="([^"]+)"/g), m=>m[1]);

test('Every article has a stable route, an entry in the index and a canonical URL', () => {
  const onDisk = readdirSync(root,{recursive:true}).filter(path=>path.endsWith('index.html')).map(path=>'/'+path.slice(0,-10));
  assert.deepEqual(onDisk.sort(),[...paths].sort());
  const titles = new Set();
  const sitemap = read('sitemap.xml');
  assert.equal((sitemap.match(/<loc>/g)||[]).length,paths.length);
  for (const [path,html] of pages) {
    assert(html.includes(`<link rel="canonical" href="${origin+path}">`),path);
    assert(sitemap.includes(`<loc>${origin+path}</loc>`),path);
    assert.equal((html.match(/<h1\b/g)||[]).length,1,path);
    const title = html.match(/<title>(.+?)<\/title>/)[1];
    assert(!titles.has(title),title);
    titles.add(title);
    assert.doesNotMatch(html, /Keyword guide|Useful related searches|undefined|\[object Object\]/);
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph'];
    assert(graph.length>0,path);
    if (byPath.has(path)) {
      const guide = byPath.get(path);
      assert(pages.get(libraryFor(guide.fr)).includes(`href="${path}"`),path);
      assert(read('llms.txt').includes(origin+path),path);
      assert.equal(graph[0].mainEntityOfPage,origin+path);
      assert(Date.parse(graph[0].datePublished) <= Date.parse(graph[0].dateModified));
      assert.equal(graph[0].inLanguage,guide.fr?'fr':'en');
    }
  }
  assert(read('404.html').includes('noindex,follow'));
});

test('Internal links, historical fragments, labels and local assets all exist', () => {
  for (const oldId of ['screen-text','demo','local-spell-checker','stack','why','workflow','privacy','learn','faq','download']) {
    assert(ids(home).includes(oldId),oldId);
  }
  for (const [path, html] of [...pages,['/404.html',read('404.html')]]) {
    const anchors = ids(html);
    assert.equal(new Set(anchors).size,anchors.length, path);
    for (const [,ref] of html.matchAll(/(?:aria-labelledby|aria-controls)="([^"]+)"/g)) assert(anchors.includes(ref),ref);
    for (const [,href] of html.matchAll(/\s(?:src|srcset|href)="([^"]+)"/g)) {
      const url = new URL(href, origin+path);
      assert.equal(url.protocol,'https:',href);
      if (url.origin !== origin) continue;
      if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/data/') || /\.(css|js)$/.test(url.pathname)) {
        assert(existsSync(file(url.pathname)),href);
        continue;
      }
      const target = url.pathname === path ? html : pages.get(url.pathname);
      assert(target,`${path} → ${href}`);
      if (url.hash) assert(ids(target).includes(url.hash.slice(1)),`${path} → ${href}`);
    }
  }
  for (const [,asset] of read('styles.css').matchAll(/url\("([^"]+)"\)/g)) assert(existsSync(file(asset)),asset);
  const image = readFileSync(file('assets/qelvora-preview.png'));
  assert.equal(image.readUInt32BE(16),1200);
  assert.equal(image.readUInt32BE(20),630);
});

test('Native examples include accessible text and reserve the correct space on small screens', () => {
  const screens = new Set();
  for (const [path, html] of pages) {
    for (const [,body] of html.matchAll(/<figure class="app-screen">([\s\S]+?)<\/figure>/g)) {
      const tag = body.match(/<img ([^>]+)>/)[1];
      const {src, alt, width, height, loading} = Object.fromEntries(
        Array.from(tag.matchAll(/(\w+)="([^"]+)"/g), m => [m[1],m[2]])
      );
      assert(alt.length > 20, path);
      assert.equal(loading,'lazy');
      assert(body.includes(`href="${src}"`) && body.includes('<figcaption>'), path);
      const png = readFileSync(file(src));
      assert.equal(png.readUInt32BE(16), Number(width) * 2, src);
      assert.equal(png.readUInt32BE(20), Number(height) * 2, src);
      const webp=src.replace(/\.png$/,'.webp');
      assert(body.includes(`<source type="image/webp" srcset="${webp}">`));
      const encoded=readFileSync(file(webp));
      assert.equal(encoded.toString('ascii',8,16),'WEBPVP8X');
      assert(encoded.includes(Buffer.from('VP8L')) && encoded.includes(Buffer.from('ICCP')));
      assert(encoded.length < png.length,webp);
      assert.equal(encoded.readUIntLE(24,3)+1,png.readUInt32BE(16));
      assert.equal(encoded.readUIntLE(27,3)+1,png.readUInt32BE(20));
      screens.add(src);
    }
  }
  assert(screens.size >= 5);
});

test('Download links and structured data match the current public Sparkle release', () => {
  const item = read('appcast.xml').split('<item>')[1].split('</item>')[0];
  assert(item.includes(`<sparkle:shortVersionString>${release.version}</sparkle:shortVersionString>`));
  assert(item.includes(`Qelvora-${release.version}.dmg" length="${release.bytes}"`));
  assert.match(release.sha256,/^[0-9a-f]{64}$/);
  assert(home.includes(release.sha256));
  assert(home.includes(`"downloadUrl":"${dmg}"`));
  assert(home.includes(`"softwareVersion":"${release.version}"`));
  for (const [path,html] of pages) {
    const targets = Array.from(html.matchAll(/href="([^"]+\.dmg)"/g),m=>m[1]);
    if (!catalogs.includes(path)) assert(targets.length > 0,path);
    assert(targets.every(target=>target===dmg),path);
    assert(!html.includes('datafa.st/js/script.js'), 'Tracking must be gated to production');
  }
});

function tracker(hostname = 'qelvora.app', referrer = '', webdriver = false, path = '/') {
  const listeners = {}, goals = [], scripts = [];
  const document = {
    referrer, documentElement: {dataset:{platform:'mac'}},
    createElement: () => ({dataset:{}}), head:{append:script=>scripts.push(script)},
    getElementById:()=>null, querySelector:()=>({href:origin+path}),
    addEventListener: (name,listener) => { listeners[name]=listener; }
  };
  const window = {datafast:(name,props)=>goals.push({name,...props})};
  runInNewContext(read('analytics.js'), { location:{hostname,origin}, window, document, URL, navigator:{webdriver} });
  const click = (href,{placement = 'hero', ...options} = {}) => {
    const link = {href:new URL(href,origin+path).href, textContent:'  Download for Mac  ', closest:()=>({dataset:{placement}})};
    listeners.click({type:'click', target:{closest:()=>link},...options});
  };
  return { listeners, scripts, goals, click };
}

test('The www and default Pages addresses preserve the original path and campaign', () => {
  for (const alias of ['www.qelvora.app','qelvora.pages.dev']) for (const method of ['GET', 'HEAD']) {
    for (const path of ['/', '/blog/', '/blog/local-grammar-checker-macos/?utm_source=qa%20test&x=1&x=2', '//path/']) {
      const response = pageRedirect(new URL('https://'+alias+path),method);
      assert.equal(response.status,301);
      assert.equal(response.headers.get('Location'),origin+path);
    }
  }
  for (const host of ['qelvora.app', 'quality.qelvora.pages.dev', 'www.qelvora.app.example.org', 'localhost']) {
    assert.equal(pageRedirect(new URL(`https://${host}/`), 'GET'),null);
  }
  assert.equal(pageRedirect(new URL('https://www.qelvora.app/'), 'POST'),null);
});

test('Previews and automation never load DataFast', () => {
  for (const host of ['127.0.0.1','localhost','qelvora.pages.dev','qelvora.app.example.org']) {
    assert.equal(tracker(host).scripts.length,0);
  }
  assert.equal(tracker('qelvora.app','',true).scripts.length,0);
});

test('A DMG click, setup, a copied link and an article have distinct attribution', () => {
  const { scripts, listeners, goals, click } = tracker('qelvora.app',origin+'/blog/local-grammar-checker-macos/?ignore=this#private');
  assert.equal(scripts.length,1);
  assert.equal(scripts[0].dataset.websiteId,'dfid_W7eRzb8fvbMBhDLkI1X2d');
  click(dmg,{defaultPrevented:true});
  click('https://example.org/Qelvora-0.1.27.dmg');
  assert.equal(goals.length,0);
  click(origin+'/#download');
  listeners['qelvora:copied']({detail:{type:'mac',placement:'hero',text:'do not transmit'}});
  click(origin+'/blog/local-ai-translation-macos/?ignore=1');
  click(dmg);
  assert.deepEqual(goals.map(g=>g.name),['setup_opened','mac_link_copied','blog_article_clicked','download_clicked']);
  assert.equal(goals.at(-1).version,release.version);
  assert.equal(goals.at(-1).previous_guide,'/blog/local-grammar-checker-macos/');
  assert(!JSON.stringify(goals).match(/ignore|#private|do not transmit/));
  const thirdParty = tracker('qelvora.app','https://example.org/blog/private/?q=ignored');
  thirdParty.click(dmg);
  assert(!('previous_guide' in thirdParty.goals[0]));
});

test('French setup is a single setup action, not a second guide visit', () => {
  const path = linkFor(guides.french);
  assert.match(guides.french.body, /<h2 id="installation">/);
  const { click, goals } = tracker('qelvora.app','',false,path);
  click('#installation', {placement:'article_cta'});
  click('#main');
  click(linkFor(guides.setup), {placement:'related'});
  assert.deepEqual(goals.map(g => g.name), ['setup_opened','blog_article_clicked']);
  assert.equal(goals[0].page_path, path);
  assert.equal(goals[0].placement, 'article_cta');
  assert.equal(goals[1].href, linkFor(guides.setup));
  const details = tracker('qelvora.app',origin+path);
  details.click(dmg, {placement:'release_details'});
  assert.deepEqual(details.goals.map(g => g.name), ['download_clicked']);
  assert.equal(details.goals[0].placement, 'release_details');
  assert.equal(details.goals[0].previous_guide, path);
});

test('Mac downloads and link transfers use the platform reported by modern and older browsers', () => {
  for (const [client, fallback, ua, touches, expected] of [
    ['macOS', 'MacIntel', '', 0, 'mac'],
    [null, 'MacIntel', '', 0, 'mac'],
    [null, 'MacIntel', '', 5, 'ios'],
    ['iOS', 'iPhone', '', 5, 'ios'],
    [null, '', 'iPad', 5, 'ios'],
    ['Android', 'Linux armv8l', '', 5, 'android'],
    [null, 'Linux armv8l', 'Android', 5, 'android'],
    ['Windows', 'Win32', '', 0, 'windows'],
    ['Chrome OS', 'Linux x86_64', '', 0, 'chromeos'],
    [null, 'Linux x86_64', 'CrOS x86_64', 0, 'chromeos'],
    ['Linux', 'Linux x86_64', '', 0, 'linux'],
    [null, '', '', 0, 'other']
  ]) {
    const navigator = { userAgentData:client ? {platform:client} : undefined,
      platform:fallback, userAgent:ua, maxTouchPoints:touches };
    const root = {lang:'en', dataset:{}, classList:{add() {}}};
    const document = {documentElement:root, getElementById:()=>null, querySelectorAll:()=>[]};
    runInNewContext(read('site.js'), {document, navigator, window:{addEventListener() {}}});
    assert.equal(root.dataset.platform, expected, client || fallback || ua);
  }
});

test('Guide search matches model tags and Mac controls without sending the query', () => {
  const rows = articles.map(guide => ({
    guide, textContent: guide.group + ' ' + guide.title, dataset: {topics: searchTopics(guide)}
  }));
  const search = {addEventListener(event, fn) { this[event] = fn; }, focus() {}};
  const reset = {addEventListener(event, fn) { this[event] = fn; }};
  const empty = {querySelector: () => reset};
  const elements = {'guide-search':search, 'guide-list':{children:rows}, 'no-results':empty, announcement:{}};
  const document = {
    documentElement: {lang:'en', dataset:{}, classList:{add() {}}},
    getElementById: id => elements[id], querySelectorAll: () => []
  };
  runInNewContext(read('site.js'), {document, navigator:{}, window:{addEventListener() {}}});
  const matches = query => {
    search.value = query;
    search.input();
    return rows.filter(row => !row.hidden).map(row => row.guide);
  };
  for (const [query, guide] of [
    ['Qwen2.5', guides.setup], ['Qwen 2.5 3B', guides.models], ['qwen3:4b-instruct', guides.models],
    ['Gemma 4', guides.families], ['Screen Recording', guides.capture], ['accessibility', guides.privacy],
    ['shortcut', guides.capture], ['Select screen area', guides.capture], ['⌥ Space', guides.capture],
    ['Correct selection', guides.capture], ['refresh', guides.connection], ['Intel', guides.hardware],
    ['francais', guides.french]
  ]) assert(matches(query).some(g => g.slug === guide.slug), query);
  assert.equal(matches('Allow temporary Copy').some(g=>g.key==='capture'&&!g.fr), release.reviewBeforeReplace);
  assert.equal(matches('Translate corrected text').some(g=>g.key==='translation'&&!g.fr), release.reviewBeforeReplace);
  assert.equal(matches('Apple Pages').filter(g=>g.key==='macSpelling').length,2);
  assert.equal(matches('no-such-guide').length,0);
  assert.equal(empty.hidden,false);
  reset.click();
  assert.equal(empty.hidden,true);
  assert(rows.every(row => !row.hidden));
});

test('Both Pages walkthroughs have an addressable answer and a localized Apple reference', () => {
  const spelling = articles.filter(g => g.key === 'macSpelling');
  assert.equal(spelling.length, 2);
  for (const guide of spelling) {
    const answer = guide.body.split('<h2 id="pages">')[1]?.split('<h2')[0];
    assert.ok(answer, guide.slug);
    assert.match(answer, guide.fr ? /Vérifier le document maintenant/ : /Check Document Now/);
    assert.match(answer, guide.fr ? /Mots ignorés/ : /Ignored Words/);
    const appleGuide = guide.fr ? 'fr-fr/guide/pages/tanf3d8c3e49/mac' : 'guide/pages/check-spelling-tanf3d8c3e49/mac';
    assert.ok(answer.includes('href="https://support.apple.com/'+appleGuide+'"'));
  }
});

test('Guides describe only controls available in this release', () => {
  const copy = articles.map(g => g.body).join(' ');
  for (const guide of [guides.setup, guides.french]) {
    const ollama = guide.body.indexOf('ollama.com/download/mac');
    assert(ollama >= 0 && ollama < guide.body.indexOf(homeFor(guide.fr)+'#download'));
    assert.match(guide.body, /Refresh/);
  }
  if (release.reviewBeforeReplace) {
    assert.doesNotMatch(copy, /0\.1\.27|temporary keyboard copy|can replace editable text automatically/);
    for (const guide of [guides.capture, guides.copy, guides.privacy, guides.menu, guides.french, guides.grammar]) {
      assert.match(guide.body, /Settings → Capture → Allow temporary Copy/);
      assert.match(guide.body, /Services → Correct with Qelvora/);
    }
    assert.match(guides.setup.body, /Correct sample/);
    assert.match(guides.privacy.body, /History is off by default/);
    assert.match(guides.capture.body, /Accessibility without using the clipboard by default/);
    assert.match(guides.capture.body, /Selections and screen areas default to correction/);
    assert.match(guides.french.body, /Accessibilité sans passer par le presse-papiers/);
    assert.match(guides.french.body, /Translate → Translate corrected text → English/);
    assert.match(guides.translation.body, /Translate original.*Selected text.*Screen area/);
    assert.match(guides.translation.body, /Translate corrected text.*Translate rewritten text/);
  } else {
    assert.doesNotMatch(copy, /Write or translate|Translate original|Translate corrected text|Allow temporary Copy|Correct sample|History is off by default/);
    assert.match(guides.capture.body, /whole active field/);
    assert.match(guides.privacy.body, /automatically stores up to 20/);
  }
});

const metadata = html => JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph'];
const langOf = path => byPath.get(path)?.fr || path === '/fr/' || path === '/fr/guides/' ? 'fr' : 'en';
const languageUrls = html => Object.fromEntries(Array.from(
  html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g), ([,lang,href])=>[lang,href]
));

test('Each language pair is reciprocal, including the original French slug', () => {
  assert.equal(articles.length, new Set(articles.map(g=>g.key)).size * 2);
  const descriptions = new Set();
  for (const [path,html] of pages) {
    const lang = langOf(path);
    const alternatives = languageUrls(html);
    const partner = alternatives[lang==='fr'?'en':'fr'];
    assert.deepEqual(Object.keys(alternatives).sort(),['en','fr','x-default']);
    assert.equal(alternatives[lang],origin+path,path);
    assert.equal(alternatives['x-default'],alternatives.en);
    assert.equal(new URL(partner).origin,origin);
    assert.notEqual(alternatives.fr,alternatives.en);
    const other = new URL(partner).pathname;
    assert.deepEqual(languageUrls(pages.get(other)),alternatives,path);
    assert.equal(byPath.get(path)?.key,byPath.get(other)?.key,path);
    assert(html.includes(`<html lang="${lang}">`),path);
    assert(html.includes(`<a class="switch" href="${other}"`),path);
    assert.equal((html.match(/rel="canonical"/g)||[]).length,1);
    assert(html.includes(`<meta property="og:url" content="${origin+path}">`));
    assert(html.includes('content="index,follow,max-image-preview:large"'));
    assert.equal((html.match(/name="description"/g)||[]).length,1,path);
    const description = html.match(/name="description" content="([^"]+)"/)[1];
    assert(!descriptions.has(description),path);
    descriptions.add(description);
    assert(html.includes(`<meta property="og:description" content="${description}">`));
    assert(html.includes(`<meta name="twitter:description" content="${description}">`));
  }
  assert.equal(languageUrls(pages.get('/blog/local-grammar-checker-macos/')).fr,
    origin+'/blog/correcteur-orthographique-local-llm/');
  assert.doesNotMatch(read('404.html'),/hreflang|rel="canonical"|analytics\.js/);
  assert.match(read('robots.txt'), /Sitemap: https:\/\/qelvora\.app\/sitemap\.xml/);
  assert.doesNotMatch(read('robots.txt'),/^Disallow:\s*\//mi);
});

test('All pages are at most two ordinary links from either home page without JavaScript', () => {
  const links = new Map();
  for(const [path,html] of pages) {
    const targets = new Set();
    for(const [,href] of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)){
      const url = new URL(href,origin+path);
      if (url.origin===origin && pages.has(url.pathname)) targets.add(url.pathname);
    }
    links.set(path,targets);
    if(byPath.has(path)){
      const related = byPath.get(path).related;
      assert.equal(new Set(related).size, related.length,path);
      assert(!related.includes(byPath.get(path).key),path);
      assert(related.length>=2,path);
    }
  }
  for(const start of ['/','/fr/']){
    const reached=new Set([start]);
    for(let depth=0;depth<2;depth++){
      for(const path of [...reached]) for(const child of links.get(path)) reached.add(child);
    }
    assert.deepEqual([...reached].sort(),[...paths].sort(),start);
  }
});

test('A reader can go from any guide to every other guide in the same language via its text', () => {
  // Leave out the guide directory, language switch, bylines and related links in the rail.
  for (const fr of [false,true]) {
    const group = new Set(articles.filter(g=>g.fr===fr).map(linkFor));
    const links = new Map();
    for (const path of group) {
      const body = pages.get(path).match(/<article\b[^>]*>([\s\S]*?)<\/article>/)[1]
        .replace(/<p class="byline">[\s\S]*?<\/p>/g,'');
      const destinations = new Set();
      for (const [,href] of body.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
        const url = new URL(href, origin + path);
        if (url.origin===origin && url.pathname!==path && group.has(url.pathname)) destinations.add(url.pathname);
      }
      links.set(path,destinations);
    }
    for (const start of group) {
      const reached = new Set([start]);
      for (const path of reached) for (const dst of links.get(path)) reached.add(dst);
      const missing = [...group].filter(path=>!reached.has(path));
      assert.deepEqual(missing,[],`No reading path from ${start} to ${missing.join(', ')}`);
    }
  }
});

test('Sitemap dates, bylines, schema and guide lists match the delivered pages', () => {
  const entries=Array.from(read('sitemap.xml').matchAll(/<url><loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod><\/url>/g));
  const dates=new Map(entries.map(([,url,date])=>[new URL(url).pathname,date]));
  assert.deepEqual([...dates.keys()].sort(),[...paths].sort());
  for (const [path,html] of pages) {
    const graph=metadata(html);
    assert.doesNotMatch(JSON.stringify(graph),/aggregateRating|"review"|"FAQPage"/);
    assert.match(dates.get(path),/^\d{4}-\d{2}-\d{2}$/);
    const article=byPath.get(path);
    if(article) {
      const [post,crumbs]=graph;
      assert.equal(post.headline,article.title);
      assert.equal(post.description,article.lead);
      assert.equal(post.dateModified.slice(0,10),dates.get(path));
      for (const [kind,stamp] of [['published',post.datePublished],['modified',post.dateModified]]) {
        assert.match(stamp,/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:[+-]\d{2}:\d{2}|Z)$/,path);
        assert(Number.isFinite(Date.parse(stamp)),path);
        assert(html.includes(`<meta property="article:${kind}_time" content="${stamp}">`),path);
      }
      assert(html.includes(`<time datetime="${post.dateModified}">`));
      assert(html.includes(`>${post.author.name}</a> · `),path);
      assert.equal(crumbs.itemListElement.at(-1).item,origin+path);
      assert.equal(crumbs.itemListElement[1].item,origin+libraryFor(article.fr));
      for(const source of post.citation||[]) assert(html.includes(`href="${source}"`),source);
      if (article.dataset) {
        const data=post.hasPart;
        assert.equal(data['@type'],'Dataset');
        assert.equal(data.url,origin+path);
        assert(data.name.includes('Qwen3'));
        if (article.key==='screenTranslation') {
          assert(data.description.includes('10') && data.description.includes('16') && data.description.includes('24'));
          assert(data.name.includes('36') && data.name.includes('12'));
        } else assert(data.description.includes('24'));
        assert.deepEqual(data.inLanguage,['en','fr']);
        assert.equal(data.isAccessibleForFree,true);
        assert.equal(data['@id'],origin+path+'#'+article.dataset.anchor);
        assert(ids(html).includes(article.dataset.anchor));
        assert(html.includes(`href="${data.license}" rel="license"`));
        assert.match(data.license,/^https:\/\/github\.com\/CyrilDieumegard\/Qelvora\/blob\/[0-9a-f]{40}\/LICENSE$/);
        assert.deepEqual(data.distribution.map(f=>new URL(f.contentUrl).pathname),article.dataset.files);
      } else assert.equal(post.hasPart,undefined);
      for(const resource of post.hasPart?.distribution||[]) {
        const local = new URL(resource.contentUrl).pathname;
        assert(existsSync(file(local)),local);
        assert(html.includes(`href="${local}" download`),local);
      }
    } else if(catalogs.includes(path)){
      const list=graph[0].mainEntity;
      const expected=articles.filter(g=>g.fr===(langOf(path)==='fr')).map(g=>origin+linkFor(g));
      assert.equal(list.numberOfItems,expected.length);
      assert.deepEqual(list.itemListElement.map(e=>e.url).sort(),expected.sort());
      assert.equal((html.match(/<li data-group=/g)||[]).length,expected.length);
    } else {
      const app=graph.find(g=>g['@type']==='SoftwareApplication');
      assert.equal(app.offers.price,'0');
      assert.equal(app.downloadUrl,dmg);
      assert.equal(app.softwareVersion,release.version);
      assert(html.includes(release.sha256));
      for(const shot of app.screenshot) assert(existsSync(file(new URL(shot).pathname)),shot);
    }
  }
});

test('The recorded edits and the post-hoc language split match the published method', () => {
  const rows = JSON.parse(read('data/qwen3-4b-qelvora-0.1.28.json'));
  const cases = JSON.parse(readFileSync(new URL('evaluation/cases.json',import.meta.url)));
  assert.deepEqual(rows.map(({output,...item})=>item),cases);
  assert.equal(new Set(rows.map(row=>row.id)).size,28);
  const edits=rows.filter(r=>!r.translateTo);
  assert.equal(edits.length,24);
  assert.equal(edits.filter(r=>r.reference===r.input).length,5);
  assert.equal(edits.filter(r=>r.reference===r.output).length,20);
  assert.equal(edits.filter(r=>r.id.startsWith('mix') && r.reference===r.output).length,3);
  assert.deepEqual(scoreFollowUp(JSON.parse(read('data/qwen3-4b-split-0.1.28.json'))), {exact:8,rejoined:4});
});

test('French guide referrals survive setup without including searches or fragments', () => {
  const path='/fr/guides/installer-ollama-mac/';
  const guide=tracker('qelvora.app','',false,path);
  guide.click('/fr/#download');
  guide.click('/fr/guides/modele-ollama-memoire-mac/?s=secret');
  assert.deepEqual(guide.goals.map(g=>g.name),['setup_opened','blog_article_clicked']);
  const setup=tracker('qelvora.app',origin+path+'?search=secret#private',false,'/fr/');
  setup.click(dmg);
  assert.equal(setup.goals[0].previous_guide,path);
  assert.equal(setup.goals[0].page_path,'/fr/');
  assert(!JSON.stringify([guide.goals,setup.goals]).match(/secret|private/));
});

test('Google ownership proof is served byte for byte without an HTML redirect or index entry', () => {
  const proofs = readdirSync(root).filter(name=>/^google[a-f0-9]{16}\.html$/.test(name));
  assert(proofs.length > 0);
  for(const name of proofs){
    const path = '/' + name;
    const stem = path.slice(0, -5);
    assert.equal(read(name), 'google-site-verification: ' + name);
    // Pages would otherwise redirect the .html path to the extensionless version.
    assert(read('_redirects').split('\n').includes(`${path} ${stem} 200`));
    assert(JSON.parse(read('_routes.json')).exclude.includes(stem+'*'));
    assert(read('_headers').includes(stem+'*\n  Cache-Control: no-store\n  X-Robots-Tag: noindex'));
    for(const file of ['sitemap.xml','robots.txt','llms.txt']) assert(!read(file).includes(stem));
    for(const html of pages.values()) assert(!html.includes(stem));
  }
});

test('Heavy decoration is deferred and site-verification files remain outside discovery', () => {
  const rules=JSON.parse(read('_routes.json'));
  assert(rules.exclude.includes('/indexnow-*'));
  assert.match(read('_headers'),/\/indexnow-\*\n  Cache-Control: no-store\n  X-Robots-Tag: noindex/);
  for(const doc of ['robots.txt','sitemap.xml','llms.txt']) assert(!read(doc).includes('indexnow-'));
  for(const [path,html] of pages){
    assert.match(html,/<img src="\/assets\/ridge.webp" width="1800" height="600" loading="lazy" fetchpriority="low" decoding="async" alt="">/,path);
    assert(!html.includes('indexnow-'),path);
  }
  assert(!read('styles.css').includes('url("/assets/ridge.webp")'));
});

test('Each proofread draft links its observed rewrite to the method in its own language', () => {
  assert.equal(totals.reduce((n,r)=>n+r.answers,0),288);
  assert.equal(articles.filter(g=>g.body.includes('id="recorded-edit"')).length,24);
  for (const fr of [true,false]) {
    const prompts=articles.find(g=>g.key==='prompts' && g.fr===fr);
    const page=pages.get(linkFor(prompts));
    assert(page.includes(`id="french-line" lang="fr">${escapeHTML(recording.directPrompt)}</blockquote>`));
    assert(page.includes('data-copy="french"'));
    assert(page.includes(`href="${recordingPath}" download`));
    assert(page.includes('id="editing-modes"') && page.includes('id="french-prompt"'));
    assert(read('llms.txt').includes(origin+linkFor(prompts)+'#'));
    const rows=recording.cases.filter(c=>c.id.endsWith(fr?'-fr':'-en'));
    assert.equal(rows.length,12);
    for(const row of rows) {
      const guide=articles.find(g=>g.key===row.id.split('-')[0] && g.fr===fr);
      const html=pages.get(linkFor(guide)).split('id="recorded-edit"')[1];
      assert(html.includes(escapeHTML(row.input)),row.id);
      const passages=Array.from(html.matchAll(/<span class="test-line" lang="(\w+)">([^<]+)<\/span>/g));
      assert.equal(passages.length,2,row.id);
      assert(Object.values(row.outputs).some(([first])=>first.language===passages[1][1] &&
        escapeHTML(first.text)===passages[1][2].replaceAll('&#32;',' ')),row.id);
      assert(html.includes(`href="${linkFor(prompts)}#`),row.id);
    }
  }
});

test('Literal checks distinguish whole numbers, punctuation and whitespace', () => {
  assert.equal(retains('A-144','A-14'),false);
  assert.equal(retains('120 entries','12'),false);
  assert.equal(retains('MiaBella','Mia'),false);
  assert.equal(retains('À 16 h.','16 h'),true);
  assert.equal(retains('À 16\u00a0h.','16 h'),false);
  assert.equal(retains('version 2.8','v2.8'),false);
  assert.equal(retains('“Connect”','Conect'),false);
  assert.equal(retains('Bonjour @Mia,','@Mia'),true);
  assert.equal(retains('Bonjour @Mia,',''),false);
});

test('All guides offer the same release file and a copy option for non-Mac readers', () => {
  for(const g of articles) {
    const html=pages.get(linkFor(g));
    assert(html.includes(`class="button download" href="${dmg}"`),g.key);
    assert(html.includes('data-copy="mac"'),g.key);
    assert(html.includes('data-placement="article_cta"'),g.key);
  }
});

test('Local checker alerts, proposed edits and clean controls stay separate', () => {
  const packet=JSON.parse(read(pairData));
  const data=packet.cases;
  const summaries=pairedScore(data);
  assert.equal(data.length,24);
  assert.deepEqual(summaries.map(s=>[s.lang,s.total,s.mac.target,s.mac.proposal,s.other.target,s.other.proposal,s.other.otherOnly,s.exact,s.unchanged]),[
    ['fr',12,4,4,10,9,1,12,11],
    ['en',12,4,4,7,7,0,12,11]
  ]);
  for (const item of summaries) {
    assert.equal(item.mac.anyControl+item.other.anyControl,0);
    const guide=articles.find(g=>g.fr===(item.lang==='fr') && g.key==='alternatives');
    const path=linkFor(guide);
    const html=pages.get(path);
    const rows=data.filter(row=>row.id.startsWith(item.lang));
    for(const group of ['typo','agreement','context']){
      assert.equal(rows.filter(r=>r.group===group).length,4);
      assert(html.includes(`id="pair-${group}"`),path);
    }
    const changed=rows.filter(r=>r.control.qelvora!==r.reference);
    assert.equal(changed.length,1);
    assert(html.includes(escapeHTML(changed[0].control.qelvora)),path);
    assert(html.includes(escapeHTML(changed[0].reference)),path);
    assert(html.includes(`href="${packet.protocol}"`),path);
    assert(html.includes(`href="${pairData}" download`),path);
    assert(read('llms.txt').includes(origin+path+'#test'));
    assert.equal((html.match(/data-copy="trial-/g)||[]).length,12);
    for (const row of rows) {
      const id='trial-'+row.id;
      const text=html.split(`id="${id}-line">`)[1].split('</span>')[0];
      assert.equal(text.replace(/<\/?strong>/g,''),escapeHTML(row.input),id);
      assert(text.includes(`<strong>${escapeHTML(row.error)}</strong>`));
      assert(html.includes(`data-copy="${id}" aria-describedby="${id}-line"`));
      assert.equal(row.test.qelvora,row.reference);
      assert.equal(overlap(row,{start:row.start-1,end:row.start}),false);
      assert.equal(overlap(row,{start:row.start,end:row.start}),false);
      assert.equal(overlap(row,{start:row.start,end:row.start+1}),true);
    }
  }
});

test('Screen text, OCR output and the direct translation control remain distinguishable', () => {
  const recorded = JSON.parse(read(screenData));
  const results = screenScore(recorded);
  assert.equal(recorded.inputSHA256,'3706b00214430ec0c69650804c336eb8ba10cbd04939f8b1eaec443b653a5ec1');
  assert.equal(results.lines,12);
  assert.equal(results.direct,12);
  assert.equal(results.directDetails,11);
  assert.deepEqual(results.sizes,[10,16,24].map(px=>({px,reads:12,identical:8,ocrDetails:10,outputs:12,translatedDetails:9})));
  const changed = recorded.cases.filter(r=>r.images.some(image=>!preserves(image.read,r)));
  assert.deepEqual(changed.map(r=>r.id),['en01','fr01']);
  for(const r of changed) {
    assert(r.fromText.includes('O1'));
    assert(r.images.every(a=>a.read.includes('01') && a.translated.includes('01')));
    assert(!preserves('Room B80, O1',r));
    assert(!preserves('Room B8, O11',r));
  }
  for(const fr of [true,false]) {
    const g=articles.find(a=>a.fr===fr && a.key==='screenTranslation');
    const path=linkFor(g);
    const html=pages.get(path);
    assert.equal(g.dataset.anchor,'ocr-test');
    assert(html.includes(`href="${screenData}" download`));
    assert(read('llms.txt').includes(origin+path+'#ocr-test'));
    assert.equal((html.match(/data-copy="ocr-/g)||[]).length,6);
    for(const r of recorded.cases.filter(item=>item.target===(fr?'french':'english'))) {
      const example=r.images.find(a=>a.px===16);
      assert(html.includes(`id="ocr-${r.id}-line" lang="${r.id.slice(0,2)}">${escapeHTML(r.input)}</span>`),r.id);
      assert(html.includes(escapeHTML(example.read)),r.id);
      assert(html.includes(escapeHTML(example.translated)),r.id);
      if(r.id.endsWith('01')) {
        assert.equal((html.match(/<strong><code>O1<\/code><\/strong>/g)||[]).length,2);
        assert.equal((html.match(/<strong><code>01<\/code><\/strong>/g)||[]).length,2);
        assert(html.replace(/<\/?(?:strong|code)>/g,'').includes(escapeHTML(r.fromText)));
      }
    }
  }
});

test('Two local models use the same inputs and references, including unmodified controls', () => {
  const sample=JSON.parse(read('/data/qwen3-4b-qelvora-0.1.28.json')).filter(r=>!r.translateTo);
  const pairs=JSON.parse(read(pairData)).cases;
  assert.deepEqual(packet.cases.slice(0,24).map(r=>r.input),sample.map(r=>r.input));
  assert.deepEqual(packet.cases.slice(24,48).map(r=>r.input),pairs.map(r=>r.input));
  assert.deepEqual(packet.cases.slice(48).map(r=>r.input),pairs.map(r=>r.reference));
  assert.deepEqual(packet.cases.map(r=>r.results[compared[1]][0].text),[
    ...sample.map(r=>r.output),...pairs.map(r=>r.test.qelvora),...pairs.map(r=>r.control.qelvora)
  ]);
  for(const tag of compared) {
    for(const type of ['sample','fault','control']) {
      const counts=modelTally(packet.cases,tag,type);
      assert.equal(counts.reproduced,24);
      assert.equal(counts.blocked,0);
      assert.equal(counts.exact+counts.apostrophe+counts.different,24);
    }
  }
});
test('Published model comparisons have matching tables, source links, examples and license guidance', () => {
  assert(!compared.includes('qwen2.5:3b'));
  const chart=JSON.parse(read(comparisonPath));
  for(const fr of [true,false]){
    const article=articles.find(g=>g.fr===fr&&g.key==='models');
    const markup=pages.get(linkFor(article));
    assert.equal(linkFor(article)+'#model-test',modelTestPath(fr));
    assert.equal(metadata(markup)[0].hasPart.distribution[0].contentUrl,origin+comparisonPath);
    assert(pages.get(homeFor(fr)).includes('href="'+modelTestPath(fr)+'"'));
    for(const [a,b] of modelScores)assert(markup.includes(`<td>${a.exact} / ${a.n}</td><td>${b.exact} / ${b.n}</td>`));
    const ids=[...markup.matchAll(/data-copy="model-([a-z0-9-]+)"/g)].map(m=>m[1]);
    assert.equal(ids.length,8);
    assert.equal(new Set(ids).size,8);
    for (const id of ids) {
      const found=chart.cases.find(r=>r.id===id);
      const start=markup.indexOf('id="model-'+id+'-line"');
      assert(start>=0);
      const fragment=markup.slice(start,markup.indexOf('</li>',start));
      for(const value of [found.input,found.reference,...compared.map(tag=>found.results[tag][0].text)]) {
        assert(fragment.includes(escapeHTML(value)),id);
      }
    }
    for (const a of articles.filter(g=>g.fr===fr && (['setup','models','hardware','families'].includes(g.key)||g.legacyRoute))) {
      if(a.body.includes('qwen2.5:3b')||a.body.includes('Qwen 2.5 3B'))assert(a.body.includes(researchLicense),a.key);
    }
  }
});
