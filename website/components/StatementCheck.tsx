"use client";

import { Lock } from "lucide-react";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLang } from "@/contexts/LangContext";
import PartnerOffers from "@/components/PartnerOffers";
import { track } from "@/lib/analytics";
import { getCards, prettyCategory, type Card } from "@/lib/cards";
import { BACKEND_URL } from "@/lib/api";
import { previewStatementPdf, type StatementPreview } from "@/lib/upload-api";
import ApplyLink from "@/components/ApplyLink";

const fmt = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

/**
 * Free statement check for signed-in users without Premium: upload one
 * statement PDF and see what the card earned vs the best single card for the
 * same spends. Import and monthly tracking stay Premium.
 */
export default function StatementCheck({ preferredBank }: { preferredBank?: string } = {}) {
  const { t } = useLang();
  const [cards, setCards] = useState<Card[]>([]);
  const [cardId, setCardId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [needPw, setNeedPw] = useState(false);
  const [pwWrong, setPwWrong] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<StatementPreview | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Wake the Render backend while the user selects their card and PDF.
    fetch(`${BACKEND_URL}/health`, { method: "GET" }).catch(() => {});
    getCards()
      .then((list) =>
        setCards(
          list
            .filter((c) => c.cardType === "credit")
            .sort((a, b) => a.name.localeCompare(b.name)),
        ),
      )
      .catch(() => setCards([]));
  }, []);

  async function run(f: File, pw?: string) {
    setBusy(true);
    setError("");
    track("statement_check_submit", {
      withCard: Boolean(cardId),
      cardId: cardId || undefined,
      withPassword: Boolean(pw),
      fileType: f.type || undefined,
      sizeKb: Math.round(f.size / 1024),
    });
    try {
      const r = await previewStatementPdf(f, { password: pw, cardId: cardId || undefined });
      setResult(r);
      setNeedPw(false);
      setPassword("");
      setPwWrong(false);
      const top = r.topCards[0];
      track("statement_check_result", {
        missedYearly: r.missedYearly ?? -1,
        count: r.count,
        months: r.months,
        totalSpend: Math.round(r.totalSpend),
        monthlySpend: Math.round(r.monthlySpend),
        cardId: r.cardId ?? undefined,
        cardName: r.cardName ?? undefined,
        actualMonthly: r.actualMonthly ?? undefined,
        bestCardId: top?.cardId,
        bestCardName: top?.cardName,
        bestMonthly: top ? Math.round(top.monthlyReward) : undefined,
        bestNetYearly: top ? Math.round(top.netYearly) : undefined,
        secondCardId: r.topCards[1]?.cardId,
        topCategories: r.categories
          .slice(0, 4)
          .map((c) => `${c.category}:${Math.round(c.monthlySpend)}`)
          .join(","),
      });
    } catch (e) {
      const m = e instanceof Error ? e.message : "failed";
      track("statement_check_error", { reason: m.slice(0, 80) });
      if (m === "password_required" || m === "password_incorrect") {
        setNeedPw(true);
        setPwWrong(m === "password_incorrect");
        setPassword("");
      } else if (m === "preview_limit") {
        setError(t("sc_limit"));
      } else if (m === "no_transactions") {
        setError(t("sc_none"));
      } else if (/failed to fetch|load failed|networkerror|aborted/i.test(m)) {
        setError("Server is waking up — please tap check again in a few seconds.");
      } else {
        setError(m);
      }
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setResult(null);
    setFile(null);
    setNeedPw(false);
    setPassword("");
    setPwWrong(false);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  }

  if (result) {
    const best = result.topCards[0];
    const optimal = result.cardId && best && best.cardId === result.cardId;
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-border bg-surface p-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wide text-muted">{t("sc_res_spend")}</div>
              <div className="mt-1 text-2xl font-black tabular-nums">{fmt(result.monthlySpend)}</div>
            </div>
            {result.cardName && result.actualMonthly !== null && (
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-muted">
                  {t("sc_res_earned", { card: result.cardName.replace(/\s*Credit Card$/i, "") })}
                </div>
                <div className="mt-1 text-2xl font-black tabular-nums">{fmt(result.actualMonthly)}/mo</div>
              </div>
            )}
            {best && (
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-muted">{t("sc_res_best")}</div>
                <Link href={`/cards/${best.cardId}`} className="mt-1 block text-base font-extrabold text-accent hover:underline">
                  {best.cardName}
                </Link>
                <div className="text-xs text-subtle">
                  {fmt(best.monthlyReward)}/mo · {fmt(best.netYearly)}/yr {t("sc_res_net")}
                </div>
                {!optimal && best.bank && (
                  <ApplyLink
                    bank={best.bank}
                    cardId={best.cardId}
                    placement="statement_check_best"
                    className="mt-2 inline-block rounded-lg bg-accent px-3 py-1.5 text-xs font-bold text-onaccent hover:bg-blue"
                  >
                    {t("sc_apply")}
                  </ApplyLink>
                )}
              </div>
            )}
          </div>

          <div className="mt-5 rounded-xl bg-surface2 px-4 py-3 text-base font-extrabold">
            {result.missedYearly === null
              ? t("sc_res_pick_card")
              : optimal || result.missedYearly === 0
                ? t("sc_res_optimal", { card: result.cardName ?? "" })
                : <span className="text-pink">{t("sc_res_missed", { amt: fmt(result.missedYearly) })}</span>}
          </div>
        </div>

        {result.topCards.length > 1 && (
          <div className="rounded-2xl border border-border bg-surface p-6">
            <div className="text-sm font-extrabold">Cards that would pay you the most</div>
            <p className="mt-0.5 text-xs text-muted">Same spends, after reward caps and annual fee.</p>
            <div className="mt-3 divide-y divide-border">
              {result.topCards.slice(0, 3).map((c, i) => (
                <div key={c.cardId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <Link href={`/cards/${c.cardId}`} className="font-bold hover:text-accent hover:underline">
                      <span className="mr-1.5 tabular-nums text-xs text-muted">{i + 1}</span>
                      {c.cardName}
                    </Link>
                    <div className="text-xs text-subtle">
                      {fmt(c.monthlyReward)}/mo back · {c.annualFee > 0 ? `fee ${fmt(c.annualFee)}/yr` : "no annual fee"} ·{" "}
                      <span className="font-bold text-green">{fmt(c.netYearly)}/yr net</span>
                    </div>
                  </div>
                  {c.cardId !== result.cardId && c.bank && (
                    <ApplyLink
                      bank={c.bank}
                      cardId={c.cardId}
                      placement={`statement_check_top${i + 1}`}
                      className="rounded-lg bg-accent px-3 py-1.5 text-xs font-bold text-onaccent hover:bg-blue"
                    >
                      Apply ↗
                    </ApplyLink>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <PartnerOffers
          placement="statement_check"
          exclude={result.topCards.slice(0, 3).map((c) => c.cardId)}
        />

        {result.categories.length > 0 && (
          <div className="rounded-2xl border border-border bg-surface p-6">
            <div className="text-sm font-extrabold">{t("sc_res_tips")}</div>
            <div className="mt-3 divide-y divide-border">
              {result.categories.slice(0, 6).map((c) => (
                <div key={c.category} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <span className="font-semibold">
                    {prettyCategory(c.category)} · <span className="text-muted">{fmt(c.monthlySpend)}/mo</span>
                  </span>
                  {c.bestCardId && (
                    <span className="text-xs">
                      <Link href={`/cards/${c.bestCardId}`} className="font-semibold text-accent hover:underline">
                        {c.bestCardName}
                      </Link>{" "}
                      · {fmt(c.bestMonthlyReward)}/mo
                    </span>
                  )}
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted">{t("sc_res_note")} {t("sc_apply_note")}</p>
          </div>
        )}

        {!result.premium && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-accent/30 bg-accent/5 p-6">
            <div className="max-w-md">
              <div className="text-base font-black">{t("sc_cta_h")}</div>
              <p className="mt-1 text-sm text-subtle">{t("sc_cta_p")}</p>
            </div>
            <Link
              href="/pricing"
              onClick={() => track("statement_check_upgrade_click", { missedYearly: result.missedYearly ?? -1 })}
              className="rounded-xl bg-accent px-6 py-2.5 text-sm font-bold text-onaccent"
            >
              {t("sc_cta_btn")}
            </Link>
          </div>
        )}

        <button onClick={reset} className="text-sm text-muted hover:underline">
          {t("sc_again")}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-surface p-6">
      <div>
        <div className="text-lg font-black">{t("sc_free_h")}</div>
        <p className="mt-1 text-sm leading-relaxed text-subtle">{t("sc_free_p")}</p>
      </div>

      <div>
        <label htmlFor="sc-card" className="text-sm font-bold">{t("sc_card_label")}</label>
        <select
          id="sc-card"
          value={cardId}
          onChange={(e) => setCardId(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-accent"
        >
          <option value="">{t("sc_card_none")}</option>
          {preferredBank ? (
            <>
              <optgroup label={`${preferredBank} cards`}>
                {cards
                  .filter((c) => c.bank === preferredBank)
                  .map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
              </optgroup>
              <optgroup label="Other banks">
                {cards
                  .filter((c) => c.bank !== preferredBank)
                  .map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
              </optgroup>
            </>
          ) : (
            cards.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))
          )}
        </select>
      </div>

      {!needPw && (
        <div>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                setFile(f);
                void run(f);
              }
            }}
          />
          <button
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="rounded-xl bg-accent px-6 py-2.5 text-sm font-bold text-onaccent disabled:opacity-50"
          >
            {busy ? t("sc_checking") : t("sc_pick_pdf")}
          </button>
        </div>
      )}

      {needPw && file && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (password) void run(file, password);
          }}
          className="rounded-xl border border-accent/30 bg-accent/5 p-4"
        >
          <div className="flex items-center gap-2 font-black"><Lock className="h-4 w-4 text-accent" aria-hidden />{t("up_pw_h")}</div>
          <p className="mt-1 text-sm leading-relaxed text-muted">{t("up_pw_p")}</p>
          <div className="mt-1 truncate text-xs text-muted">{file.name}</div>
          <label htmlFor="sc-password" className="mt-3 block text-sm font-bold">{t("up_pw_label")}</label>
          <input
            id="sc-password"
            type="password"
            autoComplete="off"
            autoFocus
            value={password}
            onChange={(e) => { setPassword(e.target.value); setPwWrong(false); }}
            className="mt-1.5 w-full max-w-xs rounded-lg border border-border bg-bg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-accent"
          />
          {pwWrong && <p className="mt-2 text-sm text-pink">{t("up_pw_wrong")}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={!password || busy}
              className="rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-onaccent disabled:opacity-50"
            >
              {busy ? t("sc_checking") : t("up_pw_open")}
            </button>
            <button type="button" onClick={reset} className="text-sm text-muted hover:underline">
              {t("up_pw_cancel")}
            </button>
          </div>
        </form>
      )}

      {error && (
        <div className="rounded-xl border border-pink/30 bg-pink/10 p-3 text-sm text-pink">{error}</div>
      )}
      <p className="text-xs text-muted">{t("up_privacy")}</p>
    </div>
  );
}
