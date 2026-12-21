import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import { GUIDES, getGuide, RBI_SOURCE } from "@/lib/guides";

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await props.params;
  const g = getGuide(slug);
  if (!g) return { title: "Not found" };
  return {
    title: g.title,
    description: g.description,
    alternates: { canonical: `/guides/${g.slug}` },
    openGraph: { title: `${g.title} · CardWiz`, description: g.description, url: `/guides/${g.slug}` },
  };
}

const prettyDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default async function GuidePage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const g = getGuide(slug);
  if (!g) notFound();

  const others = GUIDES.filter((x) => x.slug !== g.slug);

  return (
    <div className="mx-auto max-w-3xl px-5 py-14">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: g.title,
          description: g.description,
          dateModified: g.updated,
          author: { "@type": "Organization", name: "CardWiz" },
          publisher: { "@type": "Organization", name: "CardWiz", url: "https://cardwiz.in" },
          mainEntityOfPage: `https://cardwiz.in/guides/${g.slug}`,
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: g.faqs.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://cardwiz.in/" },
            { "@type": "ListItem", position: 2, name: "Guides", item: "https://cardwiz.in/guides" },
            { "@type": "ListItem", position: 3, name: g.short, item: `https://cardwiz.in/guides/${g.slug}` },
          ],
        }}
      />

      <nav className="text-xs text-muted">
        <Link href="/" className="hover:text-subtle">Home</Link> ·{" "}
        <Link href="/guides" className="hover:text-subtle">Guides</Link> ·{" "}
        <span className="text-subtle">{g.short}</span>
      </nav>

      <div className="cw-card mt-4 rounded-3xl p-7 sm:p-10">
        <h1 className="text-3xl font-extrabold text-fg sm:text-4xl">{g.title}</h1>
        <div className="mt-1.5 text-xs font-medium text-muted">Last updated: {prettyDate(g.updated)}</div>

        <div className="mt-6 rounded-2xl border border-border bg-surface2 p-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-muted">Short answer</div>
          {g.answer.map((line, i) => (
            <p key={i} className="mt-2 text-base leading-relaxed text-fg">{line}</p>
          ))}
        </div>

        <div className="legal mt-7 border-t border-border pt-6">
          {g.sections.map((s) => (
            <section key={s.heading}>
              <h2>{s.heading}</h2>
              {s.paragraphs?.map((p, i) => <p key={i}>{p}</p>)}
              {s.points && (
                <ul>
                  {s.points.map((p, i) => <li key={i}>{p}</li>)}
                </ul>
              )}
            </section>
          ))}

          <h2>Frequently asked questions</h2>
          {g.faqs.map((f) => (
            <div key={f.q}>
              <p><b>{f.q}</b></p>
              <p>{f.a}</p>
            </div>
          ))}

          <h2>Useful on CardWiz</h2>
          <ul>
            {g.related.map((r) => (
              <li key={r.href}><Link href={r.href}>{r.label}</Link></li>
            ))}
          </ul>

          <p className="text-xs">
            Source for the RBI rules:{" "}
            <a href={RBI_SOURCE.url} target="_blank" rel="noopener noreferrer">{RBI_SOURCE.label}</a>. Each bank&apos;s own
            terms can add details; check your card&apos;s terms before you act.
          </p>
        </div>
      </div>

      <div className="mt-8">
        <h2 className="text-lg font-extrabold">More guides</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {others.map((o) => (
            <li key={o.slug}>
              <Link href={`/guides/${o.slug}`} className="text-subtle underline hover:text-fg">{o.short}</Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
