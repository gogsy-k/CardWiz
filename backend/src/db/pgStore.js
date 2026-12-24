/*
 * PostgreSQL user store — production driver (DATABASE_URL set ho to).
 * Supabase ka connection string yahan kaam karta hai.
 * 'pg' optionalDependency hai — sirf yahi driver use ho to install zaroori.
 *
 * Schema: backend/schema.sql (init pe khud bhi ensure kar leta hai).
 */
'use strict';

let pool = null;

async function init(databaseUrl) {
  // Lazy require — JSON path pe 'pg' install na ho to bhi backend chale.
  const { Pool } = require('pg');
  pool = new Pool({
    connectionString: databaseUrl,
    // Supabase / managed PG ko aksar SSL chahiye.
    ssl: databaseUrl.includes('localhost') ? false : { rejectUnauthorized: false },
  });

  // Table na ho to bana do (idempotent) — schema.sql ka core.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      google_id   TEXT UNIQUE NOT NULL,
      email       TEXT NOT NULL,
      name        TEXT,
      picture     TEXT,
      plan        TEXT NOT NULL DEFAULT 'free',
      email_reports BOOLEAN NOT NULL DEFAULT false,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    ALTER TABLE users ADD COLUMN IF NOT EXISTS email_reports BOOLEAN NOT NULL DEFAULT false;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS plan_until TIMESTAMPTZ;
  `);

  // Cards table — synced wallet entries. NOTE: sirf last4, NEVER full PAN/CVV.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS cards (
      id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      client_id     TEXT NOT NULL,
      card_id       TEXT NOT NULL,
      nickname      TEXT,
      last4         TEXT,
      due_day       INT,
      reminder_days_before INT,
      updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE (user_id, client_id)
    );
  `);

  // Payments — premium upgrade records (Razorpay). Koi card data nahi.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS payments (
      id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      rzp_link_id    TEXT,
      rzp_payment_id TEXT,
      amount         INT NOT NULL,
      status         TEXT NOT NULL DEFAULT 'created',
      created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    ALTER TABLE payments ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'premium';
    ALTER TABLE payments ADD COLUMN IF NOT EXISTS rzp_sub_id TEXT;
    CREATE INDEX IF NOT EXISTS payments_rzp_payment_idx ON payments (rzp_payment_id);
  `);

  // Subscriptions — recurring billing (monthly/yearly + free trial).
  await pool.query(`
    CREATE TABLE IF NOT EXISTS subscriptions (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      rzp_sub_id  TEXT NOT NULL,
      plan        TEXT NOT NULL,
      status      TEXT NOT NULL DEFAULT 'created',
      created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'standard';
    ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS last_synced_at TIMESTAMPTZ;
  `);

  // Card catalog — centralized, backend se update hota hai (no extension redeploy).
  // sponsored=true cards pehle dikhte hain (promoted placement).
  // card_variant = 'credit' | 'debit'  (Supabase dashboard mein filter kar sakte ho)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS card_catalog (
      id                   TEXT PRIMARY KEY,
      name                 TEXT NOT NULL,
      bank                 TEXT NOT NULL,
      network              TEXT,
      card_variant         TEXT DEFAULT 'credit',
      card_type            TEXT DEFAULT 'cashback',
      point_value_inr      NUMERIC DEFAULT 1,
      annual_fee           INT DEFAULT 0,
      fee_waiver_spend     INT DEFAULT 0,
      base_rate            NUMERIC DEFAULT 1,
      base_monthly_cap     INT,
      rules                JSONB DEFAULT '[]',
      exclusions           JSONB DEFAULT '[]',
      fuel_surcharge_waiver BOOLEAN DEFAULT false,
      sponsored            BOOLEAN DEFAULT false,
      sponsored_order      INT DEFAULT 999,
      referral_url         TEXT,
      active               BOOLEAN DEFAULT true,
      last_verified        DATE,
      updated_at           TIMESTAMPTZ DEFAULT now()
    );
  `);
  // Existing tables ke liye migration — naya column safely add karo.
  await pool.query(`
    ALTER TABLE card_catalog ADD COLUMN IF NOT EXISTS card_variant TEXT DEFAULT 'credit';
  `);

  // News/blog posts — admin-authored. content = markdown.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS posts (
      id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      slug          TEXT UNIQUE NOT NULL,
      title         TEXT NOT NULL,
      excerpt       TEXT,
      cover_image   TEXT,
      content       TEXT NOT NULL,
      category      TEXT,
      author_id     UUID REFERENCES users(id) ON DELETE SET NULL,
      author_name   TEXT,
      status        TEXT NOT NULL DEFAULT 'draft',
      lang          TEXT NOT NULL DEFAULT 'hinglish',
      translation_group TEXT,
      published_at  TIMESTAMPTZ,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
  // Migrations for existing deployments (idempotent).
  await pool.query(`ALTER TABLE posts ADD COLUMN IF NOT EXISTS lang TEXT NOT NULL DEFAULT 'hinglish';`);
  await pool.query(`ALTER TABLE posts ADD COLUMN IF NOT EXISTS translation_group TEXT;`);
  await pool.query(`
    CREATE INDEX IF NOT EXISTS posts_status_published_idx ON posts (status, published_at DESC);
    CREATE INDEX IF NOT EXISTS posts_translation_group_idx ON posts (translation_group);
  `);

  // Admin allowlist — emails jinke paas admin access hai (super-admins config mein alag).
  await pool.query(`
    CREATE TABLE IF NOT EXISTS admins (
      email       TEXT PRIMARY KEY,
      added_by    TEXT,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

  // Card reviews — 1 per (card, user). User authenticates to write; reading is public.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS reviews (
      id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      card_id      TEXT NOT NULL,
      user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      user_name    TEXT,
      user_picture TEXT,
      user_plan    TEXT NOT NULL DEFAULT 'free',
      rating       SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
      title        TEXT,
      body         TEXT,
      created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE (card_id, user_id)
    );
  `);
  await pool.query(`
    CREATE INDEX IF NOT EXISTS reviews_card_idx ON reviews (card_id, created_at DESC);
  `);

  // CardWiz Rewards — points ledger. Balance = SUM(delta). Each (user, reason, ref_id)
  // awards once (idempotent) so the same review/txn/offer can't double-credit.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS points_ledger (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      delta       INTEGER NOT NULL,
      reason      TEXT NOT NULL,
      ref_id      TEXT,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
  await pool.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS points_dedupe ON points_ledger (user_id, reason, ref_id) WHERE ref_id IS NOT NULL;
  `);
  await pool.query(`
    CREATE INDEX IF NOT EXISTS points_user_idx ON points_ledger (user_id, created_at DESC);
  `);

  // Manual transactions — spend log for Missed Savings engine.
  // source = 'manual' | 'pdf'. card_id = catalog card id (e.g. 'hdfc-millennia').
  await pool.query(`
    CREATE TABLE IF NOT EXISTS transactions (
      id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      card_id    TEXT,
      date       DATE NOT NULL,
      merchant   TEXT,
      amount     NUMERIC(12,2) NOT NULL,
      category   TEXT NOT NULL,
      source     TEXT NOT NULL DEFAULT 'manual',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
  await pool.query(`
    CREATE INDEX IF NOT EXISTS txn_user_date_idx ON transactions (user_id, date DESC);
  `);

  // User-submitted bank offers — moderated by admin before going live.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS offers (
      id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      merchant         TEXT NOT NULL,
      bank             TEXT,
      card_id          TEXT,
      title            TEXT NOT NULL,
      discount_text    TEXT NOT NULL,
      valid_until      DATE,
      submitted_by     UUID REFERENCES users(id) ON DELETE SET NULL,
      submitted_by_email TEXT,
      status           TEXT NOT NULL DEFAULT 'pending',
      created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS offers_status_idx  ON offers (status, created_at DESC);
    CREATE INDEX IF NOT EXISTS offers_bank_idx    ON offers (bank, status);
    CREATE INDEX IF NOT EXISTS offers_card_idx    ON offers (card_id, status);
  `);

  // Offer watchlist — keywords a user wants to be notified about.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS watchlist (
      user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      keyword    TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, keyword)
    );
    CREATE INDEX IF NOT EXISTS watchlist_user_idx ON watchlist (user_id);
  `);

  // In-app notifications — created when a watched keyword matches a published offer post.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS notifications (
      id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      message    TEXT NOT NULL,
      link       TEXT,
      read       BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS notifs_user_idx ON notifications (user_id, read, created_at DESC);
  `);

  // Card rule changes (devaluations, cap cuts, fee changes) found when cards.json is re-verified.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS card_changes (
      id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      card_id    TEXT NOT NULL,
      card_name  TEXT NOT NULL,
      summary    TEXT NOT NULL,
      has_cut    BOOLEAN NOT NULL DEFAULT false,
      verified   TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS card_changes_created_idx ON card_changes (created_at DESC);
  `);

  // Launch waitlist — emails captured by the "notify me at launch" CTA (extension not live yet).
  await pool.query(`
    CREATE TABLE IF NOT EXISTS launch_subscribers (
      email      TEXT PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

  // Privacy-safe first-party telemetry (no owner/bot traffic; no PII).
  await pool.query(`
    CREATE TABLE IF NOT EXISTS analytics_events (
      id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      event_name   TEXT NOT NULL,
      path         TEXT NOT NULL DEFAULT '/',
      session_id   TEXT NOT NULL DEFAULT '',
      referrer     TEXT NOT NULL DEFAULT '',
      utm_source   TEXT NOT NULL DEFAULT '',
      utm_medium   TEXT NOT NULL DEFAULT '',
      utm_campaign TEXT NOT NULL DEFAULT '',
      device       TEXT NOT NULL DEFAULT 'unknown',
      country      TEXT NOT NULL DEFAULT 'XX',
      params       JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS analytics_events_created_idx ON analytics_events (created_at DESC);
    CREATE INDEX IF NOT EXISTS analytics_events_event_created_idx ON analytics_events (event_name, created_at DESC);
    CREATE INDEX IF NOT EXISTS analytics_events_session_idx ON analytics_events (session_id, created_at DESC);
    ALTER TABLE analytics_events ADD COLUMN IF NOT EXISTS user_id TEXT;
    ALTER TABLE analytics_events ADD COLUMN IF NOT EXISTS visitor_id TEXT NOT NULL DEFAULT '';
    ALTER TABLE analytics_events ADD COLUMN IF NOT EXISTS mode TEXT NOT NULL DEFAULT '';
    CREATE INDEX IF NOT EXISTS analytics_events_user_idx ON analytics_events (user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS analytics_events_visitor_idx ON analytics_events (visitor_id, created_at DESC);
  `);

  // Guest records: one row per browser (guest id kept in the visitor's localStorage), so a
  // returning guest is recognised. When the guest signs in it is merged into the account.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS guests (
      visitor_id      TEXT PRIMARY KEY,
      first_seen      TIMESTAMPTZ NOT NULL DEFAULT now(),
      last_seen       TIMESTAMPTZ NOT NULL DEFAULT now(),
      first_path      TEXT NOT NULL DEFAULT '/',
      first_referrer  TEXT NOT NULL DEFAULT '',
      first_utm       TEXT NOT NULL DEFAULT '',
      country         TEXT NOT NULL DEFAULT 'XX',
      device          TEXT NOT NULL DEFAULT 'unknown',
      visits          INT NOT NULL DEFAULT 1,
      last_session_id TEXT NOT NULL DEFAULT '',
      events_count    INT NOT NULL DEFAULT 0,
      user_id         TEXT,
      merged_at       TIMESTAMPTZ
    );
    CREATE INDEX IF NOT EXISTS guests_last_seen_idx ON guests (last_seen DESC);
    CREATE INDEX IF NOT EXISTS guests_user_idx ON guests (user_id);
  `);
}

// DB row -> humara user shape (camelCase, consistent JSON store ke saath).
function rowToUser(r) {
  if (!r) return null;
  // Points-granted Premium has plan_until set and expires; subscription/free keep
  // plan_until = NULL (no expiry). Effective plan downgrades to free once expired.
  const planUntil = r.plan_until || null;
  const expired = planUntil && new Date(planUntil) < new Date();
  return {
    id: r.id,
    googleId: r.google_id,
    email: r.email,
    name: r.name,
    picture: r.picture,
    plan: expired ? 'free' : r.plan,
    planUntil: expired ? null : planUntil,
    referralCode: r.id ? r.id.replace(/-/g, '').slice(0, 8).toUpperCase() : null,
    emailReports: !!r.email_reports,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

async function upsertByGoogleId({ googleId, email, name, picture }) {
  const res = await pool.query(
    `INSERT INTO users (google_id, email, name, picture)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (google_id) DO UPDATE
       SET email = EXCLUDED.email,
           name = EXCLUDED.name,
           picture = EXCLUDED.picture,
           updated_at = now()
     RETURNING *, (xmax = 0) AS is_new`,
    [googleId, email, name, picture]
  );
  const user = rowToUser(res.rows[0]);
  user.isNew = res.rows[0].is_new === true; // xmax=0 => freshly INSERTed (not an UPDATE)
  return user;
}

// Look up a user by their (computed) 8-char referral code.
async function findByReferralCode(code) {
  if (!code) return null;
  const res = await pool.query(
    `SELECT * FROM users WHERE substr(upper(replace(id::text, '-', '')), 1, 8) = $1 LIMIT 1`,
    [String(code).toUpperCase()]
  );
  return rowToUser(res.rows[0]);
}

async function findById(id) {
  const res = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  return rowToUser(res.rows[0]);
}

async function updatePlan(id, plan) {
  const res = await pool.query(
    'UPDATE users SET plan = $2, updated_at = now() WHERE id = $1 RETURNING *',
    [id, plan]
  );
  return rowToUser(res.rows[0]);
}

// Grant N days of a plan via points redemption. Stacks: extends from the later of the
// current expiry or now. plan_until set => this grant expires (unlike subscriptions).
async function redeemPlanDays(id, plan, days) {
  const res = await pool.query(
    `UPDATE users
        SET plan = $2,
            plan_until = GREATEST(COALESCE(plan_until, now()), now()) + ($3 || ' days')::interval,
            updated_at = now()
      WHERE id = $1 RETURNING *`,
    [id, plan, String(Number(days))]
  );
  return rowToUser(res.rows[0]);
}

async function updateEmailPrefs(id, enabled) {
  const res = await pool.query(
    'UPDATE users SET email_reports = $2, updated_at = now() WHERE id = $1 RETURNING *',
    [id, !!enabled]
  );
  return rowToUser(res.rows[0]);
}

async function listPremiumEmailUsers() {
  const res = await pool.query(
    "SELECT * FROM users WHERE plan IN ('premium', 'pro') AND email_reports = true"
  );
  return res.rows.map(rowToUser);
}

// ---- Cards (synced wallet) ----
function rowToCard(r) {
  return {
    id: r.client_id,
    cardId: r.card_id,
    nickname: r.nickname || '',
    last4: r.last4 || '',
    dueDay: r.due_day,
    reminderDaysBefore: r.reminder_days_before,
    updatedAt: r.updated_at,
  };
}

async function listCards(userId) {
  const res = await pool.query(
    'SELECT * FROM cards WHERE user_id = $1 ORDER BY updated_at', [userId]);
  return res.rows.map(rowToCard);
}

// Full-set replace (transaction): user ke saare cards is set se replace kar do.
async function replaceCards(userId, cards) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM cards WHERE user_id = $1', [userId]);
    for (const c of cards) {
      await client.query(
        `INSERT INTO cards (user_id, client_id, card_id, nickname, last4, due_day, reminder_days_before, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7, COALESCE($8::timestamptz, now()))`,
        [userId, c.id, c.cardId, c.nickname || null, c.last4 || null,
         c.dueDay ?? null, c.reminderDaysBefore ?? null, c.updatedAt || null]
      );
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
  return listCards(userId);
}

// ---- Payments (premium upgrade) ----
function rowToPayment(r) {
  if (!r) return null;
  return {
    id: r.id, userId: r.user_id, linkId: r.rzp_link_id, paymentId: r.rzp_payment_id,
    amount: r.amount, status: r.status, kind: r.kind || 'premium', createdAt: r.created_at,
  };
}

async function createPayment(userId, linkId, amount, kind = 'premium') {
  const res = await pool.query(
    'INSERT INTO payments (user_id, rzp_link_id, amount, kind) VALUES ($1,$2,$3,$4) RETURNING *',
    [userId, linkId, amount, kind]);
  return rowToPayment(res.rows[0]);
}

// Paid payments of one kind (e.g. 'founder' seats taken).
async function countPaidPayments(kind) {
  const res = await pool.query("SELECT count(*)::int AS n FROM payments WHERE status='paid' AND kind=$1", [kind]);
  return res.rows[0].n;
}

// Premium with no expiry (founders' offer). Pro stays Pro; any points expiry is cleared.
async function setLifetimePremium(id) {
  const res = await pool.query(
    "UPDATE users SET plan = CASE WHEN plan = 'pro' THEN 'pro' ELSE 'premium' END, plan_until = NULL, updated_at = now() WHERE id = $1 RETURNING *",
    [id]);
  return rowToUser(res.rows[0]);
}

async function findPendingPayments(userId, limit = 5) {
  const res = await pool.query(
    "SELECT * FROM payments WHERE user_id=$1 AND status='created' ORDER BY created_at DESC LIMIT $2",
    [userId, limit]);
  return res.rows.map(rowToPayment);
}

async function markPaymentPaid(id, paymentId) {
  const res = await pool.query(
    "UPDATE payments SET status='paid', rzp_payment_id=$2, updated_at=now() WHERE id=$1 RETURNING *",
    [id, paymentId]);
  return rowToPayment(res.rows[0]);
}

// ---- Subscriptions (recurring + trial) ----
function rowToSub(r) {
  return { id: r.id, userId: r.user_id, subId: r.rzp_sub_id, plan: r.plan, kind: r.kind || 'standard', status: r.status, createdAt: r.created_at };
}

async function createSubscription(userId, subId, plan, kind = 'standard') {
  const res = await pool.query(
    'INSERT INTO subscriptions (user_id, rzp_sub_id, plan, kind) VALUES ($1,$2,$3,$4) RETURNING *',
    [userId, subId, plan, kind]);
  return rowToSub(res.rows[0]);
}

// Every subscription we ever created (for syncing charges from Razorpay).
async function listAllSubscriptions() {
  const res = await pool.query('SELECT * FROM subscriptions ORDER BY created_at ASC');
  return res.rows.map(rowToSub);
}

async function setSubscriptionStatus(subId, status) {
  await pool.query(
    'UPDATE subscriptions SET status=$2, last_synced_at=now(), updated_at=now() WHERE rzp_sub_id=$1',
    [subId, String(status || 'created').slice(0, 32)]);
}

// Founder subscriptions that took a seat (card/UPI mandate done or charging).
async function countFounderSubscriptions() {
  const res = await pool.query(
    "SELECT count(*)::int AS n FROM subscriptions WHERE kind='founder' AND status IN ('authenticated','active','pending')");
  return res.rows[0].n;
}

// One renewal/charge of a subscription, saved once per Razorpay payment id.
async function recordSubscriptionCharge({ userId, subId, paymentId, amount, paidAt, kind }) {
  if (!paymentId) return false;
  const res = await pool.query(
    `INSERT INTO payments (user_id, rzp_sub_id, rzp_payment_id, amount, kind, status, created_at, updated_at)
     SELECT $1, $2, $3, $4, $5, 'paid', COALESCE($6::timestamptz, now()), now()
      WHERE NOT EXISTS (SELECT 1 FROM payments WHERE rzp_payment_id = $3)
     RETURNING id`,
    [userId, subId, paymentId, Math.round(Number(amount) || 0), kind || 'subscription', paidAt || null]);
  return res.rowCount > 0;
}

async function findPendingSubscriptions(userId, limit = 5) {
  const res = await pool.query(
    "SELECT * FROM subscriptions WHERE user_id=$1 AND status='created' ORDER BY created_at DESC LIMIT $2",
    [userId, limit]);
  return res.rows.map(rowToSub);
}

async function markSubscriptionActive(subId) {
  const res = await pool.query(
    "UPDATE subscriptions SET status='active', updated_at=now() WHERE rzp_sub_id=$1 RETURNING *",
    [subId]);
  const r = res.rows[0];
  return r ? { id: r.id, subId: r.rzp_sub_id, status: r.status } : null;
}

// ---- Card Catalog ----
function rowToCatalogCard(r) {
  return {
    id: r.id,
    name: r.name,
    bank: r.bank,
    network: r.network || '',
    cardType: r.card_variant || 'credit',   // 'credit' | 'debit'
    type: r.card_type || 'cashback',        // 'cashback' | 'points' | 'miles'
    pointValueINR: parseFloat(r.point_value_inr) || 1,
    annualFee: r.annual_fee || 0,
    feeWaiverSpend: r.fee_waiver_spend || 0,
    baseRate: parseFloat(r.base_rate) || 1,
    baseMonthlyCapValue: r.base_monthly_cap || null,
    rules: r.rules || [],
    exclusions: r.exclusions || [],
    fuelSurchargeWaiver: r.fuel_surcharge_waiver || false,
    sponsored: r.sponsored || false,
    sponsoredOrder: r.sponsored_order || 999,
    referralUrl: r.referral_url || null,
    lastVerified: r.last_verified ? r.last_verified.toISOString().split('T')[0] : null,
  };
}

async function deleteNotInCatalog(ids) {
  if (!ids || ids.length === 0) return 0;
  const res = await pool.query(
    `DELETE FROM card_catalog WHERE id != ALL($1::text[]) RETURNING id`,
    [ids]
  );
  return res.rowCount;
}

async function listCatalog() {
  const res = await pool.query(
    'SELECT * FROM card_catalog WHERE active = true ORDER BY sponsored DESC, sponsored_order ASC, id ASC'
  );
  return res.rows.map(rowToCatalogCard);
}

async function countCatalog() {
  const res = await pool.query('SELECT COUNT(*) FROM card_catalog');
  return parseInt(res.rows[0].count, 10);
}

async function upsertCard(card) {
  await pool.query(`
    INSERT INTO card_catalog
      (id, name, bank, network, card_variant, card_type, point_value_inr, annual_fee,
       fee_waiver_spend, base_rate, base_monthly_cap, rules, exclusions,
       fuel_surcharge_waiver, last_verified, updated_at)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,now())
    ON CONFLICT (id) DO UPDATE SET
      name=$2, bank=$3, network=$4, card_variant=$5, card_type=$6, point_value_inr=$7,
      annual_fee=$8, fee_waiver_spend=$9, base_rate=$10, base_monthly_cap=$11,
      rules=$12, exclusions=$13, fuel_surcharge_waiver=$14, last_verified=$15,
      updated_at=now()
  `, [
    card.id, card.name, card.bank,
    card.network || null,
    card.cardType || 'credit',
    card.type || 'cashback',
    card.pointValueINR || 1,
    card.annualFee || 0,
    card.feeWaiverSpend || 0,
    card.baseRate || 1,
    card.baseMonthlyCapValue || null,
    JSON.stringify(card.rules || []),
    JSON.stringify(card.exclusions || []),
    card.fuelSurchargeWaiver || false,
    card.lastVerified || null,
  ]);
}

// ---- Posts (news/blog) ----
function rowToPost(r) {
  if (!r) return null;
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    excerpt: r.excerpt || '',
    coverImage: r.cover_image || '',
    content: r.content,
    category: r.category || '',
    authorId: r.author_id,
    authorName: r.author_name || '',
    status: r.status,
    lang: r.lang || 'hinglish',
    translationGroup: r.translation_group || null,
    publishedAt: r.published_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

// Published sibling translations (same group, different slug) — for hreflang + switcher.
async function listTranslations(translationGroup, excludeSlug) {
  if (!translationGroup) return [];
  const res = await pool.query(
    "SELECT slug, title, lang FROM posts WHERE translation_group=$1 AND status='published' AND (published_at IS NULL OR published_at <= now()) AND slug<>$2 ORDER BY lang",
    [translationGroup, excludeSlug || '']
  );
  return res.rows.map((r) => ({ slug: r.slug, title: r.title, lang: r.lang }));
}

async function listPublishedPosts({ limit = 50, offset = 0 } = {}) {
  const res = await pool.query(
    "SELECT * FROM posts WHERE status='published' AND (published_at IS NULL OR published_at <= now()) ORDER BY published_at DESC NULLS LAST LIMIT $1 OFFSET $2",
    [limit, offset]
  );
  return res.rows.map(rowToPost);
}

async function listAllPosts() {
  const res = await pool.query('SELECT * FROM posts ORDER BY updated_at DESC');
  return res.rows.map(rowToPost);
}

async function getPostBySlug(slug) {
  const res = await pool.query('SELECT * FROM posts WHERE slug = $1', [slug]);
  return rowToPost(res.rows[0]);
}

async function getPostById(id) {
  const res = await pool.query('SELECT * FROM posts WHERE id = $1', [id]);
  return rowToPost(res.rows[0]);
}

async function createPost(p) {
  const publishedAt = p.publishedAt || (p.status === 'published' ? new Date().toISOString() : null);
  const res = await pool.query(
    `INSERT INTO posts (slug, title, excerpt, cover_image, content, category, author_id, author_name, status, lang, translation_group, published_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
    [p.slug, p.title, p.excerpt || null, p.coverImage || null, p.content, p.category || null,
     p.authorId || null, p.authorName || null, p.status || 'draft',
     p.lang || 'hinglish', p.translationGroup || null, publishedAt]
  );
  return rowToPost(res.rows[0]);
}

async function updatePost(id, patch) {
  const cur = await getPostById(id);
  if (!cur) return null;
  // First-publish pe hi published_at set karo (re-publish pe original date rakho).
  let publishedAt = patch.publishedAt || cur.publishedAt;
  if (patch.status === 'published' && !publishedAt) publishedAt = new Date().toISOString();
  const res = await pool.query(
    `UPDATE posts SET
       title=$2, excerpt=$3, cover_image=$4, content=$5, category=$6, status=$7,
       lang=$9, translation_group=$10, published_at=$8, updated_at=now()
     WHERE id=$1 RETURNING *`,
    [
      id,
      patch.title ?? cur.title,
      patch.excerpt ?? cur.excerpt,
      patch.coverImage ?? cur.coverImage,
      patch.content ?? cur.content,
      patch.category ?? cur.category,
      patch.status ?? cur.status,
      publishedAt,
      patch.lang ?? cur.lang,
      patch.translationGroup ?? cur.translationGroup,
    ]
  );
  return rowToPost(res.rows[0]);
}

async function deletePost(id) {
  const res = await pool.query('DELETE FROM posts WHERE id = $1 RETURNING id', [id]);
  return res.rowCount > 0;
}

// ---- Admins (allowlist) ----
async function listAdmins() {
  const res = await pool.query('SELECT email, added_by, created_at FROM admins ORDER BY created_at');
  return res.rows.map((r) => ({ email: r.email, addedBy: r.added_by || '', createdAt: r.created_at }));
}

async function hasAdmin(email) {
  const res = await pool.query('SELECT 1 FROM admins WHERE email = $1', [email]);
  return res.rowCount > 0;
}

async function addAdmin(email, addedBy) {
  await pool.query(
    'INSERT INTO admins (email, added_by) VALUES ($1,$2) ON CONFLICT (email) DO NOTHING',
    [email, addedBy || null]
  );
  return { email, addedBy: addedBy || '' };
}

async function removeAdmin(email) {
  const res = await pool.query('DELETE FROM admins WHERE email = $1 RETURNING email', [email]);
  return res.rowCount > 0;
}

// ---- Reviews ----
function rowToReview(r) {
  if (!r) return null;
  return {
    id: r.id, cardId: r.card_id, userId: r.user_id,
    userName: r.user_name || '', userPicture: r.user_picture || '',
    userPlan: r.user_plan || 'free',
    rating: r.rating, title: r.title || '', body: r.body || '',
    createdAt: r.created_at, updatedAt: r.updated_at,
  };
}

async function listReviewsForCard(cardId) {
  const res = await pool.query(
    'SELECT * FROM reviews WHERE card_id = $1 ORDER BY created_at DESC',
    [cardId]
  );
  return res.rows.map(rowToReview);
}

// Recent reviews across all cards (for pricing-page social proof).
async function listRecentReviews(limit = 6) {
  const res = await pool.query(
    'SELECT * FROM reviews ORDER BY created_at DESC LIMIT $1',
    [Math.min(Number(limit) || 6, 20)]
  );
  return res.rows.map(rowToReview);
}

async function upsertReview({ cardId, userId, userName, userPicture, userPlan, rating, title, body }) {
  const res = await pool.query(
    `INSERT INTO reviews (card_id, user_id, user_name, user_picture, user_plan, rating, title, body)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     ON CONFLICT (card_id, user_id) DO UPDATE SET
       rating=$6, title=$7, body=$8, user_plan=$5, updated_at=now()
     RETURNING *`,
    [cardId, userId, userName || null, userPicture || null, userPlan || 'free', rating, title || null, body || null]
  );
  return rowToReview(res.rows[0]);
}

async function removeReview(cardId, userId) {
  const res = await pool.query(
    'DELETE FROM reviews WHERE card_id=$1 AND user_id=$2 RETURNING id',
    [cardId, userId]
  );
  return res.rowCount > 0;
}

// ---- Rewards (points ledger) ----
async function awardPoints(userId, { delta, reason, refId = null }) {
  // ON CONFLICT DO NOTHING → idempotent per (user, reason, ref_id) via the partial index.
  const res = await pool.query(
    `INSERT INTO points_ledger (user_id, delta, reason, ref_id) VALUES ($1,$2,$3,$4)
     ON CONFLICT DO NOTHING RETURNING id`,
    [userId, delta, reason, refId]
  );
  return res.rowCount > 0; // true = awarded, false = already credited
}

async function pointsBalance(userId) {
  const res = await pool.query('SELECT COALESCE(SUM(delta),0)::int AS bal FROM points_ledger WHERE user_id=$1', [userId]);
  return res.rows[0].bal;
}

async function pointsHistory(userId, limit = 30) {
  const res = await pool.query(
    'SELECT delta, reason, ref_id, created_at FROM points_ledger WHERE user_id=$1 ORDER BY created_at DESC LIMIT $2',
    [userId, Math.min(Number(limit) || 30, 100)]
  );
  return res.rows.map((r) => ({ delta: r.delta, reason: r.reason, refId: r.ref_id, createdAt: r.created_at }));
}

// Distinct check-in dates (ref_id = 'YYYY-MM-DD') for streak computation.
async function pointsCheckinDates(userId) {
  const res = await pool.query(
    "SELECT ref_id FROM points_ledger WHERE user_id=$1 AND reason='checkin' ORDER BY ref_id DESC LIMIT 90",
    [userId]
  );
  return res.rows.map((r) => r.ref_id);
}

// Top earners — ranked by lifetime EARNED points (redeems don't lower your rank).
async function pointsLeaderboard(limit = 10) {
  const res = await pool.query(
    `SELECT u.id, u.name, u.picture, u.plan,
            COALESCE(SUM(p.delta) FILTER (WHERE p.delta > 0), 0)::int AS earned
       FROM points_ledger p JOIN users u ON u.id = p.user_id
      GROUP BY u.id
      ORDER BY earned DESC, u.created_at ASC
      LIMIT $1`,
    [Math.min(Number(limit) || 10, 50)]
  );
  return res.rows.map((r) => ({
    id: r.id,
    name: (r.name || 'CardWiz user').split(' ')[0],
    picture: r.picture,
    plan: r.plan,
    earned: r.earned,
  }));
}

async function pointsRank(userId) {
  const res = await pool.query(
    `WITH earned AS (
       SELECT user_id, SUM(delta) FILTER (WHERE delta > 0) AS e FROM points_ledger GROUP BY user_id
     )
     SELECT COALESCE((SELECT e FROM earned WHERE user_id = $1), 0)::int AS earned,
            ((SELECT COUNT(*) FROM earned WHERE e > COALESCE((SELECT e FROM earned WHERE user_id = $1), 0)) + 1)::int AS rank`,
    [userId]
  );
  return { rank: res.rows[0].rank, earned: res.rows[0].earned };
}

// ---- Transactions ----
function rowToTxn(r) {
  return {
    id: r.id, userId: r.user_id, cardId: r.card_id || null,
    date: r.date instanceof Date ? r.date.toISOString().slice(0, 10) : String(r.date).slice(0, 10),
    merchant: r.merchant || '', amount: Number(r.amount),
    category: r.category, source: r.source || 'manual', createdAt: r.created_at,
  };
}

async function createTransaction({ userId, cardId, date, merchant, amount, category, source }) {
  const res = await pool.query(
    `INSERT INTO transactions (user_id, card_id, date, merchant, amount, category, source)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [userId, cardId || null, date, merchant || null, amount, category, source || 'manual']
  );
  return rowToTxn(res.rows[0]);
}

async function listTransactions(userId, { from, to } = {}) {
  const params = [userId];
  let where = 'WHERE user_id = $1';
  if (from) { params.push(from); where += ` AND date >= $${params.length}`; }
  if (to)   { params.push(to);   where += ` AND date <= $${params.length}`; }
  const res = await pool.query(
    `SELECT * FROM transactions ${where} ORDER BY date DESC, created_at DESC`,
    params
  );
  return res.rows.map(rowToTxn);
}

async function countTransactions(userId) {
  const res = await pool.query('SELECT COUNT(*) FROM transactions WHERE user_id=$1', [userId]);
  return Number(res.rows[0].count);
}

async function deleteTransaction(id, userId) {
  const res = await pool.query(
    'DELETE FROM transactions WHERE id=$1 AND user_id=$2 RETURNING id',
    [id, userId]
  );
  return res.rowCount > 0;
}

// ---- Offers ----
function rowToOffer(r) {
  if (!r) return null;
  return {
    id: r.id,
    merchant: r.merchant,
    bank: r.bank || null,
    cardId: r.card_id || null,
    title: r.title,
    discountText: r.discount_text,
    validUntil: r.valid_until ? r.valid_until.toISOString().slice(0, 10) : null,
    submittedBy: r.submitted_by || null,
    submittedByEmail: r.submitted_by_email || null,
    status: r.status,
    createdAt: r.created_at,
  };
}

async function createOffer({ merchant, bank, cardId, title, discountText, validUntil, submittedBy, submittedByEmail }) {
  const res = await pool.query(
    `INSERT INTO offers (merchant, bank, card_id, title, discount_text, valid_until, submitted_by, submitted_by_email)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [merchant, bank || null, cardId || null, title, discountText, validUntil || null, submittedBy || null, submittedByEmail || null]
  );
  return rowToOffer(res.rows[0]);
}

async function listOffers({ status = 'approved', bank, cardId, limit = 50 } = {}) {
  const conds = ['status = $1'];
  const vals  = [status];
  if (bank)   { vals.push(bank);   conds.push(`bank = $${vals.length}`); }
  if (cardId) { vals.push(cardId); conds.push(`card_id = $${vals.length}`); }
  vals.push(limit);
  const res = await pool.query(
    `SELECT * FROM offers WHERE ${conds.join(' AND ')} ORDER BY created_at DESC LIMIT $${vals.length}`,
    vals
  );
  return res.rows.map(rowToOffer);
}

async function updateOfferStatus(id, status) {
  const res = await pool.query(
    'UPDATE offers SET status=$2, updated_at=now() WHERE id=$1 RETURNING *',
    [id, status]
  );
  return rowToOffer(res.rows[0]);
}

async function updateOfferContent(id, { title, discountText, merchant }) {
  const res = await pool.query(
    'UPDATE offers SET title=$2, discount_text=$3, merchant=COALESCE($4, merchant), updated_at=now() WHERE id=$1 RETURNING *',
    [id, title, discountText, merchant || null]
  );
  return rowToOffer(res.rows[0]);
}

async function countOffersByUser(userId, sinceMs) {
  const since = new Date(sinceMs).toISOString();
  const res = await pool.query(
    'SELECT COUNT(*) FROM offers WHERE submitted_by=$1 AND created_at > $2',
    [userId, since]
  );
  return Number(res.rows[0].count);
}

// ---- Watchlist ----
async function addWatchword(userId, keyword) {
  await pool.query(
    'INSERT INTO watchlist (user_id, keyword) VALUES ($1,$2) ON CONFLICT DO NOTHING',
    [userId, keyword.toLowerCase()]
  );
}

async function removeWatchword(userId, keyword) {
  await pool.query('DELETE FROM watchlist WHERE user_id=$1 AND keyword=$2', [userId, keyword.toLowerCase()]);
}

async function listWatchwords(userId) {
  const res = await pool.query('SELECT keyword FROM watchlist WHERE user_id=$1 ORDER BY created_at', [userId]);
  return res.rows.map((r) => r.keyword);
}

async function countWatchwords(userId) {
  const res = await pool.query('SELECT COUNT(*) FROM watchlist WHERE user_id=$1', [userId]);
  return Number(res.rows[0].count);
}

async function listAllWatchwords() {
  const res = await pool.query('SELECT user_id AS "userId", keyword FROM watchlist');
  return res.rows;
}

// ---- Notifications ----
function rowToNotif(r) {
  return { id: r.id, userId: r.user_id, message: r.message, link: r.link || null, read: !!r.read, createdAt: r.created_at };
}

async function createNotification(userId, message, link) {
  const res = await pool.query(
    'INSERT INTO notifications (user_id, message, link) VALUES ($1,$2,$3) RETURNING *',
    [userId, message, link || null]
  );
  return rowToNotif(res.rows[0]);
}

async function listNotifications(userId, limit = 20) {
  const res = await pool.query(
    'SELECT * FROM notifications WHERE user_id=$1 ORDER BY read ASC, created_at DESC LIMIT $2',
    [userId, limit]
  );
  return res.rows.map(rowToNotif);
}

async function markAllNotificationsRead(userId) {
  await pool.query('UPDATE notifications SET read=true WHERE user_id=$1 AND read=false', [userId]);
}

// ---- Card holders + card changes ----
async function listUserIdsWithCard(cardId) {
  const res = await pool.query('SELECT DISTINCT user_id FROM cards WHERE card_id = $1', [cardId]);
  return res.rows.map((r) => r.user_id);
}

function rowToCardChange(r) {
  return { id: r.id, cardId: r.card_id, cardName: r.card_name, summary: r.summary, hasCut: !!r.has_cut, verified: r.verified || null, createdAt: r.created_at };
}

async function addCardChange({ cardId, cardName, summary, hasCut, verified }) {
  const res = await pool.query(
    'INSERT INTO card_changes (card_id, card_name, summary, has_cut, verified) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [cardId, cardName, summary, !!hasCut, verified || null]
  );
  return rowToCardChange(res.rows[0]);
}

async function listCardChanges(limit = 50) {
  const res = await pool.query('SELECT * FROM card_changes ORDER BY created_at DESC LIMIT $1', [limit]);
  return res.rows.map(rowToCardChange);
}

// ---- Launch waitlist ----
async function addLaunchSubscriber(email) {
  const res = await pool.query(
    'INSERT INTO launch_subscribers (email) VALUES ($1) ON CONFLICT (email) DO NOTHING RETURNING email',
    [email.toLowerCase()]
  );
  return res.rowCount > 0; // true = newly added, false = already subscribed
}

async function countLaunchSubscribers() {
  const res = await pool.query('SELECT COUNT(*) FROM launch_subscribers');
  return Number(res.rows[0].count);
}

function rangeSinceIso(range = '7d') {
  const now = Date.now();
  if (range === 'all') return '1970-01-01T00:00:00.000Z';
  if (range === 'today') {
    // Current IST midnight converted to UTC ISO
    const istNow = new Date(now + 19800000);
    const y = istNow.getUTCFullYear();
    const m = istNow.getUTCMonth();
    const d = istNow.getUTCDate();
    return new Date(Date.UTC(y, m, d) - 19800000).toISOString();
  }
  const days = range === '30d' ? 30 : 7;
  return new Date(now - days * 86400000).toISOString();
}

function normalizeSourceLabel(utmSource, referrer) {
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
  const eventName = String(entry.eventName || '').trim().slice(0, 64);
  if (!eventName) return false;
  const pathVal = String(entry.path || '/').slice(0, 240);
  const sessionId = String(entry.sessionId || '').slice(0, 96);
  const visitorId = String(entry.visitorId || '').slice(0, 96);
  const userId = entry.userId ? String(entry.userId).slice(0, 64) : null;
  const referrer = String(entry.referrer || '').slice(0, 240);
  const utm = entry.utm && typeof entry.utm === 'object' ? entry.utm : {};
  const utmSource = String(utm.source || utm.utm_source || '').slice(0, 64);
  const utmMedium = String(utm.medium || utm.utm_medium || '').slice(0, 64);
  const utmCampaign = String(utm.campaign || utm.utm_campaign || '').slice(0, 80);
  const device = String(entry.device || 'unknown').slice(0, 32);
  const country = String(entry.country || 'XX').toUpperCase().slice(0, 8);
  const params = entry.params && typeof entry.params === 'object' ? entry.params : {};
  const createdAt = validClientTs(entry.clientTs);
  await pool.query(
    `INSERT INTO analytics_events
       (event_name, path, session_id, referrer, utm_source, utm_medium, utm_campaign, device, country, params, user_id, visitor_id, created_at, mode)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11, $12, COALESCE($13::timestamptz, now()), $14)`,
    [eventName, pathVal, sessionId, referrer, utmSource, utmMedium, utmCampaign, device, country, JSON.stringify(params), userId, visitorId, createdAt, userId ? 'signed_in' : 'guest']
  );
  if (visitorId) {
    await pool.query(
      `INSERT INTO guests (visitor_id, first_path, first_referrer, first_utm, country, device, last_session_id, events_count, user_id, merged_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 1, $8, CASE WHEN $8::text IS NULL THEN NULL ELSE now() END)
       ON CONFLICT (visitor_id) DO UPDATE SET
         last_seen = now(),
         events_count = guests.events_count + 1,
         visits = guests.visits + CASE WHEN guests.last_session_id <> EXCLUDED.last_session_id THEN 1 ELSE 0 END,
         last_session_id = EXCLUDED.last_session_id,
         country = EXCLUDED.country,
         device = EXCLUDED.device,
         user_id = COALESCE(guests.user_id, EXCLUDED.user_id),
         merged_at = COALESCE(guests.merged_at, EXCLUDED.merged_at)`,
      [visitorId, pathVal, referrer, utmSource, country, device, sessionId, userId]
    );
  }
  // A signed-in event ties this visitor's and this session's earlier guest events to the user.
  if (userId && (visitorId || sessionId)) {
    await pool.query(
      `UPDATE analytics_events SET user_id = $1
        WHERE user_id IS NULL
          AND ((visitor_id <> '' AND visitor_id = $2) OR (session_id <> '' AND session_id = $3))`,
      [userId, visitorId, sessionId]
    );
  }
  return true;
}

// Client timestamp, for events re-sent after a failed delivery: accept only the last 7 days.
function validClientTs(v) {
  if (!v) return null;
  const d = new Date(v);
  const t = d.getTime();
  if (Number.isNaN(t)) return null;
  const now = Date.now();
  if (t > now + 60_000 || t < now - 7 * 86_400_000) return null;
  return d.toISOString();
}

function rowToEvent(r) {
  return {
    id: r.id,
    eventName: r.event_name,
    path: r.path,
    country: r.country,
    device: r.device,
    referrer: r.referrer,
    utmSource: r.utm_source,
    sessionId: r.session_id,
    visitorId: r.visitor_id || '',
    userId: r.user_id || null,
    userEmail: r.user_email || null,
    mode: r.mode || (r.user_id ? 'signed_in' : 'guest'),
    params: r.params || {},
    createdAt: r.created_at,
  };
}

// Paged event log for admin, newest first. Filters: userId, visitorId, eventName, before (ISO).
async function listAnalyticsEvents({ limit = 200, before = null, userId = null, visitorId = null, eventName = null } = {}) {
  const lim = Math.max(1, Math.min(1000, Number(limit) || 200));
  const where = [];
  const args = [];
  if (before) { args.push(before); where.push(`e.created_at < $${args.length}::timestamptz`); }
  if (userId) { args.push(String(userId)); where.push(`e.user_id = $${args.length}`); }
  if (visitorId) { args.push(String(visitorId)); where.push(`e.visitor_id = $${args.length}`); }
  if (eventName) { args.push(String(eventName)); where.push(`e.event_name = $${args.length}`); }
  args.push(lim);
  const res = await pool.query(
    `SELECT e.*, u.email AS user_email
       FROM analytics_events e
       LEFT JOIN users u ON u.id::text = e.user_id
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY e.created_at DESC
      LIMIT $${args.length}`,
    args
  );
  return res.rows.map(rowToEvent);
}

// Guests (not signed in, or signed in later), newest activity first.
async function listGuestsForAdmin({ limit = 500, includeMerged = false } = {}) {
  const lim = Math.max(1, Math.min(5000, Number(limit) || 500));
  const res = await pool.query(
    `SELECT g.*, u.email AS user_email
       FROM guests g
       LEFT JOIN users u ON u.id::text = g.user_id
      ${includeMerged ? '' : 'WHERE g.user_id IS NULL'}
      ORDER BY g.last_seen DESC
      LIMIT $1`,
    [lim]
  );
  return res.rows.map((r) => ({
    visitorId: r.visitor_id,
    firstSeen: r.first_seen,
    lastSeen: r.last_seen,
    firstPath: r.first_path,
    firstReferrer: r.first_referrer,
    firstUtm: r.first_utm,
    country: r.country,
    device: r.device,
    visits: r.visits,
    eventsCount: r.events_count,
    userId: r.user_id || null,
    userEmail: r.user_email || null,
    mergedAt: r.merged_at || null,
  }));
}

async function getGuestTimeline(visitorId, { limit = 2000 } = {}) {
  const g = await pool.query(`SELECT g.*, u.email AS user_email FROM guests g LEFT JOIN users u ON u.id::text = g.user_id WHERE g.visitor_id = $1`, [String(visitorId)]);
  if (!g.rows[0]) return null;
  const lim = Math.max(1, Math.min(5000, Number(limit) || 2000));
  const ev = await pool.query(
    `SELECT e.*, u.email AS user_email FROM analytics_events e
       LEFT JOIN users u ON u.id::text = e.user_id
      WHERE e.visitor_id = $1 ORDER BY e.created_at ASC LIMIT $2`,
    [String(visitorId), lim]
  );
  const r = g.rows[0];
  return {
    guest: {
      visitorId: r.visitor_id, firstSeen: r.first_seen, lastSeen: r.last_seen, firstPath: r.first_path,
      firstReferrer: r.first_referrer, firstUtm: r.first_utm, country: r.country, device: r.device,
      visits: r.visits, eventsCount: r.events_count, userId: r.user_id || null, userEmail: r.user_email || null,
      mergedAt: r.merged_at || null,
    },
    events: ev.rows.map(rowToEvent),
  };
}

// Every user with full email (admin only) and how many events they have.
async function listUsersForAdmin() {
  const res = await pool.query(
    `SELECT u.id, u.email, u.name, u.plan, u.email_reports, u.created_at, u.updated_at,
            COALESCE(c.cnt, 0)::int AS cards_count,
            COALESCE(ev.cnt, 0)::int AS events_count,
            ev.last_at AS last_event_at,
            COALESCE(gc.cnt, 0)::int AS devices_count
       FROM users u
       LEFT JOIN (SELECT user_id, COUNT(*)::int AS cnt FROM guests WHERE user_id IS NOT NULL GROUP BY user_id) gc ON gc.user_id = u.id::text
       LEFT JOIN (SELECT user_id, COUNT(*)::int AS cnt FROM cards GROUP BY user_id) c ON c.user_id = u.id
       LEFT JOIN (SELECT COALESCE(e.user_id, g.user_id) AS uid, COUNT(*)::int AS cnt, MAX(e.created_at) AS last_at
                    FROM analytics_events e
                    LEFT JOIN guests g ON g.visitor_id = e.visitor_id AND e.visitor_id <> ''
                   WHERE e.user_id IS NOT NULL OR g.user_id IS NOT NULL
                   GROUP BY COALESCE(e.user_id, g.user_id)) ev ON ev.uid = u.id::text
      ORDER BY u.created_at DESC`
  );
  return res.rows.map((r) => ({
    id: r.id,
    email: r.email,
    name: r.name || '',
    plan: r.plan,
    cardsCount: r.cards_count || 0,
    eventsCount: r.events_count || 0,
    devicesCount: r.devices_count || 0,
    lastEventAt: r.last_event_at || null,
    emailReports: Boolean(r.email_reports),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}

// One user's whole journey: events tied to them, plus, for sign-ups made before events
// carried a user, the browser session whose sign-in happened when the account was made
// (marked matchedBy: 'signup_time').
async function getUserTimeline(userId, { limit = 2000 } = {}) {
  const uRes = await pool.query(
    `SELECT id, email, name, plan, created_at, updated_at FROM users WHERE id::text = $1`,
    [String(userId)]
  );
  const user = uRes.rows[0];
  if (!user) return null;
  const lim = Math.max(1, Math.min(5000, Number(limit) || 2000));
  const linked = await pool.query(
    `SELECT e.* FROM analytics_events e
      WHERE e.user_id = $1
         OR (e.visitor_id <> '' AND e.visitor_id IN (SELECT visitor_id FROM guests WHERE user_id = $1))
      ORDER BY e.created_at ASC LIMIT $2`,
    [String(user.id), lim]
  );
  let events = linked.rows.map((r) => ({ ...rowToEvent(r), matchedBy: 'user' }));
  const devRes = await pool.query(`SELECT visitor_id FROM guests WHERE user_id = $1`, [String(user.id)]);
  const deviceIds = devRes.rows.map((r) => r.visitor_id);

  const signupSessions = await pool.query(
    `SELECT DISTINCT session_id FROM analytics_events
      WHERE event_name IN ('signin', 'signin_success')
        AND session_id <> ''
        AND user_id IS NULL
        AND created_at BETWEEN ($1::timestamptz - interval '3 minutes') AND ($1::timestamptz + interval '3 minutes')`,
    [user.created_at]
  );
  const sids = signupSessions.rows.map((r) => r.session_id);
  if (sids.length > 0) {
    const extra = await pool.query(
      `SELECT e.* FROM analytics_events e
        WHERE e.session_id = ANY($1::text[]) AND e.user_id IS NULL
        ORDER BY e.created_at ASC LIMIT $2`,
      [sids, lim]
    );
    events = events.concat(extra.rows.map((r) => ({ ...rowToEvent(r), matchedBy: 'signup_time' })));
    events.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  }
  return {
    user: {
      id: user.id, email: user.email, name: user.name || '', plan: user.plan,
      createdAt: user.created_at, updatedAt: user.updated_at,
    },
    signupSessionCount: sids.length,
    deviceIds,
    events,
  };
}

async function getAdminStats(ownerEmails = [], range = '7d') {
  const validRange = ['today', '7d', '30d', 'all'].includes(range) ? range : '7d';
  const sinceIso = rangeSinceIso(validRange);
  const owners = ownerEmails.map((e) => String(e).toLowerCase());

  const [
    userAgg,
    subsRes,
    offersRes,
    reviewsRes,
    cardsRes,
    subsActiveRes,
    payAggRes,
    recentUsersRes,
    recentPaymentsRes,
    trafficAggRes,
    dailySeriesRes,
    funnelRes,
    topPagesRes,
    sourcesRawRes,
    countriesRes,
    devicesRes,
    topEventsRes,
    recentEventsRes,
  ] = await Promise.all([
    pool.query(
      `SELECT
         COUNT(*)::int AS total_users,
         COUNT(*) FILTER (WHERE (created_at AT TIME ZONE 'Asia/Kolkata')::date = (NOW() AT TIME ZONE 'Asia/Kolkata')::date)::int AS new_today_ist,
         COUNT(*) FILTER (WHERE (created_at AT TIME ZONE 'Asia/Kolkata')::date = (NOW() AT TIME ZONE 'Asia/Kolkata')::date AND NOT (LOWER(email) = ANY($1)))::int AS new_non_owner_today_ist,
         COUNT(*) FILTER (WHERE (updated_at AT TIME ZONE 'Asia/Kolkata')::date = (NOW() AT TIME ZONE 'Asia/Kolkata')::date)::int AS active_today_ist,
         COUNT(*) FILTER (WHERE (updated_at AT TIME ZONE 'Asia/Kolkata')::date = (NOW() AT TIME ZONE 'Asia/Kolkata')::date AND NOT (LOWER(email) = ANY($1)))::int AS active_non_owner_today_ist,
         COUNT(*) FILTER (WHERE created_at >= $2::timestamptz)::int AS range_new_users,
         COUNT(*) FILTER (WHERE created_at >= $2::timestamptz AND NOT (LOWER(email) = ANY($1)))::int AS range_new_non_owner_users,
         COUNT(*) FILTER (WHERE updated_at >= $2::timestamptz)::int AS range_active_users,
         COUNT(*) FILTER (WHERE updated_at >= $2::timestamptz AND NOT (LOWER(email) = ANY($1)))::int AS range_active_non_owner_users,
         COUNT(*) FILTER (WHERE plan IN ('premium', 'pro'))::int AS paid_users
       FROM users`,
      [owners, sinceIso]
    ),
    pool.query('SELECT COUNT(*)::int AS c FROM launch_subscribers'),
    pool.query("SELECT COUNT(*)::int AS c FROM offers WHERE status = 'pending'"),
    pool.query('SELECT COUNT(*)::int AS c FROM reviews'),
    pool.query('SELECT COUNT(*)::int AS c FROM cards'),
    pool.query("SELECT COUNT(*)::int AS c FROM subscriptions WHERE status = 'active'"),
    pool.query(
      `SELECT
         COALESCE(SUM(amount) FILTER (WHERE status = 'paid'), 0)::bigint AS all_time_paise,
         COALESCE(SUM(amount) FILTER (WHERE status = 'paid' AND created_at >= $1::timestamptz), 0)::bigint AS range_paise,
         COUNT(*) FILTER (WHERE status = 'paid')::int AS paid_count,
         COUNT(*) FILTER (WHERE status = 'paid' AND created_at >= $1::timestamptz)::int AS range_paid_count
       FROM payments`,
      [sinceIso]
    ),
    pool.query(
      `SELECT u.id, u.email, u.plan, u.email_reports, u.created_at, u.updated_at,
              COALESCE(c.cnt, 0)::int AS cards_count
       FROM users u
       LEFT JOIN (SELECT user_id, COUNT(*)::int AS cnt FROM cards GROUP BY user_id) c ON c.user_id = u.id
       ORDER BY u.created_at DESC
       LIMIT 20`
    ),
    pool.query(
      `SELECT p.id, p.amount, p.status, p.kind, p.rzp_payment_id, p.created_at, u.email
       FROM payments p
       LEFT JOIN users u ON u.id = p.user_id
       ORDER BY p.created_at DESC
       LIMIT 12`
    ),
    pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE event_name = 'page_view')::int AS page_views,
         COUNT(DISTINCT NULLIF(session_id, ''))::int AS visitors,
         COUNT(*)::int AS total_events
       FROM analytics_events
       WHERE created_at >= $1::timestamptz`,
      [sinceIso]
    ),
    pool.query(
      `WITH days AS (
         SELECT generate_series(
           (NOW() AT TIME ZONE 'Asia/Kolkata')::date - INTERVAL '13 days',
           (NOW() AT TIME ZONE 'Asia/Kolkata')::date,
           INTERVAL '1 day'
         )::date AS d
       ),
       ev AS (
         SELECT
           (created_at AT TIME ZONE 'Asia/Kolkata')::date AS d,
           COUNT(*) FILTER (WHERE event_name = 'page_view')::int AS page_views,
           COUNT(DISTINCT NULLIF(session_id, ''))::int AS visitors
         FROM analytics_events
         WHERE (created_at AT TIME ZONE 'Asia/Kolkata')::date >= (NOW() AT TIME ZONE 'Asia/Kolkata')::date - INTERVAL '13 days'
         GROUP BY 1
       ),
       us AS (
         SELECT
           (created_at AT TIME ZONE 'Asia/Kolkata')::date AS d,
           COUNT(*) FILTER (WHERE NOT (LOWER(email) = ANY($1)))::int AS signups
         FROM users
         WHERE (created_at AT TIME ZONE 'Asia/Kolkata')::date >= (NOW() AT TIME ZONE 'Asia/Kolkata')::date - INTERVAL '13 days'
         GROUP BY 1
       )
       SELECT
         to_char(days.d, 'YYYY-MM-DD') AS date,
         to_char(days.d, 'DD Mon') AS label,
         COALESCE(ev.visitors, 0)::int AS visitors,
         COALESCE(ev.page_views, 0)::int AS page_views,
         COALESCE(us.signups, 0)::int AS signups
       FROM days
       LEFT JOIN ev ON ev.d = days.d
       LEFT JOIN us ON us.d = days.d
       ORDER BY days.d ASC`,
      [owners]
    ),
    pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE event_name = 'page_view')::int AS page_views,
         COUNT(*) FILTER (WHERE event_name IN ('calc_platform','lounge_check','compare_add','ai_query','scorecard_share','shop_earn_click'))::int AS tool_interactions,
         COUNT(*) FILTER (WHERE event_name = 'ai_query')::int AS ai_queries,
         COUNT(*) FILTER (WHERE event_name = 'pricing_view')::int AS pricing_views,
         -- A start is opening the sign-in page or the menu's sign-in box. payment_signin_gate is left out
         -- because that click always lands on /sign-in, which counts it already.
         COUNT(*) FILTER (WHERE event_name IN ('signin_page_view','signin_popover_open'))::int AS signin_starts,
         -- 'signin' fires on every finished Google sign-in, wherever it happened (page, menu box, account,
         -- admin). 'signin_success' only fires on /sign-in, so counting it missed sign-ins from the menu.
         COUNT(*) FILTER (WHERE event_name = 'signin')::int AS signins,
         COUNT(*) FILTER (WHERE event_name IN ('upgrade_click','payment_checkout_opened'))::int AS checkout_opens,
         COUNT(*) FILTER (WHERE event_name = 'payment_success')::int AS purchases,
         COUNT(*) FILTER (WHERE event_name IN ('affiliate_outbound_click','shop_earn_click'))::int AS affiliate_clicks,
         COUNT(*) FILTER (WHERE event_name = 'notify_submit')::int AS notify_submits
       FROM analytics_events
       WHERE created_at >= $1::timestamptz`,
      [sinceIso]
    ),
    pool.query(
      `SELECT
         path,
         COUNT(*) FILTER (WHERE event_name = 'page_view')::int AS views,
         COUNT(DISTINCT NULLIF(session_id, ''))::int AS visitors
       FROM analytics_events
       WHERE created_at >= $1::timestamptz AND event_name = 'page_view'
       GROUP BY path
       ORDER BY views DESC, visitors DESC
       LIMIT 12`,
      [sinceIso]
    ),
    pool.query(
      `SELECT utm_source, referrer, session_id
       FROM analytics_events
       WHERE created_at >= $1::timestamptz AND event_name = 'page_view'`,
      [sinceIso]
    ),
    pool.query(
      `SELECT
         country,
         COUNT(*) FILTER (WHERE event_name = 'page_view')::int AS views,
         COUNT(DISTINCT NULLIF(session_id, ''))::int AS visitors
       FROM analytics_events
       WHERE created_at >= $1::timestamptz
       GROUP BY country
       ORDER BY visitors DESC, views DESC
       LIMIT 10`,
      [sinceIso]
    ),
    pool.query(
      `SELECT
         device,
         COUNT(*) FILTER (WHERE event_name = 'page_view')::int AS views,
         COUNT(DISTINCT NULLIF(session_id, ''))::int AS visitors
       FROM analytics_events
       WHERE created_at >= $1::timestamptz
       GROUP BY device
       ORDER BY visitors DESC, views DESC`,
      [sinceIso]
    ),
    pool.query(
      `SELECT
         event_name,
         COUNT(*)::int AS count,
         COUNT(DISTINCT NULLIF(session_id, ''))::int AS visitors
       FROM analytics_events
       WHERE created_at >= $1::timestamptz
       GROUP BY event_name
       ORDER BY count DESC
       LIMIT 15`,
      [sinceIso]
    ),
    pool.query(
      `SELECT e.id, e.event_name, e.path, e.country, e.device, e.referrer, e.utm_source, e.session_id,
              e.visitor_id, e.user_id, u.email AS user_email, e.params, e.created_at
       FROM analytics_events e
       LEFT JOIN users u ON u.id::text = e.user_id
       ORDER BY e.created_at DESC
       LIMIT 100`
    ),
  ]);

  // Fold sources in JS by clean domain / utm_source
  const sourceMap = new Map();
  for (const row of sourcesRawRes.rows) {
    const src = normalizeSourceLabel(row.utm_source, row.referrer);
    let rec = sourceMap.get(src);
    if (!rec) {
      rec = { source: src, views: 0, sessions: new Set() };
      sourceMap.set(src, rec);
    }
    rec.views += 1;
    if (row.session_id) rec.sessions.add(row.session_id);
  }
  const topSources = [...sourceMap.values()]
    .map((r) => ({ source: r.source, views: r.views, visitors: r.sessions.size || r.views }))
    .sort((a, b) => b.visitors - a.visitors || b.views - a.views)
    .slice(0, 10);

  const maskEmail = (rawEmail) => {
    const email = String(rawEmail || '');
    const isOwner = owners.includes(email.toLowerCase());
    if (!email) return { label: '—', isOwner: false };
    return { label: email, isOwner };
  };

  const u = userAgg.rows[0] || {};
  const t = trafficAggRes.rows[0] || {};
  const p = payAggRes.rows[0] || {};
  const f = funnelRes.rows[0] || {};

  return {
    range: validRange,
    sinceIso,
    totalUsers: u.total_users || 0,
    newTodayIst: u.new_today_ist || 0,
    newNonOwnerTodayIst: u.new_non_owner_today_ist || 0,
    activeTodayIst: u.active_today_ist || 0,
    activeNonOwnerTodayIst: u.active_non_owner_today_ist || 0,
    paidUsers: u.paid_users || 0,
    subscribersTotal: subsRes.rows[0]?.c || 0,
    pendingOffers: offersRes.rows[0]?.c || 0,
    traffic: {
      visitors: t.visitors || 0,
      pageViews: t.page_views || 0,
      totalEvents: t.total_events || 0,
      rangeNewUsers: u.range_new_users || 0,
      rangeNewNonOwnerUsers: u.range_new_non_owner_users || 0,
      rangeActiveUsers: u.range_active_users || 0,
      rangeActiveNonOwnerUsers: u.range_active_non_owner_users || 0,
      totalSyncedCards: cardsRes.rows[0]?.c || 0,
      activeSubsCount: subsActiveRes.rows[0]?.c || 0,
      reviewsTotal: reviewsRes.rows[0]?.c || 0,
      pendingOffers: offersRes.rows[0]?.c || 0,
    },
    revenue: {
      rangeInr: Math.round(Number(p.range_paise || 0) / 100),
      allTimeInr: Math.round(Number(p.all_time_paise || 0) / 100),
      paidPaymentsCount: p.paid_count || 0,
      rangePaidCount: p.range_paid_count || 0,
    },
    funnel: {
      pageViews: f.page_views || 0,
      toolInteractions: f.tool_interactions || 0,
      aiQueries: f.ai_queries || 0,
      pricingViews: f.pricing_views || 0,
      signInStarts: f.signin_starts || 0,
      signIns: f.signins || 0,
      checkoutOpens: f.checkout_opens || 0,
      purchases: f.purchases || 0,
      affiliateClicks: f.affiliate_clicks || 0,
      notifySubmits: f.notify_submits || 0,
    },
    dailySeries: dailySeriesRes.rows.map((r) => ({
      date: r.date,
      label: r.label,
      visitors: r.visitors || 0,
      pageViews: r.page_views || 0,
      signups: r.signups || 0,
    })),
    topPages: topPagesRes.rows,
    topSources,
    countries: countriesRes.rows,
    devices: devicesRes.rows,
    topEvents: topEventsRes.rows.map((r) => ({
      eventName: r.event_name,
      count: r.count || 0,
      visitors: r.visitors || 0,
    })),
    recentEvents: recentEventsRes.rows.map(rowToEvent),
    recentPayments: recentPaymentsRes.rows.map((r) => {
      const m = maskEmail(r.email);
      return {
        id: r.id,
        userLabel: m.label,
        isOwner: m.isOwner,
        amountInr: Math.round(Number(r.amount || 0) / 100),
        status: r.status,
        kind: r.kind || 'premium',
        rzpPaymentId: r.rzp_payment_id || '',
        createdAt: r.created_at,
      };
    }),
    recentUsers: recentUsersRes.rows.map((r) => {
      const m = maskEmail(r.email);
      return {
        id: r.id,
        label: m.label,
        isOwner: m.isOwner,
        plan: r.plan,
        cardsCount: r.cards_count || 0,
        emailReports: Boolean(r.email_reports),
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      };
    }),
  };
}

module.exports = {
  kind: 'postgres', init, upsertByGoogleId, findById, findByReferralCode, updatePlan, redeemPlanDays, updateEmailPrefs, listPremiumEmailUsers, listCards, replaceCards,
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
  addLaunchSubscriber, countLaunchSubscribers, recordAnalyticsEvent, getAdminStats, listAnalyticsEvents, listUsersForAdmin, getUserTimeline, listGuestsForAdmin, getGuestTimeline,
};
