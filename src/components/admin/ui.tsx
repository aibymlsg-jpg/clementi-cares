"use client";

import React from "react";
import { Star } from "lucide-react";
import type { Profile } from "@/lib/types";
import { effectiveTier, hasActiveOverride, ROLE_META, SEGMENT_CLASS, STATUS_META } from "./memberFacets";

export function Panel({
  title,
  icon,
  action,
  children,
  className = "",
}: {
  title?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`bg-white rounded-2xl border border-slate-200 shadow-soft ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-2 px-4 pt-4">
          <div className="flex items-center gap-2 min-w-0">
            {icon}
            {title && <h2 className="text-sm font-extrabold text-slate-900 truncate">{title}</h2>}
          </div>
          {action}
        </div>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Badge({
  children,
  className = "bg-slate-50 text-slate-700 border-slate-200",
  title,
}: {
  children: React.ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-bold ${className}`}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ profile }: { profile: Profile }) {
  const meta = STATUS_META[profile.account_status];
  return <Badge className={meta.className}>{meta.label}</Badge>;
}

export function RoleBadge({ profile }: { profile: Profile }) {
  const meta = ROLE_META[profile.role];
  return <Badge className={meta.className}>{meta.label}</Badge>;
}

export function TierBadge({ profile }: { profile: Profile }) {
  const tier = effectiveTier(profile);
  const override = hasActiveOverride(profile);
  return (
    <Badge
      className={
        tier === 3
          ? "bg-rose-50 text-rose-700 border-rose-200"
          : tier === 2
          ? "bg-amber-50 text-amber-800 border-amber-200"
          : "bg-slate-50 text-slate-600 border-slate-200"
      }
      title={override ? `Temporary override: ${profile.tier_override_reason}` : undefined}
    >
      Tier {tier}
      {override && "*"}
    </Badge>
  );
}

export function VipStar({ profile, withLabel = false }: { profile: Profile; withLabel?: boolean }) {
  if (!profile.is_vip) return null;
  return (
    <Badge
      className="bg-clementi-100 text-clementi-800 border-clementi-300"
      title={profile.vip_reason || "VIP member"}
    >
      <Star className="w-3 h-3 fill-clementi-500 text-clementi-600" />
      {withLabel && "VIP"}
    </Badge>
  );
}

export function SegmentBadges({ tags }: { tags: string[] }) {
  if (tags.length === 0) return <span className="text-xs text-slate-400">—</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {tags.map((t) => (
        <Badge key={t} className={SEGMENT_CLASS[t] ?? undefined}>
          {t}
        </Badge>
      ))}
    </div>
  );
}

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  const dims = size === "lg" ? "w-12 h-12 text-base" : size === "sm" ? "w-7 h-7 text-[11px]" : "w-9 h-9 text-xs";
  return (
    <div
      className={`${dims} shrink-0 rounded-full bg-clementi-200 text-slate-900 font-extrabold flex items-center justify-center`}
      aria-hidden="true"
    >
      {initials || "?"}
    </div>
  );
}

export function StatCard({
  label,
  value,
  sub,
  tone = "slate",
}: {
  label: string;
  value: React.ReactNode;
  sub?: string;
  tone?: "slate" | "care" | "pandan" | "clementi" | "rose";
}) {
  const tones = {
    slate: "bg-white border-slate-200",
    care: "bg-care-50 border-care-200",
    pandan: "bg-pandan-50 border-pandan-200",
    clementi: "bg-clementi-50 border-clementi-200",
    rose: "bg-rose-50 border-rose-200",
  };
  return (
    <div className={`rounded-2xl border p-3.5 ${tones[tone]}`}>
      <p className="text-xs font-semibold text-slate-600">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-slate-900">{value}</p>
      {sub && <p className="text-[11px] text-slate-500 mt-0.5">{sub}</p>}
    </div>
  );
}

export const inputClass =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-care-300 focus:bg-white";

export const buttonPrimary =
  "inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-sm font-extrabold text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed";

export const buttonSecondary =
  "inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed";
