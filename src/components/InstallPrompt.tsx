"use client";

import { useEffect, useState } from "react";
import { Download, Share, SquarePlus, X } from "lucide-react";

/** Chrome/Edge/Samsung Internet fire this before offering their own install UI. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "clementi-cares:install-dismissed-at";
const RESHOW_AFTER_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

function isInstalled(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // iOS Safari home-screen apps
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos(): boolean {
  const ua = window.navigator.userAgent;
  // iPadOS 13+ reports itself as "Macintosh" but has touch.
  return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function recentlyDismissed(): boolean {
  try {
    const at = Number(window.localStorage.getItem(DISMISS_KEY));
    return Number.isFinite(at) && at > 0 && Date.now() - at < RESHOW_AFTER_MS;
  } catch {
    return false;
  }
}

export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHelp, setShowIosHelp] = useState(false);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    if (isInstalled() || recentlyDismissed()) return;

    if (isIos()) {
      setShowIosHelp(true);
      setHidden(false);
      return;
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault(); // show our own, larger, senior-friendly banner instead
      setDeferred(e as BeforeInstallPromptEvent);
      setHidden(false);
    };
    const onInstalled = () => {
      setDeferred(null);
      setHidden(true);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const dismiss = () => {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* storage unavailable (private mode) — just hide for this visit */
    }
    setHidden(true);
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    setDeferred(null); // the event can only be used once
    if (outcome === "accepted") setHidden(true);
    else dismiss();
  };

  if (hidden || (!deferred && !showIosHelp)) return null;

  return (
    <section
      aria-label="Install Clementi Cares app"
      className="mx-4 mt-3 rounded-2xl border border-clementi-500/50 bg-white p-4 shadow-md"
    >
      <div className="flex items-start gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" className="h-12 w-12 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-extrabold text-slate-950">
            Add Clementi Cares to your phone
          </h2>
          <p className="mt-0.5 text-sm text-slate-700">
            Open it from your home screen like any other app.
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Not now"
          className="-m-1 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {deferred ? (
        <button
          type="button"
          onClick={install}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-base font-extrabold text-white"
        >
          <Download className="h-5 w-5" />
          Install app
        </button>
      ) : (
        <ol className="mt-3 space-y-2 text-sm font-semibold text-slate-800">
          <li className="flex items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-clementi-400 text-xs font-extrabold">
              1
            </span>
            Tap the Share button
            <Share className="h-5 w-5 text-sky-600" aria-label="Share icon" />
          </li>
          <li className="flex items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-clementi-400 text-xs font-extrabold">
              2
            </span>
            Choose “Add to Home Screen”
            <SquarePlus className="h-5 w-5 text-slate-700" aria-label="Add icon" />
          </li>
          <li className="flex items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-clementi-400 text-xs font-extrabold">
              3
            </span>
            Tap “Add”
          </li>
        </ol>
      )}
    </section>
  );
}
