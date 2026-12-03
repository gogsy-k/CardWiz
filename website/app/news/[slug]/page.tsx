import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPost, getPosts, formatDate, HREFLANG, LANG_LABEL } from "@/lib/posts";
import PostBody from "@/components/PostBody";
import ArticleLangBar from "@/components/ArticleLangBar";
import JsonLd from "@/components/JsonLd";

export const revalidate = 300;

export async function generateStaticParams() {
  const posts = await getPosts();
  return posts.map((p) => ({ slug: p.slug }));
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPost(slug);
  if (!data) return { title: "Not found" };
  const { post, translations } = data;

  // hreflang alternates: self + every published translation (self-referential).
  const languages: Record<string, string> = {
    [HREFLANG[post.lang]]: `/news/${post.slug}`,
  };
  for (const t of translations) languages[HREFLANG[t.lang]] = `/news/${t.slug}`;

  return {
    title: post.title,
    description: post.excerpt || post.title,
    alternates: { canonical: `/news/${post.slug}`, languages },
    openGraph: post.coverImage
      ? { title: post.title, images: [post.coverImage], type: "article", locale: HREFLANG[post.lang] }
      : { title: post.title, type: "article", locale: HREFLANG[post.lang] },
  };
}

export default async function NewsDetail({ params }: Params) {
  const { slug } = await params;
  const data = await getPost(slug);
  if (!data) notFound();
  const { post, translations } = data;

  return (
    <article className="mx-auto max-w-2xl px-5 py-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "NewsArticle",
          headline: post.title,
          description: post.excerpt || post.title,
          inLanguage: HREFLANG[post.lang],
          ...(post.publishedAt ? { datePublished: new Date(post.publishedAt).toISOString() } : {}),
          author: { "@type": post.authorName ? "Person" : "Organization", name: post.authorName || "CardWiz" },
          publisher: {
            "@type": "Organization",
            name: "CardWiz",
            logo: { "@type": "ImageObject", url: "https://cardwiz.in/opengraph-image" },
          },
          mainEntityOfPage: `https://cardwiz.in/news/${post.slug}`,
          ...(post.coverImage ? { image: [post.coverImage] } : {}),
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://cardwiz.in/" },
            { "@type": "ListItem", position: 2, name: "News", item: "https://cardwiz.in/news" },
            { "@type": "ListItem", position: 3, name: post.title, item: `https://cardwiz.in/news/${post.slug}` },
          ],
        }}
      />
      <Link href="/news" className="text-sm text-muted hover:text-subtle">
        ← All news
      </Link>

      {post.category && <div className="mt-5 text-xs font-semibold capitalize text-green">{post.category}</div>}
      <h1 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">{post.title}</h1>
      <div className="mt-2 text-sm text-muted">
        {post.authorName && <>{post.authorName} · </>}
        {formatDate(post.publishedAt)} · {LANG_LABEL[post.lang]}
      </div>

      {/* Auto-syncs article language with the navbar + manual "Read in" links */}
      <ArticleLangBar currentLang={post.lang} currentSlug={post.slug} translations={translations} />

      {post.coverImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={post.coverImage}
          alt=""
          loading="lazy"
          className="mt-6 w-full rounded-2xl border border-border object-cover"
        />
      )}

      <div className="mt-8">
        <PostBody content={post.content} />
      </div>

      {/* Free tools CTA strip — passes authority & guides readers to calculators */}
      <aside className="mt-12 rounded-2xl border border-border bg-surface2 p-6">
        <h2 className="text-base font-extrabold">Check your cards against 2026 rules</h2>
        <p className="mt-1 text-xs leading-relaxed text-subtle">
          Zero card number, CVV, or bank login needed across all CardWiz tools.
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5 text-xs font-bold">
          <Link href="/audit" className="rounded-lg bg-accent px-3.5 py-2 text-onaccent hover:bg-blue">
            Free Portfolio Audit →
          </Link>
          <Link href="/lounge-checker" className="rounded-lg border border-border bg-surface px-3.5 py-2 text-fg hover:border-accent">
            2026 Lounge Spend Checker
          </Link>
          <Link href="/points-calculator" className="rounded-lg border border-border bg-surface px-3.5 py-2 text-fg hover:border-accent">
            Points to ₹ Calculator
          </Link>
          <Link href="/compare" className="rounded-lg border border-border bg-surface px-3.5 py-2 text-fg hover:border-accent">
            Compare Cards Side-by-Side
          </Link>
        </div>
      </aside>
    </article>
  );
}
