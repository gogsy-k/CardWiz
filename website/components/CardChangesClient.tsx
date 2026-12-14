"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BACKEND_URL } from "@/lib/api";

type Change = {
  id: string;
  cardId: string;
  cardName: string;
  summary: string;
  hasCut: boolean;
  verified: string | null;
  createdAt: string;
};

const fmtDate = (s: string) =>
  new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default function CardChangesClient() {
  const [changes, setChanges] = useState<Change[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 30000);
    fetch(`${BACKEND_URL}/catalog/changes`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { changes?: Change[] }) => setChanges(d.changes ?? []))
      .catch(() => setFailed(true))
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, []);

  if (failed) {
    return <p className="text-sm text-muted">Couldn&apos;t load changes right now. Please try again in a minute.</p>;
  }
  if (changes === null) {
    return <p className="text-sm text-muted">Loading changes…</p>;
  }
  if (changes.length === 0) {
    return (
      <p className="text-sm text-subtle">
        No rule changes recorded yet. When we re-verify a card and its rates, caps or fee change, it shows up here.
      </p>
    );
  }
  return (
    <div className="divide-y divide-border rounded-2xl border border-border bg-surface">
      {changes.map((c) => (
        <div key={c.id} className="p-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`rounded px-1.5 py-0.5 font-bold uppercase tracking-wide ${
                c.hasCut ? "bg-pink/15 text-pink" : "bg-green/15 text-green"
              }`}
            >
              {c.hasCut ? "Cut" : "Update"}
            </span>
            <span className="text-muted">{fmtDate(c.createdAt)}</span>
          </div>
          <Link href={`/cards/${c.cardId}`} className="mt-1 block font-bold text-fg hover:text-accent">
            {c.cardName}
          </Link>
          <p className="mt-0.5 text-sm text-subtle">{c.summary.replace(/^[^:]+:\s*/, "")}</p>
        </div>
      ))}
    </div>
  );
}
