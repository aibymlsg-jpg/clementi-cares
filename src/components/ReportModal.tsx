"use client";

import { useState } from "react";
import { Flag, X } from "lucide-react";
import { useTimebank } from "@/context/TimebankProvider";
import type { ReportCategory, ReportTargetType } from "@/lib/types";

const REPORT_CATEGORIES: { id: ReportCategory; label: string }[] = [
  { id: "unsafe", label: "Unsafe behaviour / environment" },
  { id: "boundary_violation", label: "Boundary violation" },
  { id: "no-show", label: "No-show" },
  { id: "hours_disagreement", label: "Hours disagreement" },
  { id: "inappropriate", label: "Inappropriate conduct" },
  { id: "spam", label: "Spam or commercial solicitation" },
];

export function ReportModal({
  targetType,
  targetId,
  targetLabel,
  onClose,
}: {
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string;
  onClose: () => void;
}) {
  const { submitReport } = useTimebank();
  const [category, setCategory] = useState<ReportCategory>("unsafe");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await submitReport(targetType, targetId, category, description);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-rose-700">
            <Flag className="w-4 h-4" />
            <h3 className="text-sm font-extrabold">Flag / Report Concern</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-slate-600">
          Reporting <strong className="text-slate-900">{targetLabel}</strong>. Volunteer Navigators
          & Admins review all safety flags confidentially.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Reason</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ReportCategory)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            >
              {REPORT_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Details</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what happened so a Navigator can help..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
            >
              {busy ? "Submitting..." : "Submit Report"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
