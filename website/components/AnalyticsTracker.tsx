"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  applyVendorOptOut,
  captureUtm,
  isAnalyticsExcluded,
  syncAnalyticsUrlOptOut,
  track,
  warmBackendOnce,
} from "@/lib/analytics";

/**
 * Global non-visual telemetry & backend warm-up tracker:
 * - Captures UTM/referral parameters cleanly
 * - Tracks page views, scroll depth milestones (25/50/75/100%), and time-on-page
 * - Logs outbound affiliate clicks (INRDeals, Amazon, EarnKaro, Chrome Store)
 * - Silently wakes Render backend once per session so /ai & /account load faster
 * - Excludes owner/admin sessions & headless automation cleanly
 */
export default function AnalyticsTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const startRef = useRef<number>(0);
  const maxScrollRef = useRef<number>(0);
  const milestonesRef = useRef<Set<number>>(new Set());
  const leftRef = useRef<boolean>(false);

  useEffect(() => {
    warmBackendOnce();
    captureUtm();
    syncAnalyticsUrlOptOut();

    if (isAnalyticsExcluded()) {
      applyVendorOptOut(true);
      return;
    }

    startRef.current = Date.now();
    maxScrollRef.current = 0;
    milestonesRef.current = new Set();
    leftRef.current = false;

    track("page_view", {
      title: typeof document !== "undefined" ? document.title : "",
    });

    function onScroll() {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 0) return;
      const pct = Math.min(100, Math.round((window.scrollY / scrollable) * 100));
      if (pct > maxScrollRef.current) maxScrollRef.current = pct;

      for (const m of [25, 50, 75, 95]) {
        if (pct >= m && !milestonesRef.current.has(m)) {
          milestonesRef.current.add(m);
          track("scroll_depth", { depth: m === 95 ? 100 : m, page: pathname });
        }
      }
    }

    function sendLeave() {
      if (leftRef.current) return;
      const sec = Math.round((Date.now() - startRef.current) / 1000);
      if (sec > 1) {
        leftRef.current = true;
        track("page_leave", {
          seconds: sec,
          maxScroll: maxScrollRef.current,
          page: pathname,
        });
      }
    }

    function onVisibility() {
      if (document.visibilityState === "hidden") sendLeave();
      else if (document.visibilityState === "visible") leftRef.current = false;
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      sendLeave();
    };
  }, [pathname, searchParams]);

  // Global outbound affiliate & store link tracking
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      const a = (e.target as HTMLElement | null)?.closest("a");
      if (!a || !a.href) return;
      const href = a.href;

      if (href.includes("inr.deals") || href.includes("inrdeals.com")) {
        track("affiliate_outbound_click", { network: "inrdeals", url: href.slice(0, 120) });
      } else if (href.includes("amazon.in") && href.includes("tag=")) {
        track("affiliate_outbound_click", { network: "amazon", url: href.slice(0, 120) });
      } else if (href.includes("fktr.in") || href.includes("myntr.it") || href.includes("ajiio.in") || href.includes("bitli.in")) {
        track("affiliate_outbound_click", { network: "earnkaro", url: href.slice(0, 120) });
      } else if (href.includes("chromewebstore.google.com")) {
        track("chrome_store_click", { page: window.location.pathname });
      }
    }

    function onWindowError(e: ErrorEvent) {
      track("client_js_error", { msg: String(e.message || "unknown").slice(0, 120) });
    }

    window.addEventListener("click", onDocClick, { passive: true });
    window.addEventListener("error", onWindowError);
    return () => {
      window.removeEventListener("click", onDocClick);
      window.removeEventListener("error", onWindowError);
    };
  }, []);

  return null;
}
