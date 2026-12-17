"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { track } from "@/lib/analytics";
import StatementCheck from "@/components/StatementCheck";

/**
 * Auth-gated wrapper around StatementCheck so server-rendered pages (such as
 * /statement-check/[bank]) can embed the interactive uploader directly.
 */
export default function StatementCheckBox({
  returnPath = "/statement-check",
  preferredBank,
}: {
  returnPath?: string;
  preferredBank?: string;
}) {
  const { user } = useAuth();

  if (user) {
    return <StatementCheck preferredBank={preferredBank} />;
  }

  return (
    <div className="cw-card rounded-2xl p-6">
      <div className="text-lg font-black">Check your statement in 30 seconds</div>
      <p className="mt-1 text-sm text-subtle">
        Sign in with Google so we can keep your free check to you. No card number, CVV or bank login, ever.
      </p>
      <Link
        href={`/sign-in?next=${encodeURIComponent(`${returnPath}#check`)}`}
        onClick={() =>
          track(
            "statement_landing_signin_click",
            preferredBank ? { returnPath, preferredBank } : { returnPath },
          )
        }
        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-bold text-onaccent transition-colors hover:bg-blue"
      >
        Sign in and upload <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
