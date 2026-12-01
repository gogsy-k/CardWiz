import type { Metadata } from "next";
import AiClient from "@/components/AiClient";

export const metadata: Metadata = {
  title: "Ask CardWiz AI — which card should you use?",
  description:
    "Ask CardWiz AI which Indian credit or debit card earns the highest rewards for any spend — instant, grounded card recommendations.",
  alternates: { canonical: "/ai" },
};

export default function AiPage() {
  return <AiClient />;
}
