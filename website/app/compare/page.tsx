import type { Metadata } from "next";
import { getCards, topRate, cardCategories } from "@/lib/cards";
import CompareTool, { type CompareCard } from "@/components/CompareTool";
import JsonLd from "@/components/JsonLd";
import PartnerOffers from "@/components/PartnerOffers";

export const metadata: Metadata = {
  title: "Compare Indian Credit Cards Side-by-Side",
  description:
    "Pick any 2–3 Indian credit or debit cards to compare reward rates, annual fees, networks, and bonus categories side by side — free on CardWiz.",
  alternates: { canonical: "/compare" },
};

export default async function ComparePage() {
  const cards = await getCards();

  // Trim to display-ready fields only (keeps the client payload small — no raw rules).
  const trimmed: CompareCard[] = cards.map((c) => ({
    id: c.id,
    name: c.name,
    bank: c.bank,
    network: c.network,
    type: c.type,
    cardType: c.cardType,
    topRate: topRate(c),
    baseRate: c.baseRate,
    annualFee: c.annualFee ?? 0,
    feeWaiverSpend: c.feeWaiverSpend ?? 0,
    categories: cardCategories(c),
    fuelSurchargeWaiver: !!c.fuelSurchargeWaiver,
  }));

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://cardwiz.in/" },
            { "@type": "ListItem", position: 2, name: "Compare Cards", item: "https://cardwiz.in/compare" },
          ],
        }}
      />
      <h1 className="text-2xl font-black sm:text-3xl">Compare cards side-by-side</h1>
      <p className="mt-2 text-sm text-subtle">
        Pick 2–3 cards for an instant side-by-side comparison of reward rates, fees, networks, and bonus categories.
      </p>
      <PartnerOffers placement="compare" className="mt-6" />
      <div className="mt-8">
        <CompareTool cards={trimmed} />
      </div>
    </div>
  );
}
