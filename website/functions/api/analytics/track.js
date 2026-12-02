const BOT_UA_RE = /HeadlessChrome|Playwright|Puppeteer|Selenium|PhantomJS|Lighthouse|curl|wget|python-requests/i;

export async function onRequestPost(context) {
  try {
    const ua = context.request.headers.get("User-Agent") || "";
    const originOrRef = context.request.headers.get("Referer") || context.request.headers.get("Origin") || "";
    if (BOT_UA_RE.test(ua) || /\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(originOrRef)) {
      return Response.json({ ok: true, skipped: "automation" });
    }

    const rawBody = await context.request.text();
    if (!rawBody) return Response.json({ ok: true });

    let parsed;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return Response.json({ ok: true });
    }

    if (parsed.excluded === true) {
      return Response.json({ ok: true, skipped: "excluded" });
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
