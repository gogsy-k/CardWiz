"use client";

import { BACKEND_URL } from "./api";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
    clarity?: (...args: unknown[]) => void;
    [key: `ga-disable-${string}`]: boolean | undefined;
  }
}

export type FunnelEvent = {
  event: string;
  ts: string;
  path: string;
  sessionId: string;
  utm?: Record<string, string>;
  props?: Record<string, unknown>;
};

const FUNNEL_KEY = "cw_funnel_log";
const UTM_KEY = "cw_utm";
const SID_KEY = "cw_sid";
const OPTOUT_KEY = "cw_analytics_optout";
const EXCLUDED_EMAILS = new Set(["gurpreetsj8871@gmail.com"]);
const BOT_UA_RE = /HeadlessChrome|Playwright|Puppeteer|Selenium|PhantomJS|Lighthouse|bot|crawl|spider/i;

export function syncAnalyticsUrlOptOut(): void {
  if (typeof window === "undefined") return;
  try {
    const p = new URLSearchParams(window.location.search);
    const notrack = p.get("notrack");
    const trackParam = p.get("track");
    if (notrack === "1" || notrack === "true") {
      localStorage.setItem(OPTOUT_KEY, "1");
    } else if (trackParam === "1" || trackParam === "true") {
      localStorage.removeItem(OPTOUT_KEY);
    }
  } catch { /* ignore */ }
}

export function isAutomatedBrowser(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (navigator.webdriver) return true;
    if (BOT_UA_RE.test(navigator.userAgent || "")) return true;
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1" || host === "[::1]") return true;
  } catch { /* ignore */ }
  return false;
}

function isStoredAdminOrOptOut(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (localStorage.getItem(OPTOUT_KEY) === "1") return true;
    const raw = localStorage.getItem("cwAuth");
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { user?: { email?: string; isAdmin?: boolean } };
    const u = parsed?.user;
    if (!u) return false;
    if (u.isAdmin) return true;
    if (u.email && EXCLUDED_EMAILS.has(u.email.toLowerCase())) return true;
  } catch { /* ignore */ }
  return false;
}

export function getAnalyticsExclusionReason(): "automation" | "localhost" | "owner_optout" | null {
  if (typeof window === "undefined") return null;
  syncAnalyticsUrlOptOut();
  try {
    if (navigator.webdriver || BOT_UA_RE.test(navigator.userAgent || "")) return "automation";
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1" || host === "[::1]") return "localhost";
  } catch { /* ignore */ }
  if (isStoredAdminOrOptOut()) return "owner_optout";
  return null;
}

export function isAnalyticsExcluded(): boolean {
  return getAnalyticsExclusionReason() !== null;
}

export function applyVendorOptOut(excluded: boolean): void {
  if (typeof window === "undefined") return;
  const gaId = process.env.NEXT_PUBLIC_GA_ID;
  if (gaId) window[`ga-disable-${gaId}`] = excluded;
  if (excluded && typeof window.clarity === "function") {
    try {
      window.clarity("consent", false);
    } catch { /* ignore */ }
  }
}

export function setAnalyticsOptOut(excluded: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (excluded) localStorage.setItem(OPTOUT_KEY, "1");
    else localStorage.removeItem(OPTOUT_KEY);
  } catch { /* ignore */ }
  applyVendorOptOut(excluded);
}

export function isManualOptOut(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(OPTOUT_KEY) === "1";
  } catch {
    return false;
  }
}

/** Auto-exclude owner / admin devices permanently so their browsing never pollutes analytics. */
export function syncAnalyticsIdentity(
  user?: { email?: string; isAdmin?: boolean } | null,
): void {
  if (typeof window === "undefined") return;
  const isOwner = Boolean(
    user?.isAdmin || (user?.email && EXCLUDED_EMAILS.has(user.email.toLowerCase())),
  );
  if (isOwner) {
    setAnalyticsOptOut(true);
  } else {
    applyVendorOptOut(isAnalyticsExcluded());
  }
}

const GUEST_KEY = "cw_guest";
const QUEUE_KEY = "cw_event_queue";
const MAX_QUEUE = 300;

/**
 * Guest identity: every browser gets a guest id the first time it opens CardWiz,
 * kept in localStorage, so a returning guest is recognised as the same person.
 * When the guest signs in, the backend joins this guest and all its events to the account.
 */
export function getVisitorId(): string {
  if (typeof window === "undefined") return "";
  try {
    const raw = localStorage.getItem(GUEST_KEY);
    if (raw) {
      const g = JSON.parse(raw) as { id?: string };
      if (g && typeof g.id === "string" && g.id) return g.id;
    }
    const rand =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    const id = `g_${rand}`;
    localStorage.setItem(GUEST_KEY, JSON.stringify({ id, createdAt: new Date().toISOString() }));
    return id;
  } catch {
    return "";
  }
}

function getAuthToken(): string {
  if (typeof window === "undefined") return "";
  try {
    const raw = localStorage.getItem("cwAuth");
    if (!raw) return "";
    const a = JSON.parse(raw) as { token?: string };
    return typeof a?.token === "string" ? a.token : "";
  } catch {
    return "";
  }
}

type QueuedEvent = Record<string, unknown>;

function readQueue(): QueuedEvent[] {
  try {
    const q = JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]");
    return Array.isArray(q) ? q : [];
  } catch {
    return [];
  }
}

function writeQueue(q: QueuedEvent[]): void {
  try {
    if (q.length === 0) localStorage.removeItem(QUEUE_KEY);
    else localStorage.setItem(QUEUE_KEY, JSON.stringify(q.slice(-MAX_QUEUE)));
  } catch { /* ignore */ }
}

function enqueue(ev: QueuedEvent): void {
  const q = readQueue();
  q.push(ev);
  writeQueue(q);
}

const EVENT_URL = "/api/e";

async function sendOne(ev: QueuedEvent): Promise<boolean> {
  try {
    const res = await fetch(EVENT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ev),
      keepalive: true,
    });
    return res.ok;
  } catch {
    return false;
  }
}

let flushing = false;
/** Re-send events that didn't reach the server earlier (offline, server asleep, tab closed). */
export async function flushEventQueue(): Promise<void> {
  if (typeof window === "undefined" || flushing) return;
  const q = readQueue();
  if (q.length === 0) return;
  flushing = true;
  writeQueue([]);
  const failed: QueuedEvent[] = [];
  for (const ev of q) {
    // eslint-disable-next-line no-await-in-loop
    if (!(await sendOne(ev))) failed.push(ev);
  }
  if (failed.length) writeQueue([...failed, ...readQueue()]);
  flushing = false;
}

function deliver(ev: QueuedEvent, useBeacon: boolean): void {
  if (useBeacon && navigator.sendBeacon) {
    try {
      const blob = new Blob([JSON.stringify({ ...ev, beacon: true })], { type: "application/json" });
      if (navigator.sendBeacon(EVENT_URL, blob)) return;
    } catch { /* fall through */ }
    enqueue(ev);
    return;
  }
  sendOne(ev).then((ok) => {
    if (!ok) enqueue(ev);
    else flushEventQueue();
  });
}

function getSessionId(): string {
  if (typeof window === "undefined") return "ssr";
  try {
    let sid = sessionStorage.getItem(SID_KEY);
    if (!sid) {
      sid = `cw_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      sessionStorage.setItem(SID_KEY, sid);
    }
    return sid;
  } catch {
    return "anon";
  }
}

export function captureUtm(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const p = new URLSearchParams(window.location.search);
    const utm: Record<string, string> = {};
    for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "ref"]) {
      const v = p.get(k);
      if (v) utm[k] = v.slice(0, 80);
    }
    if (Object.keys(utm).length > 0) {
      sessionStorage.setItem(UTM_KEY, JSON.stringify(utm));
      return utm;
    }
    const saved = sessionStorage.getItem(UTM_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
}

export function getFunnelLog(): FunnelEvent[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(FUNNEL_KEY) || "[]");
  } catch {
    return [];
  }
}

export function clearFunnelLog(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(FUNNEL_KEY);
  } catch {
    /* ignore */
  }
}

export function warmBackendOnce(): void {
  if (typeof window === "undefined") return;
  try {
    if (sessionStorage.getItem("cw_warmed")) return;
    sessionStorage.setItem("cw_warmed", "1");
    fetch(`${BACKEND_URL}/health`, { mode: "cors" }).catch(() => {});
  } catch {
    /* ignore */
  }
}

/**
 * Unified telemetry: fires GA4 gtag + Microsoft Clarity + Cloudflare Pages
 * edge telemetry (/api/analytics/track) + local session funnel log.
 */
export function track(
  eventName: string,
  props?: Record<string, string | number | boolean | undefined>,
  opts?: { beacon?: boolean },
): void {
  if (typeof window === "undefined") return;
  if (isAnalyticsExcluded()) {
    applyVendorOptOut(true);
    return;
  }

  const cleanProps: Record<string, string | number | boolean> = {};
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v !== undefined && v !== null) cleanProps[k] = v;
    }
  }

  const path = window.location.pathname;
  const sessionId = getSessionId();
  const utm = captureUtm();

  // 1. Google Analytics 4
  if (typeof window.gtag === "function") {
    try {
      window.gtag("event", eventName, {
        ...cleanProps,
        page_path: path,
        ...utm,
      });
    } catch { /* ignore */ }
  }

  // 2. Microsoft Clarity custom event
  if (typeof window.clarity === "function") {
    try {
      window.clarity("event", eventName);
    } catch { /* ignore */ }
  }

  // 3. Local rolling funnel buffer (for quick diagnostics / /admin Funnel Inspector)
  try {
    const entry: FunnelEvent = {
      event: eventName,
      ts: new Date().toISOString(),
      path,
      sessionId,
      utm: Object.keys(utm).length ? utm : undefined,
      props: Object.keys(cleanProps).length ? cleanProps : undefined,
    };
    const prev = getFunnelLog();
    prev.push(entry);
    if (prev.length > 80) prev.splice(0, prev.length - 80);
    localStorage.setItem(FUNNEL_KEY, JSON.stringify(prev));
  } catch { /* ignore */ }

  // 4. First-party event log (/api/e -> backend Postgres). Every event from every
  //    visitor, with the guest id and, when signed in, the session token so the backend
  //    can tie it to the account. Undelivered events are kept and re-sent.
  try {
    const ev: QueuedEvent = {
      eventName,
      path,
      sessionId,
      visitorId: getVisitorId(),
      clientTs: new Date().toISOString(),
      referrer: document.referrer || "",
      utm,
      device: window.innerWidth < 768 ? "mobile" : "desktop",
      params: cleanProps,
    };
    const token = getAuthToken();
    if (token) ev.authToken = token;
    deliver(ev, Boolean(opts?.beacon));
  } catch { /* ignore */ }
}

export const trackEvent = track;
