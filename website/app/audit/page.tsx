import type { Metadata } from "next";
import Link from "next/link";
import { getCards } from "@/lib/cards";
import PortfolioAuditClient from "@/components/PortfolioAuditClient";

export const metadata: Metadata = {
  title: "Free Credit Card Audit & Cashback Calculator",
  description:
    "Check in 30 seconds how much cashback you are missing on your current Indian credit cards. No login, no OTP — instant category cheat sheet and upgrade math.",
  alternates: { canonical: "/audit" },
};

export default async function PortfolioAuditPage() {
  const cards = await getCards();
  const countLabel = `${cards.length || 195}+`;

  const faqs = [
    {
      q: "How does the credit card portfolio audit work?",
      a: `Simply pick the cards in your wallet and enter your monthly category spends (Amazon, Flipkart, Swiggy, Grocery, Fuel, Bills). CardWiz compares ${countLabel} Indian credit cards—including monthly reward caps—to calculate how much cashback you leave on the table every year.`,
    },
    {
      q: "Do I need to sign in or enter my card number?",
      a: "Never. This portfolio audit is 100% free and zero-login. We never ask for your full card number, CVV, OTP, or bank password.",
    },
    {
      q: "How can I audit my actual past bank statements?",
      a: "Sign in with Google and upload one credit card statement PDF (password-protected PDFs work) for a free check: what your card earned, the best single card for those exact spends, and your missed rewards per year. CardWiz Premium (₹399/year) imports every statement and tracks missed savings each month.",
    },
  ];

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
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
        See in 30 seconds whether your current cards maximize your spends or leave ₹8,000–₹25,000/year behind. Zero login · {countLabel} Indian cards verified.
      </p>

      <div className="mt-8">
        <PortfolioAuditClient cards={cards} />
      </div>

      <section className="mt-12 space-y-3">
        <h2 className="text-xl font-extrabold">Frequently Asked Questions</h2>
        {faqs.map((f) => (
          <div key={f.q} className="rounded-2xl border border-border bg-surface2 p-5">
            <h3 className="font-bold">{f.q}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-subtle">{f.a}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
