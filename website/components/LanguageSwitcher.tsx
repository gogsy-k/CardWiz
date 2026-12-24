"use client";

import { Languages } from "lucide-react";

import { LANGS } from "@/lib/site-i18n";
import { useLang } from "@/contexts/LangContext";

const SHORT: Record<string, string> = {
  en: "EN",
  hinglish: "Hin",
  hi: "हि",
};

export default function LanguageSwitcher({
  compact = false,
  tone = "default",
}: {
  compact?: boolean;
  tone?: "default" | "ink";
}) {
  const { lang, setLang } = useLang();

  if (compact) {
    return (
      <div
        className={`flex items-center gap-0.5 rounded-full border p-0.5 ${
          tone === "ink" ? "border-white/20 bg-white/5" : "border-border bg-surface2"
        }`}
      >
        {LANGS.map((l) => (
          <button
            key={l.code}
            onClick={() => setLang(l.code)}
            title={l.label}
            className={`rounded-full px-2.5 py-1 text-xs font-semibold leading-4 transition-colors ${
              tone === "ink"
                ? lang === l.code
                  ? "bg-[#C6F135] text-[#0A0A0A]"
                  : "text-white/70 hover:text-white"
                : lang === l.code
                  ? "bg-obsidian text-white shadow-2xs"
                  : "text-subtle hover:text-fg"
            }`}
          >
            {SHORT[l.code]}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <Languages className="h-3.5 w-3.5 text-muted" aria-hidden />
      {LANGS.map((l) => (
        <button
          key={l.code}
          onClick={() => setLang(l.code)}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            lang === l.code
              ? "bg-surface text-accent"
              : "text-subtle hover:text-fg"
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
