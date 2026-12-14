"use client";

import Link from "next/link";
import { useEffect } from "react";
import { FileText, ScanSearch, BadgeIndianRupee, ShieldCheck, Lock, Trash2, ArrowRight } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { track } from "@/lib/analytics";
import StatementCheck from "@/components/StatementCheck";
import IconTile from "@/components/IconTile";

const STEPS = [
  { icon: FileText, h: "Upload one statement", p: "The PDF your bank emails you every month. Password-protected is fine." },
  { icon: ScanSearch, h: "We read your real spends", p: "Amazon, Swiggy, fuel, travel, bills: sorted into categories in seconds." },
  { icon: BadgeIndianRupee, h: "See the card that pays most", p: "What your card earned, the best card for the same spends after caps and fees, and the yearly gap." },
];

/** Sample report so visitors see the result before they upload anything. */
function SampleReport() {
  const rows = [
    { c: "Online shopping", s: 14200, card: "SBI Cashback", r: 710 },
    { c: "Food delivery", s: 6100, card: "Swiggy HDFC", r: 610 },
    { c: "Fuel", s: 4800, card: "BPCL SBI Octane", r: 297 },
    { c: "Travel", s: 3900, card: "Axis Atlas", r: 195 },
  ];
  return (
    <div className="cw-card rounded-2xl p-6">
      <div className="flex items-center justify-between">
        <div className="text-xs font-bold uppercase tracking-wide text-muted">Sample report</div>
        <span className="rounded-full bg-surface2 px-2.5 py-0.5 text-[11px] font-semibold text-muted">Illustrative</span>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3">
        <div>
          <div className="text-[11px] font-semibold text-muted">Monthly spend</div>
          <div className="mt-0.5 text-xl font-black tabular-nums">₹31,400</div>
        </div>
        <div>
          <div className="text-[11px] font-semibold text-muted">Your card earned</div>
          <div className="mt-0.5 text-xl font-black tabular-nums">₹314/mo</div>
        </div>
        <div>
          <div className="text-[11px] font-semibold text-muted">Best card earns</div>
          <div className="mt-0.5 text-xl font-black tabular-nums text-green">₹1,240/mo</div>
        </div>
      </div>
      <div className="mt-4 rounded-xl bg-pink/10 px-4 py-3 text-sm font-bold text-pink">
        You&apos;re missing about ₹11,100 a year
      </div>
      <div className="mt-4 divide-y divide-border text-sm">
        {rows.map((r) => (
          <div key={r.c} className="flex items-center justify-between gap-3 py-2">
            <span className="font-semibold">
              {r.c} <span className="font-normal text-muted">· ₹{r.s.toLocaleString("en-IN")}/mo</span>
            </span>
            <span className="text-xs text-subtle">
              {r.card} · <span className="font-bold text-green">₹{r.r}/mo</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function StatementCheckLanding({ faqs }: { faqs: { q: string; a: string }[] }) {
  const { user } = useAuth();

  useEffect(() => {
    track("statement_landing_view", { signedIn: Boolean(user) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-6 sm:py-14">
      <div className="grid items-start gap-10 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-subtle">
            <span className="h-1.5 w-1.5 rounded-full bg-green" /> Free statement check
          </span>
          <h1 className="mt-4 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">
            Which card would have paid you more last month?
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-subtle sm:text-lg">
            Upload one credit card statement. CardWiz reads your real spends and shows what your card earned, the card
            that would have earned the most after caps and fees, and how much you miss every year.
          </p>

          <div className="mt-7" id="check">
            {user ? (
              <StatementCheck />
            ) : (
              <div className="cw-card rounded-2xl p-6">
                <div className="text-lg font-black">Check your statement in 30 seconds</div>
                <p className="mt-1 text-sm text-subtle">
                  Sign in with Google so we can keep your free check to you. No card number, CVV or bank login, ever.
                </p>
                <Link
                  href="/sign-in?next=/statement-check%23check"
                  onClick={() => track("statement_landing_signin_click", {})}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-bold text-onaccent transition-colors hover:bg-blue"
                >
                  Sign in and upload <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}
          </div>

          <ul className="mt-6 grid gap-2 text-sm text-subtle sm:grid-cols-3">
            <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-green" /> No card number or CVV</li>
            <li className="flex items-center gap-2"><Trash2 className="h-4 w-4 text-green" /> PDF not stored</li>
            <li className="flex items-center gap-2"><Lock className="h-4 w-4 text-green" /> Password used once</li>
          </ul>
        </div>

        <SampleReport />
      </div>

      <section className="mt-16">
        <h2 className="text-2xl font-extrabold tracking-tight">How it works</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <div key={s.h} className="cw-card rounded-2xl p-5">
              <div className="flex items-center gap-3">
                <IconTile icon={s.icon} size="md" />
                <span className="font-mono text-xs font-bold text-muted">0{i + 1}</span>
              </div>
              <h3 className="mt-4 font-bold">{s.h}</h3>
              <p className="mt-1 text-sm leading-relaxed text-subtle">{s.p}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16 grid gap-6 lg:grid-cols-2">
        <div className="cw-card rounded-2xl p-6">
          <h2 className="text-xl font-extrabold">No statement handy?</h2>
          <p className="mt-1 text-sm text-subtle">Type your monthly spends instead and get the same answer.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/audit" className="cw-btn-secondary px-4 py-2 text-sm">Audit by spends</Link>
            <Link href="/find-my-card" className="cw-btn-secondary px-4 py-2 text-sm">2-minute card quiz</Link>
          </div>
        </div>
        <div className="cw-card rounded-2xl p-6">
          <h2 className="text-xl font-extrabold">Get it right at every checkout</h2>
          <p className="mt-1 text-sm text-subtle">
            The free CardWiz extension shows which of your cards pays most on Amazon, Flipkart, Swiggy and 14 more sites.
          </p>
          <Link href="/which-card" className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-accent hover:underline">
            Try it without installing <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="mt-16 max-w-3xl">
        <h2 className="text-2xl font-extrabold tracking-tight">Questions</h2>
        <div className="mt-4 divide-y divide-border">
          {faqs.map((f) => (
            <div key={f.q} className="py-4">
              <h3 className="font-bold">{f.q}</h3>
              <p className="mt-1 text-sm leading-relaxed text-subtle">{f.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
