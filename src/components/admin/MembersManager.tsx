"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, Download, Search, Users, X } from "lucide-react";
import { useTimebank } from "@/context/TimebankProvider";
import { formatHp } from "@/lib/constants";
import type { AccountStatus, MemberAdminUpdate, Profile } from "@/lib/types";
import {
  ALL_FACET,
  buildFacetSections,
  findFacet,
  formatAgo,
  isInactive,
  memberSearchText,
  sortMembers,
  SORT_OPTIONS,
  type FacetSection,
  type MemberSort,
} from "./memberFacets";
import { MemberDetailPanel } from "./MemberDetailPanel";
import {
  Avatar,
  buttonPrimary,
  buttonSecondary,
  inputClass,
  RoleBadge,
  SegmentBadges,
  StatusBadge,
  TierBadge,
  VipStar,
} from "./ui";

export function MembersManager() {
  const { profile, profiles } = useTimebank();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const view = params.get("view") ?? "all";
  const sort = (params.get("sort") as MemberSort) ?? "name";
  const memberId = params.get("member");

  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const isAdmin = profile?.role === "admin";

  const setParams = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    Object.entries(changes).forEach(([k, v]) => {
      if (v === null || v === "" || (k === "view" && v === "all") || (k === "sort" && v === "name")) {
        next.delete(k);
      } else {
        next.set(k, v);
      }
    });
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const sections = useMemo(() => buildFacetSections(profiles), [profiles]);
  const facet = findFacet(sections, view);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = profiles.filter(
      (p) => facet.test(p) && (!q || memberSearchText(p).includes(q))
    );
    return sortMembers(filtered, sort);
  }, [profiles, facet, query, sort]);

  const selectedVisible = visible.filter((p) => selected.has(p.id));
  const allVisibleSelected = visible.length > 0 && selectedVisible.length === visible.length;

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) visible.forEach((p) => next.delete(p.id));
      else visible.forEach((p) => next.add(p.id));
      return next;
    });

  const detail = memberId ? profiles.find((p) => p.id === memberId) ?? null : null;

  const exportCsv = () => {
    const header = "Name,Role,Status,VIP,Segments,Groups,Language,Postal,HP,Exchanges,LastActive,Joined\n";
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = visible
      .map((p) =>
        [
          esc(p.full_name),
          p.role,
          p.account_status,
          p.is_vip ? "yes" : "no",
          esc(p.member_tags.join("; ")),
          esc(p.staff_groups.join("; ")),
          esc(p.preferred_language),
          p.postal_code,
          p.hp_balance,
          p.total_exchanges_count,
          p.last_active_at,
          p.created_at,
        ].join(",")
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `clementi-cares-members-${view.replace(/[^a-z0-9]+/gi, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900">Members</h1>
          <p className="text-sm text-slate-500">
            Browse by status, privilege, segment, VIP or group. {profiles.length} members in total.
          </p>
        </div>
        <button type="button" onClick={exportCsv} className={buttonSecondary}>
          <Download className="w-4 h-4" />
          Export view (CSV)
        </button>
      </div>

      <div className="xl:grid xl:grid-cols-[15rem_minmax(0,1fr)] xl:gap-4 space-y-3 xl:space-y-0">
        <FacetNav
          sections={sections}
          profiles={profiles}
          active={facet.key}
          onSelect={(key) => {
            setParams({ view: key });
            setSelected(new Set());
          }}
        />

        <div className="min-w-0 space-y-3">
          {/* Toolbar */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-900 truncate">
                  {facet.label}{" "}
                  <span className="font-semibold text-slate-500">· {visible.length}</span>
                </p>
                {facet.hint && <p className="text-xs text-slate-500">{facet.hint}</p>}
              </div>
              {facet.key !== "all" && (
                <button
                  type="button"
                  onClick={() => setParams({ view: null })}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-900"
                >
                  <X className="w-3.5 h-3.5" /> Clear filter
                </button>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <label className="relative flex-1">
                <span className="sr-only">Search members</span>
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search name, mobile, postal code, language, skill…"
                  className={`${inputClass} pl-9`}
                />
              </label>
              <label className="sm:w-48">
                <span className="sr-only">Sort members</span>
                <select
                  value={sort}
                  onChange={(e) => setParams({ sort: e.target.value })}
                  className={inputClass}
                >
                  {SORT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {isAdmin && selectedVisible.length > 0 && (
            <BulkActionBar
              members={selectedVisible}
              allGroups={Array.from(new Set(profiles.flatMap((p) => p.staff_groups))).sort()}
              onDone={() => setSelected(new Set())}
            />
          )}

          {visible.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
              <Users className="w-8 h-8 mx-auto text-slate-300" />
              <p className="mt-2 text-sm font-bold text-slate-700">No members match</p>
              <p className="text-sm text-slate-500">Try another view or clear the search.</p>
            </div>
          ) : (
            <>
              {/* Table: tablet and desktop */}
              <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-soft overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs font-bold text-slate-500">
                    <tr>
                      {isAdmin && (
                        <th className="w-10 px-3 py-2.5">
                          <input
                            type="checkbox"
                            aria-label="Select all members in this view"
                            checked={allVisibleSelected}
                            onChange={toggleAll}
                            className="w-4 h-4 accent-slate-900"
                          />
                        </th>
                      )}
                      <th className="px-3 py-2.5">Member</th>
                      <th className="px-3 py-2.5 hidden 2xl:table-cell">Segment</th>
                      <th className="px-3 py-2.5">Privilege</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5 text-right">HP</th>
                      <th className="px-3 py-2.5 hidden lg:table-cell whitespace-nowrap">Last active</th>
                      <th className="w-8" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visible.map((p) => (
                      <tr
                        key={p.id}
                        onClick={() => setParams({ member: p.id })}
                        className={`cursor-pointer hover:bg-clementi-50/60 ${
                          selected.has(p.id) ? "bg-care-50/60" : ""
                        }`}
                      >
                        {isAdmin && (
                          <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              aria-label={`Select ${p.full_name}`}
                              checked={selected.has(p.id)}
                              onChange={() => toggle(p.id)}
                              className="w-4 h-4 accent-slate-900"
                            />
                          </td>
                        )}
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar name={p.full_name} />
                            <div className="min-w-0 max-w-[15rem] xl:max-w-[18rem]">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-900 truncate">{p.full_name}</span>
                                <VipStar profile={p} />
                              </div>
                              <p
                                className="text-xs text-slate-500 truncate"
                                title={p.staff_groups.join(", ") || undefined}
                              >
                                {p.preferred_language} · {p.postal_code}
                                {p.staff_groups.length > 0 && ` · ${p.staff_groups.join(", ")}`}
                              </p>
                              {/* Segments move under the name until the screen is wide enough */}
                              {p.member_tags.length > 0 && (
                                <p className="2xl:hidden mt-0.5 text-[11px] font-semibold text-slate-500 truncate">
                                  {p.member_tags.map((t) => `#${t}`).join(" ")}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 hidden 2xl:table-cell">
                          <SegmentBadges tags={p.member_tags} />
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex flex-wrap gap-1">
                            <RoleBadge profile={p} />
                            <TierBadge profile={p} />
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <StatusBadge profile={p} />
                        </td>
                        <td
                          className={`px-3 py-2.5 text-right font-extrabold ${
                            p.hp_balance < 0 ? "text-rose-600" : "text-slate-900"
                          }`}
                        >
                          {formatHp(p.hp_balance)}
                        </td>
                        <td
                          className={`px-3 py-2.5 hidden lg:table-cell text-xs ${
                            isInactive(p) ? "font-bold text-amber-700" : "text-slate-500"
                          }`}
                        >
                          {formatAgo(p.last_active_at)}
                        </td>
                        <td className="pr-3 text-slate-300">
                          <ChevronRight className="w-4 h-4" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Cards: phones */}
              <ul className="md:hidden space-y-2">
                {visible.map((p) => (
                  <li
                    key={p.id}
                    className={`bg-white rounded-2xl border shadow-soft p-3 flex gap-2.5 ${
                      selected.has(p.id) ? "border-care-300" : "border-slate-200"
                    }`}
                  >
                    {isAdmin && (
                      <input
                        type="checkbox"
                        aria-label={`Select ${p.full_name}`}
                        checked={selected.has(p.id)}
                        onChange={() => toggle(p.id)}
                        className="mt-2.5 w-5 h-5 accent-slate-900 shrink-0"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => setParams({ member: p.id })}
                      className="flex-1 min-w-0 text-left space-y-1.5"
                    >
                      <div className="flex items-center gap-2">
                        <Avatar name={p.full_name} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-900 truncate">{p.full_name}</span>
                            <VipStar profile={p} />
                          </div>
                          <p className="text-xs text-slate-500">
                            {formatHp(p.hp_balance)} HP · active {formatAgo(p.last_active_at)}
                          </p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-300" />
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <StatusBadge profile={p} />
                        <RoleBadge profile={p} />
                        <TierBadge profile={p} />
                        {p.member_tags.map((t) => (
                          <span key={t} className="text-[11px] font-semibold text-slate-500">
                            #{t}
                          </span>
                        ))}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      {detail && <MemberDetailPanel key={detail.id} member={detail} onClose={() => setParams({ member: null })} />}
    </div>
  );
}

function FacetNav({
  sections,
  profiles,
  active,
  onSelect,
}: {
  sections: FacetSection[];
  profiles: Profile[];
  active: string;
  onSelect: (key: string) => void;
}) {
  const count = (test: (p: Profile) => boolean) => profiles.filter(test).length;

  return (
    <>
      {/* Phones and tablets: one grouped dropdown */}
      <label className="block xl:hidden">
        <span className="sr-only">Member view</span>
        <select
          value={active}
          onChange={(e) => onSelect(e.target.value)}
          className={`${inputClass} bg-white font-bold`}
        >
          <option value="all">
            {ALL_FACET.label} ({profiles.length})
          </option>
          {sections.map((s) => (
            <optgroup key={s.id} label={s.title}>
              {s.facets.map((f) => (
                <option key={f.key} value={f.key}>
                  {f.label} ({count(f.test)})
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

      {/* Desktop: sidebar */}
      <nav
        aria-label="Member views"
        className="hidden xl:block bg-white rounded-2xl border border-slate-200 shadow-soft p-2 self-start sticky top-28 max-h-[calc(100dvh-8rem)] overflow-y-auto"
      >
        <FacetButton
          label={ALL_FACET.label}
          count={profiles.length}
          active={active === "all"}
          onClick={() => onSelect("all")}
        />
        {sections.map((s) => (
          <div key={s.id} className="mt-2.5">
            <p className="px-2.5 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {s.title}
            </p>
            {s.facets.map((f) => (
              <FacetButton
                key={f.key}
                label={f.label}
                count={count(f.test)}
                active={active === f.key}
                attention={f.attention}
                onClick={() => onSelect(f.key)}
              />
            ))}
          </div>
        ))}
      </nav>
    </>
  );
}

function FacetButton({
  label,
  count,
  active,
  attention,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  attention?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-1 text-left text-sm transition-colors ${
        active ? "bg-slate-900 text-white font-bold" : "text-slate-700 hover:bg-slate-100"
      }`}
    >
      <span className="truncate">{label}</span>
      <span
        className={`shrink-0 rounded-full px-1.5 text-[11px] font-extrabold ${
          active
            ? "bg-white/20 text-white"
            : attention && count > 0
            ? "bg-amber-100 text-amber-800"
            : "text-slate-400"
        }`}
      >
        {count}
      </span>
    </button>
  );
}

type BulkAction = "add_group" | "remove_group" | "vip_on" | "vip_off" | "status";

function BulkActionBar({
  members,
  allGroups,
  onDone,
}: {
  members: Profile[];
  allGroups: string[];
  onDone: () => void;
}) {
  const { adminUpdateMembers } = useTimebank();
  const [action, setAction] = useState<BulkAction>("add_group");
  const [group, setGroup] = useState("");
  const [status, setStatus] = useState<AccountStatus>("active");
  const [vipReason, setVipReason] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const groupsInSelection = Array.from(new Set(members.flatMap((m) => m.staff_groups))).sort();

  const needsGroup = action === "add_group" || action === "remove_group";
  const canApply = reason.trim().length > 0 && (!needsGroup || group.trim().length > 0) && !busy;

  const apply = async () => {
    const g = group.trim();
    const updates: MemberAdminUpdate[] = members
      .map((m): MemberAdminUpdate | null => {
        switch (action) {
          case "add_group":
            return m.staff_groups.includes(g)
              ? null
              : { id: m.id, patch: { staff_groups: [...m.staff_groups, g] } };
          case "remove_group":
            return m.staff_groups.includes(g)
              ? { id: m.id, patch: { staff_groups: m.staff_groups.filter((x) => x !== g) } }
              : null;
          case "vip_on":
            return { id: m.id, patch: { is_vip: true, vip_reason: vipReason.trim() || m.vip_reason } };
          case "vip_off":
            return m.is_vip ? { id: m.id, patch: { is_vip: false } } : null;
          case "status":
            return m.account_status === status ? null : { id: m.id, patch: { account_status: status } };
        }
      })
      .filter((u): u is MemberAdminUpdate => u !== null);

    if (updates.length === 0) {
      setErr("Nothing to change for the selected members.");
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      await adminUpdateMembers(updates, reason);
      setReason("");
      setGroup("");
      setVipReason("");
      onDone();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-slate-900 text-white rounded-2xl p-3 space-y-2.5 shadow-lg">
      <div className="flex items-center justify-between">
        <p className="text-sm font-extrabold">
          {members.length} selected{" "}
          <span className="font-semibold text-slate-400">
            ({members.map((m) => m.full_name).slice(0, 3).join(", ")}
            {members.length > 3 ? "…" : ""})
          </span>
        </p>
        <button type="button" onClick={onDone} className="text-xs font-bold text-slate-400 hover:text-white">
          Clear selection
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-[11rem_minmax(0,1fr)]">
        <select
          value={action}
          onChange={(e) => {
            setAction(e.target.value as BulkAction);
            setGroup("");
            setErr(null);
          }}
          className="rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-sm"
          aria-label="Bulk action"
        >
          <option value="add_group">Add to group</option>
          <option value="remove_group">Remove from group</option>
          <option value="vip_on">Mark as VIP</option>
          <option value="vip_off">Remove VIP</option>
          <option value="status">Change status</option>
        </select>

        {action === "add_group" && (
          <>
            <input
              list="bulk-groups"
              value={group}
              onChange={(e) => setGroup(e.target.value)}
              placeholder="Existing or new group, e.g. Orientation · 9 Jan"
              className="rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-sm placeholder:text-slate-500"
            />
            <datalist id="bulk-groups">
              {allGroups.map((g) => (
                <option key={g} value={g} />
              ))}
            </datalist>
          </>
        )}
        {action === "remove_group" && (
          <select
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            className="rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-sm"
            aria-label="Group to remove"
          >
            <option value="">Choose a group…</option>
            {groupsInSelection.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        )}
        {action === "vip_on" && (
          <input
            value={vipReason}
            onChange={(e) => setVipReason(e.target.value)}
            placeholder="VIP reason, e.g. Priority care, Community Ambassador"
            className="rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-sm placeholder:text-slate-500"
          />
        )}
        {action === "vip_off" && (
          <p className="self-center text-sm text-slate-400">Removes the VIP label and its reason.</p>
        )}
        {action === "status" && (
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as AccountStatus)}
            className="rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-sm"
            aria-label="New status"
          >
            <option value="active">Active</option>
            <option value="restricted">Restricted</option>
            <option value="suspended">Suspended</option>
          </select>
        )}
      </div>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Reason (required, saved in the audit log)"
          className="flex-1 rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-sm placeholder:text-slate-500"
        />
        <button
          type="button"
          disabled={!canApply}
          onClick={apply}
          className={`${buttonPrimary} bg-clementi-400 text-slate-950 hover:bg-clementi-300`}
        >
          {busy ? "Applying…" : "Apply"}
        </button>
      </div>
      {err && <p className="text-sm font-semibold text-rose-300">{err}</p>}
    </div>
  );
}
