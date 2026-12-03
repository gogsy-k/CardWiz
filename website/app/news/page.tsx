import type { Metadata } from "next";
import { getPosts } from "@/lib/posts";
import NewsIndex from "@/components/NewsIndex";
import JsonLd from "@/components/JsonLd";

export const metadata: Metadata = {
  title: "India Credit Card News & Lounge Rules (2026)",
  description:
    "Latest Indian credit card devaluations, lounge access updates, RBI guidelines, and reward strategy guides from CardWiz.",
  alternates: { canonical: "/news" },
};

export const revalidate = 300;

export default async function NewsPage() {
  const posts = await getPosts();
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "India Credit Card News & Guides",
          url: "https://cardwiz.in/news",
        }}
      />
      <NewsIndex posts={posts} />
    </>
  );
}
