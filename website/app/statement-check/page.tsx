import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import StatementCheckLanding from "@/components/StatementCheckLanding";

export const metadata: Metadata = {
  title: "Credit Card Statement Check: See Which Card Would Have Paid You More",
  description:
    "Upload one Indian credit card statement PDF. CardWiz reads your real spends, shows what your card earned, which card would have earned the most after caps, and how much you miss each year. Free, no card number needed.",
  alternates: { canonical: "/statement-check" },
};

const FAQS = [
  {
    q: "What does the statement check show?",
    a: "Your monthly spend by category (shopping, food delivery, fuel, travel and more), what your current card earned on it, the card that would have earned the most on the same spends after reward caps and annual fee, and how much that difference is worth in a year.",
  },
  {
    q: "Is it safe to upload my statement?",
    a: "Your PDF and its password are read once to pull out the transactions and are not stored. CardWiz never asks for your card number, CVV, OTP or bank login.",
  },
  {
    q: "Which banks are supported?",
    a: "It is tuned for HDFC, SBI Card, ICICI and Axis statement PDFs, and reads most other Indian credit card statements that list date, merchant and amount. Password-protected PDFs work; you type the password once.",
  },
  {
    q: "Is it free?",
    a: "Yes. You get 3 free checks a day. Premium (₹399 a year) imports every statement, tracks missed savings by card each month and sends the monthly report.",
  },
];

export default function StatementCheckPage() {
  return (
    <>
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
      <StatementCheckLanding faqs={FAQS} />
    </>
  );
}
