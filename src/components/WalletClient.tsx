"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  Download,
  Gift,
  HeartHandshake,
} from "lucide-react";
import { useTimebank } from "@/context/TimebankProvider";
import { formatHp } from "@/lib/constants";

export function WalletClient() {
  const { loading, isAuthenticated, profile, ledger, pool, donateToPool } = useTimebank();
  const [donationAmount, setDonationAmount] = useState(0.5);
  const [donationNote, setDonationNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [donateError, setDonateError] = useState<string | null>(null);

  if (loading) return <div className="h-48 rounded-2xl bg-white animate-pulse mt-2" />;

  if (!isAuthenticated || !profile) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-3">
        <p className="text-sm font-bold text-slate-800">Sign in to view your Credit Statement</p>
        <Link
          href="/auth"
          className="inline-block bg-clementi-400 text-slate-950 text-xs font-extrabold px-4 py-2.5 rounded-xl"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const myEntries = ledger.filter(
    (e) => e.from_user_id === profile.id || e.to_user_id === profile.id
  );

  const exportCsv = () => {
    const header = "Date,Type,Amount,Note,ReasonCode\n";
    const rows = myEntries
      .map((e) => {
        const sign = e.to_user_id === profile.id ? "+" : "-";
        return `${e.created_at},${e.entry_type},${sign}${e.amount},"${e.note.replace(/"/g, '""')}",${e.reason_code}`;
      })
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `clementi-cares-statement-${profile.full_name.replace(/\s+/g, "-").toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDonate = async (e: React.FormEvent) => {
    e.preventDefault();
    setDonateError(null);
    setBusy(true);
    try {
      await donateToPool(donationAmount, donationNote);
      setDonationNote("");
    } catch (err) {
      setDonateError(err instanceof Error ? err.message : "Donation failed.");
    } finally {
      setBusy(false);
    }
  };

  const daysUntilRepayment = profile.repayment_due_at
    ? Math.max(
        0,
        Math.ceil((new Date(profile.repayment_due_at).getTime() - Date.now()) / 86400000)
      )
    : null;

  return (
    <div className="space-y-4">
      {/* Balance Card */}
      <section className="rounded-3xl bg-slate-900 text-white p-5 shadow-lg space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-clementi-400 text-slate-950 flex items-center justify-center">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-slate-300">Current Balance</p>
              <p className="text-xs font-bold">1 HP = 1 Hour · Min -2.0 HP</p>
            </div>
          </div>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1 text-[11px] font-bold bg-white/10 hover:bg-white/20 px-2.5 py-1.5 rounded-xl"
          >
            <Download className="w-3.5 h-3.5" />
            Statement CSV
          </button>
        </div>

        <div className="flex items-baseline gap-2">
          <span
            className={`text-4xl font-extrabold ${
              profile.hp_balance < 0 ? "text-rose-400" : "text-clementi-300"
            }`}
          >
            {formatHp(profile.hp_balance)}
          </span>
          <span className="text-sm font-bold text-slate-300">HP Credits</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-white/10 p-3">
            <p className="text-[10px] text-slate-300">Hours Provided</p>
            <p className="text-base font-extrabold text-clementi-300">
              {formatHp(profile.hours_provided)} HP
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 p-3">
            <p className="text-[10px] text-slate-300">Hours Received</p>
            <p className="text-base font-extrabold text-care-300">
              {formatHp(profile.hours_received)} HP
            </p>
          </div>
        </div>
      </section>

      {/* 2-Month Repayment Tracking Banner */}
      {profile.hp_balance < 0 && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2.5 text-xs text-rose-900">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-extrabold">Negative Balance Repayment Window</p>
            <p className="text-[11px] mt-0.5">
              You are currently at <strong>{formatHp(profile.hp_balance)} HP</strong> (limit -2.0
              HP). Please complete an Offer within{" "}
              <strong>{daysUntilRepayment ?? 60} days</strong> to keep your account active.
            </p>
          </div>
        </div>
      )}

      {/* Donate-Only to Caregiver Support Pool (Decision #3) */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-soft space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HeartHandshake className="w-5 h-5 text-care-600" />
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Caregiver Support Pool</h2>
              <p className="text-[11px] text-slate-500">
                Donate surplus HP to support Clementi seniors & caregivers (P2P disabled at MVP)
              </p>
            </div>
          </div>
          <span className="text-xs font-extrabold bg-care-100 text-care-800 px-2.5 py-1 rounded-full">
            Pool: {formatHp(pool.balance)} HP
          </span>
        </div>

        <form onSubmit={handleDonate} className="space-y-2.5">
          <div className="grid grid-cols-4 gap-1.5">
            {[0.5, 1.0, 2.0, 3.0].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setDonationAmount(amt)}
                className={`py-2 rounded-xl text-xs font-bold border ${
                  donationAmount === amt
                    ? "bg-care-600 text-white border-care-600"
                    : "bg-slate-50 text-slate-700 border-slate-200"
                }`}
              >
                {amt.toFixed(1)} HP
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={donationNote}
              onChange={(e) => setDonationNote(e.target.value)}
              placeholder="Optional note of encouragement..."
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={busy || profile.hp_balance < donationAmount}
              className="px-4 py-2 rounded-xl bg-clementi-400 hover:bg-clementi-500 disabled:opacity-50 text-slate-950 text-xs font-extrabold"
            >
              {busy ? "..." : "Donate"}
            </button>
          </div>
          {donateError && <p className="text-xs text-rose-600 font-medium">{donateError}</p>}
        </form>
      </section>

      {/* Personal Statement Ledger */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-soft space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900">Personal Credit Statement</h2>
          <span className="text-[11px] text-slate-500">{myEntries.length} entries</span>
        </div>

        <ul className="divide-y divide-slate-100">
          {myEntries.map((entry) => {
            const isCredit = entry.to_user_id === profile.id;
            return (
              <li key={entry.id} className="py-3 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      entry.entry_type === "starter_grant"
                        ? "bg-clementi-100 text-clementi-800"
                        : isCredit
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {entry.entry_type === "starter_grant" ? (
                      <Gift className="w-4 h-4" />
                    ) : isCredit ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900">
                      {entry.entry_type === "starter_grant"
                        ? "Starter Credits"
                        : entry.entry_type === "pool_donation"
                        ? "Donated to Caregiver Pool"
                        : entry.entry_type === "admin_adjustment"
                        ? `Admin Adjustment (${entry.reason_code})`
                        : isCredit
                        ? `Earned from ${entry.from_profile?.full_name ?? "Neighbour"}`
                        : `Spent with ${entry.to_profile?.full_name ?? "Neighbour"}`}
                    </p>
                    <p className="text-[11px] text-slate-600 truncate">{entry.note}</p>
                    <p className="text-[10px] text-slate-400">
                      {new Date(entry.created_at).toLocaleString("en-SG", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-xs font-extrabold shrink-0 ${
                    isCredit ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  {isCredit ? "+" : "-"}
                  {formatHp(entry.amount)} HP
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
