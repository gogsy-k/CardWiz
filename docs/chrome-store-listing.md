# CardWiz — Chrome Web Store Submission Kit

Copy-paste into the Developer Dashboard fields. Everything below reflects what the
extension actually does (accuracy matters — the Privacy tab is a signed certification).

---

## Store listing (refreshed 14 Dec 2026)

The item name and short description come from `manifest.json` (`name`, `description`),
so they change only when a new package is uploaded. Everything else is edited in the
dashboard's Store listing tab and saves without a new package.

**Item name** (manifest `name`, ≤ 75 chars)
CardWiz: Best Credit Card & Cashback at Checkout (India)

**Short description** (manifest `description`, ≤ 132 chars)
Which credit card to use? CardWiz shows your best card and bank offer at checkout on Amazon, Flipkart, Swiggy. 195+ Indian cards.

**Category:** Shopping
**Language:** English (India)

**Detailed description**
Which credit card should I use? CardWiz answers that at checkout, so you stop leaving cashback and reward points on the table. Built for Indian cards and Indian shopping sites.

BEST CARD AT CHECKOUT
• On Amazon, Flipkart, Myntra, Ajio, Nykaa, Meesho, Tata CLiQ, Swiggy, Zomato, BigBasket, Blinkit, Zepto, MakeMyTrip, Cleartrip, IRCTC, BookMyShow and District, a small panel shows which of YOUR cards earns the most on that exact amount.
• It reads the bank offer shown on the page (for example "10% instant discount on HDFC cards") and adds it to the reward, so the ranking is the real saving.
• Monthly caps and exclusions are counted. If your 5% card has already hit its cap this month, CardWiz tells you to use the next card.

197 INDIAN CREDIT AND DEBIT CARDS
• HDFC, SBI, ICICI, Axis, Amex, IDFC FIRST, Kotak, AU, IndusInd, HSBC, Federal, OneCard, Scapia, Jupiter and more.
• Top Cards: a list ranked by real value after fees.
• Suggest: pick a category and an amount, get the best card in a second.
• Portfolio score: see which spends your cards cover well and which they miss.

LIGHT AND DARK
• Follows your computer's light or dark setting, or pick one in More.

BILL REMINDERS
• Add your card's due date and get a Chrome notification before it, so you never pay a late fee.

PRIVACY FIRST
• Add a card by bank and last 4 digits only. We never ask for or store the full card number, CVV, expiry or bank login.
• Your cards stay on your device. Optional Google sign-in backs up only card names, last 4 digits and due dates to your own account.
• We don't sell your data.

FREE TOOLS ON CARDWIZ.IN
• Which card should I use: pick the shop and amount, get the answer for your own cards.
• Free statement check: upload a card statement PDF and see how much your card missed.
• Card rule changes: reward cuts and cap changes on Indian cards, with an alert when one of your synced cards changes.
• Missed-savings audit, airport lounge spend checker, points-to-₹ calculator and side-by-side compare.

Free to use with up to 3 cards. Premium (₹49/month or ₹399/year) adds unlimited cards, cloud sync, PDF statement upload, a missed-savings report and unlimited AI questions. CardWiz earns a small affiliate commission on some "Apply" and store links, at no extra cost to you.

**Single purpose** (required field)
CardWiz helps the user choose the credit or debit card that earns the most rewards at checkout, and reminds them of card bill due dates.

## Graphics (all in `store-screenshots/`)
- Screenshots 1280×800: `screenshot-1.png` … `screenshot-5.png` (already on the listing).
- Small promo tile 440×280: `small-promo-440x280.png` (new; needed to be featured).
- Marquee 1400×560: `marquee-1400x560.png` (new; used if the store features the item).

## Keywords people search (for reference, already worked into the copy)
best credit card for amazon, credit card cashback india, which credit card to use, credit card rewards, bank offers, hdfc sbi icici axis, bill reminder.

---

## Permission justifications
(one box per permission in the "Privacy practices" tab)

**storage**
Stores the user's saved cards (issuer, card type, last 4 digits, due date) and preferences locally on the device via chrome.storage.

**alarms**
Runs a periodic (twice-daily) background check to fire card bill-due-date reminders on time.

**notifications**
Shows the bill due-date reminders (and, if enabled, saved-offer alerts) as Chrome notifications.

**identity**
Optional Google Sign-In (chrome.identity) so a user can back up and sync their saved card list across their own devices. Sign-in is not required to use the core features.

**Host permission — https://cardwiz-backend.onrender.com/***
CardWiz's own backend: fetches the card catalog, and (only when signed in) syncs the user's card list and returns account/plan info.

**Content scripts / host access on the shopping sites**
(amazon.in, flipkart.com, myntra.com, ajio.com, nykaa.com, meesho.com, tatacliq.com, swiggy.com, zomato.com, bigbasket.com, blinkit.com, zeptonow.com, makemytrip.com, cleartrip.com, irctc.co.in, bookmyshow.com, district.in)
On these specific checkout/cart pages, the extension reads the payable amount and any visible bank-offer text to compute which of the user's cards saves the most and display it. This runs locally in the page; the page content is not stored or sent to our servers.

**Remote code:** None. All JavaScript is bundled in the package; nothing is fetched and executed at runtime.

---

## Data-use disclosures (Privacy practices tab)

Data collected / used:
- **Financial & payment info** — card metadata only: issuer/bank, card type, last 4 digits, bill due date. NO full card number, NO CVV, NO expiry. Used solely to recommend the best card and send bill reminders. Stored locally; optionally synced to the user's own account if signed in.
- **Personally identifiable info / Authentication info** — only if the user chooses Google Sign-In: name, email, profile picture and a session token, used to provide the optional cloud-sync/account feature.
- **Website content** — the payable amount and visible bank-offer text on a checkout page are read to compute the recommendation. Processed locally and ephemerally; not stored or transmitted.

Certifications (all true for CardWiz — check each):
- ☑ I do NOT sell or transfer user data to third parties outside the approved use cases.
- ☑ I do NOT use or transfer user data for purposes unrelated to the item's single purpose.
- ☑ I do NOT use or transfer user data to determine creditworthiness or for lending purposes.

**Privacy policy URL:** https://cardwiz.in/privacy

---

## Screenshots to capture (1280×800, ≥ 1, up to 5)
1. The checkout panel on an Amazon/Flipkart cart — best card + bank offer highlighted.
2. Popup "Top Cards" list.
3. Popup "My Cards" (with the bank logos + a due-date reminder chip).
4. Popup "Suggest" — category + amount → ranked result.
5. (Optional) the bill-reminder notification.

Store icon: the 128px icon is already in the package.

---

## After it's published (you get an extension ID)
1. Backend env: set **ALLOWED_EXTENSION_IDS** to the published ID (so the backend accepts the extension's requests).
2. Website `lib/constants.ts`: set **EXTENSION_PUBLISHED = true** and **CHROME_STORE_URL** to the real listing URL → the "Install" CTAs then point to the store.
3. Optional: set a real sponsor (or null) for FEATURED / real APPLY_URLS in `cardreferral.js`.
