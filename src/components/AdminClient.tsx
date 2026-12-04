"use client";

import { useState } from "react";
import {
  Bell,
  Download,
  Megaphone,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { useTimebank } from "@/context/TimebankProvider";
import { formatHp } from "@/lib/constants";
import type { DisputeStatus } from "@/lib/types";

export function AdminClient() {
  const {
    profile,
    profiles,
    exchanges,
    listings,
    reports,
    pool,
    ledger,
    auditLogs,
    adminGrantTier,
    adminAdjustBalance,
    staffResolveDispute,
    staffPostAnnouncement,
  } = useTimebank();

  const [targetUserId, setTargetUserId] = useState(profiles[1]?.id ?? "");
  const [grantTier, setGrantTier] = useState<"2" | "3" | "clear">("2");
  const [grantDays, setGrantDays] = useState(30);
  const [grantReason, setGrantReason] = useState("Vetted during Clementi orientation");

  const [adjUserId, setAdjUserId] = useState(profiles[1]?.id ?? "");
  const [adjDelta, setAdjDelta] = useState("0.5");
  const [adjReasonCode, setAdjReasonCode] = useState("DISPUTE_RESOLUTION");
  const [adjNote, setAdjNote] = useState("");

  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [busy, setBusy] = useState(false);

  if (!profile || !["admin", "navigator"].includes(profile.role)) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-2">
        <ShieldAlert className="w-8 h-8 text-rose-500 mx-auto" />
        <p className="text-sm font-extrabold text-slate-900">Restricted Access</p>
        <p className="text-xs text-slate-500">
          Switch to an Admin (May Fern) or Navigator (Bee Lian) persona to access governance tools.
        </p>
      </div>
    );
  }

  const isAdmin = profile.role === "admin";
  const activatedPct = Math.round(
    (profiles.filter((p) => p.onboarding_completed).length / Math.max(1, profiles.length)) * 100
  );
  const inactiveUsers = profiles.filter(
    (p) => Date.now() - new Date(p.last_active_at).getTime() > 30 * 86400 * 1000
  );

  const exportSystemLedger = () => {
    const header = "CreatedAt,EntryType,From,To,Pool,Amount,ReasonCode,Note\n";
    const rows = ledger
      .map(
        (l) =>
          `${l.created_at},${l.entry_type},${l.from_user_id ?? ""},${l.to_user_id ?? ""},${
            l.pool_id ?? ""
          },${l.amount},${l.reason_code},"${l.note.replace(/"/g, '""')}"`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "clementi-cares-system-ledger.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* MVP Target Metrics (Section 4.1) */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-soft space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900">MVP Community Metrics</h2>
          <button
            type="button"
            onClick={exportSystemLedger}
            className="inline-flex items-center gap-1 text-[11px] font-bold bg-slate-900 text-white px-2.5 py-1.5 rounded-xl"
          >
            <Download className="w-3.5 h-3.5" />
            Export Ledger
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-clementi-50 p-2.5 border border-clementi-200">
            <p className="text-[10px] font-semibold text-slate-600">Activated</p>
            <p className="text-base font-extrabold text-slate-900">{activatedPct}%</p>
          </div>
          <div className="rounded-xl bg-care-50 p-2.5 border border-care-200">
            <p className="text-[10px] font-semibold text-slate-600">Exchanges</p>
            <p className="text-base font-extrabold text-care-800">{exchanges.length}</p>
          </div>
          <div className="rounded-xl bg-pandan-50 p-2.5 border border-pandan-200">
            <p className="text-[10px] font-semibold text-slate-600">Pool HP</p>
            <p className="text-base font-extrabold text-pandan-800">{formatHp(pool.balance)}</p>
          </div>
        </div>
      </section>

      {/* Admin: Grant Temporary Tier Override (Decision #4) */}
      {isAdmin && (
        <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-soft space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-care-600" />
            <h3 className="text-sm font-extrabold text-slate-900">
              Grant Temporary Tier Override
            </h3>
          </div>
          <div className="space-y-2 text-xs">
            <select
              value={targetUserId}
              onChange={(e) => setTargetUserId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name} (Exchanges: {p.total_exchanges_count} · Override:{" "}
                  {p.temporary_tier_override ?? "None"})
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={grantTier}
                onChange={(e) => setGrantTier(e.target.value as "2" | "3" | "clear")}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
              >
                <option value="2">Grant Temp Tier 2</option>
                <option value="3">Grant Temp Tier 3</option>
                <option value="clear">Clear Override</option>
              </select>
              <input
                type="number"
                min={1}
                max={180}
                value={grantDays}
                onChange={(e) => setGrantDays(Number(e.target.value))}
                placeholder="Days"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
              />
            </div>
            <input
              type="text"
              value={grantReason}
              onChange={(e) => setGrantReason(e.target.value)}
              placeholder="Audit reason..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
            />
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await adminGrantTier(
                    targetUserId,
                    grantTier === "clear" ? null : (Number(grantTier) as 2 | 3),
                    grantDays,
                    grantReason
                  );
                } finally {
                  setBusy(false);
                }
              }}
              className="w-full py-2.5 rounded-xl bg-care-600 text-white font-extrabold"
            >
              Apply Tier Override
            </button>
          </div>
        </section>
      )}

      {/* Disputes & Reports Queue (Section 2.3.7.2) */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-soft space-y-2.5">
        <h3 className="text-sm font-extrabold text-slate-900">
          Safeguarding Reports & Disputes ({reports.length})
        </h3>
        {reports.map((rep) => (
          <div key={rep.id} className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-extrabold uppercase text-rose-700">{rep.category}</span>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white border border-slate-200">
                {rep.status}
              </span>
            </div>
            <p className="text-slate-700">{rep.description}</p>
            <p className="text-[10px] text-slate-500">
              Reported by {rep.reporter?.full_name ?? "Member"} · Target: {rep.target_type}
            </p>
            {rep.status !== "resolved" && (
              <div className="flex gap-1.5">
                {(["under_review", "resolved"] as DisputeStatus[]).map((nextStatus) => (
                  <button
                    key={nextStatus}
                    type="button"
                    onClick={() =>
                      staffResolveDispute(
                        rep.id,
                        nextStatus,
                        nextStatus === "resolved" ? "Mediated & closed" : "Reviewing",
                        `Handled by ${profile.full_name}`
                      )
                    }
                    className="text-[11px] font-bold bg-clementi-300 text-slate-950 px-2.5 py-1 rounded-lg"
                  >
                    Mark {nextStatus.replace("_", " ")}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </section>

      {/* Ledger Adjustment with Reason Code */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-soft space-y-2.5">
        <h3 className="text-sm font-extrabold text-slate-900">Ledger Adjustment (Audited)</h3>
        <div className="space-y-2 text-xs">
          <select
            value={adjUserId}
            onChange={(e) => setAdjUserId(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name} ({formatHp(p.hp_balance)} HP)
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              step="0.5"
              value={adjDelta}
              onChange={(e) => setAdjDelta(e.target.value)}
              placeholder="Delta e.g. 1.0 or -0.5"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
            />
            <input
              type="text"
              value={adjReasonCode}
              onChange={(e) => setAdjReasonCode(e.target.value)}
              placeholder="Reason Code"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
            />
          </div>
          <input
            type="text"
            value={adjNote}
            onChange={(e) => setAdjNote(e.target.value)}
            placeholder="Explanation note..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
          />
          <button
            type="button"
            onClick={() =>
              adminAdjustBalance(adjUserId, Number(adjDelta), adjReasonCode, adjNote)
            }
            className="w-full py-2.5 rounded-xl bg-slate-900 text-clementi-300 font-extrabold"
          >
            Post Audited Adjustment
          </button>
        </div>
      </section>

      {/* Inactive Member Prompts (Section 2.3.7.4) */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-soft space-y-2">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-amber-600" />
          <h3 className="text-sm font-extrabold text-slate-900">
            Inactive Member Prompts (&gt; 1 Month)
          </h3>
        </div>
        {inactiveUsers.length === 0 ? (
          <p className="text-xs text-slate-500">All neighbours have been active this month.</p>
        ) : (
          inactiveUsers.map((u) => (
            <div key={u.id} className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs space-y-1">
              <div className="flex items-center justify-between font-bold">
                <span>{u.full_name}</span>
                <UserCheck className="w-3.5 h-3.5 text-amber-700" />
              </div>
              <p className="text-[11px] text-amber-900">
                Suggested prompt: &quot;Hi {u.full_name}, we haven&apos;t seen you on Clementi Cares
                for a while. Here are {listings.filter((l) => l.status === "published").length} active
                offers &amp; requests matching your interests ({u.skills_offered.slice(0, 2).join(", ")})!&quot;
              </p>
            </div>
          ))
        )}
      </section>

      {/* Announcements & Recent Audit Logs */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-soft space-y-2.5">
        <div className="flex items-center gap-2">
          <Megaphone className="w-4 h-4 text-care-600" />
          <h3 className="text-sm font-extrabold text-slate-900">Post Community Announcement</h3>
        </div>
        <input
          type="text"
          value={annTitle}
          onChange={(e) => setAnnTitle(e.target.value)}
          placeholder="Announcement title"
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
        />
        <textarea
          rows={2}
          value={annBody}
          onChange={(e) => setAnnBody(e.target.value)}
          placeholder="Orientation dates, community events, success stories..."
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
        />
        <button
          type="button"
          onClick={async () => {
            if (!annTitle.trim() || !annBody.trim()) return;
            await staffPostAnnouncement(annTitle, annBody, "Community");
            setAnnTitle("");
            setAnnBody("");
          }}
          className="w-full py-2.5 rounded-xl bg-clementi-400 text-slate-950 text-xs font-extrabold"
        >
          Publish Announcement
        </button>

        {auditLogs.length > 0 && (
          <div className="pt-2 border-t border-slate-100 space-y-1">
            <p className="text-[11px] font-extrabold text-slate-600">Recent Audit Logs</p>
            {auditLogs.slice(0, 4).map((a) => (
              <p key={a.id} className="text-[10px] text-slate-500">
                • {a.actor?.full_name ?? "Admin"}: <strong>{a.action}</strong> →{" "}
                {a.target_user?.full_name ?? "Member"}
              </p>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
