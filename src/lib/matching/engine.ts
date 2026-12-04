import { analyzeSingaporeProximity } from "../singapore/locations";
import type { Listing, MatchScoreResult, Profile } from "../types";

const STOP_WORDS = new Set([
  "with",
  "from",
  "that",
  "this",
  "need",
  "help",
  "near",
  "please",
  "around",
  "looking",
  "someone",
  "hours",
  "hour",
  "able",
  "would",
]);

function extractKeywords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length >= 3 && !STOP_WORDS.has(word));
}

/**
 * Automated Smart Matching Engine (User Decision #1):
 * Scores community Offers & Requests against a Member's profile:
 *   1. Topic Match (0–55 pts): skills/help_needed + interests + keyword overlap
 *   2. Proximity Match (0–35 pts): Clementi/SG planning area distance matrix & MRT stops
 *   3. Language & Schedule Fit (0–10 pts): shared spoken languages & availability window
 */
export function scoreListingForMember(
  member: Pick<
    Profile,
    | "planning_area"
    | "nearest_mrt"
    | "skills_offered"
    | "help_needed"
    | "interests"
    | "languages_spoken"
    | "typical_availability"
    | "bio"
  >,
  listing: Listing
): MatchScoreResult {
  const reasons: string[] = [];

  // 1. TOPIC MATCH (0–55 pts)
  let topicScore = 8;
  const relevantTags =
    listing.listing_type === "request"
      ? [...member.skills_offered, ...member.interests]
      : [...member.help_needed, ...member.interests];

  const normalizedTags = relevantTags.map((s) => s.toLowerCase());
  const serviceLower = listing.service_name.toLowerCase();
  const categoryLower = listing.category.toLowerCase();

  const exactServiceMatch = normalizedTags.some(
    (t) => t === serviceLower || serviceLower.includes(t) || t.includes(serviceLower)
  );
  const categoryMatch = normalizedTags.some(
    (t) => t === categoryLower || categoryLower.includes(t)
  );

  if (exactServiceMatch) {
    topicScore = 44;
    reasons.push(`Matches "${listing.service_name}"`);
  } else if (categoryMatch) {
    topicScore = 34;
    reasons.push(`Matches ${listing.category}`);
  }

  const memberCorpus = new Set([
    ...extractKeywords(relevantTags.join(" ")),
    ...extractKeywords(member.bio),
  ]);
  const listingKeywords = extractKeywords(
    `${listing.title} ${listing.description} ${listing.service_name}`
  );
  const overlap = listingKeywords.filter((kw) => memberCorpus.has(kw));
  if (overlap.length > 0) {
    topicScore = Math.min(55, topicScore + Math.min(11, overlap.length * 4));
  }

  // 2. PROXIMITY MATCH (0–35 pts)
  const proximity = analyzeSingaporeProximity(
    member.planning_area,
    member.nearest_mrt,
    listing.planning_area,
    listing.nearest_mrt
  );

  let proximityScore = 8;
  if (listing.location_type === "remote") {
    proximityScore = 30;
    reasons.push("Remote / online friendly");
  } else if (proximity.sameMrt) {
    proximityScore = 35;
    reasons.push(`Same MRT (${listing.nearest_mrt})`);
  } else if (proximity.sameArea) {
    proximityScore = 32;
    reasons.push(`In ${listing.planning_area}`);
  } else if (proximity.sharedLine && proximity.mrtStopsApart !== null) {
    proximityScore = Math.max(18, 32 - proximity.mrtStopsApart * 2);
    reasons.push(`${proximity.mrtStopsApart} stops on ${proximity.sharedLine}`);
  } else if (proximity.adjacentArea) {
    proximityScore = 24;
  } else {
    proximityScore = Math.max(6, Math.round(14 - proximity.distanceKm * 0.4));
  }

  // 3. LANGUAGE & AVAILABILITY FIT (0–10 pts)
  let languageScore = 0;
  const sharedLang = listing.languages.find((lang) =>
    member.languages_spoken.some((mLang) => mLang.toLowerCase() === lang.toLowerCase())
  );
  if (sharedLang) {
    languageScore += 6;
    reasons.push(`Speaks ${sharedLang}`);
  }
  const availMatch = member.typical_availability.some((w) =>
    listing.schedule_window.toLowerCase().includes(w.toLowerCase().slice(0, 5))
  );
  if (availMatch || listing.schedule_window === "Flexible") {
    languageScore += 4;
  }

  const score = Math.max(0, Math.min(100, Math.round(topicScore + proximityScore + languageScore)));

  let tier: MatchScoreResult["tier"] = "Across Town";
  if (score >= 78) tier = "Top Match";
  else if (score >= 58) tier = "Great Fit";
  else if (score >= 38) tier = "Nearby";

  return {
    score,
    tier,
    topicScore,
    proximityScore,
    languageScore,
    distanceKm: proximity.distanceKm,
    mrtSummary: proximity.mrtSummary,
    reasons: reasons.slice(0, 3),
  };
}
