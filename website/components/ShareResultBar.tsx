"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { track } from "@/lib/analytics";

export default function ShareResultBar({
  tool,
  title,
  text,
  path,
}: {
  tool: "audit" | "quiz" | "lounge";
  title: string;
  text: string;
  path: string;
}) {
  const [copied, setCopied] = useState(false);

  function taggedUrl(source: string) {
    const base = `https://cardwiz.in${path}`;
    const sep = path.includes("?") ? "&" : "?";
    return `${base}${sep}utm_source=${source}&utm_medium=social_share&utm_campaign=${tool}`;
  }

  const waHref = `https://wa.me/?text=${encodeURIComponent(`${text}\n\nCheck yours free: ${taggedUrl("whatsapp")}`)}`;
  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(taggedUrl("x"))}`;

  async function onCopy() {
    const shareUrl = taggedUrl("copy");
    try {
      await navigator.clipboard.writeText(`${text} — ${shareUrl}`);
      setCopied(true);
      track("result_share", { tool, channel: "copy" });
      setTimeout(() => setCopied(false), 2200);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-subtle">
        <Share2 className="h-4 w-4 text-accent" />
        <span>{title}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("result_share", { tool, channel: "whatsapp" })}
          className="rounded-xl border border-green/35 bg-green/10 px-3.5 py-2 text-xs font-bold text-green transition-colors hover:bg-green/20"
        >
          Share on WhatsApp
        </a>
        <a
          href={xHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("result_share", { tool, channel: "x" })}
          className="rounded-xl border border-border bg-surface2 px-3.5 py-2 text-xs font-bold text-fg transition-colors hover:border-accent"
        >
          Post on X
        </a>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface2 px-3.5 py-2 text-xs font-bold text-fg transition-colors hover:border-accent"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-green" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? "Copied!" : "Copy Result"}</span>
        </button>
      </div>
    </div>
  );
}
