import type {
  Profile,
  QualificationCheckResult,
  RiskTier,
  ServiceCategory,
} from "../types";

export interface QualifyingServiceDef {
  category: ServiceCategory;
  service: string;
  tier: RiskTier;
  pointsBreakdown: string;
  riskNotes: string;
  defaultLocationType: "public" | "home" | "remote";
}

export const SERVICE_CATEGORIES_META: {
  id: ServiceCategory;
  label: string;
  description: string;
  badgeClass: string;
}[] = [
  {
    id: "Home Help",
    label: "Home Help",
    description: "Cleaning, basic repairs, watering plants, cooking",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  {
    id: "Technology and Digital Help",
    label: "Technology & Digital Help",
    description: "Singpass, PHV booking, AI, troubleshooting, emails",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  {
    id: "Errands and Transportation",
    label: "Errands & Transportation",
    description: "Groceries, food delivery, ferrying, moving furniture",
    badgeClass: "bg-orange-50 text-orange-800 border-orange-200",
  },
  {
    id: "Caregiving and Companionship",
    label: "Caregiving & Companionship",
    description: "Conversation, Rummy-O/Mahjong, exercise, minding",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
  {
    id: "Skills Sharing",
    label: "Skills Sharing",
    description: "Languages, photography, cooking, homework, resume",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    id: "Item Sharing",
    label: "Item Sharing",
    description: "Free lending of low-value books and tools",
    badgeClass: "bg-teal-50 text-teal-700 border-teal-200",
  },
  {
    id: "Community Activities",
    label: "Community Activities",
    description: "Event setup, posters, recyclables, facilitation",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
];

/**
 * Qualifying Services & Risk Tier Matrix from MVP Requirement Document v2 (Section 3.1.2).
 * Basic repairs is Tier 3: the spec scores it 7 points, although its label there says Tier 2.
 * The database enforces its own copy (public.service_catalogue), so change a tier or service in
 * both places, using a new migration.
 */
export const QUALIFYING_SERVICES: QualifyingServiceDef[] = [
  // Home Help
  {
    category: "Home Help",
    service: "House cleaning",
    tier: 2,
    pointsBreakdown: "1+3+1",
    riskNotes: "Access to home and personal belongings.",
    defaultLocationType: "home",
  },
  {
    category: "Home Help",
    service: "Basic repairs",
    tier: 3,
    pointsBreakdown: "2+3+2",
    riskNotes: "Physical injury/property damage; home access; technical competence.",
    defaultLocationType: "home",
  },
  {
    category: "Home Help",
    service: "Water plants",
    tier: 1,
    pointsBreakdown: "1+1+1",
    riskNotes: "Potential access to corridor outside home.",
    defaultLocationType: "home",
  },
  {
    category: "Home Help",
    service: "Feeding pets",
    tier: 3,
    pointsBreakdown: "2+3+2",
    riskNotes: "Animal-related injury, animal welfare, access to home.",
    defaultLocationType: "home",
  },
  {
    category: "Home Help",
    service: "Cooking (and eating together)",
    tier: 2,
    pointsBreakdown: "2+2+2",
    riskNotes: "Food hygiene, home access, cooking skill.",
    defaultLocationType: "home",
  },

  // Technology and Digital Help
  {
    category: "Technology and Digital Help",
    service: "Using social media",
    tier: 1,
    pointsBreakdown: "1+2+1",
    riskNotes: "Potential exposure to personal information.",
    defaultLocationType: "public",
  },
  {
    category: "Technology and Digital Help",
    service: "Using AI",
    tier: 2,
    pointsBreakdown: "2+1+2",
    riskNotes: "Potential misinformation / over-reliance on AI content.",
    defaultLocationType: "public",
  },
  {
    category: "Technology and Digital Help",
    service: "PHV booking",
    tier: 2,
    pointsBreakdown: "2+2+1",
    riskNotes: "Booking errors, payment concerns, location access.",
    defaultLocationType: "public",
  },
  {
    category: "Technology and Digital Help",
    service: "Device troubleshooting",
    tier: 2,
    pointsBreakdown: "2+1+2",
    riskNotes: "Device damage risk; technical competence required.",
    defaultLocationType: "public",
  },
  {
    category: "Technology and Digital Help",
    service: "Internet research",
    tier: 1,
    pointsBreakdown: "1+1+1",
    riskNotes: "Potential unreliable sources.",
    defaultLocationType: "remote",
  },
  {
    category: "Technology and Digital Help",
    service: "Sending emails",
    tier: 1,
    pointsBreakdown: "1+2+1",
    riskNotes: "Exposure to private correspondence.",
    defaultLocationType: "public",
  },
  {
    category: "Technology and Digital Help",
    service: "Making appointments online",
    tier: 2,
    pointsBreakdown: "1+3+1",
    riskNotes: "Exposure to personal info (e.g., Singpass).",
    defaultLocationType: "public",
  },

  // Errands and Transportation
  {
    category: "Errands and Transportation",
    service: "Getting groceries",
    tier: 1,
    pointsBreakdown: "1+1+1",
    riskNotes: "Handling payments.",
    defaultLocationType: "public",
  },
  {
    category: "Errands and Transportation",
    service: "Ferrying service",
    tier: 2,
    pointsBreakdown: "3+1+1",
    riskNotes: "Safeguarding and responsibility for passengers.",
    defaultLocationType: "public",
  },
  {
    category: "Errands and Transportation",
    service: "Food deliveries",
    tier: 1,
    pointsBreakdown: "1+1+1",
    riskNotes: "Food hygiene; handling payments.",
    defaultLocationType: "public",
  },
  {
    category: "Errands and Transportation",
    service: "Moving furniture",
    tier: 3,
    pointsBreakdown: "3+2+2",
    riskNotes: "Heavy lifting physical injury, property damage, home access.",
    defaultLocationType: "home",
  },
  {
    category: "Errands and Transportation",
    service: "Ferrying to medical appointments",
    tier: 3,
    pointsBreakdown: "3+2+3",
    riskNotes: "Patient liability, mobility assistance, medical vulnerabilities.",
    defaultLocationType: "public",
  },

  // Caregiving and Companionship
  {
    category: "Caregiving and Companionship",
    service: "Childminding",
    tier: 3,
    pointsBreakdown: "3+3+2",
    riskNotes: "Child safeguarding, emergency response, home access.",
    defaultLocationType: "home",
  },
  {
    category: "Caregiving and Companionship",
    service: "Seniorminding",
    tier: 3,
    pointsBreakdown: "3+3+2",
    riskNotes: "Senior safeguarding, emergency response, home access.",
    defaultLocationType: "home",
  },
  {
    category: "Caregiving and Companionship",
    service: "Petminding",
    tier: 3,
    pointsBreakdown: "3+3+2",
    riskNotes: "Animal welfare, potential injury, home access.",
    defaultLocationType: "home",
  },
  {
    category: "Caregiving and Companionship",
    service: "Conversation buddies",
    tier: 1,
    pointsBreakdown: "1+1+1",
    riskNotes: "Maintain appropriate interpersonal boundaries.",
    defaultLocationType: "public",
  },
  {
    category: "Caregiving and Companionship",
    service: "Game buddies (Rummy O, Mahjong)",
    tier: 1,
    pointsBreakdown: "1+1+1",
    riskNotes: "Interpersonal disagreements; no monetary stakes.",
    defaultLocationType: "public",
  },
  {
    category: "Caregiving and Companionship",
    service: "Exercise buddies",
    tier: 1,
    pointsBreakdown: "2+1+1",
    riskNotes: "Physical exertion safety, especially for older residents.",
    defaultLocationType: "public",
  },

  // Skills Sharing
  {
    category: "Skills Sharing",
    service: "Languages (translation, speaking, writing)",
    tier: 1,
    pointsBreakdown: "1+1+2",
    riskNotes: "Excludes specialised legal or medical translation.",
    defaultLocationType: "public",
  },
  {
    category: "Skills Sharing",
    service: "Photography",
    tier: 1,
    pointsBreakdown: "1+1+2",
    riskNotes: "Basic photography skills.",
    defaultLocationType: "public",
  },
  {
    category: "Skills Sharing",
    service: "Exercises",
    tier: 2,
    pointsBreakdown: "2+1+2",
    riskNotes: "Physical injury risk, especially among seniors.",
    defaultLocationType: "public",
  },
  {
    category: "Skills Sharing",
    service: "Cooking help",
    tier: 2,
    pointsBreakdown: "2+2+2",
    riskNotes: "Food hygiene, home access, cooking skill.",
    defaultLocationType: "home",
  },
  {
    category: "Skills Sharing",
    service: "Homework help",
    tier: 2,
    pointsBreakdown: "1+2+2",
    riskNotes: "Child safeguarding; subject knowledge.",
    defaultLocationType: "public",
  },
  {
    category: "Skills Sharing",
    service: "Resume help",
    tier: 2,
    pointsBreakdown: "1+2+2",
    riskNotes: "Exposure to personal and employment info.",
    defaultLocationType: "remote",
  },
  {
    category: "Skills Sharing",
    service: "Mentoring younger persons",
    tier: 2,
    pointsBreakdown: "1+2+3",
    riskNotes: "Sensitive personal details; strong mentoring competence.",
    defaultLocationType: "public",
  },

  // Item Sharing
  {
    category: "Item Sharing",
    service: "Book library",
    tier: 1,
    pointsBreakdown: "1+1+1",
    riskNotes: "Low-value non-sentimental books; all lending is free.",
    defaultLocationType: "public",
  },
  {
    category: "Item Sharing",
    service: "Tool library",
    tier: 1,
    pointsBreakdown: "2+1+1",
    riskNotes: "Low-value carpentry/gardening tools; tool safety.",
    defaultLocationType: "public",
  },

  // Community Activities
  {
    category: "Community Activities",
    service: "Setting up event spaces",
    tier: 1,
    pointsBreakdown: "2+1+1",
    riskNotes: "Basic lifting/setup safety.",
    defaultLocationType: "public",
  },
  {
    category: "Community Activities",
    service: "Designing posters",
    tier: 1,
    pointsBreakdown: "1+1+2",
    riskNotes: "Basic design skills.",
    defaultLocationType: "remote",
  },
  {
    category: "Community Activities",
    service: "Sorting recyclables",
    tier: 1,
    pointsBreakdown: "2+1+1",
    riskNotes: "Watch for sharp objects or contaminated materials.",
    defaultLocationType: "public",
  },
  {
    category: "Community Activities",
    service: "Community facilitation roles",
    tier: 2,
    pointsBreakdown: "1+1+3",
    riskNotes: "Requires group dynamics & conflict facilitation competence.",
    defaultLocationType: "public",
  },
];

export function getServicesForCategory(category: ServiceCategory): QualifyingServiceDef[] {
  return QUALIFYING_SERVICES.filter((s) => s.category === category);
}

export function getServiceDefinition(
  category: ServiceCategory,
  serviceName: string
): QualifyingServiceDef {
  return (
    QUALIFYING_SERVICES.find(
      (s) => s.category === category && s.service === serviceName
    ) ?? {
      category,
      service: serviceName,
      tier: 1,
      pointsBreakdown: "1+1+1",
      riskNotes: "Standard community activity.",
      defaultLocationType: "public",
    }
  );
}

export const RISK_TIER_META: Record<
  RiskTier,
  { label: string; badgeClass: string; summary: string }
> = {
  1: {
    label: "Tier 1 · Low Risk",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    summary: "Open to all members with no exchange prerequisites.",
  },
  2: {
    label: "Tier 2 · Moderate Risk",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    summary: "Requires 3+ exchanges & 4.5★ rating (or Admin temporary tier grant).",
  },
  3: {
    label: "Tier 3 · Higher Risk",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    summary: "Requires 5+ exchanges & 4.5★ rating + enhanced safety consent (or Admin grant).",
  },
};

/**
 * Evaluates Section 3.2 Participant Requirements + Admin Temporary Tier Override.
 */
export function evaluateTierQualification(
  profile: Profile,
  requiredTier: RiskTier,
  isOffering: boolean
): QualificationCheckResult {
  const reasons: string[] = [];

  let baseTier: RiskTier = 1;
  if (isOffering) {
    const hasExp = profile.experience_notes.trim().length > 0;
    if (profile.offers_completed_count >= 5 && profile.average_rating >= 4.5 && hasExp) {
      baseTier = 3;
    } else if (profile.offers_completed_count >= 3 && profile.average_rating >= 4.5 && hasExp) {
      baseTier = 2;
    }
  } else {
    if (profile.total_exchanges_count >= 5 && profile.average_rating >= 4.5) {
      baseTier = 3;
    } else if (profile.total_exchanges_count >= 3 && profile.average_rating >= 4.5) {
      baseTier = 2;
    }
  }

  const hasValidOverride =
    profile.temporary_tier_override !== null &&
    (!profile.tier_override_expires_at ||
      new Date(profile.tier_override_expires_at).getTime() > Date.now());

  const overrideTier: RiskTier = hasValidOverride ? profile.temporary_tier_override! : 1;
  const effectiveMaxTier = Math.max(baseTier, overrideTier) as RiskTier;
  const usingAdminOverride = hasValidOverride && overrideTier > baseTier;

  if (effectiveMaxTier >= requiredTier) {
    return {
      allowed: true,
      effectiveMaxTier,
      requiredTier,
      usingAdminOverride,
      reasons: usingAdminOverride
        ? [`Admin granted temporary Tier ${overrideTier} access`]
        : [],
    };
  }

  const neededCount = requiredTier === 2 ? 3 : 5;
  const currentCount = isOffering
    ? profile.offers_completed_count
    : profile.total_exchanges_count;

  if (currentCount < neededCount) {
    reasons.push(
      `Needs ${neededCount} completed ${isOffering ? "offers" : "exchanges"} (you have ${currentCount})`
    );
  }
  if (profile.average_rating < 4.5) {
    reasons.push(
      `Needs 4.5★ rating (current: ${
        profile.reviews_count > 0 ? profile.average_rating.toFixed(1) : "No ratings yet"
      })`
    );
  }
  if (isOffering && profile.experience_notes.trim().length === 0) {
    reasons.push("Add relevant experience/qualifications in your Profile");
  }

  return {
    allowed: false,
    effectiveMaxTier,
    requiredTier,
    usingAdminOverride: false,
    reasons,
  };
}
