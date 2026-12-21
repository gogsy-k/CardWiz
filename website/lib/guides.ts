/*
 * Evergreen credit card how-to guides (/guides/<slug>).
 * Picked from Semrush India searches (Dec 2026): "how to increase credit card limit" 4,400/mo,
 * "how to close credit card" 3,600/mo, "how to redeem credit card points" 1,600/mo,
 * "minimum due credit card" 1,300/mo, "credit card against fd" 9,900/mo, "credit card emi" 1,900/mo. RBI rules are from the Master Direction on Credit and
 * Debit Cards (2022, as amended), checked on rbi.org.in on 21 Dec 2026.
 */

export type GuideSection = {
  heading: string;
  /** Plain paragraphs. */
  paragraphs?: string[];
  /** Bullet points. */
  points?: string[];
};

export type Guide = {
  slug: string;
  title: string;
  /** Short name for links and cards. */
  short: string;
  description: string;
  /** 2-3 lines that answer the question straight away. */
  answer: string[];
  sections: GuideSection[];
  faqs: { q: string; a: string }[];
  /** Internal CardWiz links that help with the task. */
  related: { href: string; label: string }[];
  updated: string; // ISO date
};

export const RBI_SOURCE = {
  label: "RBI Master Direction: Credit Card and Debit Card, Issuance and Conduct Directions, 2022",
  url: "https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?Id=12300",
};

export const GUIDES: Guide[] = [
  {
    slug: "how-to-increase-credit-card-limit",
    title: "How to Increase Your Credit Card Limit in India (2026)",
    short: "How to increase your credit card limit",
    description:
      "Ways to get a higher credit card limit in India: pre-approved offers in your bank app, a request with income proof, and the habits banks look for. Plus the RBI rule on consent.",
    answer: [
      "Check your bank's app or net banking for a pre-approved limit increase first: it's usually the quickest route and often needs no documents.",
      "If there's no offer, ask for one with your latest income proof. Banks usually look at 6 to 12 months of on-time payments and low use of your current limit.",
      "Under RBI rules, a bank can't raise your limit without your explicit consent, so an increase only happens when you accept it.",
    ],
    sections: [
      {
        heading: "1. Accept a pre-approved offer",
        paragraphs: [
          "Most banks show limit increase offers in the card section of their app or net banking, and some send them by SMS or email. Accepting one takes a few taps. Only use offers you open yourself in the bank's own app or site, not links in messages.",
        ],
      },
      {
        heading: "2. Request an increase",
        points: [
          "Use the bank's app, net banking or customer care, and ask for the amount you need.",
          "Keep your latest salary slips, ITR or bank statements ready. A higher income since you got the card is the strongest reason for a bigger limit.",
          "The bank may check your credit report before deciding.",
        ],
      },
      {
        heading: "3. Habits that make an increase more likely",
        points: [
          "Pay the full bill on time, every month.",
          "Keep your spending well below your limit. Using a small share of it looks safer to banks than maxing it out.",
          "Use the card regularly. A card that's rarely used gives the bank little to go on.",
          "Keep your income and contact details up to date with the bank.",
        ],
      },
      {
        heading: "When a higher limit isn't a good idea",
        paragraphs: [
          "If you already carry a balance from month to month, a bigger limit makes it easier to owe more at credit card interest rates, which are often over 3% a month. Clear the balance first.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can my bank increase my credit limit without asking me?",
        a: "No. The RBI's credit card rules say card issuers can't raise your limit or upgrade your card without your explicit consent.",
      },
      {
        q: "Does asking for a higher limit affect my credit score?",
        a: "It can, a little, if the bank checks your credit report for the request. Accepting a pre-approved offer usually doesn't need a new check, but ask your bank if you want to be sure.",
      },
      {
        q: "How often can I ask for a limit increase?",
        a: "There's no fixed rule, but banks usually review a card after 6 to 12 months of use. Asking again soon after a refusal rarely helps unless your income has gone up.",
      },
    ],
    related: [
      { href: "/statement-check", label: "Check what your card earns on your real spends" },
      { href: "/best-credit-cards", label: "Best credit cards in India" },
    ],
    updated: "2026-12-21",
  },
  {
    slug: "how-to-close-credit-card",
    title: "How to Close a Credit Card in India: Steps and RBI Rules (2026)",
    short: "How to close a credit card",
    description:
      "Close a credit card the right way: clear dues, use your points, stop auto-debits and send the request. Your bank must close it within 7 working days or pay you ₹500 a day.",
    answer: [
      "Pay everything you owe, use up your reward points and move any auto-debits, then ask the bank to close the card through its app, net banking, customer care or email.",
      "Once your dues are paid, the RBI requires the bank to close the card within 7 working days. If it's late, the bank must pay you ₹500 for every day of delay.",
    ],
    sections: [
      {
        heading: "Before you close the card",
        points: [
          "Pay the full outstanding, including any EMIs still running on the card.",
          "Redeem your reward points or cashback. They're usually lost when the card closes.",
          "Move subscriptions, bill payments and other auto-debits to another card or account.",
          "Remove the card from UPI apps, wallets and saved cards on shopping sites.",
        ],
      },
      {
        heading: "How to send the request",
        points: [
          "Through the bank's app or net banking, where most banks have a closure option in the card menu.",
          "By calling customer care, or by email or letter to the bank.",
          "Ask for a written confirmation or reference number, and note the date you asked.",
        ],
      },
      {
        heading: "What the RBI rules say",
        points: [
          "The bank must close the card within 7 working days of your request, as long as all dues are paid.",
          "If it doesn't, it must pay you ₹500 for each day of delay until the card is closed.",
          "The bank must report the closure to the credit bureaus.",
          "A card you haven't used for over a year can be closed by the bank after it tells you, if you don't reply within 30 days.",
        ],
      },
      {
        heading: "How closing a card affects your credit score",
        paragraphs: [
          "Closing a card lowers your total available credit, so the same spending uses a bigger share of your limits. Closing your oldest card can also shorten your credit history. If the card has no annual fee, keeping it open and using it lightly can be better for your score.",
        ],
      },
    ],
    faqs: [
      {
        q: "How long does a bank take to close a credit card?",
        a: "Under RBI rules, no more than 7 working days after your request, provided you've paid all dues. After that, the bank owes you ₹500 for each day of delay.",
      },
      {
        q: "Will closing a credit card hurt my CIBIL score?",
        a: "It can, a little, because your total available credit goes down and, for an old card, your credit history gets shorter. Paying on time matters far more.",
      },
      {
        q: "What happens to my reward points when I close the card?",
        a: "Most banks cancel unused points when the card closes, so redeem them first.",
      },
    ],
    related: [
      { href: "/best-card-for/lifetime-free", label: "Lifetime-free cards you don't need to close" },
      { href: "/points-calculator", label: "What your reward points are worth in ₹" },
    ],
    updated: "2026-12-21",
  },
  {
    slug: "credit-card-minimum-amount-due",
    title: "Credit Card Minimum Amount Due: What It Means and What It Costs (2026)",
    short: "What the minimum amount due means",
    description:
      "Paying only the minimum amount due avoids a late fee, but interest is charged on the rest of the bill and new purchases lose their interest-free period. Here's how it works in India.",
    answer: [
      "The minimum amount due is the smallest payment that keeps your card in good standing. Paying it avoids late fees, but it doesn't avoid interest.",
      "Interest is charged on the unpaid balance, often over 3% a month, and you usually lose the interest-free period on new purchases until the bill is fully cleared. Pay the total amount due whenever you can.",
    ],
    sections: [
      {
        heading: "What the minimum amount due includes",
        paragraphs: [
          "Each bank sets its own formula. It's usually a small share of the outstanding balance, commonly around 5%, plus any EMIs, fees and amounts over your limit that are due that month. RBI rules say the minimum must be set so the balance can't keep growing if you pay it (no \"negative amortisation\").",
        ],
      },
      {
        heading: "What happens if you pay only the minimum",
        points: [
          "No late fee, and the account isn't reported as past due.",
          "Interest is charged on the unpaid part of the bill, often over 3% a month, which is more than 36% a year.",
          "Most banks also stop the interest-free period on new purchases until you pay the bill in full.",
          "A high balance carried from month to month also uses up more of your limit, which can lower your credit score.",
        ],
      },
      {
        heading: "What happens if you miss even the minimum",
        points: [
          "Under RBI rules, a late fee can be charged, and the account reported as past due to the credit bureaus, only once it's more than 3 days past the due date.",
          "The late fee is worked out on the amount still unpaid after the due date.",
          "Late payments stay on your credit report and can hurt your score for years.",
        ],
      },
    ],
    faqs: [
      {
        q: "Is it okay to pay only the minimum amount due?",
        a: "Once in a while, to avoid a late fee when cash is short, yes. As a habit, no: interest on the rest of the bill is usually over 3% a month.",
      },
      {
        q: "Does paying the minimum amount due affect my credit score?",
        a: "Paying at least the minimum on time keeps the account from being reported as late. But a balance carried every month keeps your credit use high, which can lower your score.",
      },
      {
        q: "When does a late fee apply?",
        a: "RBI rules allow a late fee only when the account is more than 3 days past the due date, and only on the amount still unpaid after the due date.",
      },
    ],
    related: [
      { href: "/statement-check", label: "Check your statement for missed rewards" },
      { href: "/best-card-for/lifetime-free", label: "Lifetime-free credit cards" },
    ],
    updated: "2026-12-21",
  },
  {
    slug: "how-to-redeem-credit-card-reward-points",
    title: "How to Redeem Credit Card Reward Points for the Best Value (2026)",
    short: "How to redeem reward points",
    description:
      "Where to redeem credit card reward points in India, from statement credit and vouchers to air miles, and how to work out what each point is really worth before you spend it.",
    answer: [
      "Log in to your bank's app or rewards portal and pick a redemption: statement credit, vouchers, catalogue products, or airline and hotel transfers on some cards.",
      "The same points can be worth very different amounts depending on how you use them, so work out the rupee value per point for each option and check for expiry dates and redemption fees first.",
    ],
    sections: [
      {
        heading: "Where you can redeem points",
        points: [
          "Statement credit or cashback: simple and often a fixed rupee value per point.",
          "Gift vouchers for shopping, food or travel brands, sometimes at a better rate than statement credit.",
          "The bank's product catalogue, which is often the lowest value per point.",
          "Air miles and hotel points on travel cards, which can give the most value if you use them for flights or stays.",
        ],
      },
      {
        heading: "Work out what a point is worth",
        paragraphs: [
          "Divide the rupee value you get by the points it costs. If 1,000 points get you a ₹250 voucher, each point is worth ₹0.25. Compare that across options and pick the highest, as long as it's something you'd actually use.",
        ],
      },
      {
        heading: "Before you redeem",
        points: [
          "Check when your points expire. Many cards cancel points after a few years, and all of them when the card closes.",
          "Look for a redemption fee. Some banks charge one per redemption, so redeem fewer, larger amounts.",
          "Check whether the reward is taxable or has a minimum number of points.",
        ],
      },
    ],
    faqs: [
      {
        q: "What is one credit card reward point worth in rupees?",
        a: "It depends on the card and how you redeem. Many cards give around ₹0.20 to ₹1 a point; travel cards can give more when points are moved to airline or hotel programmes.",
      },
      {
        q: "Do credit card reward points expire?",
        a: "On many cards, yes, usually a few years after you earn them, and they're usually lost when you close the card. Check your bank's reward terms.",
      },
      {
        q: "Is statement credit a good way to redeem points?",
        a: "It's the simplest, but not always the best value. Compare its rupee value per point with vouchers and transfers first.",
      },
    ],
    related: [
      { href: "/points-calculator", label: "Reward points to ₹ calculator" },
      { href: "/best-card-for/travel", label: "Best travel credit cards" },
    ],
    updated: "2026-12-21",
  },
  {
    slug: "credit-card-against-fd",
    title: "Credit Card Against FD: How It Works in India (2026)",
    short: "Credit card against FD",
    description:
      "A credit card against a fixed deposit (FD) needs no income proof or credit history. Here's how the limit, interest and risks work, and when it makes sense.",
    answer: [
      "A credit card against FD is a secured card: you open a fixed deposit with the bank, and it gives you a card with a limit based on that deposit.",
      "It's one of the easiest cards to get with no income proof or credit history, and your FD keeps earning interest. If you don't pay the bill, the bank can use the FD to recover what you owe.",
    ],
    sections: [
      {
        heading: "How it works",
        points: [
          "You open an FD, or link an existing one, and the bank holds it as security for the card.",
          "Your limit is a share of the FD, often between 80% and 100% depending on the bank. ICICI Bank says up to 90%; IDFC FIRST says 100% on its FD-backed cards.",
          "The FD keeps earning interest at its normal rate while it backs the card.",
          "You can't break the FD while the card is open without paying off the card first.",
        ],
      },
      {
        heading: "Who it suits",
        points: [
          "Students, homemakers, freelancers and first-time earners who can't show salary slips.",
          "Anyone building or rebuilding a credit score. The card is reported to credit bureaus like any other card, so on-time payments help your score.",
          "People who want a card but want to keep spending tied to money they already have.",
        ],
      },
      {
        heading: "What to watch out for",
        points: [
          "It's still a credit card. Interest on an unpaid bill is the same as on other cards, often over 3% a month, far more than the FD earns.",
          "If you miss payments, the bank can use your FD to recover the dues, and the late payments still go on your credit report.",
          "Minimum FD amounts vary a lot by bank, from a few thousand rupees to ₹50,000, so check before you apply.",
        ],
      },
      {
        heading: "Closing the card or the FD",
        paragraphs: [
          "Pay the full outstanding first, then ask the bank to close the card and release the lien on your FD. Under RBI rules, a bank must close a card within 7 working days of your request once dues are cleared, or pay you ₹500 for each day of delay.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can I get a credit card against FD with no income proof?",
        a: "Yes. That's the main point of these cards: the FD is the security, so most banks don't ask for salary slips or a credit history.",
      },
      {
        q: "Does a credit card against FD improve my credit score?",
        a: "It can. It's reported to the credit bureaus like any credit card, so paying the full bill on time each month builds your credit history.",
      },
      {
        q: "Will my FD still earn interest?",
        a: "Yes. The FD keeps earning interest at its normal rate while it backs the card. Interest is taxed as usual.",
      },
      {
        q: "Can I upgrade to a normal credit card later?",
        a: "Often, yes. After several months of on-time payments, many banks offer an unsecured card. Check your bank's own terms.",
      },
    ],
    related: [
      { href: "/cards/idfc-first-wow", label: "IDFC FIRST WoW! card (against FD)" },
      { href: "/cards/icici-instant-platinum", label: "ICICI Instant Platinum card (against FD)" },
      { href: "/best-card-for/lifetime-free", label: "Lifetime-free credit cards" },
    ],
    updated: "2026-12-21",
  },
  {
    slug: "credit-card-emi",
    title: "Credit Card EMI: How It Works and What It Really Costs (2026)",
    short: "How credit card EMI works",
    description:
      "Converting a credit card purchase to EMI spreads the cost over months, but interest, processing fees and GST add up. Here's how it works in India and what RBI rules say about no-cost EMI.",
    answer: [
      "Credit card EMI splits a big purchase into fixed monthly payments. You can choose it at checkout or convert a purchase later in your bank's app or net banking.",
      "It's usually cheaper than carrying the balance at card interest, but not free: expect interest, a processing fee and GST unless it's a real no-cost offer. RBI rules require the bank to show the principal, interest and any discount clearly.",
    ],
    sections: [
      {
        heading: "Two ways to get EMI",
        points: [
          "At checkout: pick EMI as the payment option and choose a tenure, usually 3 to 24 months.",
          "After the purchase: convert an eligible transaction in your bank's app, net banking or by calling customer care, usually before the bill is generated.",
        ],
      },
      {
        heading: "What it costs",
        points: [
          "Interest on the EMI, set by the bank and lower than normal card interest in most cases.",
          "A one-time processing fee, which many banks charge.",
          "GST on the interest and the fee.",
          "A fee if you close the EMI early (foreclosure), on many cards.",
          "The full purchase amount is blocked on your limit at the start and is freed up as you pay each EMI.",
        ],
      },
      {
        heading: "What no-cost EMI really means",
        paragraphs: [
          "With no-cost EMI, the seller or brand usually gives an upfront discount equal to the interest, so you pay about the product's price in total. RBI rules say a bank must clearly show the principal, interest and any upfront discount before conversion and on your bill, and EMI with an interest component must not be passed off as zero-interest or no-cost EMI.",
          "The processing fee and GST on the interest can still apply, so check the total you'll pay, not just the monthly amount.",
        ],
      },
      {
        heading: "When EMI makes sense",
        points: [
          "For a planned big purchase you can't pay in one month, EMI is usually cheaper than paying only the minimum amount due.",
          "If you can pay the full bill by the due date, paying in full costs nothing extra and is cheaper than any EMI with fees.",
        ],
      },
    ],
    faqs: [
      {
        q: "Is no-cost EMI really free?",
        a: "Often not completely. The interest is usually offset by a discount, but a processing fee and GST can still apply. RBI rules say interest-bearing EMI can't be called no-cost.",
      },
      {
        q: "Does credit card EMI affect my credit score?",
        a: "Paying each EMI on time is fine for your score. Missing one is reported like any missed card payment.",
      },
      {
        q: "Can I close a credit card EMI early?",
        a: "Usually yes, through the bank's app or customer care, but many banks charge a foreclosure fee plus GST. Check your card's terms.",
      },
      {
        q: "Do I earn reward points on EMI purchases?",
        a: "It depends on the bank. Some give points on the original purchase, some exclude EMI transactions. Check your card's reward terms.",
      },
    ],
    related: [
      { href: "/guides/credit-card-minimum-amount-due", label: "What the minimum amount due means" },
      { href: "/best-card-for/online-shopping", label: "Best online shopping cards" },
      { href: "/statement-check", label: "Check your statement for missed rewards" },
    ],
    updated: "2026-12-21",
  },
];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
