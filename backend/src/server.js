/*
 * CardWiz backend — entry point (Phase 8).
 * Express server: Google SSO + user accounts. Card numbers / CVV kabhi nahi.
 *
 * Run: npm start   (ya npm run dev for auto-reload)
 */
'use strict';

const express = require('express');
const cors = require('cors');

const { config, validate } = require('./config');
const db = require('./db');
const authRoutes    = require('./routes/auth');
const cardsRoutes   = require('./routes/cards');
const paymentRoutes = require('./routes/payment');
const catalogRoutes = require('./routes/catalog');
const postsRoutes   = require('./routes/posts');
const adminRoutes   = require('./routes/admin');
const reviewsRoutes      = require('./routes/reviews');
const rewardsRoutes      = require('./routes/rewards');
const notificationsRoutes = require('./routes/notifications');
const transactionsRoutes = require('./routes/transactions');
const reportsRoutes      = require('./routes/reports');
const statementsRoutes   = require('./routes/statements');
const accountRoutes      = require('./routes/account');
const aiRoutes           = require('./routes/ai');
const offersRoutes       = require('./routes/offers');
const watchlistRoutes    = require('./routes/watchlist');
const subscribeRoutes    = require('./routes/subscribe');
const analyticsRoutes    = require('./routes/analytics');
const { startMonthlyJob } = require('./lib/monthly-job');
const { autoSeedIfEmpty } = require('./routes/catalog');
const { syncCuratedOffers } = require('./routes/offers');

const app = express();

// Render (aur baaki PaaS) reverse-proxy ke peeche chalte hain. Trust first hop only —
// taaki req.ip asli client IP de (X-Forwarded-For), per-IP rate-limit sahi kaam kare.
// '1' = sirf pehla proxy trust karo (clients arbitrary XFF spoof nahi kar sakte).
app.set('trust proxy', 1);

// --- CORS ---
// Do tarah ke clients: extension (chrome-extension:// origin) aur website
// (https://cardwiz.in). Extension: dev mein sab allow, prod mein configured IDs.
// Website: allowedWebOrigins whitelist (Bearer token, koi cookie nahi -> credentials nahi).
const extOrigins = config.allowedExtensionIds.map((id) => `chrome-extension://${id}`);
const webOrigins = config.allowedWebOrigins;
app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true); // curl / health checks
      if (origin.startsWith('chrome-extension://')) {
        if (extOrigins.length === 0) return cb(null, true); // dev: sabhi extensions
        return cb(null, extOrigins.includes(origin)); // prod: whitelist
      }
      return cb(null, webOrigins.includes(origin)); // website origins
    },
  })
);

// Keep the raw body too: the Razorpay webhook signature is computed over it.
app.use(express.json({ verify: (req, res, buf) => { req.rawBody = buf; } }));

// --- Health check ---
app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'cardwiz-backend', db: db.kind });
});

// --- Routes ---
app.use('/auth', authRoutes);
app.use('/cards', cardsRoutes);
app.use('/payment', paymentRoutes);
app.use('/catalog', catalogRoutes);
app.use('/posts', postsRoutes);
app.use('/admin', adminRoutes);
app.use('/reviews', reviewsRoutes);
app.use('/rewards', rewardsRoutes);
app.use('/notifications', notificationsRoutes);
app.use('/transactions', transactionsRoutes);
app.use('/reports', reportsRoutes);
app.use('/statements', statementsRoutes);
app.use('/account', accountRoutes);
app.use('/ai', aiRoutes);
app.use('/offers', offersRoutes);
app.use('/watchlist', watchlistRoutes);
app.use('/subscribe', subscribeRoutes);
app.use('/analytics', analyticsRoutes);

// 404 fallback
app.use((req, res) => res.status(404).json({ error: 'Not found' }));

// --- Boot ---
async function start() {
  const problems = validate();
  if (problems.length) {
    console.error('\n⚠️  Config incomplete:');
    for (const p of problems) console.error('   - ' + p);
    console.error('   backend/README.md mein setup steps hain.\n');
    // Phir bhi boot karte hain taaki /health chale, lekin /auth/google fail karega.
  }

  await db.init();
  startMonthlyJob();

  app.listen(config.port, () => {
    console.log(`\n✅ CardWiz backend chal raha hai: http://localhost:${config.port}`);
    console.log(`   health: http://localhost:${config.port}/health\n`);
  });

  // Sync catalog & curated offers in background after binding HTTP port so
  // cold-start requests (/auth/google, /health) respond immediately instead of timing out.
  autoSeedIfEmpty()
    .then(() => syncCuratedOffers())
    .catch((err) => console.warn('[boot-sync]', err.message));
  // Save subscription charges/renewals from Razorpay: shortly after boot, then every 6 hours.
  const paymentSync = require('./services/payment-sync');
  setTimeout(() => paymentSync.syncSoon(0), 30_000);
  require('node-cron').schedule('15 */6 * * *', () => paymentSync.syncSoon(0));
}

start().catch((err) => {
  console.error('Backend start nahi hua:', err);
  process.exit(1);
});
