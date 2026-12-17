/*
 * JSON-file user store — default driver (zero setup).
 * backend/data/users.json mein users array. Dev/MVP ke liye perfect:
 * koi DB install nahi, turant chal jaata hai, data restart ke baad bhi rehta hai.
 *
 * NOTE: full card number / CVV yahan bhi kabhi store nahi (plan ka core principle).
 * Production scale ke liye Postgres driver use karo (DATABASE_URL set karke).
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const FILE = path.join(DATA_DIR, 'users.json');

let cache = null; // { users: [...] }

function load() {
  if (cache) return cache;
  try {
    cache = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    if (!Array.isArray(cache.users)) cache = { users: [] };
  } catch {
    cache = { users: [] }; // file nahi hai / corrupt -> fresh
  }
  if (!cache.cardsByUser || typeof cache.cardsByUser !== 'object') cache.cardsByUser = {};
  if (!Array.isArray(cache.payments)) cache.payments = [];
  if (!Array.isArray(cache.subscriptions)) cache.subscriptions = [];
  if (!Array.isArray(cache.posts)) cache.posts = [];
  if (!Array.isArray(cache.admins)) cache.admins = [];
  if (!Array.isArray(cache.reviews)) cache.reviews = [];
  if (!Array.isArray(cache.pointsLedger)) cache.pointsLedger = [];
  if (!Array.isArray(cache.transactions)) cache.transactions = [];
  if (!Array.isArray(cache.offers))            cache.offers = [];
  if (!Array.isArray(cache.watchlist))         cache.watchlist = [];
  if (!Array.isArray(cache.notifications))     cache.notifications = [];
  if (!Array.isArray(cache.cardChanges))       cache.cardChanges = [];
  if (!Array.isArray(cache.launchSubscribers)) cache.launchSubscribers = [];
  if (!Array.isArray(cache.analyticsEvents))   cache.analyticsEvents = [];
  return cache;
}

function persist() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(cache, null, 2));
}

async function init() {
  load();
  persist(); // ensure file + data dir exist
}

// Google se aaya user — pehli baar ho to banao, warna profile refresh karo.
async function upsertByGoogleId({ googleId, email, name, picture }) {
  load();
  const now = new Date().toISOString();
  let u = cache.users.find((x) => x.googleId === googleId);
  const existed = !!u;
  if (u) {
    u.email = email;
    u.name = name;
    u.picture = picture;
    u.updatedAt = now;
  } else {
    u = {
      id: crypto.randomUUID(),
      googleId,
      email,
      name,
      picture,
      plan: 'free', // naya user hamesha free
      createdAt: now,
      updatedAt: now,
    };
    cache.users.push(u);
  }
  persist();
  const out = applyPlanExpiry(u);
  out.isNew = !existed;
  return out;
}

function referralCodeOf(id) {
  return id ? id.replace(/-/g, '').slice(0, 8).toUpperCase() : null;
}

// Points-granted Premium (planUntil set) expires; subscription/free keep planUntil null.
// Always returns a copy with computed referralCode (callers don't mutate the read result).
function applyPlanExpiry(u) {
  if (!u) return u;
  const out = { ...u, referralCode: referralCodeOf(u.id) };
  const expired = out.planUntil && new Date(out.planUntil) < new Date();
  return expired ? { ...out, plan: 'free', planUntil: null } : out;
}

async function findById(id) {
  load();
  return applyPlanExpiry(cache.users.find((x) => x.id === id) || null);
}

async function findByReferralCode(code) {
  load();
  if (!code) return null;
  const c = String(code).toUpperCase();
  return applyPlanExpiry(cache.users.find((x) => referralCodeOf(x.id) === c) || null);
}

// Phase 9 (payment) ke liye ready — plan free/premium toggle.
async function updatePlan(id, plan) {
  load();
  const u = cache.users.find((x) => x.id === id);
  if (!u) return null;
  u.plan = plan;
  u.updatedAt = new Date().toISOString();
  persist();
  return applyPlanExpiry(u);
}

// Grant N days of a plan via points redemption — stacks from the later of current expiry or now.
async function redeemPlanDays(id, plan, days) {
  load();
  const u = cache.users.find((x) => x.id === id);
  if (!u) return null;
  const base = u.planUntil && new Date(u.planUntil) > new Date() ? new Date(u.planUntil) : new Date();
  base.setDate(base.getDate() + Number(days));
  u.plan = plan;
  u.planUntil = base.toISOString();
  u.updatedAt = new Date().toISOString();
  persist();
  return applyPlanExpiry(u);
}

async function updateEmailPrefs(id, enabled) {
  load();
  const u = cache.users.find((x) => x.id === id);
  if (!u) return null;
  u.emailReports = !!enabled;
  u.updatedAt = new Date().toISOString();
  persist();
  return u;
}

async function listPremiumEmailUsers() {
  load();
  return cache.users.filter((u) => (u.plan === 'premium' || u.plan === 'pro') && u.emailReports);
}

// ---- Cards (synced wallet) ----
async function listCards(userId) {
  load();
  return cache.cardsByUser[userId] || [];
}

async function replaceCards(userId, cards) {
  load();
  cache.cardsByUser[userId] = cards;
  persist();
  return cache.cardsByUser[userId];
}

// ---- Payments (premium upgrade) ----
async function createPayment(userId, linkId, amount, kind = 'premium') {
  load();
  const now = new Date().toISOString();
  const p = { id: crypto.randomUUID(), userId, linkId, paymentId: null, amount, kind, status: 'created', createdAt: now, updatedAt: now };
  cache.payments.push(p);
  persist();
  return p;
}

async function findPendingPayments(userId, limit = 5) {
  load();
  return cache.payments
    .filter((p) => p.userId === userId && p.status === 'created')
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)) // newest first
    .slice(0, limit);
}

async function countPaidPayments(kind) {
  load();
  return cache.payments.filter((p) => p.status === 'paid' && (p.kind || 'premium') === kind).length;
}

async function setLifetimePremium(id) {
  load();
  const u = cache.users.find((x) => x.id === id);
  if (!u) return null;
  if (u.plan !== 'pro') u.plan = 'premium';
  u.planUntil = null;
  u.updatedAt = new Date().toISOString();
  persist();
  return applyPlanExpiry(u);
}

async function markPaymentPaid(id, paymentId) {
  load();
  const p = cache.payments.find((x) => x.id === id);
  if (!p) return null;
  p.status = 'paid';
  p.paymentId = paymentId;
  p.updatedAt = new Date().toISOString();
  persist();
  return p;
}

// ---- Subscriptions (recurring + trial) ----
async function createSubscription(userId, subId, plan, kind = 'standard') {
  load();
  const now = new Date().toISOString();
  const s = { id: crypto.randomUUID(), userId, subId, plan, kind, status: 'created', createdAt: now, updatedAt: now };
  cache.subscriptions.push(s);
  persist();
  return s;
}

async function listAllSubscriptions() {
  load();
  return cache.subscriptions.map((s) => ({ kind: 'standard', ...s }));
}

async function setSubscriptionStatus(subId, status) {
  load();
  const s = cache.subscriptions.find((x) => x.subId === subId);
  if (s) { s.status = status; s.updatedAt = new Date().toISOString(); persist(); }
}

async function countFounderSubscriptions() {
  load();
  return cache.subscriptions.filter((s) => s.kind === 'founder' && ['authenticated', 'active', 'pending'].includes(s.status)).length;
}

async function recordSubscriptionCharge({ userId, subId, paymentId, amount, paidAt, kind }) {
  load();
  if (!paymentId || cache.payments.some((p) => p.paymentId === paymentId)) return false;
  const at = paidAt || new Date().toISOString();
  cache.payments.push({ id: crypto.randomUUID(), userId, subId, linkId: null, paymentId, amount: Math.round(Number(amount) || 0), kind: kind || 'subscription', status: 'paid', createdAt: at, updatedAt: at });
  persist();
  return true;
}

async function findPendingSubscriptions(userId, limit = 5) {
  load();
  return cache.subscriptions
    .filter((s) => s.userId === userId && s.status === 'created')
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, limit);
}

async function markSubscriptionActive(subId) {
  load();
  const s = cache.subscriptions.find((x) => x.subId === subId);
  if (!s) return null;
  s.status = 'active';
  s.updatedAt = new Date().toISOString();
  persist();
  return s;
}

// ---- Card Catalog (dev fallback — reads bundled cards.json) ----
const CARDS_JSON_PATH = path.join(__dirname, '..', '..', '..', '..', 'data', 'cards.json');

async function listCatalog() {
  try {
    const db = JSON.parse(fs.readFileSync(CARDS_JSON_PATH, 'utf8'));
    return db.cards || [];
  } catch {
    return [];
  }
}

async function countCatalog() {
  return 1; // always positive so auto-seed is skipped for json driver
}

async function upsertCard() { /* no-op — json driver mein seeding nahi hoti */ }
async function deleteNotInCatalog() { return 0; /* no-op */ }

// ---- Posts (news/blog) ----
async function listPublishedPosts({ limit = 50, offset = 0 } = {}) {
  load();
  const nowIso = new Date().toISOString();
  return cache.posts
    .filter((p) => p.status === 'published' && (!p.publishedAt || p.publishedAt <= nowIso))
    .sort((a, b) => {
      const ad = a.publishedAt || a.createdAt || '';
      const bd = b.publishedAt || b.createdAt || '';
      return ad < bd ? 1 : -1; // newest first
    })
    .slice(offset, offset + limit);
}

async function listAllPosts() {
  load();
  return [...cache.posts].sort((a, b) => ((a.updatedAt || '') < (b.updatedAt || '') ? 1 : -1));
}

async function getPostBySlug(slug) {
  load();
  return cache.posts.find((p) => p.slug === slug) || null;
}

async function getPostById(id) {
  load();
  return cache.posts.find((p) => p.id === id) || null;
}

async function createPost(p) {
  load();
  const now = new Date().toISOString();
  const post = {
    id: crypto.randomUUID(),
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt || '',
    coverImage: p.coverImage || '',
    content: p.content,
    category: p.category || '',
    authorId: p.authorId || null,
    authorName: p.authorName || '',
    status: p.status || 'draft',
    lang: p.lang || 'hinglish',
    translationGroup: p.translationGroup || null,
    publishedAt: p.publishedAt || (p.status === 'published' ? now : null),
    createdAt: now,
    updatedAt: now,
  };
  cache.posts.push(post);
  persist();
  return post;
}

async function listTranslations(translationGroup, excludeSlug) {
  load();
  if (!translationGroup) return [];
  const nowIso = new Date().toISOString();
  return cache.posts
    .filter((p) => p.translationGroup === translationGroup && p.status === 'published'
      && (!p.publishedAt || p.publishedAt <= nowIso) && p.slug !== excludeSlug)
    .map((p) => ({ slug: p.slug, title: p.title, lang: p.lang || 'hinglish' }));
}

async function updatePost(id, patch) {
  load();
  const p = cache.posts.find((x) => x.id === id);
  if (!p) return null;
  if (patch.title !== undefined) p.title = patch.title;
  if (patch.excerpt !== undefined) p.excerpt = patch.excerpt;
  if (patch.coverImage !== undefined) p.coverImage = patch.coverImage;
  if (patch.content !== undefined) p.content = patch.content;
  if (patch.category !== undefined) p.category = patch.category;
  if (patch.lang !== undefined) p.lang = patch.lang;
  if (patch.translationGroup !== undefined) p.translationGroup = patch.translationGroup;
  if (patch.publishedAt) p.publishedAt = patch.publishedAt; // reschedule
  if (patch.status !== undefined) {
    p.status = patch.status;
    if (patch.status === 'published' && !p.publishedAt) p.publishedAt = new Date().toISOString();
  }
  p.updatedAt = new Date().toISOString();
  persist();
  return p;
}

async function deletePost(id) {
  load();
  const idx = cache.posts.findIndex((x) => x.id === id);
  if (idx < 0) return false;
  cache.posts.splice(idx, 1);
  persist();
  return true;
}

// ---- Admins (allowlist) ----
async function listAdmins() {
  load();
  return cache.admins.map((a) => ({ email: a.email, addedBy: a.addedBy || '', createdAt: a.createdAt }));
}

async function hasAdmin(email) {
  load();
  return cache.admins.some((a) => a.email === email);
}

async function addAdmin(email, addedBy) {
  load();
  if (!cache.admins.some((a) => a.email === email)) {
    cache.admins.push({ email, addedBy: addedBy || '', createdAt: new Date().toISOString() });
    persist();
  }
  return { email, addedBy: addedBy || '' };
}

async function removeAdmin(email) {
  load();
  const idx = cache.admins.findIndex((a) => a.email === email);
  if (idx < 0) return false;
  cache.admins.splice(idx, 1);
  persist();
  return true;
}

// ---- Reviews ----
async function listReviewsForCard(cardId) {
  load();
  return cache.reviews
    .filter((r) => r.cardId === cardId)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

// Recent reviews across all cards (for pricing-page social proof).
async function listRecentReviews(limit = 6) {
  load();
  return [...cache.reviews]
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, Math.min(Number(limit) || 6, 20));
}

async function upsertReview({ cardId, userId, userName, userPicture, userPlan, rating, title, body }) {
  load();
  const now = new Date().toISOString();
  const idx = cache.reviews.findIndex((r) => r.cardId === cardId && r.userId === userId);
  const review = {
    id: idx >= 0 ? cache.reviews[idx].id : crypto.randomUUID(),
    cardId, userId, userName: userName || '', userPicture: userPicture || '',
    userPlan: userPlan || 'free', rating, title: title || '', body: body || '',
    createdAt: idx >= 0 ? cache.reviews[idx].createdAt : now,
    updatedAt: now,
  };
  if (idx >= 0) cache.reviews[idx] = review;
  else cache.reviews.push(review);
  persist();
  return review;
}

async function removeReview(cardId, userId) {
  load();
  const idx = cache.reviews.findIndex((r) => r.cardId === cardId && r.userId === userId);
  if (idx < 0) return false;
  cache.reviews.splice(idx, 1);
  persist();
  return true;
}

// ---- Rewards (points ledger) ----
async function awardPoints(userId, { delta, reason, refId = null }) {
  load();
  if (refId != null && cache.pointsLedger.some((p) => p.userId === userId && p.reason === reason && p.refId === refId)) {
    return false; // already credited (idempotent)
  }
  cache.pointsLedger.push({ userId, delta, reason, refId, createdAt: new Date().toISOString() });
  persist();
  return true;
}

async function pointsBalance(userId) {
  load();
  return cache.pointsLedger.filter((p) => p.userId === userId).reduce((s, p) => s + p.delta, 0);
}

async function pointsHistory(userId, limit = 30) {
  load();
  return cache.pointsLedger
    .filter((p) => p.userId === userId)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, Math.min(Number(limit) || 30, 100));
}

async function pointsCheckinDates(userId) {
  load();
  return cache.pointsLedger
    .filter((p) => p.userId === userId && p.reason === 'checkin')
    .map((p) => p.refId)
    .sort()
    .reverse();
}

function earnedByUserMap() {
  const m = {};
  for (const p of cache.pointsLedger) if (p.delta > 0) m[p.userId] = (m[p.userId] || 0) + p.delta;
  return m;
}

async function pointsLeaderboard(limit = 10) {
  load();
  const earned = earnedByUserMap();
  return Object.entries(earned)
    .map(([id, e]) => {
      const u = cache.users.find((x) => x.id === id) || {};
      return { id, name: (u.name || 'CardWiz user').split(' ')[0], picture: u.picture, plan: u.plan, earned: e };
    })
    .sort((a, b) => b.earned - a.earned)
    .slice(0, Math.min(Number(limit) || 10, 50));
}

async function pointsRank(userId) {
  load();
  const earned = earnedByUserMap();
  const mine = earned[userId] || 0;
  const rank = Object.values(earned).filter((e) => e > mine).length + 1;
  return { rank, earned: mine };
}

// ---- Transactions ----
async function createTransaction({ userId, cardId, date, merchant, amount, category, source }) {
  load();
  const txn = {
    id: crypto.randomUUID(), userId, cardId: cardId || null,
    date, merchant: merchant || '', amount: Number(amount),
    category, source: source || 'manual', createdAt: new Date().toISOString(),
  };
  cache.transactions.push(txn);
  persist();
  return txn;
}

async function listTransactions(userId, { from, to } = {}) {
  load();
  return cache.transactions
    .filter((t) => {
      if (t.userId !== userId) return false;
      if (from && t.date < from) return false;
      if (to   && t.date > to)   return false;
      return true;
    })
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

async function countTransactions(userId) {
  load();
  return cache.transactions.filter((t) => t.userId === userId).length;
}

async function deleteTransaction(id, userId) {
  load();
  const idx = cache.transactions.findIndex((t) => t.id === id && t.userId === userId);
  if (idx < 0) return false;
  cache.transactions.splice(idx, 1);
  persist();
  return true;
}

// ---- Offers ----
async function createOffer({ merchant, bank, cardId, title, discountText, validUntil, submittedBy, submittedByEmail }) {
  load();
  const offer = {
    id: crypto.randomUUID(),
    merchant, bank: bank || null, cardId: cardId || null,
    title, discountText, validUntil: validUntil || null,
    submittedBy: submittedBy || null, submittedByEmail: submittedByEmail || null,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  cache.offers.push(offer);
  persist();
  return offer;
}

async function listOffers({ status = 'approved', bank, cardId, limit = 50 } = {}) {
  load();
  return cache.offers
    .filter((o) => {
      if (o.status !== status) return false;
      if (bank   && o.bank   !== bank)   return false;
      if (cardId && o.cardId !== cardId) return false;
      return true;
    })
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, limit);
}

async function updateOfferStatus(id, status) {
  load();
  const offer = cache.offers.find((o) => o.id === id);
  if (!offer) return null;
  offer.status = status;
  persist();
  return offer;
}

async function updateOfferContent(id, { title, discountText, merchant }) {
  load();
  const offer = cache.offers.find((o) => o.id === id);
  if (!offer) return null;
  offer.title = title;
  offer.discountText = discountText;
  if (merchant) offer.merchant = merchant;
  persist();
  return offer;
}

async function countOffersByUser(userId, sinceMs) {
  load();
  const since = new Date(sinceMs).toISOString();
  return cache.offers.filter((o) => o.submittedBy === userId && o.createdAt > since).length;
}

// ---- Watchlist ----
async function addWatchword(userId, keyword) {
  load();
  const kw = keyword.toLowerCase();
  if (!cache.watchlist.find((e) => e.userId === userId && e.keyword === kw)) {
    cache.watchlist.push({ userId, keyword: kw, createdAt: new Date().toISOString() });
    persist();
  }
}

async function removeWatchword(userId, keyword) {
  load();
  const kw = keyword.toLowerCase();
  cache.watchlist = cache.watchlist.filter((e) => !(e.userId === userId && e.keyword === kw));
  persist();
}

async function listWatchwords(userId) {
  load();
  return cache.watchlist.filter((e) => e.userId === userId).map((e) => e.keyword);
}

async function countWatchwords(userId) {
  load();
  return cache.watchlist.filter((e) => e.userId === userId).length;
}

async function listAllWatchwords() {
  load();
  return cache.watchlist.map((e) => ({ userId: e.userId, keyword: e.keyword }));
}

// ---- Notifications ----
async function listUserIdsWithCard(cardId) {
  load();
  return Object.entries(cache.cardsByUser || {})
    .filter(([, list]) => (list || []).some((c) => c.cardId === cardId))
    .map(([uid]) => uid);
}

async function addCardChange({ cardId, cardName, summary, hasCut, verified }) {
  load();
  const row = { id: crypto.randomUUID(), cardId, cardName, summary, hasCut: !!hasCut, verified: verified || null, createdAt: new Date().toISOString() };
  cache.cardChanges.push(row);
  persist();
  return row;
}

async function listCardChanges(limit = 50) {
  load();
  return [...cache.cardChanges].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, limit);
}

async function createNotification(userId, message, link) {
  load();
  const notif = {
    id: crypto.randomUUID(),
    userId, message, link: link || null,
    read: false,
    createdAt: new Date().toISOString(),
  };
  cache.notifications.push(notif);
  persist();
  return notif;
}

async function listNotifications(userId, limit = 20) {
  load();
  return cache.notifications
    .filter((n) => n.userId === userId)
    .sort((a, b) => {
      if (a.read !== b.read) return a.read ? 1 : -1;
      return a.createdAt < b.createdAt ? 1 : -1;
    })
    .slice(0, limit);
}

async function markAllNotificationsRead(userId) {
  load();
  let changed = false;
  for (const n of cache.notifications) {
    if (n.userId === userId && !n.read) { n.read = true; changed = true; }
  }
  if (changed) persist();
}

// ---- Launch waitlist ----
async function addLaunchSubscriber(email) {
  load();
  const e = email.toLowerCase();
  if (cache.launchSubscribers.find((s) => s.email === e)) return false; // already subscribed
  cache.launchSubscribers.push({ email: e, createdAt: new Date().toISOString() });
  persist();
  return true;
}

async function countLaunchSubscribers() {
  load();
  return cache.launchSubscribers.length;
}

function istDateKey(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

function rangeSinceMs(range = '7d') {
  const now = Date.now();
  if (range === 'all') return 0;
  if (range === 'today') {
    const istNow = new Date(now + 19800000);
    return Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate()) - 19800000;
  }
  return now - (range === '30d' ? 30 : 7) * 86400000;
}

function normSrc(utmSource, referrer) {
  const s = String(utmSource || '').trim();
  if (s) return s.slice(0, 64);
  const r = String(referrer || '').trim();
  if (!r) return 'direct';
  try {
    return new URL(r).hostname.replace(/^www\./, '').slice(0, 64) || 'direct';
  } catch {
    return r.slice(0, 64);
  }
}

async function recordAnalyticsEvent(entry = {}) {
  load();
  const eventName = String(entry.eventName || '').trim().slice(0, 64);
  if (!eventName) return false;
  const utm = entry.utm && typeof entry.utm === 'object' ? entry.utm : {};
  cache.analyticsEvents.push({
    id: crypto.randomUUID(),
    eventName,
    path: String(entry.path || '/').slice(0, 240),
    sessionId: String(entry.sessionId || '').slice(0, 96),
    referrer: String(entry.referrer || '').slice(0, 240),
    utmSource: String(utm.source || utm.utm_source || '').slice(0, 64),
    utmMedium: String(utm.medium || utm.utm_medium || '').slice(0, 64),
    utmCampaign: String(utm.campaign || utm.utm_campaign || '').slice(0, 80),
    device: String(entry.device || 'unknown').slice(0, 32),
    country: String(entry.country || 'XX').toUpperCase().slice(0, 8),
    params: entry.params && typeof entry.params === 'object' ? entry.params : {},
    visitorId: String(entry.visitorId || '').slice(0, 96),
    userId: entry.userId ? String(entry.userId) : null,
    mode: entry.userId ? 'signed_in' : 'guest',
    createdAt: jsonClientTs(entry.clientTs) || new Date().toISOString(),
  });
  const ev = cache.analyticsEvents[cache.analyticsEvents.length - 1];
  if (ev.visitorId) {
    if (!cache.guests || typeof cache.guests !== 'object') cache.guests = {};
    const g = cache.guests[ev.visitorId];
    if (!g) {
      cache.guests[ev.visitorId] = {
        visitorId: ev.visitorId, firstSeen: ev.createdAt, lastSeen: ev.createdAt, firstPath: ev.path,
        firstReferrer: ev.referrer, firstUtm: ev.utmSource, country: ev.country, device: ev.device,
        visits: 1, lastSessionId: ev.sessionId, eventsCount: 1, userId: ev.userId || null,
        mergedAt: ev.userId ? ev.createdAt : null,
      };
    } else {
      g.lastSeen = ev.createdAt;
      g.eventsCount += 1;
      if (g.lastSessionId !== ev.sessionId) { g.visits += 1; g.lastSessionId = ev.sessionId; }
      g.country = ev.country; g.device = ev.device;
      if (!g.userId && ev.userId) { g.userId = ev.userId; g.mergedAt = ev.createdAt; }
    }
  }
  if (ev.userId) {
    for (const e of cache.analyticsEvents) {
      if (e.userId) continue;
      if ((ev.visitorId && e.visitorId === ev.visitorId) || (ev.sessionId && e.sessionId === ev.sessionId)) e.userId = ev.userId;
    }
  }
  // Local dev store only; production (Postgres) keeps every event.
  if (cache.analyticsEvents.length > 50000) {
    cache.analyticsEvents = cache.analyticsEvents.slice(-50000);
  }
  persist();
  return true;
}

function jsonClientTs(v) {
  if (!v) return null;
  const t = new Date(v).getTime();
  if (Number.isNaN(t)) return null;
  const now = Date.now();
  if (t > now + 60_000 || t < now - 7 * 86_400_000) return null;
  return new Date(t).toISOString();
}

function jsonEventOut(e) {
  load();
  const u = e.userId ? cache.users.find((x) => x.id === e.userId) : null;
  return { visitorId: '', userId: null, mode: e.userId ? 'signed_in' : 'guest', ...e, userEmail: u ? u.email : null };
}

async function listAnalyticsEvents({ limit = 200, before = null, userId = null, visitorId = null, eventName = null } = {}) {
  load();
  const lim = Math.max(1, Math.min(1000, Number(limit) || 200));
  return [...(cache.analyticsEvents || [])]
    .filter((e) => (!before || e.createdAt < before)
      && (!userId || e.userId === String(userId))
      && (!visitorId || e.visitorId === String(visitorId))
      && (!eventName || e.eventName === eventName))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, lim)
    .map(jsonEventOut);
}

function jsonGuestOut(g) {
  const u = g.userId ? cache.users.find((x) => x.id === g.userId) : null;
  const { lastSessionId, ...rest } = g;
  return { ...rest, userEmail: u ? u.email : null };
}

async function listGuestsForAdmin({ limit = 500, includeMerged = false } = {}) {
  load();
  return Object.values(cache.guests || {})
    .filter((g) => includeMerged || !g.userId)
    .sort((a, b) => (a.lastSeen < b.lastSeen ? 1 : -1))
    .slice(0, Math.max(1, Math.min(5000, Number(limit) || 500)))
    .map(jsonGuestOut);
}

async function getGuestTimeline(visitorId) {
  load();
  const g = (cache.guests || {})[String(visitorId)];
  if (!g) return null;
  const events = (cache.analyticsEvents || [])
    .filter((e) => e.visitorId === g.visitorId)
    .map(jsonEventOut)
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
  return { guest: jsonGuestOut(g), events };
}

async function listUsersForAdmin() {
  load();
  return [...cache.users]
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map((u) => {
      const devs = new Set(Object.values(cache.guests || {}).filter((g) => g.userId === u.id).map((g) => g.visitorId));
      const evs = (cache.analyticsEvents || []).filter((e) => e.userId === u.id || (e.visitorId && devs.has(e.visitorId)));
      return {
        id: u.id, email: u.email, name: u.name || '', plan: u.plan,
        cardsCount: (cache.cardsByUser[u.id] || []).length,
        eventsCount: evs.length,
        devicesCount: devs.size,
        lastEventAt: evs.length ? evs[evs.length - 1].createdAt : null,
        emailReports: Boolean(u.emailReports),
        createdAt: u.createdAt, updatedAt: u.updatedAt,
      };
    });
}

async function getUserTimeline(userId) {
  load();
  const u = cache.users.find((x) => x.id === String(userId));
  if (!u) return null;
  const created = new Date(u.createdAt).getTime();
  const sids = new Set(
    (cache.analyticsEvents || [])
      .filter((e) => !e.userId && e.sessionId && ['signin', 'signin_success'].includes(e.eventName)
        && Math.abs(new Date(e.createdAt).getTime() - created) <= 3 * 60_000)
      .map((e) => e.sessionId)
  );
  const devices = new Set(Object.values(cache.guests || {}).filter((g) => g.userId === u.id).map((g) => g.visitorId));
  const mine = (e) => e.userId === u.id || (e.visitorId && devices.has(e.visitorId));
  const events = (cache.analyticsEvents || [])
    .filter((e) => mine(e) || (!e.userId && sids.has(e.sessionId)))
    .map((e) => ({ ...jsonEventOut(e), matchedBy: mine(e) ? 'user' : 'signup_time' }))
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
  return {
    user: { id: u.id, email: u.email, name: u.name || '', plan: u.plan, createdAt: u.createdAt, updatedAt: u.updatedAt },
    signupSessionCount: sids.size,
    deviceIds: [...devices],
    events,
  };
}

async function getAdminStats(ownerEmails = [], range = '7d') {
  load();
  const validRange = ['today', '7d', '30d', 'all'].includes(range) ? range : '7d';
  const sinceMs = rangeSinceMs(validRange);
  const sinceIso = new Date(sinceMs).toISOString();
  const owners = new Set(ownerEmails.map((e) => String(e).toLowerCase()));
  const todayKey = istDateKey(new Date().toISOString());
  const users = cache.users || [];
  let newTodayIst = 0;
  let newNonOwnerTodayIst = 0;
  let activeTodayIst = 0;
  let activeNonOwnerTodayIst = 0;
  let rangeNewUsers = 0;
  let rangeNewNonOwnerUsers = 0;
  let rangeActiveUsers = 0;
  let rangeActiveNonOwnerUsers = 0;
  let paidUsers = 0;

  for (const u of users) {
    const isOwner = owners.has(String(u.email || '').toLowerCase());
    if (u.plan === 'premium' || u.plan === 'pro') paidUsers++;
    if (istDateKey(u.createdAt) === todayKey) {
      newTodayIst++;
      if (!isOwner) newNonOwnerTodayIst++;
    }
    if (istDateKey(u.updatedAt) === todayKey) {
      activeTodayIst++;
      if (!isOwner) activeNonOwnerTodayIst++;
    }
    if (new Date(u.createdAt).getTime() >= sinceMs) {
      rangeNewUsers++;
      if (!isOwner) rangeNewNonOwnerUsers++;
    }
    if (new Date(u.updatedAt).getTime() >= sinceMs) {
      rangeActiveUsers++;
      if (!isOwner) rangeActiveNonOwnerUsers++;
    }
  }

  const eventsInRange = (cache.analyticsEvents || []).filter(
    (e) => new Date(e.createdAt).getTime() >= sinceMs
  );
  const pvEvents = eventsInRange.filter((e) => e.eventName === 'page_view');
  const visitorsSet = new Set(eventsInRange.map((e) => e.sessionId).filter(Boolean));

  const funnel = {
    pageViews: pvEvents.length,
    toolInteractions: eventsInRange.filter((e) => ['calc_platform', 'lounge_check', 'compare_add', 'ai_query', 'scorecard_share', 'shop_earn_click'].includes(e.eventName)).length,
    aiQueries: eventsInRange.filter((e) => e.eventName === 'ai_query').length,
    pricingViews: eventsInRange.filter((e) => e.eventName === 'pricing_view').length,
    signInStarts: eventsInRange.filter((e) => ['signin_page_view', 'payment_signin_gate'].includes(e.eventName)).length,
    signIns: eventsInRange.filter((e) => e.eventName === 'signin_success').length,
    checkoutOpens: eventsInRange.filter((e) => ['upgrade_click', 'payment_checkout_opened'].includes(e.eventName)).length,
    purchases: eventsInRange.filter((e) => e.eventName === 'payment_success').length,
    affiliateClicks: eventsInRange.filter((e) => ['affiliate_outbound_click', 'shop_earn_click'].includes(e.eventName)).length,
    notifySubmits: eventsInRange.filter((e) => e.eventName === 'notify_submit').length,
  };

  // Last 14 IST days
  const dailySeries = [];
  for (let i = 13; i >= 0; i--) {
    const dt = new Date(Date.now() - i * 86400000);
    const dk = istDateKey(dt.toISOString());
    const label = dt.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short' });
    const dayEv = (cache.analyticsEvents || []).filter((e) => istDateKey(e.createdAt) === dk);
    const dayPv = dayEv.filter((e) => e.eventName === 'page_view');
    const dayVis = new Set(dayEv.map((e) => e.sessionId).filter(Boolean));
    const daySignups = users.filter((u) => !owners.has(String(u.email || '').toLowerCase()) && istDateKey(u.createdAt) === dk).length;
    dailySeries.push({ date: dk, label, visitors: dayVis.size, pageViews: dayPv.length, signups: daySignups });
  }

  const groupSessions = (arr, keyFn) => {
    const m = new Map();
    for (const item of arr) {
      const k = keyFn(item);
      let rec = m.get(k);
      if (!rec) { rec = { key: k, views: 0, sessions: new Set() }; m.set(k, rec); }
      rec.views += 1;
      if (item.sessionId) rec.sessions.add(item.sessionId);
    }
    return [...m.values()].map((r) => ({ key: r.key, views: r.views, visitors: r.sessions.size || r.views }));
  };

  const topPages = groupSessions(pvEvents, (e) => e.path || '/').map((r) => ({ path: r.key, views: r.views, visitors: r.visitors })).sort((a, b) => b.views - a.views).slice(0, 12);
  const topSources = groupSessions(pvEvents, (e) => normSrc(e.utmSource, e.referrer)).map((r) => ({ source: r.key, views: r.views, visitors: r.visitors })).sort((a, b) => b.visitors - a.visitors || b.views - a.views).slice(0, 10);
  const countries = groupSessions(eventsInRange, (e) => e.country || 'XX').map((r) => ({ country: r.key, views: r.views, visitors: r.visitors })).sort((a, b) => b.visitors - a.visitors).slice(0, 10);
  const devices = groupSessions(eventsInRange, (e) => e.device || 'unknown').map((r) => ({ device: r.key, views: r.views, visitors: r.visitors })).sort((a, b) => b.visitors - a.visitors);
  const topEvents = groupSessions(eventsInRange, (e) => e.eventName).map((r) => ({ eventName: r.key, count: r.views, visitors: r.visitors })).sort((a, b) => b.count - a.count).slice(0, 15);

  const maskEmail = (emailRaw) => {
    const email = String(emailRaw || '');
    const isOwner = owners.has(email.toLowerCase());
    if (!email) return { label: '—', isOwner: false };
    return { label: email, isOwner };
  };

  const payments = cache.payments || [];
  const paidPayments = payments.filter((p) => p.status === 'paid');
  const rangePaid = paidPayments.filter((p) => new Date(p.createdAt).getTime() >= sinceMs);
  const totalSyncedCards = Object.values(cache.cardsByUser || {}).reduce((acc, list) => acc + (Array.isArray(list) ? list.length : 0), 0);

  const recentUsers = [...users]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 20)
    .map((r) => {
      const m = maskEmail(r.email);
      const cardsCount = Array.isArray((cache.cardsByUser || {})[r.id]) ? cache.cardsByUser[r.id].length : 0;
      return {
        id: r.id,
        label: m.label,
        isOwner: m.isOwner,
        plan: r.plan,
        cardsCount,
        emailReports: Boolean(r.emailReports),
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      };
    });

  return {
    range: validRange,
    sinceIso,
    totalUsers: users.length,
    newTodayIst,
    newNonOwnerTodayIst,
    activeTodayIst,
    activeNonOwnerTodayIst,
    paidUsers,
    subscribersTotal: (cache.launchSubscribers || []).length,
    pendingOffers: (cache.offers || []).filter((o) => o.status === 'pending').length,
    traffic: {
      visitors: visitorsSet.size,
      pageViews: pvEvents.length,
      totalEvents: eventsInRange.length,
      rangeNewUsers,
      rangeNewNonOwnerUsers,
      rangeActiveUsers,
      rangeActiveNonOwnerUsers,
      totalSyncedCards,
      activeSubsCount: (cache.subscriptions || []).filter((s) => s.status === 'active').length,
      reviewsTotal: (cache.reviews || []).length,
      pendingOffers: (cache.offers || []).filter((o) => o.status === 'pending').length,
    },
    revenue: {
      rangeInr: Math.round(rangePaid.reduce((s, x) => s + Number(x.amount || 0), 0) / 100),
      allTimeInr: Math.round(paidPayments.reduce((s, x) => s + Number(x.amount || 0), 0) / 100),
      paidPaymentsCount: paidPayments.length,
      rangePaidCount: rangePaid.length,
    },
    funnel,
    dailySeries,
    topPages,
    topSources,
    countries,
    devices,
    topEvents,
    recentEvents: [...(cache.analyticsEvents || [])].reverse().slice(0, 100).map(jsonEventOut),
    recentPayments: [...payments].reverse().slice(0, 12).map((p) => {
      const u = users.find((x) => x.id === p.userId);
      const m = maskEmail(u ? u.email : '');
      return { id: p.id, userLabel: m.label, isOwner: m.isOwner, amountInr: Math.round(Number(p.amount || 0) / 100), status: p.status, rzpPaymentId: p.rzpPaymentId || '', createdAt: p.createdAt };
    }),
    recentUsers,
  };
}

module.exports = {
  kind: 'json', init, upsertByGoogleId, findById, findByReferralCode, updatePlan, redeemPlanDays, updateEmailPrefs, listPremiumEmailUsers, listCards, replaceCards,
  createPayment, findPendingPayments, markPaymentPaid, countPaidPayments, setLifetimePremium,
  createSubscription, findPendingSubscriptions, markSubscriptionActive, listAllSubscriptions, setSubscriptionStatus, countFounderSubscriptions, recordSubscriptionCharge,
  listCatalog, countCatalog, upsertCard, deleteNotInCatalog,
  listPublishedPosts, listAllPosts, getPostBySlug, getPostById, createPost, updatePost, deletePost, listTranslations,
  listAdmins, hasAdmin, addAdmin, removeAdmin,
  listReviewsForCard, listRecentReviews, upsertReview, removeReview,
  awardPoints, pointsBalance, pointsHistory, pointsCheckinDates, pointsLeaderboard, pointsRank,
  createTransaction, listTransactions, countTransactions, deleteTransaction,
  createOffer, listOffers, updateOfferStatus, updateOfferContent, countOffersByUser,
  addWatchword, removeWatchword, listWatchwords, countWatchwords, listAllWatchwords,
  createNotification, listNotifications, markAllNotificationsRead,
  listUserIdsWithCard, addCardChange, listCardChanges,
  addLaunchSubscriber, countLaunchSubscribers, recordAnalyticsEvent, getAdminStats,
  listAnalyticsEvents, listUsersForAdmin, getUserTimeline, listGuestsForAdmin, getGuestTimeline,
};
