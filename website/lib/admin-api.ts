/*
 * Admin API client — all calls go through authedFetch (Bearer). Backend enforces
 * requireAdmin / requireSuperAdmin; this is just the typed client.
 */
import { authedFetch } from "./auth";
import type { Post, PostLang } from "./posts";

export type AdminPostInput = {
  title: string;
  excerpt?: string;
  coverImage?: string;
  content: string;
  category?: string;
  status: "draft" | "published";
  slug?: string;
  lang?: PostLang;
  translationGroup?: string;
  /** ISO timestamp. Future value = scheduled (auto-goes-live at that time). */
  publishedAt?: string | null;
};

export type ScheduleResult = {
  scheduled: number;
  posts: { id: string; slug: string; title: string; publishedAt: string }[];
};

export type AdminListResponse = {
  superAdmins: string[];
  admins: { email: string; addedBy: string; createdAt: string }[];
};

export type AdminRange = "today" | "7d" | "30d" | "all";

export type AdminStatsResponse = {
  range: AdminRange;
  sinceIso: string;
  totalUsers: number;
  newTodayIst: number;
  newNonOwnerTodayIst: number;
  activeTodayIst: number;
  activeNonOwnerTodayIst: number;
  paidUsers: number;
  subscribersTotal: number;
  pendingOffers: number;
  traffic: {
    visitors: number;
    pageViews: number;
    totalEvents: number;
    rangeNewUsers: number;
    rangeNewNonOwnerUsers: number;
    rangeActiveUsers: number;
    rangeActiveNonOwnerUsers: number;
    totalSyncedCards: number;
    activeSubsCount: number;
    reviewsTotal: number;
    pendingOffers: number;
  };
  revenue: {
    rangeInr: number;
    allTimeInr: number;
    paidPaymentsCount: number;
    rangePaidCount: number;
  };
  funnel: {
    pageViews: number;
    toolInteractions: number;
    aiQueries: number;
    pricingViews: number;
    signInStarts: number;
    signIns: number;
    checkoutOpens: number;
    purchases: number;
    affiliateClicks: number;
    notifySubmits: number;
  };
  dailySeries: {
    date: string;
    label: string;
    visitors: number;
    pageViews: number;
    signups: number;
  }[];
  topPages: { path: string; views: number; visitors: number }[];
  topSources: { source: string; views: number; visitors: number }[];
  countries: { country: string; views: number; visitors: number }[];
  devices: { device: string; views: number; visitors: number }[];
  topEvents: { eventName: string; count: number; visitors: number }[];
  recentEvents: AdminEvent[];
  recentPayments: {
    id: string;
    userLabel: string;
    isOwner: boolean;
    amountInr: number;
    status: string;
    rzpPaymentId: string;
    createdAt: string;
  }[];
  recentUsers: {
    id: string;
    label: string;
    isOwner: boolean;
    plan: string;
    cardsCount: number;
    emailReports: boolean;
    createdAt: string;
    updatedAt: string;
  }[];
};

async function jsonOrThrow(res: Response) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

// ---- Posts ----
export async function adminListPosts(): Promise<Post[]> {
  const data = await jsonOrThrow(await authedFetch("/admin/posts"));
  return data.posts ?? [];
}

export async function adminGetPost(id: string): Promise<Post> {
  const data = await jsonOrThrow(await authedFetch(`/admin/posts/${id}`));
  return data.post;
}

export async function adminCreatePost(input: AdminPostInput): Promise<Post> {
  const data = await jsonOrThrow(
    await authedFetch("/admin/posts", { method: "POST", body: JSON.stringify(input) })
  );
  return data.post;
}

export async function adminUpdatePost(id: string, input: AdminPostInput): Promise<Post> {
  const data = await jsonOrThrow(
    await authedFetch(`/admin/posts/${id}`, { method: "PUT", body: JSON.stringify(input) })
  );
  return data.post;
}

export async function adminDeletePost(id: string): Promise<void> {
  await jsonOrThrow(await authedFetch(`/admin/posts/${id}`, { method: "DELETE" }));
}

/** Bulk-schedule drafts → publish one every `intervalHours` starting at `startAt` (ISO). */
export async function schedulePosts(
  ids: string[],
  startAt: string,
  intervalHours = 24,
): Promise<ScheduleResult> {
  return jsonOrThrow(
    await authedFetch("/admin/posts/schedule", {
      method: "POST",
      body: JSON.stringify({ ids, startAt, intervalHours }),
    })
  );
}

// ---- Admin stats ----
export async function adminGetStats(range: AdminRange = "7d"): Promise<AdminStatsResponse> {
  const data = await jsonOrThrow(await authedFetch(`/admin/stats?range=${encodeURIComponent(range)}`));
  return data.stats;
}

// ---- Admin allowlist (super-admin only) ----
export async function listAdmins(): Promise<AdminListResponse> {
  return jsonOrThrow(await authedFetch("/admin/admins"));
}

export async function addAdmin(email: string): Promise<void> {
  await jsonOrThrow(
    await authedFetch("/admin/admins", { method: "POST", body: JSON.stringify({ email }) })
  );
}

export async function removeAdmin(email: string): Promise<void> {
  await jsonOrThrow(
    await authedFetch(`/admin/admins/${encodeURIComponent(email)}`, { method: "DELETE" })
  );
}

// ---- Event log, people and journeys (admin only) ----
export type AdminEvent = {
  id: string;
  eventName: string;
  path: string;
  country: string;
  device: string;
  referrer: string;
  utmSource: string;
  sessionId: string;
  visitorId?: string;
  userId?: string | null;
  userEmail?: string | null;
  mode?: "guest" | "signed_in";
  params: Record<string, unknown>;
  createdAt: string;
  matchedBy?: "user" | "signup_time";
};

export type AdminPerson = {
  id: string;
  email: string;
  name: string;
  plan: string;
  cardsCount: number;
  eventsCount: number;
  devicesCount: number;
  lastEventAt: string | null;
  emailReports: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AdminGuest = {
  visitorId: string;
  firstSeen: string;
  lastSeen: string;
  firstPath: string;
  firstReferrer: string;
  firstUtm: string;
  country: string;
  device: string;
  visits: number;
  eventsCount: number;
  userId: string | null;
  userEmail: string | null;
  mergedAt: string | null;
};

export async function adminListEvents(q: { limit?: number; before?: string; userId?: string; visitorId?: string; event?: string } = {}): Promise<AdminEvent[]> {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== "") p.set(k, String(v));
  const data = await jsonOrThrow(await authedFetch(`/admin/events?${p.toString()}`));
  return data.events ?? [];
}

export async function adminListPeople(): Promise<AdminPerson[]> {
  const data = await jsonOrThrow(await authedFetch("/admin/users"));
  return data.users ?? [];
}

export async function adminListGuests(includeMerged = false): Promise<AdminGuest[]> {
  const data = await jsonOrThrow(await authedFetch(`/admin/guests?limit=1000${includeMerged ? "&all=1" : ""}`));
  return data.guests ?? [];
}

export async function adminUserTimeline(id: string): Promise<{ user: AdminPerson; signupSessionCount: number; deviceIds: string[]; events: AdminEvent[] }> {
  return jsonOrThrow(await authedFetch(`/admin/users/${encodeURIComponent(id)}/timeline`));
}

export async function adminGuestTimeline(visitorId: string): Promise<{ guest: AdminGuest; events: AdminEvent[] }> {
  return jsonOrThrow(await authedFetch(`/admin/guests/${encodeURIComponent(visitorId)}/timeline`));
}
