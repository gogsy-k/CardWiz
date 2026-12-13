// Canonical host: the sitemap, canonical tags and llms.txt all use the bare
// domain. Sign-in keeps its session in localStorage, which is per-origin, so a
// user who signs in on www.cardwiz.in looks signed-out on cardwiz.in (and the
// other way round). Serving one host fixes the split session and duplicate SEO.
const CANONICAL_HOST = "cardwiz.in";

export async function onRequest(context) {
  const url = new URL(context.request.url);

  if (url.hostname === `www.${CANONICAL_HOST}`) {
    url.hostname = CANONICAL_HOST;
    return Response.redirect(url.toString(), 301);
  }

  // Some trackers (e.g. Google Alerts) append "&a=b" to the path instead of
  // "?a=b". Fold it back into a real query string.
  const ampIdx = url.pathname.indexOf("&");
  if (ampIdx > 0) {
    const cleanPath = url.pathname.slice(0, ampIdx);
    const extraQuery = url.pathname.slice(ampIdx + 1);
    const existing = url.search ? url.search.slice(1) : "";
    const joined = [extraQuery, existing].filter(Boolean).join("&");
    const target = `${url.origin}${cleanPath}${joined ? `?${joined}` : ""}`;
    return Response.redirect(target, 301);
  }
  return context.next();
}
