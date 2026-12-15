"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Smartphone } from "lucide-react";
import { track } from "@/lib/analytics";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/**
 * Phone visitors can't use the Chrome extension, so on phones we offer CardWiz as
 * a home-screen app instead (the site's manifest opens it full-screen, with a
 * "Which card?" shortcut). Android Chrome gets the real install prompt; iPhone
 * Safari gets the two taps to do it by hand. Renders nothing once installed.
 */
const noSubscribe = () => () => {};
const isIos = () => /iPhone|iPad|iPod/i.test(navigator.userAgent || "");
const isStandalone = () =>
  window.matchMedia?.("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

export default function InstallAppButton({
  className = "",
  fallback = null,
}: {
  className?: string;
  fallback?: React.ReactNode;
}) {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const ios = useSyncExternalStore(noSubscribe, isIos, () => false);
  const standalone = useSyncExternalStore(noSubscribe, isStandalone, () => false);
  const [justInstalled, setInstalled] = useState(false);
  const installed = standalone || justInstalled;
  const [showIosHelp, setShowIosHelp] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      track("pwa_installed");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;
  if (!prompt && !ios) return fallback ? <div className={className}>{fallback}</div> : null;

  const onClick = async () => {
    track("pwa_install_click", { platform: ios ? "ios" : "android" });
    if (prompt) {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      track("pwa_install_choice", { outcome: choice.outcome });
      setPrompt(null);
    } else {
      setShowIosHelp((v) => !v);
    }
  };

  return (
    <div className={className}>
      <button type="button" onClick={onClick} className="cw-btn-secondary inline-flex items-center gap-2 px-6 py-3.5 text-sm">
        <Smartphone className="h-4 w-4" />
        Add CardWiz to home screen
      </button>
      {showIosHelp && (
        <p className="mt-2 max-w-xs text-xs text-subtle">
          In Safari, tap the Share button, then &quot;Add to Home Screen&quot;. CardWiz opens like an app, with
          &quot;Which card?&quot; one tap away.
        </p>
      )}
    </div>
  );
}
