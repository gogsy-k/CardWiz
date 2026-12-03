import type { Metadata } from "next";
import PricingContent from "@/components/PricingContent";
import JsonLd from "@/components/JsonLd";

export const metadata: Metadata = {
  title: "CardWiz Pro Pricing: Statement Audit & AI",
  description:
    "CardWiz plans — Free, Premium (₹49/mo · ₹399/yr) and Pro (₹99/mo · ₹799/yr). Core card matching is free forever. Privacy-first.",
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://cardwiz.in/" },
            { "@type": "ListItem", position: 2, name: "Pricing", item: "https://cardwiz.in/pricing" },
          ],
        }}
      />
      <PricingContent />
    </>
  );
}
