"use client";

import { BACKEND_URL } from "./api";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
    clarity?: (...args: unknown[]) => void;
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
): void {
  if (typeof window === "undefined") return;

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

  // 4. Cloudflare Pages Function edge log (/api/analytics/track)
  try {
    const payload = JSON.stringify({
      eventName,
      path,
      sessionId,
      referrer: document.referrer || "",
      utm,
      device: window.innerWidth < 768 ? "mobile" : "desktop",
      params: cleanProps,
    });
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon("/api/analytics/track", blob);
    } else {
      fetch("/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  } catch { /* ignore */ }
}

export const trackEvent = track;
