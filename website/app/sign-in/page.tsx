"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck, Sparkles, Cloud, Lock } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import GoogleSignIn from "@/components/GoogleSignIn";
import { track } from "@/lib/analytics";

function SignInInner() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const nextPath = params?.get("next") || "/account";

  useEffect(() => {
    track("signin_page_view", { next: nextPath });
  }, [nextPath]);

  useEffect(() => {
    if (!loading && user) {
      const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/account";
      router.replace(safeNext);
    }
  }, [user, loading, nextPath, router]);

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-5 py-14">
      <div className="w-full rounded-3xl border border-border bg-surface2 p-8 text-center shadow-2xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 border border-accent/30 px-3 py-1 text-xs font-bold text-accent">
          <Sparkles className="h-3.5 w-3.5" />
          Privacy-First Sign In
        </span>

        <h1 className="mt-4 text-2xl font-black">Sign in to CardWiz</h1>
        <p className="mt-2 text-sm text-subtle leading-relaxed">
          Sync your card wallet across Chrome &amp; web, unlock AI queries, submit card offers, and activate Premium or Pro.
        </p>

        <div className="my-7 flex justify-center">
          <GoogleSignIn
            onSignedIn={() => {
              track("signin_success", { next: nextPath });
            }}
          />
        </div>

        <div className="space-y-2.5 text-left border-t border-border pt-5 text-xs text-muted">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-green shrink-0" />
            <span>We NEVER store full card numbers, CVV, or bank passwords.</span>
          </div>
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-accent shrink-0" />
            <span>Syncs seamlessly with your CardWiz Chrome Extension wallet.</span>
          </div>
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-yellow shrink-0" />
            <span>One-click Google Sign-In — zero spam emails.</span>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-border flex items-center justify-between text-xs text-muted">
          <Link href="/pricing" className="hover:text-accent">View Pricing</Link>
          <Link href="/audit" className="hover:text-accent">Try Free Portfolio Audit →</Link>
        </div>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center text-sm text-muted">Loading…</div>}>
      <SignInInner />
    </Suspense>
  );
}
