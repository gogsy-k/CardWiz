"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  adminGuestTimeline,
  adminListEvents,
  adminListGuests,
  adminListPeople,
  adminUserTimeline,
  type AdminEvent,
  type AdminGuest,
  type AdminPerson,
} from "@/lib/admin-api";

const ist = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "—";

function shortRef(ev: AdminEvent) {
  const r = ev.utmSource || ev.referrer || "";
  if (!r) return "";
  try {
    return new URL(r).hostname.replace(/^www\./, "");
  } catch {
    return r.slice(0, 40);
  }
}

function ParamList({ params }: { params: Record<string, unknown> }) {
  const entries = Object.entries(params || {}).filter(([, v]) => v !== "" && v !== null && v !== undefined);
  if (entries.length === 0) return null;
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {entries.map(([k, v]) => (
        <span key={k} className="rounded bg-surface2 px-1.5 py-0.5 font-mono text-[10px] text-subtle">
          {k}: {typeof v === "object" ? JSON.stringify(v) : String(v)}
        </span>
      ))}
    </div>
  );
}

export function EventRows({ events, showWho = false }: { events: AdminEvent[]; showWho?: boolean }) {
  if (events.length === 0) return <p className="p-4 text-xs text-muted">No events.</p>;
  return (
    <div className="divide-y divide-border">
      {events.map((ev) => (
        <div key={ev.id} className="px-3 py-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="rounded bg-accent/15 px-1.5 py-0.5 font-mono font-bold text-accent">{ev.eventName}</span>
              <span className="font-mono font-semibold text-fg">{ev.path}</span>
              <span className="rounded bg-surface2 px-1.5 py-0.5 text-[10px] font-semibold text-subtle">
                {ev.country} · {ev.device}
              </span>
              {shortRef(ev) && <span className="text-[11px] text-muted">via {shortRef(ev)}</span>}
              {showWho && (
                <span className="rounded bg-green/10 px-1.5 py-0.5 text-[10px] font-semibold text-green">
                  {ev.userEmail || (ev.visitorId ? `guest ${ev.visitorId.slice(0, 10)}` : "unknown")}
                </span>
              )}
              {ev.mode && (
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                    ev.mode === "signed_in" ? "bg-blue/15 text-blue" : "bg-surface2 text-muted"
                  }`}
                >
                  {ev.mode === "signed_in" ? "signed in" : "as guest"}
                </span>
              )}
              {ev.matchedBy === "signup_time" && (
                <span className="rounded bg-yellow/15 px-1.5 py-0.5 text-[10px] font-semibold text-yellow">
                  matched by sign-up time
                </span>
              )}
            </div>
            <span className="shrink-0 text-[10px] text-muted">{ist(ev.createdAt)}</span>
          </div>
          <ParamList params={ev.params} />
        </div>
      ))}
    </div>
  );
}

type Selected = { kind: "user"; id: string } | { kind: "guest"; id: string } | null;

export default function PeopleTab() {
  const [people, setPeople] = useState<AdminPerson[]>([]);
  const [guests, setGuests] = useState<AdminGuest[]>([]);
  const [showMerged, setShowMerged] = useState(false);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [sel, setSel] = useState<Selected>(null);
  const [timeline, setTimeline] = useState<AdminEvent[] | null>(null);
  const [tlTitle, setTlTitle] = useState("");
  const [tlLoading, setTlLoading] = useState(false);
  const [all, setAll] = useState<AdminEvent[]>([]);
  const [allLoading, setAllLoading] = useState(false);
  const [filterEvent, setFilterEvent] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    setErr(null);
    Promise.all([adminListPeople(), adminListGuests(showMerged)])
      .then(([p, g]) => {
        setPeople(p);
        setGuests(g);
      })
      .catch((e) => setErr(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [showMerged]);

  useEffect(() => {
    load();
  }, [load]);

  const loadAll = useCallback(
    (before?: string) => {
      setAllLoading(true);
      adminListEvents({ limit: 300, before, event: filterEvent || undefined })
        .then((evs) => setAll((prev) => (before ? [...prev, ...evs] : evs)))
        .catch((e) => setErr(e instanceof Error ? e.message : "Failed to load events"))
        .finally(() => setAllLoading(false));
    },
    [filterEvent],
  );

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!sel) return;
    setTlLoading(true);
    setTimeline(null);
    const p =
      sel.kind === "user"
        ? adminUserTimeline(sel.id).then((t) => {
            setTlTitle(
              `${t.user.email} · ${t.user.plan} · joined ${ist(t.user.createdAt)} · ${t.deviceIds.length} device(s) · guest and signed-in time together`,
            );
            return t.events;
          })
        : adminGuestTimeline(sel.id).then((t) => {
            setTlTitle(
              `Guest ${t.guest.visitorId} · ${t.guest.visits} visit(s) · first seen ${ist(t.guest.firstSeen)}${
                t.guest.userEmail ? ` · signed in as ${t.guest.userEmail}` : ""
              }`,
            );
            return t.events;
          });
    p.then(setTimeline)
      .catch((e) => setErr(e instanceof Error ? e.message : "Failed to load timeline"))
      .finally(() => setTlLoading(false));
  }, [sel]);

  const realPeople = useMemo(() => people, [people]);

  return (
    <div className="space-y-6">
      {err && (
        <div className="rounded-xl border border-pink/40 bg-pink/10 px-4 py-3 text-xs font-semibold text-pink">{err}</div>
      )}

      {sel && (
        <div className="rounded-2xl border border-accent/40 bg-surface2 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold">Journey</h2>
              <p className="text-xs text-muted">{tlTitle}</p>
            </div>
            <button onClick={() => setSel(null)} className="rounded-lg border border-border px-3 py-1 text-xs font-bold hover:border-accent">
              Close
            </button>
          </div>
          <div className="mt-3 max-h-[32rem] overflow-y-auto rounded-xl border border-border bg-surface">
            {tlLoading || !timeline ? (
              <p className="p-4 text-xs text-muted animate-pulse">Loading journey…</p>
            ) : (
              <EventRows events={timeline} />
            )}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-border bg-surface2 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold">Signed-in users ({realPeople.length})</h2>
            <p className="text-xs text-muted">Full email, admin only. Open a journey to see every event in order.</p>
          </div>
          <button onClick={load} className="rounded-lg border border-border px-3 py-1 text-xs font-bold hover:border-accent">
            {loading ? "Loading…" : "Refresh"}
          </button>
        </div>
        <div className="mt-3 overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-surface2 text-[11px] uppercase text-muted">
              <tr>
                <th className="px-3 py-2.5">Email</th>
                <th className="px-3 py-2.5">Plan</th>
                <th className="px-3 py-2.5">Cards</th>
                <th className="px-3 py-2.5">Events</th>
                <th className="px-3 py-2.5">Devices</th>
                <th className="px-3 py-2.5">Joined (IST)</th>
                <th className="px-3 py-2.5">Last event (IST)</th>
                <th className="px-3 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {realPeople.map((u) => (
                <tr key={u.id} className="hover:bg-surface2/50">
                  <td className="px-3 py-2 font-mono font-semibold text-fg">{u.email}</td>
                  <td className="px-3 py-2 uppercase">{u.plan}</td>
                  <td className="px-3 py-2">{u.cardsCount}</td>
                  <td className="px-3 py-2">{u.eventsCount}</td>
                  <td className="px-3 py-2">{u.devicesCount}</td>
                  <td className="px-3 py-2 text-muted">{ist(u.createdAt)}</td>
                  <td className="px-3 py-2 text-muted">{ist(u.lastEventAt)}</td>
                  <td className="px-3 py-2">
                    <button
                      onClick={() => setSel({ kind: "user", id: u.id })}
                      className="rounded bg-accent px-2 py-1 text-[11px] font-bold text-onaccent hover:bg-blue"
                    >
                      Journey
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface2 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold">Guests ({guests.length})</h2>
            <p className="text-xs text-muted">
              Every browser gets a guest id kept on that device, so a returning guest shows as the same row. When a guest signs in, the row joins their account.
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input type="checkbox" checked={showMerged} onChange={(e) => setShowMerged(e.target.checked)} />
            Include guests who signed in
          </label>
        </div>
        <div className="mt-3 max-h-[28rem] overflow-auto rounded-xl border border-border bg-surface">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 border-b border-border bg-surface2 text-[11px] uppercase text-muted">
              <tr>
                <th className="px-3 py-2.5">Guest</th>
                <th className="px-3 py-2.5">Came from</th>
                <th className="px-3 py-2.5">First page</th>
                <th className="px-3 py-2.5">Visits</th>
                <th className="px-3 py-2.5">Events</th>
                <th className="px-3 py-2.5">Where</th>
                <th className="px-3 py-2.5">Last seen (IST)</th>
                <th className="px-3 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {guests.map((g) => (
                <tr key={g.visitorId} className="hover:bg-surface2/50">
                  <td className="px-3 py-2 font-mono text-[11px]">
                    {g.visitorId.slice(0, 14)}
                    {g.userEmail && <div className="text-green">→ {g.userEmail}</div>}
                  </td>
                  <td className="px-3 py-2 text-muted">{g.firstUtm || (g.firstReferrer ? g.firstReferrer.replace(/^https?:\/\//, "").slice(0, 30) : "direct")}</td>
                  <td className="px-3 py-2 font-mono">{g.firstPath}</td>
                  <td className="px-3 py-2">{g.visits}</td>
                  <td className="px-3 py-2">{g.eventsCount}</td>
                  <td className="px-3 py-2 text-muted">
                    {g.country} · {g.device}
                  </td>
                  <td className="px-3 py-2 text-muted">{ist(g.lastSeen)}</td>
                  <td className="px-3 py-2">
                    <button
                      onClick={() => setSel({ kind: "guest", id: g.visitorId })}
                      className="rounded bg-accent px-2 py-1 text-[11px] font-bold text-onaccent hover:bg-blue"
                    >
                      Journey
                    </button>
                  </td>
                </tr>
              ))}
              {guests.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-4 text-muted">
                    No guests yet. Guest rows start from this release.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface2 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold">All events</h2>
            <p className="text-xs text-muted">Every stored event, newest first, with details. Kept permanently.</p>
          </div>
          <input
            value={filterEvent}
            onChange={(e) => setFilterEvent(e.target.value.trim())}
            placeholder="Filter by event name, e.g. click"
            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
          />
        </div>
        <div className="mt-3 max-h-[36rem] overflow-y-auto rounded-xl border border-border bg-surface">
          <EventRows events={all} showWho />
        </div>
        <div className="mt-3 flex justify-center">
          <button
            disabled={allLoading || all.length === 0}
            onClick={() => loadAll(all[all.length - 1]?.createdAt)}
            className="rounded-lg border border-border px-4 py-1.5 text-xs font-bold hover:border-accent disabled:opacity-50"
          >
            {allLoading ? "Loading…" : "Load older events"}
          </button>
        </div>
      </div>
    </div>
  );
}
