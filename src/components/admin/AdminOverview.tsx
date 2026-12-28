"use client";

import Link from "next/link";
import { AlertTriangle, ChevronRight, ScrollText, Users } from "lucide-react";
import { useTimebank } from "@/context/TimebankProvider";
import { formatHp, MEMBER_TAGS } from "@/lib/constants";
import {
  formatAgo,
  INACTIVE_DAYS,
  isIncomplete,
  isInactive,
  overrideExpiringSoon,
} from "./memberFacets";
import { Panel, StatCard } from "./ui";

const BAR_CLASS: Record<string, string> = {
  Senior: "bg-orange-400",
  Caregiver: "bg-pink-400",
  Volunteer: "bg-pandan-500",
  "Youth Helper": "bg-sky-400",
};

export function AdminOverview() {
  const { profile, profiles, exchanges, reports, pool, auditLogs } = useTimebank();

  const active30 = profiles.filter((p) => !isInactive(p)).length;
  const onboarded = profiles.filter((p) => p.onboarding_completed).length;
  const openReports = reports.filter((r) => r.status !== "resolved").length;
  const vip = profiles.filter((p) => p.is_vip).length;

  const attention = [
    {
      label: "Registration incomplete",
      hint: "Help them finish consent and walkthrough",
      count: profiles.filter(isIncomplete).length,
      href: "/admin/members?view=attention:incomplete",
    },
    {
      label: "Open safeguarding reports",
      hint: "Review and resolve",
      count: openReports,
      href: "/admin/safeguarding",
    },
    {
      label: "Negative HP balance",
      hint: "Repayment window running",
      count: profiles.filter((p) => p.hp_balance < 0).length,
      href: "/admin/members?view=attention:negative",
    },
    {
      label: `Inactive ${INACTIVE_DAYS}+ days`,
      hint: "Send a friendly nudge",
      count: profiles.filter(isInactive).length,
      href: "/admin/members?view=attention:inactive",
    },
    {
      label: "Suspended accounts",
      hint: "Check if still needed",
      count: profiles.filter((p) => p.account_status === "suspended").length,
      href: "/admin/members?view=status:suspended",
    },
    {
      label: "Tier access expiring in 7 days",
      hint: "Renew or let lapse",
      count: profiles.filter((p) => overrideExpiringSoon(p)).length,
      href: "/admin/members?view=privilege:override",
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-extrabold text-slate-900">
          Good to see you, {profile?.full_name.split(" ")[0]}
        </h1>
        <p className="text-sm text-slate-500">Here is how the Clementi community is doing today.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Members"
          value={profiles.length}
          sub={`${Math.round((onboarded / Math.max(1, profiles.length)) * 100)}% registered`}
        />
        <StatCard
          label={`Active in ${INACTIVE_DAYS} days`}
          value={active30}
          sub={`${vip} VIP members`}
          tone="pandan"
        />
        <StatCard label="Exchanges" value={exchanges.length} sub="All time" tone="care" />
        <StatCard
          label="Caregiver Support Pool"
          value={`${formatHp(pool.balance)} HP`}
          sub="Donated credits"
          tone="clementi"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Needs attention" icon={<AlertTriangle className="w-4 h-4 text-amber-600" />}>
          <ul className="divide-y divide-slate-100 -my-2">
            {attention.map((a) => (
              <li key={a.label}>
                <Link href={a.href} className="flex items-center gap-3 py-2.5 group">
                  <span
                    className={`w-9 text-center rounded-lg py-1 text-sm font-extrabold ${
                      a.count > 0 ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-400"
                    }`}
                  >
                    {a.count}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-bold text-slate-900">{a.label}</span>
                    <span className="block text-xs text-slate-500">{a.hint}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <div className="space-y-4">
          <Panel title="Community mix" icon={<Users className="w-4 h-4 text-care-600" />}>
            <ul className="space-y-2">
              {MEMBER_TAGS.map((tag) => {
                const n = profiles.filter((p) => p.member_tags.includes(tag)).length;
                const pct = Math.round((n / Math.max(1, profiles.length)) * 100);
                return (
                  <li key={tag}>
                    <Link
                      href={`/admin/members?view=segment:${encodeURIComponent(tag)}`}
                      className="block hover:opacity-80"
                    >
                      <div className="flex justify-between text-sm">
                        <span className="font-bold text-slate-800">{tag}</span>
                        <span className="text-slate-500">
                          {n} · {pct}%
                        </span>
                      </div>
                      <div className="mt-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${BAR_CLASS[tag] ?? "bg-slate-400"}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <Panel
            title="Recent staff actions"
            icon={<ScrollText className="w-4 h-4 text-slate-500" />}
            action={
              <Link href="/admin/audit" className="text-xs font-bold text-care-700">
                View all
              </Link>
            }
          >
            {auditLogs.length === 0 ? (
              <p className="text-sm text-slate-400">No actions yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {auditLogs.slice(0, 5).map((a) => (
                  <li key={a.id} className="text-xs text-slate-600">
                    <span className="font-bold text-slate-800">{a.actor?.full_name ?? "Admin"}</span>{" "}
                    {a.action.replace(/_/g, " ")} → {a.target_user?.full_name ?? "member"}{" "}
                    <span className="text-slate-400">· {formatAgo(a.created_at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
