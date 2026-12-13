"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { getCards, type Card } from "@/lib/cards";
import { cardApplyUrl } from "@/lib/affiliate";
import { track } from "@/lib/analytics";
import { MERCHANTS, rewardFor, isEverydayCard, type Merchant } from "@/lib/which-card";

const STORE_KEY = "cwWhichCards";
const fmt = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const short = (name: string) => name.replace(/\s*(Credit|Debit)\s*Card(\s*\(.*\))?$/i, "").trim();

type InstallEvent = Event & { prompt: () => Promise<void> };

// Saved cards live in localStorage; read them through useSyncExternalStore so the
// static HTML and the first client render agree.
const CHANGE_EVT = "cw-which-cards";
function subscribeMine(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(CHANGE_EVT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(CHANGE_EVT, cb);
  };
}
function readMine(): string {
  try {
    return localStorage.getItem(STORE_KEY) || "[]";
  } catch {
    return "[]";
  }
}
const noSubscribe = () => () => {};

/**
 * Phone-first "which card should I use?" screen. Cards picked here stay in this
 * browser (localStorage); nothing is sent anywhere.
 */
export default function WhichCardClient() {
  const [cards, setCards] = useState<Card[]>([]);
  const mineRaw = useSyncExternalStore(subscribeMine, readMine, () => "[]");
  const mine = useMemo<string[]>(() => {
    try {
      const v = JSON.parse(mineRaw);
      return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
    } catch {
      return [];
    }
  }, [mineRaw]);
  const [merchantId, setMerchantId] = useState("amazon");
  const [amount, setAmount] = useState(1000);
  const [picking, setPicking] = useState(false);
  const [query, setQuery] = useState("");
  const [installEvt, setInstallEvt] = useState<InstallEvent | null>(null);
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const isIos = hydrated && /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const standalone = hydrated && (window.matchMedia?.("(display-mode: standalone)").matches ?? false);

  useEffect(() => {
    getCards().then(setCards).catch(() => setCards([]));
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  function saveMine(next: string[]) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event(CHANGE_EVT));
  }

  const merchant = MERCHANTS.find((m) => m.id === merchantId) as Merchant;
  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);

  const myRanked = useMemo(
    () =>
      mine
        .map((id) => byId.get(id))
        .filter((c): c is Card => Boolean(c))
        .map((card) => ({ card, r: rewardFor(card, merchant, amount) }))
        .sort((a, b) => b.r.reward - a.r.reward),
    [mine, byId, merchant, amount],
  );

  const bestOverall = useMemo(
    () =>
      cards
        .filter(isEverydayCard)
        .map((card) => ({ card, r: rewardFor(card, merchant, amount) }))
        .sort((a, b) => b.r.reward - a.r.reward || (a.card.annualFee ?? 0) - (b.card.annualFee ?? 0))
        .slice(0, 3),
    [cards, merchant, amount],
  );

  const myBest = myRanked[0];
  const upgrade = bestOverall.find((b) => !mine.includes(b.card.id));
  const showUpgrade = upgrade && (!myBest || upgrade.r.reward > myBest.r.reward);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return cards
      .filter((c) => !mine.includes(c.id) && (c.name.toLowerCase().includes(q) || c.bank.toLowerCase().includes(q)))
      .slice(0, 8);
  }, [query, cards, mine]);

  return (
    <div className="space-y-5">
      {/* Where */}
      <div className="cw-card rounded-2xl p-5">
        <div className="text-sm font-bold">Where are you paying?</div>
        <div className="mt-3 flex flex-wrap gap-2">
          {MERCHANTS.map((m) => (
            <button
              key={m.id}
              onClick={() => setMerchantId(m.id)}
              aria-pressed={m.id === merchantId}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                m.id === merchantId ? "border-obsidian bg-obsidian text-white" : "border-border bg-bg text-fg hover:border-fg/40"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <label htmlFor="wc-amount" className="mt-4 block text-sm font-bold">Amount</label>
        <div className="mt-1.5 flex items-center gap-2">
          <span className="text-lg font-black">₹</span>
          <input
            id="wc-amount"
            type="number"
            inputMode="numeric"
            min={1}
            value={amount || ""}
            onChange={(e) => setAmount(Math.max(0, Math.min(1_000_000, Number(e.target.value) || 0)))}
            className="w-40 rounded-lg border border-border bg-bg px-3 py-2 text-lg font-bold tabular-nums focus:outline-none focus:ring-1 focus:ring-accent"
          />
        </div>
      </div>

      {/* Answer */}
      <div className="cw-card rounded-2xl p-5">
        {myBest ? (
          <>
            <div className="text-xs font-bold uppercase tracking-wide text-muted">Use this card</div>
            <div className="mt-1 text-2xl font-black">{short(myBest.card.name)}</div>
            <div className="mt-1 text-sm text-subtle">
              About <b className="text-green">{fmt(myBest.r.reward)}</b> back ({myBest.r.rate}%)
              {myBest.r.capped && myBest.r.cap ? `, capped at ${fmt(myBest.r.cap)} a month` : ""}
            </div>
            {myRanked.length > 1 && (
              <div className="mt-4 divide-y divide-border border-t border-border">
                {myRanked.slice(1).map(({ card, r }) => (
                  <div key={card.id} className="flex items-center justify-between py-2 text-sm">
                    <span>{short(card.name)}</span>
                    <span className="tabular-nums text-subtle">
                      {fmt(r.reward)} · {r.rate}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="text-sm font-bold">Add the cards you have to see which one to use.</div>
            {bestOverall[0] && (
              <p className="mt-1 text-sm text-subtle">
                Best everyday card here: <b>{short(bestOverall[0].card.name)}</b>, about {fmt(bestOverall[0].r.reward)} back.
              </p>
            )}
          </>
        )}

        {showUpgrade && upgrade && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface2 p-3 text-sm">
            <span>
              {myBest ? "A card you don't have pays more here: " : "Top pick: "}
              <Link href={`/cards/${upgrade.card.id}`} className="font-bold text-accent hover:underline">
                {short(upgrade.card.name)}
              </Link>{" "}
              · {fmt(upgrade.r.reward)}
              {(upgrade.card.annualFee ?? 0) > 0 ? ` · fee ${fmt(upgrade.card.annualFee)}/yr` : " · no annual fee"}
            </span>
            {cardApplyUrl(upgrade.card.bank, upgrade.card.id) && (
              <a
                href={cardApplyUrl(upgrade.card.bank, upgrade.card.id)!}
                target="_blank"
                rel="noopener noreferrer sponsored"
                onClick={() =>
                  track("affiliate_outbound_click", { partner: "inrdeals", placement: "which_card", cardId: upgrade.card.id })
                }
                className="rounded-lg bg-accent px-3 py-1.5 text-xs font-bold text-onaccent"
              >
                Apply ↗
              </a>
            )}
          </div>
        )}
        <p className="mt-3 text-[11px] text-muted">
          Estimate from our card data. Bank-portal bonuses don&apos;t count. Apply links may earn CardWiz a commission at no cost to you.
        </p>
      </div>

      {/* My cards */}
      <div className="cw-card rounded-2xl p-5">
        <div className="flex items-center justify-between">
          <div className="text-sm font-bold">My cards ({mine.length})</div>
          <button onClick={() => setPicking((p) => !p)} className="text-xs font-bold text-accent hover:underline">
            {picking ? "Done" : "+ Add card"}
          </button>
        </div>
        {mine.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {mine.map((id) => (
              <span key={id} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs">
                {short(byId.get(id)?.name ?? id)}
                <button
                  aria-label={`Remove ${byId.get(id)?.name ?? id}`}
                  onClick={() => saveMine(mine.filter((x) => x !== id))}
                  className="text-muted hover:text-pink"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
        {picking && (
          <div className="mt-3">
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search a card or bank, e.g. Millennia, SBI"
              className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-accent"
            />
            <div className="mt-2 divide-y divide-border">
              {searchResults.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    saveMine([...mine, c.id]);
                    setQuery("");
                    track("which_card_add", { cardId: c.id });
                  }}
                  className="block w-full py-2 text-left text-sm hover:text-accent"
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        )}
        <p className="mt-3 text-[11px] text-muted">Saved only in this browser. No card numbers, ever.</p>
      </div>

      {/* Install */}
      {!standalone && (installEvt || isIos) && (
        <div className="rounded-2xl border border-accent/30 bg-accent/5 p-5 text-sm">
          <div className="font-bold">Keep this on your home screen</div>
          {installEvt ? (
            <button
              onClick={async () => {
                track("pwa_install_click");
                await installEvt.prompt();
                setInstallEvt(null);
              }}
              className="mt-2 rounded-lg bg-accent px-4 py-2 text-xs font-bold text-onaccent"
            >
              Add to home screen
            </button>
          ) : (
            <p className="mt-1 text-subtle">In Safari, tap Share, then &quot;Add to Home Screen&quot;.</p>
          )}
        </div>
      )}
    </div>
  );
}
