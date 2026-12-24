"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { BACKEND_URL } from "@/lib/api";
import { track } from "@/lib/analytics";

// Same Web OAuth client id as the extension (audience must match the backend).
const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  "792822617409-42qs5ac2f1v4ud48rjek7a1cugbkgobb.apps.googleusercontent.com";

const GSI_SRC = "https://accounts.google.com/gsi/client";

// Minimal typing for the GIS surface we use (avoids `any`).
type GsiId = {
  initialize: (cfg: {
    client_id: string;
    callback: (resp: { credential?: string }) => void;
  }) => void;
  renderButton: (parent: HTMLElement, opts: Record<string, unknown>) => void;
};
declare global {
  interface Window {
    google?: { accounts?: { id?: GsiId } };
  }
}

let gsiPromise: Promise<void> | null = null;

// Google blocks its sign-in inside apps' built-in browsers (Instagram, Facebook, LinkedIn,
// Snapchat, Android WebViews). People who open cardwiz.in from a post there can't sign in
// until they open the page in Chrome or Safari, so tell them.
const IN_APP_RE = /FBAN|FBAV|FB_IAB|Instagram|LinkedInApp|Snapchat|Line\/|MicroMessenger|; wv\)/i;

function inAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return IN_APP_RE.test(navigator.userAgent || "");
}
const noSubscribe = () => () => {};

function loadGsi(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if (window.google?.accounts?.id) return Promise.resolve();
  if (gsiPromise) return gsiPromise;

  gsiPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SRC}"]`);
    if (existing && existing.dataset.failed === "1") {
      existing.remove();
    }

    const active = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SRC}"]`);
    const s = active || document.createElement("script");
    let settled = false;

    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      clearInterval(poll);
      clearTimeout(timeout);
      if (err) {
        s.dataset.failed = "1";
        gsiPromise = null;
        reject(err);
      } else {
        resolve();
      }
    };

    const poll = window.setInterval(() => {
      if (window.google?.accounts?.id) finish();
    }, 60);
    const timeout = window.setTimeout(() => {
      finish(new Error("Google sign-in script timed out"));
    }, 15000);

    s.addEventListener("load", () => {
      if (window.google?.accounts?.id) finish();
    });
    s.addEventListener("error", () => finish(new Error("Google sign-in failed to load")));

    if (!active) {
      s.src = GSI_SRC;
      s.async = true;
      s.defer = true;
      document.head.appendChild(s);
    } else if (window.google?.accounts?.id) {
      finish();
    }
  });

  return gsiPromise;
}

export default function GoogleSignIn({ onSignedIn }: { onSignedIn?: () => void }) {
  const { signIn } = useAuth();
  const btnRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  // false on the server, the real answer in the browser (no hydration mismatch).
  const inApp = useSyncExternalStore(noSubscribe, inAppBrowser, () => false);

  // Keep latest handlers for the (non-React) GIS callback to avoid stale closures.
  const handlersRef = useRef({ signIn, onSignedIn });
  useEffect(() => {
    handlersRef.current = { signIn, onSignedIn };
  }, [signIn, onSignedIn]);

  useEffect(() => {
    // Wake Render backend immediately when sign-in UI mounts so cold-start boot
    // overlaps with the user choosing their Google account.
    fetch(`${BACKEND_URL}/health`, { mode: "cors" }).catch(() => {});

    if (inAppBrowser()) track("signin_inapp_browser");

    let cancelled = false;
    loadGsi()
      .then(() => {
        const id = window.google?.accounts?.id;
        if (cancelled || !id || !btnRef.current) return;
        id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: async (resp) => {
            if (!resp.credential) {
              setError("No credential from Google — please try again.");
              track("signin_error", { stage: "google", reason: "no_credential" });
              return;
            }
            setBusy(true);
            setError(null);
            setStatus("Signing you in…");
            try {
              await handlersRef.current.signIn(resp.credential, (msg) => setStatus(msg));
              setStatus(null);
              handlersRef.current.onSignedIn?.();
            } catch (e) {
              setStatus(null);
              const msg = e instanceof Error ? e.message : "Sign-in failed — please try again.";
              setError(msg);
              track("signin_error", { stage: "backend", reason: msg.slice(0, 120) });
            } finally {
              setBusy(false);
            }
          },
        });
        btnRef.current.innerHTML = "";
        id.renderButton(btnRef.current, {
          theme: "filled_black",
          size: "large",
          shape: "pill",
          text: "signin_with",
          width: 220,
        });
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        const msg = e instanceof Error ? e.message : "Google load failed";
        setError(msg);
        track("signin_error", { stage: "load", reason: msg.slice(0, 120) });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={btnRef} aria-busy={busy} className={busy ? "opacity-60 pointer-events-none" : ""} />
      {busy && (
        <span className="text-center text-xs font-medium text-accent animate-pulse">
          {status || "Signing you in…"}
        </span>
      )}
      {inApp && (
        <span className="max-w-xs text-center text-xs font-medium text-muted">
          Google sign-in doesn&apos;t work inside this app&apos;s browser. Open this page in Chrome or Safari
          (menu &rarr; Open in browser), then sign in.
        </span>
      )}
      {error && (
        <span className="max-w-xs text-center text-xs font-medium text-pink">
          {error}
        </span>
      )}
    </div>
  );
}
