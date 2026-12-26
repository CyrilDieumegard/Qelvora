// Cloudflare Pages does not apply _redirects to routes served by a Function.
// Keep the path and the original query intact, including campaign parameters.
export function pageRedirect(url, method) {
  if (!['www.qelvora.app', 'qelvora.pages.dev'].includes(url.hostname)) return null;
  if (method !== 'GET' && method !== 'HEAD') return null;
  const target = new URL('https://qelvora.app');
  target.pathname = url.pathname;
  target.search = url.search;
  return Response.redirect(target.href, 301);
}
