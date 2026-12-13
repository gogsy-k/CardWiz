# CardWiz — Distribution & Launch Copy Kit

Direct copy-paste templates to drive real Indian users to `https://cardwiz.in` and the Chrome Web Store extension.

---

## 1. Reddit (`r/CreditCardsIndia` / `r/IndiaInvestments`)
**Title:** I built a privacy-first Chrome extension + free web audit for Indian credit cards (no card numbers, no bank logins)

**Body:**
Got tired of guessing at Amazon/Flipkart/Myntra/Swiggy checkout which card actually beats caps + bank instant discounts, and whether my HDFC/ICICI card even hits its quarterly lounge spend requirement.

So I built **CardWiz** ([cardwiz.in](https://cardwiz.in)):
- **Checkout Widget (Chrome Extension):** Reads only the payable amount and visible bank offers on 17 Indian sites (Amazon, Flipkart, Myntra, Swiggy, Zomato, Blinkit, Zepto, Nykaa, Ajio, MMT, IRCTC, BookMyShow, etc.) and tells you which of *your* cards nets the most ₹ after monthly caps.
- **Zero Sensitive Data:** Never asks for full card numbers, CVV, OTPs, or net-banking logins — only card name + optional last 4 digits.
- **Free Web Tools (no sign-up needed):**
  - [Portfolio Cashback Audit](https://cardwiz.in/audit) — see how much cashback/points you're leaving on the table each month
  - [2026 Airport Lounge Spend Checker](https://cardwiz.in/lounge-checker)
  - [Points-to-₹ Value Calculator](https://cardwiz.in/points-calculator) (SmartBuy, EDGE Miles, Accor transfers)
  - [197+ Cards Compared](https://cardwiz.in/cards)

Would love honest feedback from folks here — especially if any card's 2026 cap or exclusion rule looks off!

---

## 2. X / Twitter Launch Post
Most Indians lose ₹8,000–₹20,000/yr using the wrong credit card at checkout — or missing monthly reward caps.

I built **CardWiz** (`cardwiz.in`):
- Compares 197+ Indian cards (HDFC, SBI, ICICI, Axis, Amex, RuPay UPI)
- Live Chrome extension tells you the best card on Amazon, Flipkart, Swiggy, Myntra & 13 more sites
- Zero card numbers, zero CVV, zero bank logins

Try the free 30-second Cashback Audit: https://cardwiz.in/audit
Chrome extension: https://chromewebstore.google.com/detail/cfjgbjaaooalbpmmijiodfippkdpfbpn

---

## 3. Instagram Reel / YouTube Short Script (30 sec)
- **0–4s (Hook):** "Stop paying full price on Amazon & Swiggy because you picked the wrong card at checkout."
- **4–14s (Demo):** Screen-record Amazon/Flipkart/Myntra checkout with the CardWiz widget popping up in the bottom-right corner showing exact `₹ cashback + ₹ bank offer` across your cards.
- **14–23s (Trust):** "Best part? Zero card numbers, zero CVV, zero bank logins — sirf card name daalo, aur monthly caps + bill due dates bhi track hote hain."
- **23–30s (CTA):** "Link in bio: `cardwiz.in` — phone pe ho to 'Email Me Desktop Link' dabao ya free 30-sec Cashback Audit chalao."

---

## 4. Remaining Manual External Logins (Cannot Be Automated Without Personal Credentials)
1. **Chrome Web Store Developer Console:** Upload `cardwiz-extension-v1.0.1.zip` (built at repo root).
2. **Render Dashboard (`cardwiz-backend`):** Set `ALLOWED_EXTENSION_IDS=cfjgbjaaooalbpmmijiodfippkdpfbpn`, and optionally upgrade `free → starter ($7/mo)` to eliminate cold starts.
3. **Cloudflare Pages Dashboard (`cardwiz`):** Add `NEXT_PUBLIC_GA_ID` (and `NEXT_PUBLIC_CLARITY_ID` if desired) in Environment Variables.
4. **Razorpay Live KYC:** Complete KYC with PAN + settlement bank account and switch `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` from `rzp_test_` to `rzp_live_` on Render.
