"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, Lock, Plus, Star, X } from "lucide-react";
import { useTimebank } from "@/context/TimebankProvider";
import { formatHp } from "@/lib/constants";
import type { AccountStatus, MemberAdminPatch, Profile, UserRole } from "@/lib/types";
import {
  effectiveTier,
  evaluateBaseTier,
  formatAgo,
  formatDate,
  hasActiveOverride,
  isInactive,
} from "./memberFacets";
import {
  Avatar,
  Badge,
  buttonPrimary,
  inputClass,
  RoleBadge,
  SegmentBadges,
  StatusBadge,
  TierBadge,
  VipStar,
} from "./ui";

export function MemberDetailPanel({ member, onClose }: { member: Profile; onClose: () => void }) {
  const { profile: me, profiles, exchanges, listings, reports, auditLogs, adminUpdateMembers } =
    useTimebank();
  const isAdmin = me?.role === "admin";
  const isSelf = me?.id === member.id;

  const [role, setRole] = useState<UserRole>(member.role);
  const [status, setStatus] = useState<AccountStatus>(member.account_status);
  const [isVip, setIsVip] = useState(member.is_vip);
  const [vipReason, setVipReason] = useState(member.vip_reason);
  const [groups, setGroups] = useState<string[]>(member.staff_groups);
  const [newGroup, setNewGroup] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Close on Escape.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const allGroups = useMemo(
    () => Array.from(new Set(profiles.flatMap((p) => p.staff_groups))).sort(),
    [profiles]
  );

  const patch: MemberAdminPatch = {};
  if (role !== member.role) patch.role = role;
  if (status !== member.account_status) patch.account_status = status;
  if (isVip !== member.is_vip) patch.is_vip = isVip;
  if (isVip && vipReason.trim() !== member.vip_reason) patch.vip_reason = vipReason;
  if ([...groups].sort().join("|") !== [...member.staff_groups].sort().join("|")) {
    patch.staff_groups = groups;
  }
  const dirty = Object.keys(patch).length > 0;

  const save = async () => {
    setBusy(true);
    setErr(null);
    try {
      await adminUpdateMembers([{ id: member.id, patch }], reason);
      setReason("");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  };

  const addGroup = () => {
    const g = newGroup.trim();
    if (g && !groups.includes(g)) setGroups([...groups, g]);
    setNewGroup("");
  };

  const memberExchanges = exchanges
    .filter((e) => e.provider_id === member.id || e.receiver_id === member.id)
    .slice(0, 4);
  const memberListings = listings.filter((l) => l.owner_id === member.id);
  const memberReports = reports.filter(
    (r) => r.reporter_id === member.id || (r.target_type === "user" && r.target_id === member.id)
  );
  const history = auditLogs.filter((a) => a.target_user_id === member.id).slice(0, 6);

  const baseTier = evaluateBaseTier(member);
  const override = hasActiveOverride(member);

  const consents = [
    { label: "Community rules", done: Boolean(member.consent_rules_accepted_at) },
    { label: "PDPA privacy notice", done: Boolean(member.consent_privacy_accepted_at) },
    { label: "Safety disclaimer", done: Boolean(member.consent_safety_accepted_at) },
    { label: "App walkthrough", done: member.walkthrough_completed },
    { label: "Registration complete", done: member.onboarding_completed },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={member.full_name}>
      <button
        type="button"
        aria-label="Close member details"
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px]"
      />
      <div className="relative h-full w-full max-w-xl overflow-y-auto bg-[#faf9f5] shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-5 py-4 pt-[max(1rem,env(safe-area-inset-top))]">
          <div className="flex items-start gap-3">
            <Avatar name={member.full_name} size="lg" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h2 className="text-lg font-extrabold text-slate-900 truncate">{member.full_name}</h2>
                <VipStar profile={member} withLabel />
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                <StatusBadge profile={member} />
                <RoleBadge profile={member} />
                <TierBadge profile={member} />
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          {member.is_vip && member.vip_reason && (
            <p className="mt-2 text-xs font-semibold text-clementi-800">VIP: {member.vip_reason}</p>
          )}
        </div>

        <div className="p-5 space-y-4">
          {/* Key numbers */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <Mini label="HP balance" value={formatHp(member.hp_balance)} danger={member.hp_balance < 0} />
            <Mini label="Exchanges" value={String(member.total_exchanges_count)} />
            <Mini
              label="Rating"
              value={member.reviews_count > 0 ? `${member.average_rating.toFixed(1)}★` : "—"}
            />
          </div>
          {member.hp_balance < 0 && member.repayment_due_at && (
            <p className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">
              Negative since {formatDate(member.negative_balance_since)} · repayment due{" "}
              {formatDate(member.repayment_due_at)}
            </p>
          )}

          {/* Contact & profile */}
          <Section title="Profile">
            <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
              <Field label="Mobile" value={member.mobile_number || "—"} />
              <Field label="Email" value={member.email || "—"} />
              <Field label="Postal code" value={member.postal_code || "—"} />
              <Field label="Nearest MRT" value={member.nearest_mrt} />
              <Field label="Language" value={member.preferred_language} />
              <Field label="Also speaks" value={member.languages_spoken.join(", ") || "—"} />
              <Field label="Joined" value={formatDate(member.created_at)} />
              <Field
                label="Last active"
                value={formatAgo(member.last_active_at)}
                warn={isInactive(member)}
              />
              <div className="col-span-2">
                <Field label="Emergency contact" value={member.emergency_contact || "—"} />
              </div>
              <div className="col-span-2">
                <Field label="Mobility" value={member.mobility_constraints || "—"} />
              </div>
            </dl>
            <div className="mt-3 space-y-2">
              <div>
                <p className="text-xs font-bold text-slate-500 mb-1">Segment</p>
                <SegmentBadges tags={member.member_tags} />
              </div>
              {member.skills_offered.length > 0 && (
                <p className="text-sm text-slate-700">
                  <span className="font-bold">Offers:</span> {member.skills_offered.join(", ")}
                </p>
              )}
              {member.help_needed.length > 0 && (
                <p className="text-sm text-slate-700">
                  <span className="font-bold">Needs:</span> {member.help_needed.join(", ")}
                </p>
              )}
            </div>
          </Section>

          {/* Privilege */}
          <Section title="Privilege">
            <div className="space-y-1.5 text-sm text-slate-700">
              <p>
                Can offer services up to <strong>Tier {effectiveTier(member)}</strong>. Earned tier from
                track record: Tier {baseTier}.
              </p>
              {override ? (
                <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs">
                  <strong>Temporary Tier {member.temporary_tier_override}</strong> until{" "}
                  {formatDate(member.tier_override_expires_at)}: {member.tier_override_reason || "no reason given"}
                </p>
              ) : null}
              {isAdmin && (
                <Link
                  href={`/admin/credits?member=${member.id}`}
                  className="inline-block text-xs font-bold text-care-700 hover:underline"
                >
                  Grant temporary tier or adjust credits →
                </Link>
              )}
            </div>
          </Section>

          {/* Onboarding checks */}
          <Section title="Registration checks">
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {consents.map((c) => (
                <li key={c.label} className="flex items-center gap-2 text-sm">
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full ${
                      c.done ? "bg-pandan-100 text-pandan-700" : "bg-rose-100 text-rose-600"
                    }`}
                  >
                    {c.done ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                  </span>
                  <span className={c.done ? "text-slate-700" : "font-bold text-rose-700"}>{c.label}</span>
                </li>
              ))}
            </ul>
          </Section>

          {/* Manage */}
          <Section title="Manage member">
            {!isAdmin ? (
              <p className="flex items-center gap-2 text-sm text-slate-500">
                <Lock className="w-4 h-4" /> Only System Admins can change role, status, VIP or groups.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-bold text-slate-600 space-y-1">
                    <span>Role</span>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                      disabled={isSelf}
                      className={inputClass}
                    >
                      <option value="member">Member</option>
                      <option value="navigator">Community Navigator</option>
                      <option value="admin">System Admin</option>
                    </select>
                  </label>
                  <label className="text-xs font-bold text-slate-600 space-y-1">
                    <span>Status</span>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as AccountStatus)}
                      disabled={isSelf}
                      className={inputClass}
                    >
                      <option value="active">Active</option>
                      <option value="restricted">Restricted</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </label>
                </div>
                {isSelf && (
                  <p className="text-xs text-slate-500">You can’t change your own role or status.</p>
                )}

                <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                  <label className="flex items-center justify-between gap-2 text-sm font-bold text-slate-800">
                    <span className="flex items-center gap-1.5">
                      <Star className="w-4 h-4 text-clementi-600" /> VIP member
                    </span>
                    <input
                      type="checkbox"
                      checked={isVip}
                      onChange={(e) => setIsVip(e.target.checked)}
                      className="w-5 h-5 accent-slate-900"
                    />
                  </label>
                  {isVip && (
                    <input
                      value={vipReason}
                      onChange={(e) => setVipReason(e.target.value)}
                      placeholder="Why VIP? e.g. Priority care, Community Ambassador"
                      className={inputClass}
                    />
                  )}
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-slate-600">Groups</p>
                  <div className="flex flex-wrap gap-1.5">
                    {groups.length === 0 && <span className="text-sm text-slate-400">No groups yet</span>}
                    {groups.map((g) => (
                      <Badge key={g} className="bg-care-50 text-care-800 border-care-200">
                        {g}
                        <button
                          type="button"
                          aria-label={`Remove ${g}`}
                          onClick={() => setGroups(groups.filter((x) => x !== g))}
                          className="hover:text-rose-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      list="member-groups"
                      value={newGroup}
                      onChange={(e) => setNewGroup(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addGroup();
                        }
                      }}
                      placeholder="Add to group…"
                      className={inputClass}
                    />
                    <datalist id="member-groups">
                      {allGroups
                        .filter((g) => !groups.includes(g))
                        .map((g) => (
                          <option key={g} value={g} />
                        ))}
                    </datalist>
                    <button
                      type="button"
                      onClick={addGroup}
                      disabled={!newGroup.trim()}
                      aria-label="Add group"
                      className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 text-slate-700 disabled:opacity-40"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {dirty && (
                  <div className="space-y-2 rounded-xl bg-clementi-50 border border-clementi-200 p-3">
                    <input
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Reason for this change (saved in the audit log)"
                      className={inputClass}
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={save}
                        disabled={busy || !reason.trim()}
                        className={`${buttonPrimary} flex-1`}
                      >
                        {busy ? "Saving…" : "Save changes"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRole(member.role);
                          setStatus(member.account_status);
                          setIsVip(member.is_vip);
                          setVipReason(member.vip_reason);
                          setGroups(member.staff_groups);
                          setErr(null);
                        }}
                        className="rounded-xl px-3 text-sm font-bold text-slate-600 hover:bg-white"
                      >
                        Undo
                      </button>
                    </div>
                  </div>
                )}
                {err && <p className="text-sm font-semibold text-rose-600">{err}</p>}
              </div>
            )}
          </Section>

          {/* Activity */}
          <Section title="Activity">
            <div className="space-y-2 text-sm">
              <p className="text-slate-600">
                {memberListings.length} listing{memberListings.length === 1 ? "" : "s"} ·{" "}
                {member.hours_provided}h given · {member.hours_received}h received
              </p>
              {memberExchanges.length === 0 ? (
                <p className="text-slate-400">No exchanges yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                  {memberExchanges.map((e) => (
                    <li key={e.id} className="flex items-center justify-between gap-2 px-3 py-2">
                      <span className="truncate text-slate-700">
                        {e.listing?.title ?? "Exchange"}{" "}
                        <span className="text-slate-400">
                          ({e.provider_id === member.id ? "helped" : "received"})
                        </span>
                      </span>
                      <span className="shrink-0 text-xs font-bold text-slate-500">
                        {e.recorded_hours}h · {e.status.replace("_", " ")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {memberReports.length > 0 && (
                <Link
                  href="/admin/safeguarding"
                  className="block rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700"
                >
                  {memberReports.length} safeguarding report{memberReports.length === 1 ? "" : "s"} involve
                  this member →
                </Link>
              )}
              {isInactive(member) && (
                <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
                  <strong>Suggested nudge:</strong> “Hi {member.full_name}, we haven’t seen you on Clementi
                  Cares for a while. There are{" "}
                  {listings.filter((l) => l.status === "published").length} offers and requests open now
                  {member.skills_offered.length > 0 &&
                    `, including some that match ${member.skills_offered.slice(0, 2).join(" and ")}`}
                  .”
                </p>
              )}
            </div>
          </Section>

          {/* History */}
          <Section title="Change history">
            {history.length === 0 ? (
              <p className="text-sm text-slate-400">No staff actions recorded.</p>
            ) : (
              <ul className="space-y-1.5">
                {history.map((a) => (
                  <li key={a.id} className="text-xs text-slate-600">
                    <span className="font-bold text-slate-800">{a.actor?.full_name ?? "Admin"}</span>{" "}
                    {a.action.replace(/_/g, " ")}
                    {typeof a.details?.reason === "string" && a.details.reason && (
                      <> · “{a.details.reason}”</>
                    )}{" "}
                    <span className="text-slate-400">· {formatAgo(a.created_at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-4">
      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2.5">{title}</h3>
      {children}
    </section>
  );
}

function Field({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold text-slate-500">{label}</dt>
      <dd className={`truncate ${warn ? "font-bold text-amber-700" : "text-slate-900"}`}>{value}</dd>
    </div>
  );
}

function Mini({ label, value, danger }: { label: string; value: string; danger?: boolean }) {
  return (
    <div className={`rounded-xl border p-2.5 ${danger ? "bg-rose-50 border-rose-200" : "bg-white border-slate-200"}`}>
      <p className="text-[11px] font-semibold text-slate-500">{label}</p>
      <p className={`text-lg font-extrabold ${danger ? "text-rose-600" : "text-slate-900"}`}>{value}</p>
    </div>
  );
}
