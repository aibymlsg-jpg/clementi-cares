"use client";

import { useState } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { useTimebank } from "@/context/TimebankProvider";
import type { DisputeStatus } from "@/lib/types";
import { formatAgo } from "./memberFacets";
import { Badge, buttonSecondary } from "./ui";

const STATUS_CLASS: Record<DisputeStatus, string> = {
  open: "bg-rose-50 text-rose-700 border-rose-200",
  under_review: "bg-amber-50 text-amber-800 border-amber-200",
  resolved: "bg-pandan-50 text-pandan-800 border-pandan-200",
};

export function SafeguardingPanel() {
  const { profile, profiles, reports, staffResolveDispute } = useTimebank();
  const [filter, setFilter] = useState<DisputeStatus | "all">("open");

  const counts = {
    all: reports.length,
    open: reports.filter((r) => r.status === "open").length,
    under_review: reports.filter((r) => r.status === "under_review").length,
    resolved: reports.filter((r) => r.status === "resolved").length,
  };
  const shown = reports.filter((r) => filter === "all" || r.status === filter);
  const nameOf = (id: string) => profiles.find((p) => p.id === id)?.full_name;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-extrabold text-slate-900">Safeguarding reports & disputes</h1>
        <p className="text-sm text-slate-500">Open → Under review → Resolved. Navigators and admins can act.</p>
      </div>

      <div className="flex gap-1.5 overflow-x-auto">
        {(["open", "under_review", "resolved", "all"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(s)}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-bold ${
              filter === s ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-700"
            }`}
          >
            {s === "all" ? "All" : s.replace("_", " ").replace(/^./, (c) => c.toUpperCase())} ({counts[s]})
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
          <ShieldAlert className="w-8 h-8 mx-auto text-slate-300" />
          <p className="mt-2 text-sm font-bold text-slate-700">Nothing here</p>
        </div>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {shown.map((rep) => (
            <li key={rep.id} className="bg-white rounded-2xl border border-slate-200 shadow-soft p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold uppercase text-rose-700">
                  {rep.category.replace("_", " ")}
                </span>
                <Badge className={STATUS_CLASS[rep.status]}>{rep.status.replace("_", " ")}</Badge>
              </div>
              <p className="text-sm text-slate-700">{rep.description || "No description."}</p>
              <p className="text-xs text-slate-500">
                Reported by{" "}
                <Link
                  href={`/admin/members?member=${rep.reporter_id}`}
                  className="font-bold text-care-700 hover:underline"
                >
                  {rep.reporter?.full_name ?? nameOf(rep.reporter_id) ?? "Member"}
                </Link>{" "}
                · about a {rep.target_type}
                {rep.target_type === "user" && nameOf(rep.target_id) && (
                  <>
                    {" "}
                    (
                    <Link
                      href={`/admin/members?member=${rep.target_id}`}
                      className="font-bold text-care-700 hover:underline"
                    >
                      {nameOf(rep.target_id)}
                    </Link>
                    )
                  </>
                )}{" "}
                · {formatAgo(rep.created_at)}
              </p>
              {rep.resolution_note && (
                <p className="text-xs text-slate-500">
                  {rep.resolution_action}: {rep.resolution_note}
                </p>
              )}
              {rep.status !== "resolved" && profile && (
                <div className="flex gap-2 pt-1">
                  {rep.status === "open" && (
                    <button
                      type="button"
                      onClick={() =>
                        staffResolveDispute(rep.id, "under_review", "Reviewing", `Picked up by ${profile.full_name}`)
                      }
                      className={buttonSecondary}
                    >
                      Start review
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      staffResolveDispute(rep.id, "resolved", "Mediated & closed", `Handled by ${profile.full_name}`)
                    }
                    className={buttonSecondary}
                  >
                    Mark resolved
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
