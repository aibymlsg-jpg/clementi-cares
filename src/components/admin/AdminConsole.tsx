"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  Coins,
  LayoutDashboard,
  Megaphone,
  ScrollText,
  ShieldAlert,
  Users,
} from "lucide-react";
import { useTimebank } from "@/context/TimebankProvider";

const NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/members", label: "Members", icon: Users },
  { href: "/admin/safeguarding", label: "Safeguarding", icon: ShieldAlert },
  { href: "/admin/credits", label: "Credits & tiers", icon: Coins },
  { href: "/admin/announcements", label: "Announcements", icon: Megaphone },
  { href: "/admin/audit", label: "Audit log", icon: ScrollText },
];

export function AdminConsole({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { profile, loading, reports } = useTimebank();

  if (loading) {
    return <p className="py-16 text-center text-sm text-slate-500">Loading admin console…</p>;
  }

  if (!profile || !["admin", "navigator"].includes(profile.role)) {
    return (
      <div className="mx-auto max-w-md bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-2 mt-6">
        <ShieldAlert className="w-8 h-8 text-rose-500 mx-auto" />
        <p className="text-sm font-extrabold text-slate-900">Restricted access</p>
        <p className="text-sm text-slate-500">
          The admin console is for System Admins and Community Navigators. In demo mode, switch to
          May Fern (admin) or Bee Lian (navigator).
        </p>
        <Link href="/" className="inline-block pt-2 text-sm font-bold text-care-700">
          ← Back to Clementi Cares
        </Link>
      </div>
    );
  }

  const openReports = reports.filter((r) => r.status !== "resolved").length;
  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  return (
    <div className="lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-6">
      {/* Sidebar (desktop) / tab strip (mobile) */}
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="hidden lg:block mb-4 px-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Signed in as</p>
          <p className="text-sm font-extrabold text-slate-900 truncate">{profile.full_name}</p>
          <p className="text-xs font-semibold text-care-700 capitalize">{profile.role}</p>
        </div>
        <nav
          aria-label="Admin console"
          className="-mx-4 px-4 lg:mx-0 lg:px-0 flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0 mb-3 lg:mb-0"
        >
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-bold transition-colors ${
                isActive(href)
                  ? "bg-slate-900 text-white"
                  : "text-slate-700 hover:bg-white hover:text-slate-900"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
              {href === "/admin/safeguarding" && openReports > 0 && (
                <span className="ml-auto rounded-full bg-rose-600 px-1.5 text-[11px] font-extrabold text-white">
                  {openReports}
                </span>
              )}
            </Link>
          ))}
          <Link
            href="/"
            className="hidden lg:flex items-center gap-2 rounded-xl px-3 py-2 mt-4 text-sm font-bold text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to app
          </Link>
        </nav>
      </aside>

      <div className="min-w-0">{children}</div>
    </div>
  );
}
