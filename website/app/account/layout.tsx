"use client";

import { Cloud, ChartColumn, BellRing } from "lucide-react";

import IconTile from "@/components/IconTile";
import { Lock } from "lucide-react";

import type { ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LangContext";
import GoogleSignIn from "@/components/GoogleSignIn";

export default function AccountLayout({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const { t } = useLang();

  // Must handle loading separately — collapsing with !user would redirect
  // authenticated users whose session is still resolving.
  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-border border-t-accent" />
      </div>
    );
  }

  if (!user) {
    const reasons = [
      { icon: Cloud, title: t("acc_gate_sync_t"), desc: t("acc_gate_sync_d") },
      { icon: ChartColumn, title: t("acc_gate_hist_t"), desc: t("acc_gate_hist_d") },
      { icon: BellRing, title: t("acc_gate_alert_t"), desc: t("acc_gate_alert_d") },
    ];
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-6 px-5 py-12 text-center">
        <IconTile icon={Lock} size="lg" className="mx-auto" />
        <div>
          <h1 className="text-xl font-black">{t("acc_gate_h")}</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted leading-relaxed">
            {t("acc_gate_sub")}
          </p>
        </div>
        <div className="w-full space-y-3 text-left">
          {reasons.map((r) => (
            <div key={r.title} className="flex items-start gap-3 rounded-xl border border-border bg-surface2 p-4">
              <IconTile icon={r.icon} size="sm" />
              <div>
                <div className="text-sm font-bold">{r.title}</div>
                <div className="text-xs text-muted leading-relaxed">{r.desc}</div>
              </div>
            </div>
          ))}
        </div>
        <GoogleSignIn />
      </div>
    );
  }

  return <>{children}</>;
}
