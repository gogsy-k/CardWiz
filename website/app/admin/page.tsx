"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminGate from "@/components/AdminGate";
import AdminsManager from "@/components/admin/AdminsManager";
import { useAuth } from "@/contexts/AuthContext";
import {
  adminGetStats,
  adminListPosts,
  schedulePosts,
  type AdminRange,
  type AdminStatsResponse,
} from "@/lib/admin-api";
import { adminGetOffers, adminUpdateOffer, type Offer } from "@/lib/offers-api";
import { authedFetch } from "@/lib/auth";
import {
  clearFunnelLog,
  getAnalyticsExclusionReason,
  getFunnelLog,
  isManualOptOut,
  setAnalyticsOptOut,
  type FunnelEvent,
} from "@/lib/analytics";
import { formatDate, type Post } from "@/lib/posts";

type Tab = "overview" | "users" | "live" | "news" | "offers";

const RANGES: { id: AdminRange; label: string }[] = [
  { id: "today", label: "Today (IST)" },
  { id: "7d", label: "7 Days" },
  { id: "30d", label: "30 Days" },
  { id: "all", label: "All Time" },
];

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <AdminGate>
        <Dashboard />
      </AdminGate>
    </div>
  );
}

function Dashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");
  const [range, setRange] = useState<AdminRange>("7d");
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsErr, setStatsErr] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>("");

  const fetchStats = useCallback((r: AdminRange) => {
    setStatsLoading(true);
    setStatsErr(null);
    adminGetStats(r)
      .then((data) => {
        setStats(data);
        setLastUpdated(
          new Date().toLocaleTimeString("en-IN", {
            timeZone: "Asia/Kolkata",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
        );
      })
      .catch((e) => setStatsErr(e instanceof Error ? e.message : "Failed to load admin stats"))
      .finally(() => setStatsLoading(false));
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(() => fetchStats(range));
    return () => cancelAnimationFrame(id);
  }, [range, fetchStats]);

  const pendingBadge = stats?.pendingOffers ? ` (${stats.pendingOffers})` : "";

  return (
    <div className="space-y-6">
      {/* Header bar — Invisipilot-grade telemetry header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface2 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-black tracking-tight">CardWiz Command Center</h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-green/30 bg-green/10 px-2.5 py-0.5 text-[11px] font-bold text-green">
              <span className="h-1.5 w-1.5 rounded-full bg-green animate-pulse" />
              Live PostgreSQL
            </span>
          </div>
          <p className="mt-1 text-xs text-muted">
            Signed in as <span className="font-mono font-semibold text-fg">{user?.email}</span> · Owner &amp; bot traffic excluded automatically
            {lastUpdated ? ` · Updated ${lastUpdated} IST` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-border bg-surface p-1">
            {RANGES.map((r) => (
              <button
                key={r.id}
                onClick={() => setRange(r.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                  range === r.id
                    ? "bg-accent text-onaccent"
                    : "text-muted hover:text-fg"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => fetchStats(range)}
            disabled={statsLoading}
            className="rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-bold hover:border-accent disabled:opacity-50"
          >
            {statsLoading ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      {/* Primary tab bar */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "overview", label: "Overview & Traffic" },
            { id: "users", label: "Users & Revenue" },
            { id: "live", label: "Live Feed & QA" },
            { id: "news", label: "News CMS" },
            { id: "offers", label: `Offers${pendingBadge}` },
          ] as { id: Tab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
              tab === t.id
                ? "bg-accent text-onaccent"
                : "border border-border bg-surface2 hover:border-accent"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {statsErr && (
        <div className="rounded-xl border border-pink/40 bg-pink/10 px-4 py-3 text-xs font-semibold text-pink">
          Backend stats error: {statsErr}
        </div>
      )}

      {tab === "overview" && <OverviewTab stats={stats} loading={statsLoading} />}
      {tab === "users" && <UsersRevenueTab stats={stats} loading={statsLoading} />}
      {tab === "live" && <LiveQaTab stats={stats} />}
      {tab === "news" && <NewsTab />}
      {tab === "offers" && <OffersTab />}
    </div>
  );
}

function MetricCard({
  label,
  value,
  sub,
  tone = "default",
}: {
  label: string;
  value: string | number;
  sub: string;
  tone?: "default" | "accent" | "green";
}) {
  const valClass =
    tone === "accent"
      ? "text-accent"
      : tone === "green"
        ? "text-green"
        : "text-fg";
  return (
    <div className="rounded-2xl border border-border bg-surface2 p-4">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</div>
      <div className={`mt-1.5 text-2xl font-black tracking-tight ${valClass}`}>{value}</div>
      <div className="mt-1 text-[11px] text-subtle">{sub}</div>
    </div>
  );
}

function BreakdownCard({
  title,
  emptyText,
  rows,
}: {
  title: string;
  emptyText: string;
  rows: { label: string; primary: number; secondary?: string }[];
}) {
  const max = Math.max(1, ...rows.map((r) => r.primary));
  return (
    <div className="rounded-2xl border border-border bg-surface2 p-5">
      <h3 className="text-sm font-extrabold">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-3 text-xs text-muted">{emptyText}</p>
      ) : (
        <div className="mt-3 space-y-2.5">
          {rows.map((r) => {
            const pct = Math.max(4, Math.round((r.primary / max) * 100));
            return (
              <div key={r.label} className="space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-mono font-semibold text-fg">{r.label}</span>
                  <span className="shrink-0 font-bold text-subtle">
                    {r.primary}
                    {r.secondary ? <span className="ml-1.5 font-normal text-muted">{r.secondary}</span> : null}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function OverviewTab({
  stats,
  loading,
}: {
  stats: AdminStatsResponse | null;
  loading: boolean;
}) {
  if (!stats && loading) {
    return (
      <div className="rounded-2xl border border-border bg-surface2 p-8 text-center text-sm text-muted animate-pulse">
        Loading CardWiz live analytics from PostgreSQL…
      </div>
    );
  }
  if (!stats) return null;

  const { traffic, revenue, funnel } = stats;
  const maxDailyPv = Math.max(1, ...stats.dailySeries.map((d) => d.pageViews), ...stats.dailySeries.map((d) => d.visitors));
  const funnelSteps = [
    { label: "Page Views", count: funnel.pageViews },
    { label: "Tool Runs", count: funnel.toolInteractions },
    { label: "AI Advisor Queries", count: funnel.aiQueries },
    { label: "Pricing Views", count: funnel.pricingViews },
    { label: "Sign-In Starts", count: funnel.signInStarts },
    { label: "Signed In", count: funnel.signIns },
    { label: "Checkout Opened", count: funnel.checkoutOpens },
    { label: "Paid Upgrades", count: funnel.purchases },
  ];
  const funnelBase = Math.max(1, funnelSteps[0]?.count || 0);

  return (
    <div className="space-y-6">
      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <MetricCard
          label="Unique Visitors"
          value={traffic.visitors}
          sub={`${traffic.pageViews} pageviews · ${traffic.totalEvents} events`}
          tone="accent"
        />
        <MetricCard
          label="Real New Users"
          value={stats.newNonOwnerTodayIst}
          sub={`Today IST (${traffic.rangeNewNonOwnerUsers} in range)`}
          tone="green"
        />
        <MetricCard
          label="Active Real Users"
          value={stats.activeNonOwnerTodayIst}
          sub={`Today IST · ${stats.totalUsers} registered`}
        />
        <MetricCard
          label="Revenue (INR)"
          value={`₹${revenue.rangeInr.toLocaleString("en-IN")}`}
          sub={`₹${revenue.allTimeInr.toLocaleString("en-IN")} all-time · ${stats.paidUsers} paid`}
          tone="green"
        />
        <MetricCard
          label="Synced Cards & Reviews"
          value={traffic.totalSyncedCards}
          sub={`${traffic.reviewsTotal} card reviews · ${traffic.activeSubsCount} subs`}
        />
        <MetricCard
          label="Waitlist & Affiliate"
          value={stats.subscribersTotal}
          sub={`${funnel.affiliateClicks} outbound clicks · ${funnel.notifySubmits} joins`}
        />
      </div>

      {/* 14-Day Traffic & Signups Chart */}
      <div className="rounded-2xl border border-border bg-surface2 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold">14-Day Traffic &amp; Real Signups (IST)</h2>
            <p className="text-xs text-muted">Daily anonymized pageviews, unique sessions, and real non-owner user registrations.</p>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-semibold text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-accent" /> Pageviews
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-green" /> Visitors
            </span>
          </div>
        </div>

        <div className="mt-5 grid items-end gap-1.5 sm:gap-2" style={{ gridTemplateColumns: `repeat(${Math.max(1, stats.dailySeries.length)}, minmax(0, 1fr))` }}>
          {stats.dailySeries.map((d) => {
            const pvH = d.pageViews > 0 ? Math.max(8, Math.round((d.pageViews / maxDailyPv) * 120)) : 4;
            const visH = d.visitors > 0 ? Math.max(8, Math.round((d.visitors / maxDailyPv) * 120)) : 0;
            return (
              <div
                key={d.date}
                title={`${d.label}: ${d.visitors} visitors · ${d.pageViews} pageviews · ${d.signups} real signups`}
                className="group flex flex-col items-center gap-1"
              >
                {d.signups > 0 && (
                  <span className="rounded bg-green/20 px-1 py-0.5 text-[9px] font-black text-green">
                    +{d.signups}
                  </span>
                )}
                <div className="flex h-32 w-full items-end justify-center gap-0.5">
                  <div
                    className="w-2.5 rounded-t bg-accent/85 transition-all group-hover:bg-accent"
                    style={{ height: `${pvH}px` }}
                  />
                  {visH > 0 && (
                    <div
                      className="w-2 rounded-t bg-green/85 transition-all group-hover:bg-green"
                      style={{ height: `${visH}px` }}
                    />
                  )}
                </div>
                <span className="text-[9px] font-medium text-muted">{d.label.split(" ")[0]}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Conversion Funnel */}
      <div className="rounded-2xl border border-border bg-surface2 p-5">
        <h2 className="text-base font-extrabold">Acquisition &amp; Monetization Funnel</h2>
        <p className="text-xs text-muted">
          Persisted across all real CardWiz users for selected window ({stats.range.toUpperCase()}).
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
          {funnelSteps.map((step, i) => {
            const pct = i === 0 ? 100 : Math.round((step.count / funnelBase) * 1000) / 10;
            return (
              <div key={step.label} className="rounded-xl border border-border bg-surface p-3">
                <div className="text-[11px] font-semibold text-muted">{step.label}</div>
                <div className="mt-1 text-xl font-black text-fg">{step.count}</div>
                <div className="text-[10px] font-semibold text-accent">{pct}% of views</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4 Breakdown Panels */}
      <div className="grid gap-4 md:grid-cols-2">
        <BreakdownCard
          title="Top Pages"
          emptyText="No pageviews recorded in this window yet — Edge telemetry forwards live events automatically."
          rows={stats.topPages.map((p) => ({
            label: p.path || "/",
            primary: p.views,
            secondary: `(${p.visitors} uniq)`,
          }))}
        />
        <BreakdownCard
          title="Traffic Sources & UTM"
          emptyText="No referrer or UTM sources in this window yet."
          rows={stats.topSources.map((s) => ({
            label: s.source,
            primary: s.visitors,
            secondary: `(${s.views} views)`,
          }))}
        />
        <BreakdownCard
          title="Top Countries & Devices"
          emptyText="No geo/device telemetry yet."
          rows={[
            ...stats.countries.slice(0, 6).map((c) => ({
              label: `Country: ${c.country}`,
              primary: c.visitors,
              secondary: `(${c.views} views)`,
            })),
            ...stats.devices.map((d) => ({
              label: `Device: ${d.device}`,
              primary: d.visitors,
              secondary: `(${d.views} views)`,
            })),
          ]}
        />
        <BreakdownCard
          title="Top Product Events"
          emptyText="No feature events recorded yet (calc, lounge checker, compare, AI advisor)."
          rows={stats.topEvents.map((e) => ({
            label: e.eventName,
            primary: e.count,
            secondary: `(${e.visitors} users)`,
          }))}
        />
      </div>
    </div>
  );
}

function UsersRevenueTab({
  stats,
  loading,
}: {
  stats: AdminStatsResponse | null;
  loading: boolean;
}) {
  return (
    <div className="space-y-6">
      {stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MetricCard
            label="Total Users"
            value={stats.totalUsers}
            sub={`Paid: ${stats.paidUsers} · Waitlist: ${stats.subscribersTotal}`}
          />
          <MetricCard
            label="New Today (Real)"
            value={stats.newNonOwnerTodayIst}
            sub={`Incl. admins: ${stats.newTodayIst}`}
            tone="green"
          />
          <MetricCard
            label="Revenue All-Time"
            value={`₹${stats.revenue.allTimeInr.toLocaleString("en-IN")}`}
            sub={`${stats.revenue.paidPaymentsCount} verified payments`}
            tone="accent"
          />
          <MetricCard
            label="Synced Wallet Cards"
            value={stats.traffic.totalSyncedCards}
            sub={`${stats.traffic.activeSubsCount} active subscriptions`}
          />
        </div>
      )}

      {/* Recent Users Table */}
      <div className="rounded-2xl border border-border bg-surface2 p-5">
        <h2 className="text-base font-extrabold">Registered Users (Latest 20)</h2>
        <p className="text-xs text-muted">
          Emails masked for non-owners; cards count shows synced wallet size (never full card numbers).
        </p>
        {!stats && loading && <p className="mt-3 text-xs text-muted animate-pulse">Loading users…</p>}
        {stats && stats.recentUsers.length === 0 && (
          <p className="mt-3 text-xs text-muted">No users registered yet.</p>
        )}
        {stats && stats.recentUsers.length > 0 && (
          <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-surface">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-surface2 text-[11px] uppercase text-muted">
                <tr>
                  <th className="px-3 py-2.5">User</th>
                  <th className="px-3 py-2.5">Plan</th>
                  <th className="px-3 py-2.5">Cards</th>
                  <th className="px-3 py-2.5">Reports</th>
                  <th className="px-3 py-2.5">Joined (IST)</th>
                  <th className="px-3 py-2.5">Last Active (IST)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {stats.recentUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-surface2/50">
                    <td className="px-3 py-2 font-mono font-semibold text-fg">
                      {u.label}
                      {u.isOwner && (
                        <span className="ml-2 rounded bg-accent/15 px-1.5 py-0.5 text-[10px] font-bold text-accent">
                          OWNER
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                          u.plan === "free" ? "bg-surface2 text-subtle" : "bg-green/15 text-green"
                        }`}
                      >
                        {u.plan}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-semibold">{u.cardsCount}</td>
                    <td className="px-3 py-2 text-muted">{u.emailReports ? "On" : "Off"}</td>
                    <td className="px-3 py-2 text-muted">
                      {new Date(u.createdAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}
                    </td>
                    <td className="px-3 py-2 text-muted">
                      {new Date(u.updatedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Payments Table */}
      {stats && (
        <div className="rounded-2xl border border-border bg-surface2 p-5">
          <h2 className="text-base font-extrabold">Recent Razorpay Payments</h2>
          {stats.recentPayments.length === 0 ? (
            <p className="mt-2 text-xs text-muted">No payment records yet.</p>
          ) : (
            <div className="mt-3 overflow-x-auto rounded-xl border border-border bg-surface">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-surface2 text-[11px] uppercase text-muted">
                  <tr>
                    <th className="px-3 py-2.5">User</th>
                    <th className="px-3 py-2.5">Amount</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Payment ID</th>
                    <th className="px-3 py-2.5">Time (IST)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {stats.recentPayments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-3 py-2 font-mono">{p.userLabel}</td>
                      <td className="px-3 py-2 font-bold">₹{p.amountInr}</td>
                      <td className="px-3 py-2">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                            p.status === "paid" ? "bg-green/15 text-green" : "bg-yellow/15 text-yellow"
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-mono text-muted">{p.rzpPaymentId || "—"}</td>
                      <td className="px-3 py-2 text-muted">
                        {new Date(p.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <EmailTestCard />

      <AdminsManager />
    </div>
  );
}

function LiveQaTab({ stats }: { stats: AdminStatsResponse | null }) {
  const [events, setEvents] = useState<FunnelEvent[]>([]);
  const [excludedReason, setExcludedReason] = useState<string | null>(null);
  const [manualOptOut, setManualOptOut] = useState(false);
  const gaId = process.env.NEXT_PUBLIC_GA_ID || "";
  const clarityId = process.env.NEXT_PUBLIC_CLARITY_ID || "";

  const refreshLocal = useCallback(() => {
    setEvents(getFunnelLog());
    setExcludedReason(getAnalyticsExclusionReason());
    setManualOptOut(isManualOptOut());
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(() => refreshLocal());
    return () => cancelAnimationFrame(id);
  }, [refreshLocal]);

  function toggleOptOut() {
    const next = !manualOptOut;
    setAnalyticsOptOut(next);
    if (next) clearFunnelLog();
    refreshLocal();
  }

  return (
    <div className="space-y-6">
      {/* Server-side Live Activity Feed (All Real Users) */}
      <div className="rounded-2xl border border-border bg-surface2 p-5">
        <h2 className="text-base font-extrabold">Global Live Activity Feed (Last 30 Events)</h2>
        <p className="text-xs text-muted">
          Real non-owner visitor events persisted from Cloudflare Edge → PostgreSQL.
        </p>
        <div className="mt-3 max-h-96 overflow-y-auto rounded-xl border border-border bg-surface divide-y divide-border">
          {!stats || stats.recentEvents.length === 0 ? (
            <p className="p-4 text-xs text-muted">
              No server-side telemetry events stored yet. Once live traffic hits cardwiz.in, events stream here.
            </p>
          ) : (
            stats.recentEvents.map((ev) => (
              <div key={ev.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="rounded bg-accent/15 px-1.5 py-0.5 font-mono font-bold text-accent">
                    {ev.eventName}
                  </span>
                  <span className="font-mono font-semibold text-fg">{ev.path}</span>
                  <span className="rounded bg-surface2 px-1.5 py-0.5 text-[10px] font-semibold text-subtle">
                    {ev.country} · {ev.device}
                  </span>
                  {(ev.utmSource || ev.referrer) && (
                    <span className="truncate text-[11px] text-muted">
                      via {ev.utmSource || ev.referrer}
                    </span>
                  )}
                </div>
                <span className="shrink-0 text-[10px] text-muted">
                  {new Date(ev.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Owner & Bot Exclusion Control */}
      <div className="rounded-2xl border border-border bg-surface2 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold">Owner &amp; Test Traffic Exclusion</h2>
            <p className="mt-0.5 text-xs text-muted">
              Owner/admin sessions and automated test browsers are blocked from GA4, Microsoft Clarity, and edge telemetry.
            </p>
            <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-bold">
              <span className={`h-2 w-2 rounded-full ${excludedReason ? "bg-green" : "bg-yellow"}`} />
              {excludedReason
                ? `Excluded on this browser (${excludedReason})`
                : "Not excluded — clicks here are recorded"}
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <button
              onClick={toggleOptOut}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                manualOptOut
                  ? "border border-border bg-surface text-fg hover:border-pink"
                  : "bg-accent text-onaccent hover:bg-blue"
              }`}
            >
              {manualOptOut ? "Opt-Out Enabled (Click to Re-enable Tracking)" : "Exclude This Browser Now"}
            </button>
            <span className="text-[10px] text-muted">
              On mobile/incognito, open <code className="font-mono">cardwiz.in/?notrack=1</code> once
            </span>
          </div>
        </div>
      </div>

      {/* Pipeline health */}
      <div className="rounded-2xl border border-border bg-surface2 p-5">
        <h2 className="text-base font-extrabold">Telemetry Pipeline Status</h2>
        <div className="mt-3 grid gap-3 text-xs sm:grid-cols-3">
          <div className="rounded-xl border border-green/30 bg-green/10 p-3">
            <div className="font-bold text-green">Edge → PostgreSQL</div>
            <div className="mt-1 text-subtle">Active via /api/analytics/track → /analytics/track</div>
          </div>
          <div className={`rounded-xl border p-3 ${gaId ? "border-green/30 bg-green/10" : "border-yellow/30 bg-yellow/10"}`}>
            <div className={`font-bold ${gaId ? "text-green" : "text-yellow"}`}>Google Analytics 4</div>
            <div className="mt-1 text-subtle">{gaId ? `Configured (${gaId})` : "Set NEXT_PUBLIC_GA_ID in Cloudflare Pages env"}</div>
          </div>
          <div className={`rounded-xl border p-3 ${clarityId ? "border-green/30 bg-green/10" : "border-yellow/30 bg-yellow/10"}`}>
            <div className={`font-bold ${clarityId ? "text-green" : "text-yellow"}`}>Microsoft Clarity</div>
            <div className="mt-1 text-subtle">{clarityId ? `Configured (${clarityId})` : "Set NEXT_PUBLIC_CLARITY_ID in Cloudflare Pages env"}</div>
          </div>
        </div>
      </div>

      {/* Browser-local session inspector */}
      <div className="rounded-2xl border border-border bg-surface2 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold">This Browser Session Inspector</h3>
            <p className="text-xs text-muted">Last {events.length} events recorded locally in this browser tab.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={refreshLocal} className="rounded-lg border border-border px-3 py-1.5 text-xs font-bold hover:border-accent">
              Refresh
            </button>
            <button onClick={() => { clearFunnelLog(); setEvents([]); }} className="rounded-lg border border-border px-3 py-1.5 text-xs font-bold text-pink hover:border-pink">
              Clear Log
            </button>
          </div>
        </div>

        <div className="mt-3 max-h-60 overflow-y-auto rounded-xl border border-border bg-surface divide-y divide-border">
          {events.length === 0 ? (
            <p className="p-4 text-xs text-muted">No session events recorded in this browser (expected when owner exclusion is active).</p>
          ) : (
            [...events].reverse().map((ev, idx) => (
              <div key={`${ev.ts}-${idx}`} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="rounded bg-accent/15 px-1.5 py-0.5 font-mono font-bold text-accent">{ev.event}</span>
                  <span className="truncate text-subtle">{ev.path}</span>
                  {ev.props && <span className="truncate text-muted">{JSON.stringify(ev.props)}</span>}
                </div>
                <span className="shrink-0 text-[10px] text-muted">{new Date(ev.ts).toLocaleTimeString("en-IN")}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function EmailTestCard() {
  const [state, setState] = useState<"idle" | "sending" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");

  async function send() {
    setState("sending");
    setMsg("");
    try {
      const res = await authedFetch("/account/test-report", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setState("err");
        setMsg(data.message || data.error || "Failed");
        return;
      }
      setState("ok");
      setMsg(
        `Sent to ${data.sentTo}${data.usedSampleData ? " (sample data — no txns last month)" : " (your real last-month data)"}. Check your inbox.`,
      );
    } catch (e) {
      setState("err");
      setMsg(e instanceof Error ? e.message : "Network error");
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-surface2 p-5">
      <h2 className="text-lg font-extrabold">Email Test</h2>
      <p className="mt-1 text-sm text-muted">
        Send yourself a sample monthly report email to confirm the Resend pipeline.
      </p>
      <button
        onClick={send}
        disabled={state === "sending"}
        className="mt-4 rounded-xl bg-accent px-4 py-2 text-sm font-bold text-onaccent transition-colors hover:bg-blue disabled:opacity-50"
      >
        {state === "sending" ? "Sending…" : "Send me a test report"}
      </button>
      {msg && <p className={`mt-3 text-sm ${state === "ok" ? "text-green" : "text-pink"}`}>{msg}</p>}
    </div>
  );
}

function NewsTab() {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [showSched, setShowSched] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [startAt, setStartAt] = useState("");
  const [gapHours, setGapHours] = useState(24);
  const [scheduling, setScheduling] = useState(false);
  const [schedMsg, setSchedMsg] = useState("");

  function reload() {
    return adminListPosts()
      .then(setPosts)
      .catch((e) => setErr(e instanceof Error ? e.message : "Failed to load"));
  }
  useEffect(() => {
    reload();
  }, []);

  const drafts = (posts ?? []).filter((p) => p.status === "draft");

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function runSchedule() {
    setSchedMsg("");
    if (selected.size === 0) return setSchedMsg("Select at least one draft below.");
    if (!startAt) return setSchedMsg("Pick a start date & time.");
    setScheduling(true);
    try {
      const ids = drafts.filter((d) => selected.has(d.id)).map((d) => d.id);
      const r = await schedulePosts(ids, new Date(startAt).toISOString(), gapHours);
      setSchedMsg(`Scheduled ${r.scheduled} — one every ${gapHours}h from ${new Date(startAt).toLocaleString("en-IN")}.`);
      setSelected(new Set());
      await reload();
    } catch (e) {
      setSchedMsg(e instanceof Error ? e.message : "Schedule failed");
    } finally {
      setScheduling(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold">News Posts</h2>
        <div className="flex gap-2">
          <button
            onClick={() => setShowSched((v) => !v)}
            className="rounded-xl border border-border px-4 py-2 text-sm font-bold text-accent transition-colors hover:border-accent"
          >
            Schedule drafts
          </button>
          <Link
            href="/admin/new"
            className="rounded-xl bg-accent px-4 py-2 text-sm font-bold text-onaccent transition-colors hover:bg-blue"
          >
            + New post
          </Link>
        </div>
      </div>

      {showSched && (
        <div className="space-y-3 rounded-2xl border border-accent/40 bg-surface2 p-4">
          <div className="text-sm font-bold">Bulk schedule — drip drafts out</div>
          <p className="text-xs text-muted">
            Write posts as <b>drafts</b>, select them here, pick a start time + gap, and they auto-publish sequentially.
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-subtle">Start at</label>
              <input
                type="datetime-local"
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
                className="rounded-lg border border-border bg-surface px-3 py-2 text-sm text-fg"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-subtle">Gap (hours)</label>
              <input
                type="number"
                min={1}
                value={gapHours}
                onChange={(e) => setGapHours(Math.max(1, Number(e.target.value) || 24))}
                className="w-24 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-fg"
              />
            </div>
            <button
              onClick={runSchedule}
              disabled={scheduling}
              className="rounded-xl bg-accent px-5 py-2 text-sm font-bold text-onaccent transition-colors hover:bg-blue disabled:opacity-50"
            >
              {scheduling ? "Scheduling…" : `Schedule ${selected.size} draft${selected.size === 1 ? "" : "s"}`}
            </button>
          </div>
          {schedMsg && <p className="text-xs text-subtle">{schedMsg}</p>}

          <div className="max-h-64 overflow-y-auto rounded-xl border border-border">
            {drafts.length === 0 ? (
              <p className="p-3 text-xs text-muted">No drafts to schedule — create posts with “Save draft” first.</p>
            ) : (
              drafts.map((d) => (
                <label
                  key={d.id}
                  className="flex cursor-pointer items-center gap-2 border-b border-border px-3 py-2 text-sm last:border-0 hover:bg-surface"
                >
                  <input type="checkbox" checked={selected.has(d.id)} onChange={() => toggle(d.id)} />
                  <span className="truncate">{d.title || "(untitled)"}</span>
                  <span className="ml-auto shrink-0 text-[10px] uppercase text-muted">{d.lang}</span>
                </label>
              ))
            )}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-border bg-surface2 p-2">
        {err && <p className="p-4 text-sm text-pink">{err}</p>}
        {!posts && !err && <p className="p-4 text-sm text-muted">Loading…</p>}
        {posts && posts.length === 0 && <p className="p-4 text-sm text-muted">No posts yet. Create one →</p>}
        {posts?.map((p) => (
          <Link
            key={p.id}
            href={`/admin/edit/${p.id}`}
            className="flex items-center justify-between gap-3 rounded-xl px-4 py-3 transition-colors hover:bg-surface"
          >
            <div className="min-w-0">
              <div className="truncate font-semibold">{p.title || "(untitled)"}</div>
              <div className="text-xs text-muted">
                {formatDate(p.publishedAt || p.updatedAt)}
                {p.category && <> · {p.category}</>}
              </div>
            </div>
            {(() => {
              const sched = p.status === "published" && !!p.publishedAt && new Date(p.publishedAt) > new Date();
              return (
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    sched
                      ? "bg-yellow/20 text-yellow"
                      : p.status === "published"
                        ? "bg-green/20 text-green"
                        : "border border-border text-muted"
                  }`}
                >
                  {sched ? "SCHEDULED" : p.status === "published" ? "PUBLISHED" : "DRAFT"}
                </span>
              );
            })()}
          </Link>
        ))}
      </div>
    </div>
  );
}

function OffersTab() {
  const [filter, setFilter] = useState<"pending" | "approved" | "rejected">("pending");
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setOffers(null);
      setErr(null);
      adminGetOffers(filter)
        .then(setOffers)
        .catch((e) => setErr(e instanceof Error ? e.message : "Failed to load"));
    });
    return () => cancelAnimationFrame(id);
  }, [filter]);

  async function act(id: string, status: "approved" | "rejected") {
    setBusy(id);
    try {
      await adminUpdateOffer(id, status);
      setOffers((prev) => prev?.filter((o) => o.id !== id) ?? []);
    } catch {
      setErr("Action failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold">User Submitted Offers</h2>
        <div className="flex gap-1">
          {(["pending", "approved", "rejected"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition-colors ${
                filter === s ? "bg-accent text-onaccent" : "border border-border hover:border-accent"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {err && <p className="text-sm text-pink">{err}</p>}
      {!offers && !err && <p className="text-sm text-muted animate-pulse">Loading…</p>}
      {offers?.length === 0 && <p className="py-6 text-center text-sm text-muted">No {filter} offers.</p>}

      <div className="space-y-3">
        {offers?.map((o) => (
          <div key={o.id} className="rounded-xl border border-border bg-surface2 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold">{o.title}</div>
                <div className="mt-0.5 text-xs font-semibold text-accent">{o.discountText}</div>
                <div className="mt-1.5 flex flex-wrap gap-x-3 text-xs text-muted">
                  <span>{o.merchant}</span>
                  {o.bank && <span>· {o.bank}</span>}
                  {o.validUntil && <span>· Till {o.validUntil}</span>}
                  {o.submittedByEmail && <span>· {o.submittedByEmail}</span>}
                </div>
              </div>
              {filter === "pending" && (
                <div className="flex shrink-0 gap-2">
                  <button
                    onClick={() => act(o.id, "approved")}
                    disabled={busy === o.id}
                    className="rounded-lg bg-green/15 px-3 py-1.5 text-xs font-bold text-green hover:bg-green/30 disabled:opacity-50"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => act(o.id, "rejected")}
                    disabled={busy === o.id}
                    className="rounded-lg bg-pink/10 px-3 py-1.5 text-xs font-bold text-pink hover:bg-pink/20 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
