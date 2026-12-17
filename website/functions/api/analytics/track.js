const BOT_UA_RE = /HeadlessChrome|Playwright|Puppeteer|Selenium|PhantomJS|Lighthouse|curl|wget|python-requests|Googlebot|Google-InspectionTool|GoogleOther|bingbot|Applebot|Bytespider|AhrefsBot|SemrushBot|GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-User|PerplexityBot|Meta-ExternalAgent|facebookexternalhit|Twitterbot|WhatsApp|Slackbot|LinkedInBot|Discordbot/i;
const BACKEND_TRACK_URL = "https://cardwiz-backend.onrender.com/analytics/track";

// Returns true once the backend has stored the event. Two tries cover a Render
// free-tier cold start; if both fail the client keeps the event and re-sends it later.
async function forwardWithRetry(payload, ua, authToken) {
  const headers = {
    "Content-Type": "application/json",
    "User-Agent": ua || "CardWiz-Edge-Telemetry/1.0",
  };
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  const send = () =>
    fetch(BACKEND_TRACK_URL, {
      method: "POST",
      headers,
      body: payload,
      signal: AbortSignal.timeout(25000),
    });
  for (let i = 0; i < 2; i++) {
    try {
      const res = await send();
      if (res.ok) return true;
      if (res.status < 500) return true; // rejected on purpose (bot/owner/invalid): don't re-send
    } catch {
      /* timeout or network: try again */
    }
  }
  return false;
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

    const { eventName, path, sessionId, visitorId, clientTs, authToken, referrer, utm, device, params } = parsed;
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
      visitorId: typeof visitorId === "string" ? visitorId : "",
      clientTs: typeof clientTs === "string" ? clientTs : null,
      referrer: referrer || "",
      utm: utm || {},
      params: params || {},
    };

    // Visible in Cloudflare Pages Real-time Logs / Analytics
    console.log("[CardWiz Telemetry]", JSON.stringify(entry));

    const token = typeof authToken === "string" && authToken.length < 2000 ? authToken : "";
    const forward = forwardWithRetry(JSON.stringify(entry), ua, token);

    // Beacons (page close) can't read a reply: hand off and answer at once.
    // Normal sends wait, so the browser can keep and re-send an event that wasn't stored.
    if (parsed.beacon === true) {
      if (typeof context.waitUntil === "function") context.waitUntil(forward);
      return Response.json({ ok: true });
    }
    const stored = await forward;
    return Response.json({ ok: stored }, { status: stored ? 200 : 502 });
  } catch {
    return Response.json({ ok: false }, { status: 200 });
  }
}
