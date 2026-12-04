"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, BellOff, BellRing, Loader2 } from "lucide-react";
import { useTimebank } from "@/context/TimebankProvider";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  disablePush,
  enablePush,
  getCurrentSubscription,
  getPushSupport,
  showLocalPreview,
  type PushSupport,
} from "@/lib/push/client";

type Status = "loading" | "on" | "off" | "blocked";

const WHAT_YOU_GET = [
  "A neighbour messages you",
  "Someone responds to your offer or request",
  "Hours are waiting for your confirmation",
  "You earn HP credits",
  "Community announcements",
];

export function NotificationSettings() {
  const { mode } = useTimebank();
  const [support, setSupport] = useState<PushSupport | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const refresh = useCallback(async () => {
    const s = getPushSupport();
    setSupport(s);
    if (s !== "supported") return;
    if (Notification.permission === "denied") return setStatus("blocked");
    const sub = await getCurrentSubscription().catch(() => null);
    setStatus(sub && Notification.permission === "granted" ? "on" : "off");
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await fn();
    } catch (err) {
      setMessage({ tone: "error", text: err instanceof Error ? err.message : "Something went wrong." });
    } finally {
      setBusy(false);
      await refresh();
    }
  };

  const turnOn = () =>
    run(async () => {
      if (mode === "demo") {
        const p = await showLocalPreview();
        if (p === "granted") {
          setMessage({ tone: "ok", text: "Preview shown. Real alerts start once the app is connected to Supabase." });
        }
        return;
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase) throw new Error("Please sign in first.");
      const p = await enablePush(supabase);
      if (p === "granted") setMessage({ tone: "ok", text: "Notifications are on for this device." });
    });

  const turnOff = () =>
    run(async () => {
      await disablePush(getSupabaseBrowserClient());
      setMessage({ tone: "ok", text: "Notifications are off for this device." });
    });

  const sendTest = () =>
    run(async () => {
      const res = await fetch("/api/push/test", { method: "POST" });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(body.error ?? "Could not send a test notification.");
      setMessage({ tone: "ok", text: "Test sent. It should appear in a few seconds." });
    });

  if (support === null) return null;

  return (
    <section
      aria-labelledby="notif-heading"
      className="bg-white rounded-3xl border border-slate-200 p-4 shadow-soft space-y-3"
    >
      <div className="flex items-center gap-2">
        <Bell className="w-5 h-5 text-care-700" />
        <h3 id="notif-heading" className="text-sm font-extrabold text-slate-900">
          Notifications on this phone
        </h3>
      </div>

      {support === "ios-needs-install" && (
        <p className="text-sm text-slate-700">
          On iPhone, first add Clementi Cares to your Home Screen (tap Share, then “Add to Home
          Screen”). Then open it from the Home Screen and come back here to turn on notifications.
        </p>
      )}

      {support === "unsupported" && (
        <p className="text-sm text-slate-700">
          This browser can’t show notifications. Try Chrome on Android, or Safari on iPhone after
          adding the app to your Home Screen.
        </p>
      )}

      {support === "supported" && (
        <>
          <p className="text-sm text-slate-700">We’ll let you know when:</p>
          <ul className="text-sm text-slate-800 font-semibold space-y-1 list-disc pl-5">
            {WHAT_YOU_GET.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <p className="text-xs text-slate-500">
            For your privacy, alerts never show message text on the lock screen.
          </p>

          {status === "blocked" && (
            <p className="text-sm font-semibold text-rose-700 bg-rose-50 rounded-xl p-3">
              Notifications are blocked for this app. To allow them, open your phone’s Settings,
              find Clementi Cares (or your browser), and turn on Notifications.
            </p>
          )}

          {status === "off" && (
            <button
              type="button"
              onClick={turnOn}
              disabled={busy}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 text-white px-4 py-3 text-base font-extrabold disabled:opacity-60"
            >
              {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <BellRing className="w-5 h-5" />}
              {mode === "demo" ? "Preview a notification" : "Turn on notifications"}
            </button>
          )}

          {status === "on" && (
            <div className="space-y-2">
              <p className="text-sm font-extrabold text-care-700">✓ On for this device</p>
              <div className="grid grid-cols-2 gap-2">
                {mode === "supabase" && (
                  <button
                    type="button"
                    onClick={sendTest}
                    disabled={busy}
                    className="rounded-xl bg-slate-100 hover:bg-slate-200 px-3 py-3 text-sm font-bold disabled:opacity-60"
                  >
                    Send a test
                  </button>
                )}
                <button
                  type="button"
                  onClick={turnOff}
                  disabled={busy}
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-3 text-sm font-bold text-rose-700 hover:bg-rose-50 border border-rose-200 disabled:opacity-60 ${
                    mode === "supabase" ? "" : "col-span-2"
                  }`}
                >
                  <BellOff className="w-4 h-4" />
                  Turn off
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {message && (
        <p
          role="status"
          className={`text-sm font-semibold ${message.tone === "ok" ? "text-care-700" : "text-rose-700"}`}
        >
          {message.text}
        </p>
      )}
    </section>
  );
}
