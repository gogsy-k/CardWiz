import type { Metadata } from "next";
import OffersClient from "@/components/OffersClient";
import JsonLd from "@/components/JsonLd";

export const metadata: Metadata = {
  title: "Bank Offers & Credit Card Discounts India",
  description:
    "Latest Indian credit and debit card bank offers — discounts, cashback deals, and limited-time promotions filtered by bank. Free on CardWiz.",
  alternates: { canonical: "/offers" },
};

export default function OffersPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://cardwiz.in/" },
            { "@type": "ListItem", position: 2, name: "Bank Offers", item: "https://cardwiz.in/offers" },
          ],
        }}
      />
      <OffersClient />
    </>
  );
}
