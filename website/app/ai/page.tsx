import type { Metadata } from "next";
import AiClient from "@/components/AiClient";
import JsonLd from "@/components/JsonLd";

export const metadata: Metadata = {
  title: "Ask CardWiz AI: Best Card for Any Spend",
  description:
    "Ask CardWiz AI which Indian credit or debit card earns the highest rewards for any spend — instant, grounded card recommendations.",
  alternates: { canonical: "/ai" },
};

export default function AiPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://cardwiz.in/" },
            { "@type": "ListItem", position: 2, name: "CardWiz AI", item: "https://cardwiz.in/ai" },
          ],
        }}
      />
      <AiClient />
    </>
  );
}
