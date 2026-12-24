"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { track } from "@/lib/analytics";
import { useAuth } from "@/contexts/AuthContext";
import { getFounderStatus, startFounderPayment, verifySubscription, type FounderStatus } from "@/lib/payment-api";

type State = "idle" | "starting" | "waiting" | "done" | "error";

const endLabel = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

/**
 * Founders' offer: Premium for ₹99 a year (renews yearly at ₹99), first 500 people,
 * until the end date. Shows the live seats-left count from the backend and runs the
 * payment (Razorpay subscription page in a new tab, then polls
 * /payment/verify-subscription). Hidden when the offer is closed or the backend can't
 * be reached.
 */
export default function FounderOffer({ placement, className = "" }: { placement: "home" | "pricing"; className?: string }) {
  const { user, loading } = useAuth();
  const [st, setSt] = useState<FounderStatus | null>(null);
  const [state, setState] = useState<State>("idle");
  const [err, setErr] = useState("");
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let live = true;
    getFounderStatus().then((s) => {
      if (!live) return;
      setSt(s);
      // Back from sign-in at /pricing#founders: the box renders after this fetch, so scroll then.
      if (s?.open && window.location.hash === "#founders") {
        setTimeout(() => document.getElementById("founders")?.scrollIntoView({ behavior: "smooth", block: "center" }), 150);
      }
    });
    return () => {
      live = false;
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  if (!st || !st.open) return null;

  const hasPremium = !!user && (user.plan === "premium" || user.plan === "pro");
  const taken = st.seatsTotal - st.seatsLeft;
  const pct = Math.max(2, Math.round((taken / st.seatsTotal) * 100));

  function startPolling() {
    if (pollRef.current) clearInterval(pollRef.current);
    let tries = 0;
    pollRef.current = setInterval(async () => {
      tries += 1;
      try {
        const r = await verifySubscription();
        if (r.status === "active") {
          if (pollRef.current) clearInterval(pollRef.current);
          track("founder_payment_success", { placement });
          setState("done");
        }
      } catch {
        /* keep waiting */
      }
      if (tries >= 60 && pollRef.current) clearInterval(pollRef.current);
    }, 5000);
  }

  async function buy() {
    setErr("");
    setState("starting");
    const win = window.open("", "_blank");
    try {
      track("founder_click", { placement });
      const { shortUrl } = await startFounderPayment();
      if (win) win.location.href = shortUrl;
      else window.location.href = shortUrl;
      setState("waiting");
      startPolling();
    } catch (e) {
      if (win) win.close();
      const m = (e as Error).message || "";
      track("founder_error", { placement, error: m.slice(0, 80) });
      setErr(
        m === "offer_closed"
          ? "Sorry, the founders' offer has just closed."
          : m === "already_premium"
            ? "You already have Premium."
            : "Couldn't open the payment page. Please try again.",
      );
      setState("error");
    }
  }

  const compact = placement === "home";

  return (
    <section
      id="founders"
      aria-label="Founders' offer"
      className={`rounded-3xl border-2 border-accent/40 bg-accent/5 p-5 sm:p-6 ${className}`}
    >
      <div className={`flex flex-col gap-4 ${compact ? "sm:flex-row sm:items-center sm:justify-between" : ""}`}>
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-onaccent">
            <Sparkles className="h-3.5 w-3.5" /> Founders&apos; offer
          </span>
          <h2 className="mt-2 text-xl font-extrabold text-fg sm:text-2xl">
            Premium for ₹{st.price} a year
          </h2>
          <p className="mt-1 text-sm text-subtle">
            For the first {st.seatsTotal.toLocaleString("en-IN")} people only, until {endLabel(st.endsAt)}. Every Premium
            feature for ₹{st.price} a year, about ₹8 a month. Renews yearly at ₹{st.price}, cancel anytime. Not the same as
            Pro at ₹99 a month.
          </p>
          <div className="mt-3 max-w-sm">
            <div className="h-2 overflow-hidden rounded-full bg-surface2" aria-hidden>
              <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-1 text-xs font-semibold text-fg">
              {st.seatsLeft.toLocaleString("en-IN")} of {st.seatsTotal.toLocaleString("en-IN")} spots left
            </p>
          </div>
        </div>

        <div className={compact ? "sm:shrink-0" : ""}>
          {state === "done" ? (
            <p className="rounded-xl border border-green/40 bg-green/10 px-5 py-3 text-sm font-bold text-green">
              Done. You have Premium for a year at the founders&apos; price. Thank you for backing CardWiz early.
            </p>
          ) : hasPremium ? (
            <p className="rounded-xl border border-green/40 bg-green/10 px-5 py-3 text-sm font-bold text-green">
              ✓ You already have {user?.plan === "pro" ? "Pro, which includes every Premium feature" : "Premium"}
            </p>
          ) : !loading && !user ? (
            <Link
              href={`/sign-in?next=${encodeURIComponent("/pricing#founders")}`}
              onClick={() => track("founder_signin_gate", { placement })}
              className="block rounded-full bg-accent px-6 py-3 text-center text-sm font-bold text-onaccent hover:bg-blue"
            >
              Sign in to get it for ₹{st.price} a year
            </Link>
          ) : (
            <button
              type="button"
              onClick={buy}
              disabled={state === "starting" || state === "waiting" || loading}
              className="block w-full rounded-full bg-accent px-6 py-3 text-center text-sm font-bold text-onaccent hover:bg-blue disabled:opacity-60"
            >
              {state === "starting"
                ? "Opening payment…"
                : state === "waiting"
                  ? "Waiting for payment…"
                  : `Get Premium for ₹${st.price} a year`}
            </button>
          )}
          {state === "waiting" && (
            <p className="mt-2 text-xs text-muted">Finish paying in the new tab. This updates on its own once Razorpay confirms.</p>
          )}
          {err && <p className="mt-2 text-xs text-pink">{err}</p>}
          <p className="mt-2 text-[11px] text-muted">Secure payment by Razorpay with UPI AutoPay or a card. ₹{st.price} today, then once a year.</p>
        </div>
      </div>
    </section>
  );
}
