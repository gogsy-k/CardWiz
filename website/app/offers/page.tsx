import type { Metadata } from "next";
import OffersClient from "@/components/OffersClient";

export const metadata: Metadata = {
  title: "Bank offers & card discounts",
  description:
    "Latest Indian credit and debit card bank offers — discounts, cashback deals, and limited-time promotions filtered by bank. Free on CardWiz.",
  alternates: { canonical: "/offers" },
};

export default function OffersPage() {
  return <OffersClient />;
}
