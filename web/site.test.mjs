import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { articles, linkFor, searchTopics } from './articles.mjs';
import { guides } from './guides.mjs';
import { pageRedirect } from './page-redirect.mjs';
import { release, dmg, origin } from './shell.mjs';

const root = new URL('../site/', import.meta.url);
const file = path => new URL(path.replace(/^\//,''),root);
const read = path => readFileSync(file(path),'utf8');
const paths = ['/', '/blog/', ...articles.map(linkFor)];
const pages = new Map(paths.map(path=>[path, read(path+'index.html')]));
const home = pages.get('/');
const ids = html => Array.from(html.matchAll(/\sid="([^"]+)"/g), m=>m[1]);

test('Every article has a stable route, an entry in the index and a canonical URL', () => {
  const directory = readdirSync(file('blog/'),{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>d.name);
  assert.deepEqual(directory.sort(),articles.map(g=>g.slug).sort());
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
    if (path.startsWith('/blog/') && path !== '/blog/') {
      assert(pages.get('/blog/').includes(`href="${path}"`),path);
      assert(read('llms.txt').includes(origin+path),path);
      assert.equal(graph[0].mainEntityOfPage,origin+path);
      assert(graph[0].datePublished <= graph[0].dateModified);
      assert.equal(graph[0].inLanguage,path.includes('/correcteur-')?'fr':'en');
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
      if (url.pathname.startsWith('/assets/') || /\.(css|js)$/.test(url.pathname)) {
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
    if (path !== '/blog/') assert(targets.length > 0,path);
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

test('The www alias passes the original path and campaign to the canonical host', () => {
  for (const method of ['GET', 'HEAD']) {
    for (const path of ['/', '/blog/', '/blog/local-grammar-checker-macos/?utm_source=qa%20test&x=1&x=2', '//path/']) {
      const response = pageRedirect(new URL('https://www.qelvora.app'+path),method);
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
  ]) assert(matches(query).includes(guide), query);
  assert.equal(matches('Allow temporary Copy').includes(guides.capture), release.reviewBeforeReplace);
  assert.equal(matches('Translate corrected text').includes(guides.translation), release.reviewBeforeReplace);
  assert.equal(matches('no-such-guide').length,0);
  assert.equal(empty.hidden,false);
  reset.click();
  assert.equal(empty.hidden,true);
  assert(rows.every(row => !row.hidden));
});

test('Guides describe only controls available in this release', () => {
  const copy = articles.map(g => g.body).join(' ');
  for (const guide of [guides.setup, guides.french]) {
    const ollama = guide.body.indexOf('ollama.com/download/mac');
    assert(ollama >= 0 && ollama < guide.body.indexOf('/#download'));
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
