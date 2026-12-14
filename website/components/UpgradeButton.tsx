"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { track } from "@/lib/analytics";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LangContext";
import { startSubscription, verifySubscription } from "@/lib/payment-api";
import { EXTENSION_PUBLISHED, CHROME_STORE_URL, INSTALL_CTA_KEY } from "@/lib/constants";

const INSTALL_HREF = EXTENSION_PUBLISHED ? CHROME_STORE_URL : "/#notify";

type State = "idle" | "starting" | "waiting" | "done" | "error" | "setup_pending";

/**
 * Full-funnel Razorpay upgrade + graceful fallback if gateway keys are pending.
 * Tracks every conversion & drop-off point:
 * upgrade_click -> payment_signin_gate -> payment_checkout_opened -> payment_verify_poll -> payment_success / payment_error
 */
export default function UpgradeButton({
  period,
  tier = "premium",
  className = "",
}: {
  period: "monthly" | "yearly";
  tier?: "premium" | "pro";
  className?: string;
}) {
  const { user, loading } = useAuth();
  const owns = !!user && (user.plan === tier || (tier === "premium" && user.plan === "pro"));
  const { t } = useLang();
  const [state, setState] = useState<State>("idle");
  const [err, setErr] = useState("");
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = null;
  };
  useEffect(() => stop, []);

  const base = "block w-full rounded-full px-5 py-3 text-center text-sm font-bold transition-all";

  async function poll(once = false) {
    try {
      track("payment_verify_poll", { period, tier, manual: once });
      const r = await verifySubscription();
      if (r.status === "active") {
        stop();
        track("payment_success", { period, tier });
        setState("done");
      }
    } catch {
      /* network blip — keep waiting */
    }
    if (once) return;
  }

  function startPolling() {
    stop();
    let tries = 0;
    pollRef.current = setInterval(() => {
      tries += 1;
      void poll(false);
      if (tries >= 40) {
        stop();
        track("payment_poll_timeout", { period, tier });
      }
    }, 5000);
  }

  async function upgrade() {
    setErr("");
    setState("starting");
    const win = window.open("", "_blank");
    try {
      track("upgrade_click", { period, tier });
      const { shortUrl } = await startSubscription(period, tier);
      if (win) win.location.href = shortUrl;
      else window.location.href = shortUrl;
      track("payment_checkout_opened", { period, tier });
      setState("waiting");
      startPolling();
    } catch (e) {
      if (win) win.close();
      const msg = (e as Error).message || "Payment unavailable";
      track("payment_error", { period, tier, error: msg.slice(0, 100) });
      // Show manual UPI fallback ONLY if backend explicitly says keys are missing (503);
      // transient errors stay retryable on the Razorpay button.
      if (/503|setup nahi|keys missing/i.test(msg)) {
        setState("setup_pending");
      } else {
        setErr(msg);
        setState("error");
      }
    }
  }

  if (owns) {
    const label =
      user!.plan === tier
        ? tier === "pro"
          ? t("pay_on_pro")
          : t("pay_already")
        : t("pay_included_pro");
    return (
      <div className={`${base} border border-green/40 bg-green/10 text-green ${className}`}>
        ✓ {label}
      </div>
    );
  }

  if (!loading && !user) {
    return (
      <Link
        href={`/sign-in?next=${encodeURIComponent(`/pricing?plan=${tier}&period=${period}`)}`}
        onClick={() => track("payment_signin_gate", { period, tier })}
        className={`${base} bg-accent text-onaccent hover:bg-blue ${className}`}
      >
        {period === "monthly" ? t("pay_signin_trial") : t("pay_signin")}
      </Link>
    );
  }

  if (state === "done") {
    return (
      <div className={className}>
        <div className={`${base} border border-green/40 bg-green/10 text-green`}>
          🎉 {t("pay_done")}{" "}
          <button onClick={() => window.location.reload()} className="underline">
            {t("pay_refresh")}
          </button>
        </div>
        <Link
          href={INSTALL_HREF}
          onClick={() => track("install_click", { location: "payment_success" })}
          className={`${base} mt-2 bg-accent text-onaccent hover:bg-blue`}
        >
          📥 {t(INSTALL_CTA_KEY)}
        </Link>
        <p className="mt-1.5 text-center text-xs text-muted">{t("pay_install_hint")}</p>
      </div>
    );
  }

  if (state === "waiting") {
    return (
      <div className={className}>
        <button onClick={() => poll(true)} className={`${base} bg-accent text-onaccent hover:bg-blue`}>
          {t("pay_check")}
        </button>
        <p className="mt-1.5 text-center text-xs text-muted">{t("pay_waiting")}</p>
      </div>
    );
  }

  if (state === "setup_pending") {
    const amount = tier === "pro" ? (period === "yearly" ? 799 : 99) : (period === "yearly" ? 399 : 49);
    return (
      <div className={`rounded-xl border border-yellow/40 bg-yellow/10 p-3.5 text-xs space-y-2 ${className}`}>
        <div className="font-bold text-yellow">Instant UPI Priority Activation</div>
        <p className="text-subtle leading-relaxed">
          Online Razorpay mandate is refreshing — activate <strong>{tier.toUpperCase()} (₹{amount})</strong> immediately via email confirmation:
        </p>
        <a
          href={`mailto:gurpreetsj8871@gmail.com?subject=${encodeURIComponent(`Activate CardWiz ${tier.toUpperCase()} (${period}) - ${user?.email || ""}`)}&body=${encodeURIComponent(`Hi CardWiz team,\n\nPlease share UPI QR / payment link to activate ${tier.toUpperCase()} (${period}, ₹${amount}) for my account: ${user?.email || ""}\n\nThanks!`)}`}
          onClick={() => track("payment_manual_upi_request", { period, tier, amount })}
          className="block w-full rounded-lg bg-yellow px-3 py-2 text-center font-bold text-bg hover:opacity-90"
        >
          Request 1-Min UPI Activation (₹{amount}) ↗
        </a>
        <button
          type="button"
          onClick={() => setState("idle")}
          className="block w-full text-center text-[11px] font-semibold text-subtle underline hover:text-fg"
        >
          Retry Razorpay Checkout
        </button>
      </div>
    );
  }

  return (
    <div className={className}>
      <button
        onClick={upgrade}
        disabled={state === "starting"}
        className={`${base} bg-accent text-onaccent hover:bg-blue disabled:opacity-60`}
      >
        {state === "starting" ? t("pay_starting") : t(tier === "pro" ? "pay_upgrade_pro" : "pay_upgrade")}
      </button>
      {err && <p className="mt-1.5 text-center text-xs text-pink">{err}</p>}
    </div>
  );
}
