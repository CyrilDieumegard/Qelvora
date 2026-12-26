import { trackAICrawlerRequest } from "@datafast/ai-crawl";
import { pageRedirect } from "../web/page-redirect.mjs";

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const redirect = pageRedirect(url, context.request.method);
  if (redirect) return redirect;

  if (url.hostname === "qelvora.app" && context.request.method === "GET" && !["/appcast.xml", "/sitemap.xml", "/llms.txt"].includes(url.pathname)) {
    trackAICrawlerRequest(context.request, context, {
      websiteId: "dfid_W7eRzb8fvbMBhDLkI1X2d",
    });
  }

  return context.next();
}
