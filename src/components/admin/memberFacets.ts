import { evaluateTierQualification } from "@/lib/clementi/catalog";
import { MEMBER_TAGS } from "@/lib/constants";
import type { AccountStatus, Profile, RiskTier, UserRole } from "@/lib/types";

const DAY_MS = 86400 * 1000;
export const INACTIVE_DAYS = 30;

export function daysSince(iso: string | null): number {
  if (!iso) return Infinity;
  return Math.floor((Date.now() - new Date(iso).getTime()) / DAY_MS);
}

export function formatAgo(iso: string | null): string {
  const d = daysSince(iso);
  if (d === Infinity) return "Never";
  if (d <= 0) {
    const h = Math.floor((Date.now() - new Date(iso!).getTime()) / 3600000);
    return h <= 0 ? "Just now" : `${h}h ago`;
  }
  if (d < 30) return `${d}d ago`;
  return `${Math.floor(d / 30)}mo ago`;
}

export function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-SG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function hasActiveOverride(p: Profile): boolean {
  return (
    p.temporary_tier_override !== null &&
    (!p.tier_override_expires_at || new Date(p.tier_override_expires_at).getTime() > Date.now())
  );
}

/** Highest risk tier the member may offer, including any active admin override. */
export function effectiveTier(p: Profile): RiskTier {
  return evaluateTierQualification(p, 3, true).effectiveMaxTier;
}

/** Tier earned from track record alone, ignoring admin overrides. */
export function evaluateBaseTier(p: Profile): RiskTier {
  return evaluateTierQualification({ ...p, temporary_tier_override: null }, 3, true).effectiveMaxTier;
}

export function isInactive(p: Profile): boolean {
  return daysSince(p.last_active_at) > INACTIVE_DAYS;
}

export function isIncomplete(p: Profile): boolean {
  return (
    !p.onboarding_completed ||
    !p.consent_rules_accepted_at ||
    !p.consent_privacy_accepted_at ||
    !p.consent_safety_accepted_at
  );
}

export function overrideExpiringSoon(p: Profile, days = 7): boolean {
  if (!hasActiveOverride(p) || !p.tier_override_expires_at) return false;
  return new Date(p.tier_override_expires_at).getTime() - Date.now() < days * DAY_MS;
}

export const STATUS_META: Record<AccountStatus, { label: string; className: string }> = {
  active: { label: "Active", className: "bg-pandan-50 text-pandan-800 border-pandan-200" },
  restricted: { label: "Restricted", className: "bg-amber-50 text-amber-800 border-amber-200" },
  suspended: { label: "Suspended", className: "bg-rose-50 text-rose-700 border-rose-200" },
};

export const ROLE_META: Record<UserRole, { label: string; className: string }> = {
  admin: { label: "Admin", className: "bg-slate-900 text-white border-slate-900" },
  navigator: { label: "Navigator", className: "bg-care-50 text-care-800 border-care-200" },
  member: { label: "Member", className: "bg-white text-slate-700 border-slate-200" },
};

export const SEGMENT_CLASS: Record<string, string> = {
  Senior: "bg-orange-50 text-orange-800 border-orange-200",
  Caregiver: "bg-pink-50 text-pink-800 border-pink-200",
  Volunteer: "bg-pandan-50 text-pandan-800 border-pandan-200",
  "Youth Helper": "bg-sky-50 text-sky-800 border-sky-200",
};

export interface Facet {
  /** URL value, e.g. "status:suspended" or "group:Pilot Cohort A". */
  key: string;
  label: string;
  hint?: string;
  test: (p: Profile) => boolean;
  /** Highlights facets that need staff attention. */
  attention?: boolean;
}

export interface FacetSection {
  id: string;
  title: string;
  facets: Facet[];
}

export const ALL_FACET: Facet = { key: "all", label: "All members", test: () => true };

export function buildFacetSections(profiles: Profile[]): FacetSection[] {
  const groups = Array.from(new Set(profiles.flatMap((p) => p.staff_groups))).sort((a, b) =>
    a.localeCompare(b)
  );

  return [
    {
      id: "status",
      title: "Member status",
      facets: [
        { key: "status:active", label: "Active", test: (p) => p.account_status === "active" },
        {
          key: "status:restricted",
          label: "Restricted",
          hint: "Can browse, limited actions",
          test: (p) => p.account_status === "restricted",
        },
        {
          key: "status:suspended",
          label: "Suspended",
          test: (p) => p.account_status === "suspended",
        },
        {
          key: "attention:incomplete",
          label: "Registration incomplete",
          hint: "Consent or walkthrough missing",
          test: isIncomplete,
          attention: true,
        },
        {
          key: "attention:inactive",
          label: `Inactive ${INACTIVE_DAYS}+ days`,
          test: isInactive,
          attention: true,
        },
        {
          key: "attention:negative",
          label: "Negative balance",
          hint: "Repayment window running",
          test: (p) => p.hp_balance < 0,
          attention: true,
        },
      ],
    },
    {
      id: "privilege",
      title: "Privilege",
      facets: [
        { key: "role:admin", label: "Admins", test: (p) => p.role === "admin" },
        { key: "role:navigator", label: "Community Navigators", test: (p) => p.role === "navigator" },
        { key: "role:member", label: "Members", test: (p) => p.role === "member" },
        {
          key: "tier:3",
          label: "Tier 3 (higher risk)",
          hint: "Home visits, transport",
          test: (p) => effectiveTier(p) === 3,
        },
        { key: "tier:2", label: "Tier 2", test: (p) => effectiveTier(p) === 2 },
        { key: "tier:1", label: "Tier 1 only", test: (p) => effectiveTier(p) === 1 },
        {
          key: "privilege:override",
          label: "Temporary tier access",
          hint: "Granted by an admin",
          test: hasActiveOverride,
        },
      ],
    },
    {
      id: "segment",
      title: "Segment",
      facets: MEMBER_TAGS.map((tag) => ({
        key: `segment:${tag}`,
        label: tag === "Senior" ? "Seniors" : tag === "Caregiver" ? "Caregivers" : `${tag}s`,
        test: (p: Profile) => p.member_tags.includes(tag),
      })),
    },
    {
      id: "vip",
      title: "VIP",
      facets: [
        { key: "vip", label: "VIP members", test: (p) => p.is_vip },
        { key: "vip:none", label: "Standard members", test: (p) => !p.is_vip },
      ],
    },
    {
      id: "groups",
      title: "Groups",
      facets: [
        ...groups.map((g) => ({
          key: `group:${g}`,
          label: g,
          test: (p: Profile) => p.staff_groups.includes(g),
        })),
        {
          key: "group:none",
          label: "No group",
          test: (p: Profile) => p.staff_groups.length === 0,
        },
      ],
    },
  ];
}

export function findFacet(sections: FacetSection[], key: string): Facet {
  if (key === "all") return ALL_FACET;
  for (const s of sections) {
    const f = s.facets.find((x) => x.key === key);
    if (f) return f;
  }
  // A group that no longer has members still resolves, showing an empty list.
  if (key.startsWith("group:")) {
    const g = key.slice("group:".length);
    return { key, label: g, test: (p) => p.staff_groups.includes(g) };
  }
  return ALL_FACET;
}

export function memberSearchText(p: Profile): string {
  return [
    p.full_name,
    p.email,
    p.mobile_number,
    p.postal_code,
    p.preferred_language,
    ...p.languages_spoken,
    ...p.member_tags,
    ...p.staff_groups,
    ...p.skills_offered,
  ]
    .join(" ")
    .toLowerCase();
}

export type MemberSort = "name" | "last_active" | "joined" | "balance" | "exchanges";

export const SORT_OPTIONS: { value: MemberSort; label: string }[] = [
  { value: "name", label: "Name (A–Z)" },
  { value: "last_active", label: "Last active" },
  { value: "joined", label: "Newest members" },
  { value: "balance", label: "Lowest HP balance" },
  { value: "exchanges", label: "Most exchanges" },
];

export function sortMembers(list: Profile[], sort: MemberSort): Profile[] {
  const copy = [...list];
  switch (sort) {
    case "last_active":
      return copy.sort((a, b) => b.last_active_at.localeCompare(a.last_active_at));
    case "joined":
      return copy.sort((a, b) => b.created_at.localeCompare(a.created_at));
    case "balance":
      return copy.sort((a, b) => a.hp_balance - b.hp_balance);
    case "exchanges":
      return copy.sort((a, b) => b.total_exchanges_count - a.total_exchanges_count);
    default:
      return copy.sort((a, b) => a.full_name.localeCompare(b.full_name));
  }
}
