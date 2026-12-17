import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import JsonLd from "@/components/JsonLd";

export const metadata: Metadata = {
  alternates: { canonical: "/how-we-make-money" },
  title: "How CardWiz Makes Money",
  description:
    "CardWiz is free to use. We earn a commission when you get a card through our Apply links, from Premium, and from marked shopping links. Payouts never change our rankings.",
};

const faqs = [
  {
    q: "Is CardWiz free?",
    a: "Yes. The statement check, which-card tool, compare, best-card lists, card pages and the Chrome extension are free. Premium (₹49 a month or ₹399 a year) adds ongoing tracking for people who want it.",
  },
  {
    q: "Does CardWiz get paid when I apply for a card?",
    a: "Sometimes. For some cards we have an affiliate link through partner networks such as INRDeals and EarnKaro. If you apply through that link and the bank approves you, the network pays us a commission. You pay nothing extra.",
  },
  {
    q: "Do commissions change which card CardWiz recommends?",
    a: "No. Rankings come only from your spends, each card's reward rules, caps and fees. A card that pays us nothing can rank first, and often does. Cards we earn on appear separately in a box labelled \"Partner offers\".",
  },
  {
    q: "Does CardWiz see my card application?",
    a: "No. Apply links open the bank's own website. You apply there, the bank decides, and CardWiz never sees what you enter.",
  },
];

export default function HowWeMakeMoney() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />
      <LegalPage title="How CardWiz makes money" updated="Last updated: 15 December 2026">
        <p>
          <b>In short:</b> CardWiz is free to use. We earn when you get a card through one of our
          Apply links, when you buy Premium, and when you shop through a marked store link. None of
          this changes how we rank cards.
        </p>

        <h2>1. Card applications</h2>
        <ul>
          <li>
            For some cards we have an affiliate link through partner networks such as INRDeals and
            EarnKaro. If the bank approves you through that link, the network pays us a commission.
          </li>
          <li>You pay nothing extra, and the card&apos;s fees and rewards are exactly the same.</li>
          <li>
            The link opens the bank&apos;s own website. You apply there and the bank decides. We are
            not a bank or a bank&apos;s agent, and we never see your application.
          </li>
        </ul>

        <h2>2. Premium</h2>
        <ul>
          <li>
            Premium costs ₹49 a month or ₹399 a year (Pro: ₹99 a month or ₹799 a year). See{" "}
            <Link href="/pricing">Plans &amp; Pricing</Link>.
          </li>
          <li>
            Founders&apos; offer: until 31 January 2027, the first 500 people can get Premium for ₹99 a year
            (renews yearly at ₹99, cancel anytime).
          </li>
          <li>Everything you need to choose a card stays free.</li>
        </ul>

        <h2>3. Shopping links</h2>
        <ul>
          <li>
            Some store links (for example Amazon, Nykaa, MakeMyTrip) are affiliate links. If you buy
            after clicking one, the store may pay us a small commission.
          </li>
          <li>These links are marked as partner or sponsored links where they appear.</li>
        </ul>

        <h2>4. How rankings work</h2>
        <ul>
          <li>
            We rank cards on what they would return on your spends, after each card&apos;s reward
            rules, monthly caps, exclusions and annual fee.
          </li>
          <li>
            Whether a card pays us has no effect on its rank. A card that pays us nothing can rank
            first.
          </li>
          <li>
            Cards we earn on are shown in a separate box labelled &quot;Partner offers&quot;, never
            mixed into your ranking.
          </li>
        </ul>

        <h2>5. Your data</h2>
        <ul>
          <li>We never ask for your card number, CVV, OTP or net-banking login.</li>
          <li>
            Statement PDFs are read in memory and never stored. A PDF password, if you enter one, is
            never stored or logged.
          </li>
          <li>
            Read the full <Link href="/privacy">Privacy Policy</Link>, or{" "}
            <Link href="/contact">contact us</Link> with any question.
          </li>
        </ul>
      </LegalPage>
    </>
  );
}
