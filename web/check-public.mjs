// Read-only production check. Run after deploying the same commit to Cloudflare Pages.
// No tracking script runs, and no AI crawler or human browser is impersonated.
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { origin, release } from './shell.mjs';

const root = new URL('../site/',import.meta.url);
const local = path=>readFileSync(new URL(path.slice(1),root));
const digest = body=>createHash('sha256').update(body).digest('hex');
const problems = [];
const urls=Array.from(local('/sitemap.xml').toString().matchAll(/<loc>([^<]+)<\/loc>/g),([,link])=>{
  const url=new URL(link);
  assert.equal(url.origin,origin);
  assert(url.pathname.endsWith('/'));
  return url.pathname;
});
assert(urls.includes('/fr/') && urls.includes('/'));
const files = new Map();
const put = (path,contentType,filename=path.split('?')[0])=>files.set(path,{filename,contentType});
for(const path of urls){
  const filename=path+'index.html';
  put(path,'text/html',filename);
  for (const [,href] of local(filename).toString().matchAll(/\s(?:src|srcset|href)="(\/[^"]+)"/g)) {
    if(/^\/(?:assets|data)\//.test(href)) put(href,href.endsWith('.json')?'application/json':'image/');
    if(/^\/(?:styles\.css|site\.js|analytics\.js)\?v=[\da-f]+$/.test(href)) put(href,href.includes('.css')?'text/css':'javascript');
  }
}
for(const [,path] of local('/styles.css').toString().matchAll(/url\("(\/assets\/[^"]+)"\)/g)) put(path,'image/');
const googleProofs = readdirSync(root).filter(name => /^google[a-f0-9]{16}\.html$/.test(name));
assert(googleProofs.length > 0, 'Missing Google verification');
for (const name of googleProofs) put('/'+name,'text/html');
put('/assets/qelvora-preview.png','image/png');
for(const file of ['sitemap.xml','appcast.xml','llms.txt','robots.txt']) put('/'+file,file.endsWith('.xml')?'application/xml':'text/plain');

async function request(url) {
  const response=await fetch(url,{
    redirect:'manual', signal:AbortSignal.timeout(20000),
    headers:{'User-Agent':'Qelvora site verification/1.0'}
  });
  const body=Buffer.from(await response.arrayBuffer());
  return {status:response.status,headers:response.headers,body};
}

const checks=[];
for (const [path,{filename,contentType}] of files) checks.push([path,async()=>{
  const {status,headers,body}=await request(origin+path);
  assert.equal(status,200,'HTTP status');
  assert(headers.get('content-type')?.includes(contentType),'unexpected MIME '+headers.get('content-type'));
  if(path==='/robots.txt'){
    const txt=body.toString('utf8');
    assert(txt.includes('Sitemap: '+origin+'/sitemap.xml'),'sitemap missing in robots.txt');
    assert(!/^Disallow:\s*\/\s*$/mi.test(txt),'crawler blocked in robots.txt');
  }else assert.equal(digest(body),digest(local(filename)),'content differs from the local build');
  if(googleProofs.includes(path.slice(1))){
    assert.match(headers.get('x-robots-tag')||'',/noindex/i);
    assert.equal(body.toString(), 'google-site-verification: ' + path.slice(1));
  }
  if(urls.includes(path)){
    assert.doesNotMatch(headers.get('x-robots-tag')||'',/noindex/i);
    assert(body.toString('utf8').includes(`rel="canonical" href="${origin+path}"`));
  }
}]);

for (const alias of ['www.qelvora.app','qelvora.pages.dev']) {
  for(const suffix of ['/','/fr/','/blog/correcteur-orthographique-local-llm/','/fr/guides/?utm_source=verification&x=1&x=2','/sitemap.xml','/llms.txt']) {
    const from='https://'+alias+suffix;
    checks.push([from,async()=>{
      const {status,headers}=await request(from);
      assert([301,308].includes(status),'not a permanent redirect, HTTP '+status);
      assert.equal(new URL(headers.get('location'),from).href,origin+suffix,'unexpected target');
    }]);
  }
}
for(const [from,to] of [['/fr','/fr/'],['/blog/index.html','/blog/'],['/fr/guides','/fr/guides/']]){
  checks.push([from,async()=>{
    const {status,headers}=await request(origin+from);
    assert([301,308].includes(status),'not a permanent redirect, HTTP '+status);
    assert.equal(new URL(headers.get('location'),origin+from).href,origin+to);
  }]);
}
checks.push(['404',async()=>{
  const {status,body}=await request(origin+'/missing-qelvora-guide-verification/');
  assert.equal(status,404);
  assert(body.toString('utf8').includes('noindex,follow'));
}]);

let index=0;
async function worker(){
  while(index<checks.length){
    const [id,check]=checks[index++];
    try{await check()}catch(e){problems.push({id,error:e.message,cause:e.cause?.message||undefined})}
  }
}
await Promise.all(Array.from({length:4},worker));
console.log(JSON.stringify({origin,release:release.version,urls:urls.length,assetsAndFeeds:files.size-urls.length,
  redirectsAnd404:checks.length-files.size,checked:checks.length,passed:checks.length-problems.length,problems},null,2));
if(problems.length)process.exitCode=1;
