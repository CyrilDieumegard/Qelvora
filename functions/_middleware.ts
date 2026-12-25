import { trackAICrawlerRequest } from "@datafast/ai-crawl";

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === "qelvora.app" && context.request.method === "GET" && url.pathname !== "/appcast.xml") {
    trackAICrawlerRequest(context.request, context, {
      websiteId: "dfid_W7eRzb8fvbMBhDLkI1X2d",
    });
  }

  return context.next();
}
