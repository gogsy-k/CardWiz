const BOT_UA_RE = /HeadlessChrome|Playwright|Puppeteer|Selenium|PhantomJS|Lighthouse|curl|wget|python-requests|Googlebot|Google-InspectionTool|GoogleOther|bingbot|Applebot|Bytespider|AhrefsBot|SemrushBot|GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-User|PerplexityBot|Meta-ExternalAgent|facebookexternalhit|Twitterbot|WhatsApp|Slackbot|LinkedInBot|Discordbot/i;
const BACKEND_TRACK_URL = "https://cardwiz-backend.onrender.com/analytics/track";

async function forwardWithRetry(payload, ua) {
  const send = () =>
    fetch(BACKEND_TRACK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": ua || "CardWiz-Edge-Telemetry/1.0",
      },
      body: payload,
      signal: AbortSignal.timeout(25000),
    });
  try {
    const res = await send();
    if (!res.ok && res.status >= 500) await send().catch(() => {});
  } catch {
    await send().catch(() => {});
  }
}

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
      eventName,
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

    // Persist asynchronously in Render Postgres without slowing client beacon
    // (25s timeout + 1 retry survives Render free-tier cold starts).
    const forward = forwardWithRetry(JSON.stringify(entry), ua);

    if (typeof context.waitUntil === "function") {
      context.waitUntil(forward);
    }

    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 200 });
  }
}
