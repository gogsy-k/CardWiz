/*
 * DB driver selector. DATABASE_URL set hai to Postgres, warna JSON-file store.
 * Baaki app ko bas `db.users.*` interface dikhta hai — driver ka farak nahi padta.
 */
'use strict';

const { config } = require('../config');

let driver = null;

async function init() {
  if (config.databaseUrl) {
    driver = require('./pgStore');
    await driver.init(config.databaseUrl);
  } else {
    driver = require('./jsonStore');
    await driver.init();
  }
  console.log(`[db] driver: ${driver.kind}`);
  return driver;
}

// Common interface — dono drivers same shape dete hain.
const users = {
  upsertByGoogleId:     (...a) => driver.upsertByGoogleId(...a),
  findById:             (...a) => driver.findById(...a),
  findByReferralCode:   (...a) => driver.findByReferralCode(...a),
  updatePlan:           (...a) => driver.updatePlan(...a),
  setLifetime:          (...a) => driver.setLifetimePremium(...a),
  redeemPlanDays:       (...a) => driver.redeemPlanDays(...a),
  updateEmailPrefs:     (...a) => driver.updateEmailPrefs(...a),
  listPremiumEmailUsers:(...a) => driver.listPremiumEmailUsers(...a),
};

const cards = {
  list: (...a) => driver.listCards(...a),
  replace: (...a) => driver.replaceCards(...a),
  holders: (...a) => driver.listUserIdsWithCard(...a),
};

const cardChanges = {
  add:  (...a) => driver.addCardChange(...a),
  list: (...a) => driver.listCardChanges(...a),
};

const payments = {
  create: (...a) => driver.createPayment(...a),
  findPending: (...a) => driver.findPendingPayments(...a),
  markPaid: (...a) => driver.markPaymentPaid(...a),
  countPaid: (...a) => driver.countPaidPayments(...a),
};

const subscriptions = {
  create: (...a) => driver.createSubscription(...a),
  findPending: (...a) => driver.findPendingSubscriptions(...a),
  markActive: (...a) => driver.markSubscriptionActive(...a),
  listAll: (...a) => driver.listAllSubscriptions(...a),
  setStatus: (...a) => driver.setSubscriptionStatus(...a),
  countFounder: (...a) => driver.countFounderSubscriptions(...a),
  recordCharge: (...a) => driver.recordSubscriptionCharge(...a),
};

const catalog = {
  list:        (...a) => driver.listCatalog(...a),
  count:       (...a) => driver.countCatalog(...a),
  upsert:      (...a) => driver.upsertCard(...a),
  deleteNotIn: (...a) => driver.deleteNotInCatalog(...a),
};

const posts = {
  listPublished: (...a) => driver.listPublishedPosts(...a),
  listAll:       (...a) => driver.listAllPosts(...a),
  getBySlug:     (...a) => driver.getPostBySlug(...a),
  getById:       (...a) => driver.getPostById(...a),
  create:        (...a) => driver.createPost(...a),
  update:        (...a) => driver.updatePost(...a),
  remove:        (...a) => driver.deletePost(...a),
  listTranslations: (...a) => driver.listTranslations(...a),
};

const admins = {
  list:   (...a) => driver.listAdmins(...a),
  has:    (...a) => driver.hasAdmin(...a),
  add:    (...a) => driver.addAdmin(...a),
  remove: (...a) => driver.removeAdmin(...a),
};

const reviews = {
  listForCard: (...a) => driver.listReviewsForCard(...a),
  listRecent:  (...a) => driver.listRecentReviews(...a),
  upsert:      (...a) => driver.upsertReview(...a),
  remove:      (...a) => driver.removeReview(...a),
};

const points = {
  award:        (...a) => driver.awardPoints(...a),
  balance:      (...a) => driver.pointsBalance(...a),
  history:      (...a) => driver.pointsHistory(...a),
  checkinDates: (...a) => driver.pointsCheckinDates(...a),
  leaderboard:  (...a) => driver.pointsLeaderboard(...a),
  rank:         (...a) => driver.pointsRank(...a),
};

const transactions = {
  create: (...a) => driver.createTransaction(...a),
  list:   (...a) => driver.listTransactions(...a),
  count:  (...a) => driver.countTransactions(...a),
  remove: (...a) => driver.deleteTransaction(...a),
};

const offers = {
  create:        (...a) => driver.createOffer(...a),
  list:          (...a) => driver.listOffers(...a),
  updateStatus:  (...a) => driver.updateOfferStatus(...a),
  updateContent: (...a) => driver.updateOfferContent(...a),
  countByUser:   (...a) => driver.countOffersByUser(...a),
};

const watchlist = {
  add:     (...a) => driver.addWatchword(...a),
  remove:  (...a) => driver.removeWatchword(...a),
  list:    (...a) => driver.listWatchwords(...a),
  count:   (...a) => driver.countWatchwords(...a),
  listAll: (...a) => driver.listAllWatchwords(...a),
};

const notifications = {
  create:    (...a) => driver.createNotification(...a),
  list:      (...a) => driver.listNotifications(...a),
  markRead:  (...a) => driver.markAllNotificationsRead(...a),
};

const launch = {
  subscribe: (...a) => driver.addLaunchSubscriber(...a),
  count:     (...a) => driver.countLaunchSubscribers(...a),
};

const stats = {
  adminSummary: (...a) => driver.getAdminStats(...a),
};

const analytics = {
  record:   (...a) => driver.recordAnalyticsEvent(...a),
  list:     (...a) => driver.listAnalyticsEvents(...a),
  users:    (...a) => driver.listUsersForAdmin(...a),
  timeline: (...a) => driver.getUserTimeline(...a),
  guests:   (...a) => driver.listGuestsForAdmin(...a),
  guestTimeline: (...a) => driver.getGuestTimeline(...a),
};

module.exports = { init, users, cards, cardChanges, payments, subscriptions, catalog, posts, admins, reviews, points, transactions, offers, watchlist, notifications, launch, stats, analytics, get kind() { return driver && driver.kind; } };
