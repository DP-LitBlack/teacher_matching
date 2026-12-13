import app from "vinext/server/fetch-handler";
import { languageHeader, languageTag, requestLanguage } from "../lib/i18n/locale";

// Resolve language at the document boundary, before the framework renders
// the head, the root lang attribute or the first visible words. API requests
// and their canonical payloads are independent of the presentation language.
export default {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== "/" || !["GET", "HEAD"].includes(request.method))
      return app.fetch(request, env, ctx);
    const language = requestLanguage(url, request.headers);
    const headers = new Headers(request.headers);
    headers.set(languageHeader, language);
    const original = await app.fetch(new Request(request, { headers }), env, ctx);
    if (!original.headers.get("content-type")?.includes("text/html")) return original;
    const response = new Response(original.body, original);
    response.headers.set("Content-Language", languageTag(language));
    response.headers.append("Vary", "Accept-Language, Cookie");
    return response;
  },
};
