import type { Metadata } from "next";
import WhichCardClient from "@/components/WhichCardClient";
import JsonLd from "@/components/JsonLd";

export const metadata: Metadata = {
  title: "Which Credit Card Should I Use? Instant Answer for Amazon, Swiggy, Fuel & More",
  description:
    "Pick where you're paying and the amount, add the cards you have, and see which one gives the most back, after reward caps. Works on your phone; nothing leaves your browser.",
  alternates: { canonical: "/which-card" },
};

const FAQS = [
  {
    q: "Which credit card should I use for this purchase?",
    a: "Choose the merchant (Amazon, Flipkart, Swiggy, Zomato, Blinkit, a petrol pump, IRCTC and more) and the amount. CardWiz ranks the cards you added by the reward you'd get, counting brand-only rates only on that brand and monthly caps.",
  },
  {
    q: "Do I need to sign in or share card numbers?",
    a: "No. You pick cards by name and they're saved only in your browser. No card number, CVV or bank login is ever asked.",
  },
];

export default function WhichCardPage() {
  return (
    <div className="mx-auto max-w-xl px-5 py-8 sm:py-12">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQS.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />
      <h1 className="text-3xl font-extrabold tracking-tight">Which card should I use?</h1>
      <p className="mt-2 text-sm text-subtle">
        Pick where you&apos;re paying and how much. CardWiz tells you which of your cards gives the most back.
      </p>
      <div className="mt-6">
        <WhichCardClient />
      </div>
    </div>
  );
}
