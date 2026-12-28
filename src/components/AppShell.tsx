"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Coins, RefreshCw, ShieldAlert, Sparkles, X } from "lucide-react";
import { useTimebank } from "@/context/TimebankProvider";
import { formatHp } from "@/lib/constants";
import { BottomNav } from "./BottomNav";
import { InstallPrompt } from "./InstallPrompt";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    mode,
    isAuthenticated,
    profile,
    profiles,
    toast,
    error,
    clearToast,
    clearError,
    switchDemoPersona,
    resetDemoData,
  } = useTimebank();

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
    } else {
      // Avoid stale cached bundles while developing.
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => regs.forEach((r) => r.unregister()))
        .catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => clearToast(), 3800);
    return () => clearTimeout(timer);
  }, [toast, clearToast]);

  const hideChrome = pathname === "/auth" || pathname === "/onboarding";
  // The admin console uses a wide, desktop-friendly layout without the member bottom nav.
  const isConsole = pathname === "/admin" || pathname.startsWith("/admin/");

  const pageTitle =
    pathname === "/explore"
      ? "Explore"
      : pathname === "/post"
      ? "Create Listing"
      : pathname === "/exchanges"
      ? "Chats & Exchanges"
      : pathname === "/wallet"
      ? "HP Credit Statement"
      : pathname === "/profile"
      ? "My Profile"
      : isConsole
      ? "Admin Console"
      : "Clementi Cares";

  const isStaff = profile?.role === "admin" || profile?.role === "navigator";

  return (
    <div className="min-h-dvh bg-[#e9e4da] flex justify-center">
      <div
        className={`w-full min-h-dvh bg-[#faf9f5] flex flex-col relative shadow-xl border-x border-slate-200/80 ${
          isConsole ? "max-w-7xl" : "max-w-md"
        }`}
      >
        {!hideChrome && (
          <header className="sticky top-0 z-30 bg-clementi-400 text-slate-950 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <Link href="/" className="block">
                  <h1 className="text-base font-extrabold tracking-tight truncate">{pageTitle}</h1>
                  <p className="text-[11px] font-semibold text-slate-800/80 truncate">
                    {profile
                      ? `${profile.planning_area} · ${profile.nearest_mrt} MRT`
                      : "Clementi Neighbourhood TimeBank"}
                  </p>
                </Link>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {isStaff && (
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1 bg-slate-900 text-white px-2.5 py-1.5 rounded-full text-[11px] font-bold"
                  >
                    <ShieldAlert className="w-3.5 h-3.5 text-clementi-300" />
                    <span className="capitalize">{profile?.role}</span>
                  </Link>
                )}

                {isAuthenticated && profile ? (
                  <Link
                    href="/wallet"
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-extrabold shadow-sm ${
                      profile.hp_balance < 0
                        ? "bg-rose-600 text-white"
                        : "bg-white text-slate-950"
                    }`}
                  >
                    <Coins className="w-3.5 h-3.5 text-care-600" />
                    <span>{formatHp(profile.hp_balance)} HP</span>
                  </Link>
                ) : (
                  <Link
                    href="/auth"
                    className="bg-slate-900 text-white px-3.5 py-1.5 rounded-full text-xs font-bold"
                  >
                    Sign In
                  </Link>
                )}
              </div>
            </div>

            {mode === "demo" && (
              <div className="mt-2.5 flex items-center justify-between gap-2 bg-white/85 backdrop-blur-sm rounded-xl px-2.5 py-1.5 border border-clementi-500/40">
                <div className="flex items-center gap-1 min-w-0">
                  <Sparkles className="w-3.5 h-3.5 text-care-600 shrink-0" />
                  <span className="text-[11px] font-bold text-slate-800 truncate">Persona:</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <select
                    aria-label="Switch Demo Persona"
                    value={profile?.id ?? ""}
                    onChange={(e) => switchDemoPersona(e.target.value)}
                    className="text-[11px] font-bold bg-white border border-slate-300 rounded-lg px-2 py-1 text-slate-900 focus:outline-none"
                  >
                    {profiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.full_name} ({p.role} · {formatHp(p.hp_balance)} HP)
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={resetDemoData}
                    title="Reset demo data"
                    className="p-1 text-slate-700 hover:bg-slate-200/70 rounded-md"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {isAuthenticated && profile && !profile.onboarding_completed && (
              <Link
                href="/onboarding"
                className="mt-2 block bg-slate-900 text-clementi-300 rounded-xl px-3 py-2 text-xs font-bold"
              >
                Complete registration, consent & app walkthrough →
              </Link>
            )}
          </header>
        )}

        {(toast || error) && (
          <div className="px-4 pt-2 space-y-2 z-30">
            {toast && (
              <div className="flex items-center justify-between gap-2 bg-care-700 text-white text-xs font-semibold px-3.5 py-2.5 rounded-xl shadow-md">
                <span>{toast}</span>
                <button type="button" onClick={clearToast} aria-label="Dismiss">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            {error && (
              <div className="flex items-center justify-between gap-2 bg-rose-600 text-white text-xs font-semibold px-3.5 py-2.5 rounded-xl shadow-md">
                <span>{error}</span>
                <button type="button" onClick={clearError} aria-label="Dismiss error">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {!hideChrome && !isConsole && <InstallPrompt />}

        <main
          className={`flex-1 ${
            hideChrome ? "" : isConsole ? "px-4 lg:px-6 pt-4 pb-10" : "px-4 pt-3 pb-24"
          }`}
        >
          {children}
        </main>

        {!hideChrome && !isConsole && <BottomNav />}
      </div>
    </div>
  );
}
