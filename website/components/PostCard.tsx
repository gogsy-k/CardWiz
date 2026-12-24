import Link from "next/link";
import { type Post, formatDate, LANG_LABEL } from "@/lib/posts";
import { ArrowUpRight } from "lucide-react";

export default function PostCard({ post }: { post: Post }) {
  return (
    <Link
      href={`/news/${post.slug}`}
      className="cw-card group flex flex-col overflow-hidden rounded-2xl transition-all duration-200 hover:-translate-y-0.5 hover:border-fg/30 hover:shadow-lg"
    >
      <div className="aspect-[16/9] overflow-hidden bg-surface2">
        {post.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.coverImage}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-obsidian tabular-nums text-xs font-bold uppercase tracking-widest text-emerald-300">
            CardWiz Intelligence
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
          {post.category && (
            <span className="rounded-full border border-green/25 bg-green/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-green">
              {post.category}
            </span>
          )}
          {post.lang && post.lang !== "en" && (
            <span className="rounded-full border border-border bg-bg px-2.5 py-0.5 text-[10px] font-semibold text-subtle">
              {LANG_LABEL[post.lang]}
            </span>
          )}
        </div>
        <h3 className="text-base font-extrabold leading-snug text-fg group-hover:text-accent">
          {post.title}
        </h3>
        {post.excerpt && <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-subtle">{post.excerpt}</p>}
        <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3 text-[11px] font-medium text-muted">
          <span>
            {post.authorName && <>{post.authorName} · </>}
            {formatDate(post.publishedAt)}
          </span>
          <ArrowUpRight className="h-3.5 w-3.5 text-muted group-hover:text-accent" />
        </div>
      </div>
    </Link>
  );
}
