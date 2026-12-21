import type { MetadataRoute } from "next";

export const dynamic = "force-static";
import { getCards } from "@/lib/cards";
import { getPosts } from "@/lib/posts";
import { BEST_CARD_CATEGORIES } from "@/lib/best-cards";
import { COMPARE_PAIRS, pairToSlug } from "@/lib/compare";
import { STATEMENT_BANKS } from "@/lib/statement-banks";
import { GUIDES } from "@/lib/guides";

const BASE = "https://cardwiz.in";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes = [
    "", "/cards", "/audit", "/lounge-checker", "/points-calculator",
    "/find-my-card", "/ai", "/offers", "/news",
    "/pricing", "/best-credit-cards", "/which-card", "/statement-check", "/contact", "/compare", "/how-we-make-money", "/privacy", "/terms", "/refunds", "/shipping",
  ].map((path) => ({
    url: `${BASE}${path}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.7,
  }));

  const bestCardRoutes = BEST_CARD_CATEGORIES.map((c) => ({
    url: `${BASE}/best-card-for/${c.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const bankStatementRoutes = STATEMENT_BANKS.map((b) => ({
    url: `${BASE}/statement-check/${b.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const guideRoutes = [
    { url: `${BASE}/guides`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.7 },
    ...GUIDES.map((g) => ({
      url: `${BASE}/guides/${g.slug}`,
      lastModified: new Date(g.updated),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];

  const compareRoutes = COMPARE_PAIRS.map(([a, b]) => ({
    url: `${BASE}/compare/${pairToSlug(a, b)}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  // Card + post pages — backend slow/down ho to gracefully skip.
  let cardRoutes: MetadataRoute.Sitemap = [];
  let postRoutes: MetadataRoute.Sitemap = [];
  try {
    const cards = await getCards();
    cardRoutes = cards.map((c) => ({
      url: `${BASE}/cards/${c.id}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    }));
  } catch { /* skip */ }
  try {
    const posts = await getPosts();
    postRoutes = posts.map((p) => ({
      url: `${BASE}/news/${p.slug}`,
      lastModified: p.updatedAt ? new Date(p.updatedAt) : now,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    }));
  } catch { /* skip */ }

  return [...staticRoutes, ...bestCardRoutes, ...bankStatementRoutes, ...guideRoutes, ...compareRoutes, ...cardRoutes, ...postRoutes];
}
