/*
 * CardWiz — Affiliate Link Builder (Phase 6)
 * --------------------------------------------------
 * Merchant + page URL -> affiliate-tagged URL. Free tier ka revenue source.
 *
 * IMPORTANT (transparency): har affiliate link ke saath disclosure dikhana ZAROORI hai
 * (Chrome Web Store policy + user trust): "Hum chhota commission kamaate hain, aapko
 * koi extra cost nahi." User ke liye price same rehta hai.
 *
 * Pure logic, koi DOM nahi — Node mein testable.
 *
 * Neeche ke IDs PLACEHOLDER hain. Networks pe sign-up karke real IDs daalo:
 *    - Amazon Associates: https://affiliate-program.amazon.in
 *    - Flipkart Affiliate / via Cuelinks/INRDeals (India)
 */

const DEFAULT_AFFILIATE_CONFIG = {
  amazon: { tag: 'gogsy-21' },               // Amazon Associates — direct (best rate)
  flipkart: { affid: '' },                   // empty → routes through INRDeals below
  // Universal wrapper for every non-Amazon merchant (Flipkart, Myntra, Ajio, Nykaa,
  // Swiggy, Zomato, grocery, MakeMyTrip, etc.). INRDeals = raw-append deeplink.
  inrdeals: { username: 'gur478927530', enabled: true },
  cuelinks: { cid: '', enabled: false },     // alt wrapper (kept as fallback)
};

const DISCLOSURE =
  'We may earn a small commission from affiliate links, at no extra cost to you.';

// URL pe ek query param safely set karo (existing params todhe bina).
function setParam(url, key, value) {
  try {
    const u = new URL(url);
    u.searchParams.set(key, value);
    return u.toString();
  } catch (_) {
    return url; // invalid URL -> jaisa hai waisa
  }
}

function amazonLink(url, tag) {
  return tag ? setParam(url, 'tag', tag) : url;
}

function flipkartLink(url, affid) {
  return affid ? setParam(url, 'affid', affid) : url;
}

// Universal network (Cuelinks) — destination URL ko wrap karta hai.
function cuelinksLink(url, cid) {
  if (!cid) return url;
  return `https://linksredirect.com/?cid=${encodeURIComponent(cid)}&source=linkkit&url=${encodeURIComponent(url)}`;
}

// INRDeals on-the-fly deeplink — RAW append (no encoding): inrdeals.com/<user>/<full url>.
function inrdealsLink(url, username) {
  if (!username) return url;
  return `https://inrdeals.com/${username}/${url}`;
}

// INRDeals CPA apply links (publisher gur478927530) — the ONLY banks/cards we actually EARN on.
// Cards NOT listed here show NO "Apply" button (koi free bank-page fallback nahi — jahan paisa
// nahi milta wahan Apply dikhane ka fayda nahi). Mirrors website lib/affiliate.ts. (2026-07-05)
const INR_PUB = 'gur478927530';
function inrApply(url, campaign) {
  return 'https://inr.deals/redirect?id=' + INR_PUB + '&src=cardwiz&url=' + url + '&campaign=' + campaign;
}

// Card-specific (override bank-level) — keyed by catalog card id.
const CARD_APPLY_AFFILIATE = {
  // INRDeals (publisher gur478927530) — only campaigns ACTIVE in the account on 2026-12-15.
  'jupiter-edge-csb': inrApply('https://web.jupiter.money/rupay-csb/web-ob/landing', 'cpa'),
  'kotak-811-debit': inrApply('https://www.kotak811.com', 'cpl'), // 811 account, Rs 275 after video KYC + Rs 2,000 deposit
  // EarnKaro (user 1736531) — paid on card activation, new-to-bank applicants only, made 2026-12-15.
  // These pay more than the INRDeals campaign for the same card (e.g. SBI Rs 2,240, HSBC Rs 3,000).
  'hsbc-cashback': 'https://bitli.in/PPx92zM',
  'hsbc-platinum': 'https://bitli.in/oblZn66',
  'hdfc-pixel-play': 'https://bitli.in/2eu5vYd',
  'hdfc-millennia': 'https://bitli.in/nmnOFiJ',
  'hdfc-regalia-gold': 'https://bitli.in/mmTmryi',
  'hdfc-marriott-bonvoy': 'https://bitli.in/DhlWFjB',
  'hdfc-diners-black': 'https://bitli.in/xtx57XU',
  'tataneu-infinity-hdfc': 'https://bitli.in/f9h47oH',
  'hdfc-tataneu-plus': 'https://bitli.in/f9h47oH',
  'sbi-cashback': 'https://bitli.in/uDomqLS',
  'sbi-simplyclick': 'https://bitli.in/SI9YJHI',
  'sbi-simplysave': 'https://bitli.in/hf5PM1C',
  'sbi-prime': 'https://bitli.in/egKfdUr',
  'sbi-elite': 'https://bitli.in/DyScw0U',
  'sbi-bpcl': 'https://bitli.in/kK1Q7TM',
  'sbi-bpcl-octane': 'https://bitli.in/ZvRZM5p',
  'sbi-irctc-rupay': 'https://bitli.in/6O0b67d',
  'au-altura-plus': 'https://bitli.in/0A2l0Yi',
  'au-vetta': 'https://bitli.in/FYhjoLR',
  'au-zenith': 'https://bitli.in/WiIbfq4',
  'au-lit': 'https://bitli.in/uoNaOx9',
  'bob-eterna': 'https://bitli.in/qHO34il',
  'idfc-first-wow': 'https://bitli.in/2Owuh02',
  'indusind-platinum-aura-edge': 'https://bitli.in/NlVuP8D',
  'kiwi-sbm': 'https://bitli.in/clAFXqP',
  'scapia-federal': 'https://bitli.in/qiybbet',
  'axis-magnus': 'https://bitli.in/qPKgtIk',
  'flipkart-axis': 'https://bitli.in/Zfn880n',
  'axis-airtel': 'https://bitli.in/pnDR3bm',
  'axis-indianoil': 'https://bitli.in/Ie1D8gN',
  'axis-neo': 'https://bitli.in/PbulpFr',
  'axis-my-zone': 'https://bitli.in/qa1ga6I',
  'kotak-league-platinum': 'https://bitli.in/iX04oPp',
  'kotak-cashback-plus': 'https://bitli.in/eV9PktT',
};
// Bank-level — every card of the bank earns on apply.
const BANK_APPLY_AFFILIATE = {
  'HDFC': 'https://bitli.in/ik7zo2u', // EarnKaro HDFC Bank Credit Card, Rs 1,500
  'Axis': inrApply('https://web.axis.bank.in/DigitalChannel/WebForm/', 'cpl'),
  'SBI': inrApply('https://www.sbicard.com', 'cpa_lead'),
  'AU Small Finance Bank': inrApply('https://cconboarding.aubank.in/auccself/#/landing', 'cpa'),
  'Federal Bank': inrApply('https://creditcards.federalbank.co.in', 'cpa'),
  'IDFC FIRST': 'https://bitli.in/yGF0w3X', // EarnKaro IDFC First Credit Card, Rs 875
  'IndusInd': inrApply('https://induseasycredit.indusind.bank.in/', 'cpa'),
  'Bank of Baroda': 'https://bitli.in/7Ls8l1W', // EarnKaro BOBCARD Credit Cards, Rs 950
  // HSBC and Yes Bank: no bank-level link (INRDeals HSBC inactive; Yes only POP co-brand, not in catalog).
};

// Generic bank apply pages (NO commission) — extension fallback for cards where we don't earn.
// (Website hides Apply on non-earning; extension shows a generic link — user's choice.)
const BANK_APPLY = {
  'HDFC': 'https://www.hdfcbank.com/personal/pay/cards/credit-cards',
  'Axis': 'https://www.axisbank.com/retail/cards/credit-card',
  'SBI': 'https://www.sbicard.com/en/personal/credit-cards.page',
  'ICICI': 'https://www.icicibank.com/personal-banking/cards/credit-card',
  'Kotak': 'https://www.kotak.com/en/personal-banking/cards/credit-cards.html',
  'RBL': 'https://www.rblbank.com/category/credit-cards',
  'IndusInd': 'https://www.indusind.com/in/en/personal/cards/credit-card.html',
  'AU Small Finance Bank': 'https://www.aubank.in/credit-cards',
  'IDFC FIRST': 'https://www.idfcfirstbank.com/credit-card',
  'Federal Bank': 'https://www.federalbank.co.in/credit-card',
  'Yes Bank': 'https://www.yesbank.com/personal-banking/yes-individual/cards/credit-cards',
  'HSBC': 'https://www.hsbc.co.in/credit-cards/',
  'Standard Chartered': 'https://www.sc.com/in/credit-cards/',
  'American Express': 'https://www.americanexpress.com/en-in/credit-cards/',
  'DBS Bank': 'https://www.dbs.com/in/personal/cards/default.page',
  'Bank of Baroda': 'https://www.bobcard.co.in/',
};

// The network's own tracked link for a card (what the WEBSITE uses). Priority: earning
// card-specific CPA → earning bank-level CPA → null.
function networkApplyUrl(bank, cardId) {
  if (cardId && CARD_APPLY_AFFILIATE[cardId]) return CARD_APPLY_AFFILIATE[cardId];
  // Bank-level links are credit-card flows: never for debit cards (ids contain "debit").
  if (cardId && /(^|-)debit(-|$)/.test(cardId)) return null;
  if (BANK_APPLY_AFFILIATE[bank]) return BANK_APPLY_AFFILIATE[bank];
  return null;
}

// The card's page on cardwiz.in — its Apply button carries the tracked link.
const CARDWIZ_SITE = 'https://cardwiz.in';
function cardwizCardPage(cardId) {
  return cardId
    ? CARDWIZ_SITE + '/cards/' + encodeURIComponent(cardId) + '?ref=extension'
    : CARDWIZ_SITE + '/cards?ref=extension';
}

// Apply URL for the EXTENSION. Card offers on INRDeals (e.g. ICICI, Kotak) list "Toolbar: Not
// Allowed", and a browser extension counts as toolbar traffic. So the extension never opens a
// tracked network link itself: an earning card opens its cardwiz.in page, where the website's
// Apply button carries the link (website traffic is allowed). (2026-12-15)
// Priority: earning card → cardwiz.in card page → GENERIC bank page (no commission) → null.
function cardApplyUrl(bank, cardId) {
  if (networkApplyUrl(bank, cardId)) return cardwizCardPage(cardId);
  // BANK_APPLY pages are credit-card pages, so a debit card gets none.
  if (cardId && /(^|-)debit(-|$)/.test(cardId)) return null;
  return BANK_APPLY[bank] || null;
}

/**
 * Affiliated URL banao.
 * @param {string} merchant - 'amazon' | 'flipkart' | 'myntra' | ...
 * @param {string} url      - current page/product URL
 * @param {object} [config] - affiliate IDs (DEFAULT_AFFILIATE_CONFIG)
 * @returns {{url:string, affiliated:boolean, network:string|null, disclosure:string}}
 */
function affiliateUrl(merchant, url, config) {
  const cfg = config || DEFAULT_AFFILIATE_CONFIG;
  if (!url) return { url, affiliated: false, network: null, disclosure: DISCLOSURE };

  let out = url, network = null;
  if (merchant === 'amazon' && cfg.amazon && cfg.amazon.tag) {
    out = amazonLink(url, cfg.amazon.tag); network = 'Amazon Associates';
  } else if (merchant === 'flipkart' && cfg.flipkart && cfg.flipkart.affid) {
    out = flipkartLink(url, cfg.flipkart.affid); network = 'Flipkart Affiliate';
  } else if (cfg.inrdeals && cfg.inrdeals.enabled && cfg.inrdeals.username) {
    // Flipkart + Myntra + koi bhi aur merchant -> INRDeals universal wrapper.
    out = inrdealsLink(url, cfg.inrdeals.username); network = 'INRDeals';
  } else if (cfg.cuelinks && cfg.cuelinks.enabled && cfg.cuelinks.cid) {
    out = cuelinksLink(url, cfg.cuelinks.cid); network = 'Cuelinks';
  }

  return { url: out, affiliated: out !== url, network, disclosure: DISCLOSURE };
}

// ---------- Exports (browser/worker/node) ----------
// unique const naam — classic scripts shared global scope mein collide na ho.
const affiliateApi = { DEFAULT_AFFILIATE_CONFIG, DISCLOSURE, affiliateUrl, amazonLink, flipkartLink, cuelinksLink, inrdealsLink, cardApplyUrl, networkApplyUrl, cardwizCardPage, CARD_APPLY_AFFILIATE, BANK_APPLY_AFFILIATE };
if (typeof module !== 'undefined' && module.exports) module.exports = affiliateApi;
if (typeof globalThis !== 'undefined') globalThis.CardWizAffiliate = affiliateApi;
