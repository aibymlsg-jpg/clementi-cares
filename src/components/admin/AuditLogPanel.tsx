"use client";

import { useState } from "react";
import Link from "next/link";
import { useTimebank } from "@/context/TimebankProvider";
import { formatDate } from "./memberFacets";
import { inputClass } from "./ui";

function describe(details: Record<string, unknown>): string {
  return Object.entries(details)
    .filter(([k]) => k !== "reason")
    .map(([k, v]) => {
      if (v && typeof v === "object" && "from" in v && "to" in v) {
        const { from, to } = v as { from: unknown; to: unknown };
        const fmt = (x: unknown) => (Array.isArray(x) ? x.join(", ") || "none" : String(x));
        return `${k.replace(/_/g, " ")}: ${fmt(from)} → ${fmt(to)}`;
      }
      return `${k.replace(/_/g, " ")}: ${String(v)}`;
    })
    .join(" · ");
}

export function AuditLogPanel() {
  const { profile, auditLogs } = useTimebank();
  const [action, setAction] = useState("all");

  if (profile?.role !== "admin") {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-slate-500">
        The full audit log is visible to System Admins only.
      </div>
    );
  }

  const actions = Array.from(new Set(auditLogs.map((a) => a.action))).sort();
  const shown = auditLogs.filter((a) => action === "all" || a.action === action);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900">Audit log</h1>
          <p className="text-sm text-slate-500">Every staff change to members, tiers and credits.</p>
        </div>
        <select value={action} onChange={(e) => setAction(e.target.value)} className={`${inputClass} w-auto bg-white`}>
          <option value="all">All actions ({auditLogs.length})</option>
          {actions.map((a) => (
            <option key={a} value={a}>
              {a.replace(/_/g, " ")}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs font-bold text-slate-500">
            <tr>
              <th className="px-4 py-2.5">When</th>
              <th className="px-4 py-2.5">Staff</th>
              <th className="px-4 py-2.5">Action</th>
              <th className="px-4 py-2.5">Member</th>
              <th className="px-4 py-2.5">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {shown.map((a) => (
              <tr key={a.id} className="align-top">
                <td className="px-4 py-2.5 whitespace-nowrap text-xs text-slate-500">
                  {formatDate(a.created_at)}
                  <br />
                  {new Date(a.created_at).toLocaleTimeString("en-SG", { hour: "2-digit", minute: "2-digit" })}
                </td>
                <td className="px-4 py-2.5 whitespace-nowrap font-bold text-slate-800">
                  {a.actor?.full_name ?? "—"}
                </td>
                <td className="px-4 py-2.5 whitespace-nowrap">{a.action.replace(/_/g, " ")}</td>
                <td className="px-4 py-2.5 whitespace-nowrap">
                  {a.target_user_id ? (
                    <Link
                      href={`/admin/members?member=${a.target_user_id}`}
                      className="font-bold text-care-700 hover:underline"
                    >
                      {a.target_user?.full_name ?? "Member"}
                    </Link>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-4 py-2.5 text-slate-600 min-w-[16rem]">
                  {typeof a.details?.reason === "string" && a.details.reason && (
                    <p className="font-semibold text-slate-800">“{a.details.reason}”</p>
                  )}
                  <p className="text-xs">{describe(a.details ?? {})}</p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="p-6 text-center text-sm text-slate-400">No entries.</p>}
      </div>
    </div>
  );
}
