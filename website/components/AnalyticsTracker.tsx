"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  applyVendorOptOut,
  captureUtm,
  flushEventQueue,
  getVisitorId,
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
 * - Logs every click, choice, form submit and tab close (typed text is never sent)
 * - Gives each browser a guest id so returning guests are recognised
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
    getVisitorId();
    flushEventQueue();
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
        track(
          "page_leave",
          {
            seconds: sec,
            maxScroll: maxScrollRef.current,
            page: pathname,
          },
          { beacon: true },
        );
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

    // Every click on anything clickable: what it said, where it pointed, where it sat.
    function onAnyClick(e: MouseEvent) {
      const el = (e.target as HTMLElement | null)?.closest(
        "a,button,[role='button'],[role='tab'],[role='link'],summary,label,input[type='submit'],input[type='button'],input[type='checkbox'],input[type='radio'],select",
      ) as HTMLElement | null;
      if (!el) return;
      const text = (el.getAttribute("aria-label") || el.textContent || (el as HTMLInputElement).value || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 80);
      const href = el instanceof HTMLAnchorElement ? el.href.slice(0, 160) : "";
      const section = el.closest("section,header,footer,nav,form,[data-track-section]") as HTMLElement | null;
      track("click", {
        tag: el.tagName.toLowerCase(),
        text,
        href: href || undefined,
        id: el.id || undefined,
        section: section ? (section.getAttribute("data-track-section") || section.id || section.tagName.toLowerCase()) : undefined,
        external: href ? !href.startsWith(window.location.origin) : undefined,
      });
    }

    // Choices people make (dropdowns, checkboxes, radio, file pickers). Typed text is
    // never sent, so nothing a person types (names, passwords, numbers) leaves the page.
    function onChange(e: Event) {
      const el = e.target as HTMLInputElement | HTMLSelectElement | null;
      if (!el || !el.tagName) return;
      const tag = el.tagName.toLowerCase();
      const type = (el as HTMLInputElement).type || "";
      const field = el.getAttribute("name") || el.id || el.getAttribute("aria-label") || "";
      if (tag === "select") {
        const sel = el as HTMLSelectElement;
        track("select_change", { field, value: sel.value.slice(0, 80), label: sel.selectedOptions[0]?.text?.slice(0, 80) });
      } else if (type === "checkbox" || type === "radio") {
        track("toggle_change", { field, value: (el as HTMLInputElement).value.slice(0, 80), checked: (el as HTMLInputElement).checked });
      } else if (type === "file") {
        const f = (el as HTMLInputElement).files?.[0];
        track("file_chosen", { field, fileType: f?.type || "", sizeKb: f ? Math.round(f.size / 1024) : 0 });
      } else if (tag === "input" || tag === "textarea") {
        track("field_filled", { field, type, filled: Boolean((el as HTMLInputElement).value) });
      }
    }

    function onSubmit(e: Event) {
      const f = e.target as HTMLFormElement | null;
      track("form_submit", { form: f?.getAttribute("name") || f?.id || f?.getAttribute("aria-label") || "" });
    }

    function onPageHide() {
      track("tab_close", { page: window.location.pathname }, { beacon: true });
    }

    function onOnline() {
      flushEventQueue();
    }

    function onWindowError(e: ErrorEvent) {
      track("client_js_error", { msg: String(e.message || "unknown").slice(0, 120) });
    }

    window.addEventListener("click", onDocClick, { passive: true });
    window.addEventListener("click", onAnyClick, { passive: true, capture: true });
    document.addEventListener("change", onChange, true);
    document.addEventListener("submit", onSubmit, true);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("online", onOnline);
    window.addEventListener("error", onWindowError);
    return () => {
      window.removeEventListener("click", onDocClick);
      window.removeEventListener("click", onAnyClick, { capture: true } as EventListenerOptions);
      document.removeEventListener("change", onChange, true);
      document.removeEventListener("submit", onSubmit, true);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("error", onWindowError);
    };
  }, []);

  return null;
}
