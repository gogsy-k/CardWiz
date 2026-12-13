"use client";

import { useEffect, useState } from "react";
import { track } from "@/lib/analytics";
import { useLang } from "@/contexts/LangContext";
import { subscribeLaunch } from "@/lib/launch-api";
import { EXTENSION_PUBLISHED, CHROME_STORE_URL, INSTALL_CTA_KEY } from "@/lib/constants";

type Variant = "primary" | "secondary";
type State = "idle" | "loading" | "done" | "error";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function btnCls(variant: Variant) {
  return variant === "secondary"
    ? "cw-btn-secondary px-6 py-3.5 text-sm"
    : "cw-btn-primary px-6 py-3.5 text-sm";
}

export default function NotifyCTA({
  variant = "primary",
  className = "",
}: {
  variant?: Variant;
  className?: string;
}) {
  const { t } = useLang();
  const [isMobile, setIsMobile] = useState(false);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [state, setState] = useState<State>("idle");
  const [errMsg, setErrMsg] = useState("");
  const [already, setAlready] = useState(false);

  useEffect(() => {
    const mobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");
    setIsMobile(mobileUa || window.innerWidth < 768);
  }, []);

  // Desktop + published → link straight to the Chrome Web Store.
  // Mobile visitors can't install Chrome extensions on phone → let them email the desktop link.
  if (EXTENSION_PUBLISHED && !isMobile) {
    return (
      <a
        href={CHROME_STORE_URL}
        target="_blank"
        rel="noopener"
        onClick={() => track("chrome_store_click", { location: "notify_cta" })}
        className={`${btnCls(variant)} ${className}`}
      >
        {t(INSTALL_CTA_KEY)}
      </a>
    );
  }

  const emailValid = EMAIL_RE.test(email.trim());
  const showError = touched && email.length > 0 && !emailValid;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!emailValid) {
      setTouched(true);
      return;
    }
    setState("loading");
    setErrMsg("");
    track("notify_submit");
    try {
      const r = await subscribeLaunch(email.trim());
      setAlready(r.alreadySubscribed);
      setState("done");
    } catch (err) {
      const m = err instanceof Error ? err.message : "failed";
      if (m === "invalid_email") {
        setState("idle");
        setTouched(true);
        return;
      }
      setErrMsg(m === "rate_limit" ? "Please try again in a few minutes." : "Something went wrong. Please try again.");
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <div className={`rounded-xl border border-green/30 bg-green/5 px-4 py-3 text-sm ${className}`}>
        <span className="font-bold text-green">
          ✅ {already ? "Link already sent earlier!" : "Sent!"}
        </span>{" "}
        <span className="text-subtle">
          {EXTENSION_PUBLISHED
            ? "Check your inbox on desktop Chrome to install CardWiz in 1 click."
            : "We'll email you at launch."}
        </span>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        onClick={() => {
          setOpen(true);
          track("notify_open", { variant, mobile: isMobile });
        }}
        className={`${btnCls(variant)} ${className}`}
      >
        {EXTENSION_PUBLISHED ? "Email Me Desktop Link" : t(INSTALL_CTA_KEY)}
      </button>
    );
  }

  return (
    <form onSubmit={submit} className={`w-full max-w-sm text-left ${className}`} noValidate>
      <label htmlFor="notify-email" className="mb-1 block text-xs font-semibold text-subtle">
        {EXTENSION_PUBLISHED
          ? "Chrome extensions work on desktop — get the 1-click install link:"
          : "Email for launch & feature updates"}
      </label>
      <div className="flex gap-2">
        <input
          id="notify-email"
          type="email"
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => setTouched(true)}
          placeholder="you@email.com"
          aria-invalid={showError}
          aria-describedby="notify-consent"
          className={`flex-1 rounded-xl border bg-surface px-3 py-2.5 text-sm text-fg outline-none focus:border-accent ${
            showError || state === "error" ? "border-pink" : "border-border"
          }`}
        />
        <button
          type="submit"
          disabled={state === "loading"}
          className="rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-onaccent transition-colors hover:bg-blue disabled:opacity-50"
        >
          {state === "loading" ? "…" : EXTENSION_PUBLISHED ? "Send Link" : "Notify"}
        </button>
      </div>
      {showError && <p className="mt-1 text-xs text-pink">Please enter a valid email address.</p>}
      {state === "error" && <p className="mt-1 text-xs text-pink">{errMsg}</p>}
      <p id="notify-consent" className="mt-1.5 text-xs text-subtle">
        No spam — one email with your desktop link.{" "}
        {EXTENSION_PUBLISHED && (
          <a
            href={CHROME_STORE_URL}
            target="_blank"
            rel="noopener"
            onClick={() => track("chrome_store_click", { location: "mobile_fallback" })}
            className="font-semibold text-accent underline"
          >
            Open Chrome Store anyway ↗
          </a>
        )}
      </p>
    </form>
  );
}
