import type { Metadata } from "next";
import { getCards } from "@/lib/cards";
import HomeContent from "@/components/HomeContent";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function Home() {
  const cards = await getCards();
  const total = cards.length || 195;
  return <HomeContent total={total} />;
}
