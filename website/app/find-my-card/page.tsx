import type { Metadata } from "next";
import CardQuiz from "@/components/CardQuiz";

export const metadata: Metadata = {
  title: "Find My Card — 2-min quiz",
  description:
    "Answer 8 quick questions to find the best credit card for your exact spending. Privacy-first — your answers never leave your browser.",
  alternates: { canonical: "/find-my-card" },
};

export default function FindMyCardPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
      <CardQuiz />
    </div>
  );
}
