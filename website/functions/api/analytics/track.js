export async function onRequestPost(context) {
  try {
    const rawBody = await context.request.text();
    if (!rawBody) return Response.json({ ok: true });

    let parsed;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return Response.json({ ok: true });
    }

    const { eventName, path, sessionId, referrer, utm, device, params } = parsed;
    if (!eventName || typeof eventName !== "string") {
      return Response.json({ ok: true });
    }

    const cfCountry = context.request.headers.get("CF-IPCountry") || "XX";
    const entry = {
      ts: new Date().toISOString(),
      event: eventName,
      path: path || "/",
      country: cfCountry,
      device: device || "unknown",
      sessionId: sessionId || "",
      referrer: referrer || "",
      utm: utm || {},
      params: params || {},
    };

    // Visible in Cloudflare Pages Real-time Logs / Analytics
    console.log("[CardWiz Telemetry]", JSON.stringify(entry));
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 200 });
  }
}
