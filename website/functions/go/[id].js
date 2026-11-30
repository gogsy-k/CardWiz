export async function onRequestGet(context) {
  const id = context.params.id;
  const target = `/cards/${encodeURIComponent(id)}`;
  return Response.redirect(new URL(target, context.request.url), 302);
}
