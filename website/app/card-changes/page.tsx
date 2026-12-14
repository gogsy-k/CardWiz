import type { Metadata } from "next";
import CardChangesClient from "@/components/CardChangesClient";

export const metadata: Metadata = {
  title: "Credit Card Devaluations & Rule Changes in India",
  description:
    "Latest reward cuts, cap changes and fee changes on Indian credit cards, recorded when CardWiz re-verifies each card. Signed-in CardWiz users get an alert when one of their cards changes.",
  alternates: { canonical: "/card-changes" },
};

export default function CardChangesPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-10 sm:py-14">
      <h1 className="text-3xl font-extrabold tracking-tight">Card devaluations and rule changes</h1>
      <p className="mt-2 text-sm text-subtle">
        Reward cuts, cap changes and fee changes on Indian credit cards, recorded each time we re-verify a card.
        Sign in to the CardWiz Chrome extension and your saved cards sync, so you get an alert here when one of
        them changes.
      </p>
      <div className="mt-6">
        <CardChangesClient />
      </div>
      <p className="mt-6 text-xs text-muted">
        Always check the bank&apos;s own page before you apply or change how you pay.
      </p>
    </div>
  );
}
