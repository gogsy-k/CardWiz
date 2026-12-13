export async function onRequest(context) {
  const url = new URL(context.request.url);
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
