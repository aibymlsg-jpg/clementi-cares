"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Coins, Download, ShieldCheck } from "lucide-react";
import { useTimebank } from "@/context/TimebankProvider";
import { formatHp } from "@/lib/constants";
import { formatAgo } from "./memberFacets";
import { buttonPrimary, buttonSecondary, inputClass, Panel } from "./ui";

export function CreditsPanel() {
  const { profile, profiles, ledger, adminGrantTier, adminAdjustBalance } = useTimebank();
  const params = useSearchParams();
  const preselect = params.get("member");
  const defaultId = profiles.find((p) => p.id === preselect)?.id ?? profiles[0]?.id ?? "";
  const isAdmin = profile?.role === "admin";

  const [targetUserId, setTargetUserId] = useState(defaultId);
  const [grantTier, setGrantTier] = useState<"2" | "3" | "clear">("2");
  const [grantDays, setGrantDays] = useState(30);
  const [grantReason, setGrantReason] = useState("");

  const [adjUserId, setAdjUserId] = useState(defaultId);
  const [adjDelta, setAdjDelta] = useState("0.5");
  const [adjReasonCode, setAdjReasonCode] = useState("DISPUTE_RESOLUTION");
  const [adjNote, setAdjNote] = useState("");
  const [busy, setBusy] = useState(false);

  const memberOptions = [...profiles].sort((a, b) => a.full_name.localeCompare(b.full_name));

  const exportLedger = () => {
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
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900">Credits & tiers</h1>
          <p className="text-sm text-slate-500">Every change here is recorded in the audit log.</p>
        </div>
        <button type="button" onClick={exportLedger} className={buttonSecondary}>
          <Download className="w-4 h-4" /> Export system ledger
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Temporary tier access" icon={<ShieldCheck className="w-4 h-4 text-care-600" />}>
          {!isAdmin ? (
            <p className="text-sm text-slate-500">Only System Admins can grant temporary tier access.</p>
          ) : (
            <div className="space-y-2">
              <select value={targetUserId} onChange={(e) => setTargetUserId(e.target.value)} className={inputClass}>
                {memberOptions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name} · {p.total_exchanges_count} exchanges · override{" "}
                    {p.temporary_tier_override ? `Tier ${p.temporary_tier_override}` : "none"}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={grantTier}
                  onChange={(e) => setGrantTier(e.target.value as "2" | "3" | "clear")}
                  className={inputClass}
                >
                  <option value="2">Grant Tier 2</option>
                  <option value="3">Grant Tier 3</option>
                  <option value="clear">Clear override</option>
                </select>
                <label className="relative">
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={grantDays}
                    disabled={grantTier === "clear"}
                    onChange={(e) => setGrantDays(Number(e.target.value))}
                    className={`${inputClass} pr-12`}
                    aria-label="Days"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">days</span>
                </label>
              </div>
              <input
                value={grantReason}
                onChange={(e) => setGrantReason(e.target.value)}
                placeholder="Reason, e.g. Vetted during Clementi orientation"
                className={inputClass}
              />
              <button
                type="button"
                disabled={busy || !grantReason.trim()}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await adminGrantTier(
                      targetUserId,
                      grantTier === "clear" ? null : (Number(grantTier) as 2 | 3),
                      grantDays,
                      grantReason
                    );
                    setGrantReason("");
                  } finally {
                    setBusy(false);
                  }
                }}
                className={`${buttonPrimary} w-full`}
              >
                Apply tier change
              </button>
            </div>
          )}
        </Panel>

        <Panel title="Ledger adjustment" icon={<Coins className="w-4 h-4 text-clementi-600" />}>
          <div className="space-y-2">
            <select value={adjUserId} onChange={(e) => setAdjUserId(e.target.value)} className={inputClass}>
              {memberOptions.map((p) => (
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
                placeholder="e.g. 1.0 or -0.5"
                className={inputClass}
                aria-label="Change in HP"
              />
              <select
                value={adjReasonCode}
                onChange={(e) => setAdjReasonCode(e.target.value)}
                className={inputClass}
                aria-label="Reason code"
              >
                <option value="DISPUTE_RESOLUTION">Dispute resolution</option>
                <option value="CORRECTION">Correction</option>
                <option value="ORIENTATION_BONUS">Orientation bonus</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <input
              value={adjNote}
              onChange={(e) => setAdjNote(e.target.value)}
              placeholder="Explanation"
              className={inputClass}
            />
            <button
              type="button"
              disabled={busy || !adjNote.trim() || !Number(adjDelta)}
              onClick={async () => {
                setBusy(true);
                try {
                  await adminAdjustBalance(adjUserId, Number(adjDelta), adjReasonCode, adjNote);
                  setAdjNote("");
                } finally {
                  setBusy(false);
                }
              }}
              className={`${buttonPrimary} w-full`}
            >
              Post adjustment
            </button>
          </div>
        </Panel>
      </div>

      <Panel title={`Recent ledger entries (${ledger.length})`}>
        <div className="overflow-x-auto -mx-4">
          <table className="w-full text-sm">
            <thead className="text-left text-xs font-bold text-slate-500">
              <tr>
                <th className="px-4 py-2">When</th>
                <th className="px-4 py-2">Type</th>
                <th className="px-4 py-2">From → To</th>
                <th className="px-4 py-2 text-right">HP</th>
                <th className="px-4 py-2">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ledger.slice(0, 20).map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-2 whitespace-nowrap text-xs text-slate-500">{formatAgo(l.created_at)}</td>
                  <td className="px-4 py-2 whitespace-nowrap">{l.entry_type.replace(/_/g, " ")}</td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    {l.from_profile?.full_name ?? (l.from_user_id ? "Member" : "System")} →{" "}
                    {l.to_profile?.full_name ?? (l.pool_id ? "Caregiver Pool" : l.to_user_id ? "Member" : "System")}
                  </td>
                  <td className="px-4 py-2 text-right font-extrabold">{formatHp(l.amount)}</td>
                  <td className="px-4 py-2 text-slate-600 max-w-xs truncate">{l.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
