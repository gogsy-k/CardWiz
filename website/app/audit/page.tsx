import type { Metadata } from "next";
import Link from "next/link";
import { getCards } from "@/lib/cards";
import PortfolioAuditClient from "@/components/PortfolioAuditClient";

export const metadata: Metadata = {
  title: "Free Credit Card Portfolio Audit & Missed Cashback Calculator (2026) · CardWiz",
  description:
    "Check in 30 seconds how much cashback you are missing on your current Indian credit cards. No login, no OTP — instant category cheat sheet and upgrade math.",
  alternates: { canonical: "/audit" },
};

const FAQS = [
  {
    q: "Credit card portfolio audit kaise kaam karta hai?",
    a: "Aap bas apne current wallet ke cards select karo aur apni monthly category spend (Amazon, Swiggy, Grocery, Fuel, Bills) daalo. CardWiz 197+ Indian cards ke live reward rules aur caps se calculate karta hai ki aap har saal kitne paise chhod rahe ho.",
  },
  {
    q: "Kya iske liye login ya card number dalna zaroori hai?",
    a: "Bilkul nahi. Yeh 100% free aur zero-login tool hai. Hum kabhi aapka card number, CVV, OTP ya bank login nahi maangte.",
  },
  {
    q: "Real bank statement ke hisaab se exact missed cashback kaise dekhein?",
    a: "Agar aap chahte hain ki aapke pichle 1-3 mahino ke actual CSV/PDF statements scan karke exact missed rupees aur cap exhaustion dikhaye, toh aap CardWiz Pro (₹49/mo) use kar sakte hain.",
  },
];

export default async function PortfolioAuditPage() {
  const cards = await getCards();

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />

      <nav className="text-xs text-muted">
        <Link href="/" className="hover:text-subtle">Home</Link> ·{" "}
        <span className="text-subtle">Portfolio Audit</span>
      </nav>

      <h1 className="mt-3 text-3xl font-black sm:text-4xl">
        Free Credit Card <span className="text-accent">Portfolio Audit</span>
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-subtle">
        30 seconds mein dekho aapke current cards aapko max rewards de rahe hain ya aap har saal ₹8,000–₹25,000 cashback chhod rahe ho. Zero login · {cards.length} Indian cards verified.
      </p>

      <div className="mt-8">
        <PortfolioAuditClient cards={cards} />
      </div>

      <section className="mt-12 space-y-3">
        <h2 className="text-xl font-extrabold">FAQs</h2>
        {FAQS.map((f) => (
          <div key={f.q} className="rounded-2xl border border-border bg-surface2 p-5">
            <h3 className="font-bold">{f.q}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-subtle">{f.a}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
