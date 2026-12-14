# CardWiz direction (Dec 2026)

## One line
**CardWiz tells Indians which credit card pays them the most, from how they actually spend.**
At checkout (extension) and for their next card (statement check → Apply).

## Who it's for
Salaried Indians, 22–40, with 1–3 credit cards, who shop on Amazon/Flipkart/Swiggy and suspect they use the wrong card.

## Why us, not the others
| Them | What they do | Where CardWiz wins |
|---|---|---|
| Paisabazaar, BankBazaar, CardInsider, CardExpert-style sites | Generic "best cards" lists and reviews, then Apply | We rank cards on **your** spends (statement or typed), after caps and fees |
| CRED, CheQ Wisor, SaveSage (apps) | Need bank/SMS/email linking; app-only | Works in the browser in 30 seconds, no card number, no bank login |
| Honey / Capital One Shopping / CashKaro | Coupons and cashback at checkout | We pick the **card** at checkout, plus bank offers |

## The money path
1. Visitor lands (SEO: best-card-for pages, card pages, compare pages).
2. Statement check or audit shows "you miss ₹X a year; Card Y fixes it".
3. **Apply** (affiliate link) → ₹500–3,000 per approved card.
4. Extension install → daily habit → Premium (₹49/mo or ₹399/yr) for monthly tracking.

Every recommendation surface must end in an Apply button with a paying link.

## Revenue model
1. **Card applications (main).** CPA per approved/activated card. Payouts listed on EarnKaro and INRDeals campaign pages (Dec 2026): SBI ₹2,240, Axis up to ₹2,975, ICICI up to ₹2,400, HDFC ₹1,500–2,300, IDFC up to ₹1,750, IndusInd up to ₹1,600, SC up to ₹3,500.  Only approved (often activated) cards pay, so track Apply clicks and approvals separately.
2. **Premium** ₹49/mo or ₹399/yr: unlimited statement checks, monthly missed-savings report, cap tracking, more than 3 cards in the extension, cloud sync.
3. **Shopping affiliates** (Amazon tag, INRDeals for Flipkart/Myntra/etc.): small, comes free with the extension.

## Affiliate programs to join (his step: sign-up, KYC, PAN/GST)
| Program | Covers | Already live in code? | What it needs |
|---|---|---|---|
| INRDeals (publisher id in use) | HDFC, Axis, SBI, AU, Federal, IDFC, IndusInd, HSBC, BoB, Yes, Scapia, Jupiter | Yes | Apply inside INRDeals for **ICICI**, **Standard Chartered**, **OneCard**, **Kotak**, **RBL** campaigns; then share the campaign URLs so they can be wired |
| EarnKaro | Most banks incl. ICICI, SBI, Axis, IDFC, Kiwi | No | Free signup (app), PAN for payouts; deep-link per card |
| Cuelinks | Bank CPL/CPA campaigns, BankBazaar | No | Website review, PAN, bank account |
| GroMo | Card CPA for partners/advisors | No | Partner KYC (PAN, Aadhaar) |
| American Express India | Amex cards | No | Check whether a publisher program is open; not confirmed |

Rule: only show **Apply** when the link pays (`lib/affiliate.ts → cardApplyUrl`). Otherwise show "Details".

## What to measure (weekly)
- Statement checks run, and % that click Apply (target 15%).
- Apply clicks per 1,000 visitors (target 20).
- Extension installs, weekly active, Premium conversions.

## Next 2 weeks
1. Get ICICI/SC/Kotak campaigns approved and wired (biggest gap: ICICI Amazon Pay is our #1 recommendation and has no paying link).
2. Statement check: email the report, "compare 2 statements" for Premium.
3. SEO: card + compare + best-card-for pages already exist; add "vs" pages for top 30 pairs, and a statement-analyzer landing per bank ("HDFC statement analyzer").
4. Chrome Web Store listing with new screenshots (Gogsy uploads).
