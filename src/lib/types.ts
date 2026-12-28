export type UserRole = "member" | "navigator" | "admin";
export type AccountStatus = "active" | "restricted" | "suspended";

export type ListingType = "offer" | "request";
export type ListingStatus = "draft" | "published" | "paused" | "closed";
export type LocationType = "public" | "home" | "remote";
export type RiskTier = 1 | 2 | 3;

export type ServiceCategory =
  | "Home Help"
  | "Technology and Digital Help"
  | "Errands and Transportation"
  | "Caregiving and Companionship"
  | "Skills Sharing"
  | "Item Sharing"
  | "Community Activities";

export type ExchangeStatus =
  | "pending_confirmation"
  | "confirmed"
  | "disputed"
  | "cancelled";

export type ReportTargetType = "listing" | "user" | "message" | "exchange";
export type ReportCategory =
  | "unsafe"
  | "spam"
  | "inappropriate"
  | "no-show"
  | "boundary_violation"
  | "hours_disagreement";
export type DisputeStatus = "open" | "under_review" | "resolved";

export type MrtLineCode = "NSL" | "EWL" | "NEL" | "CCL" | "DTL" | "TEL";
export type SingaporeRegion = "Central" | "East" | "North" | "North-East" | "West";

export interface Profile {
  id: string;
  role: UserRole;
  account_status: AccountStatus;
  full_name: string;
  mobile_number: string;
  email: string;
  postal_code: string;
  planning_area: string;
  nearest_mrt: string;
  preferred_language: string;
  languages_spoken: string[];
  emergency_contact: string;
  member_tags: string[];
  skills_offered: string[];
  interests: string[];
  help_needed: string[];
  mobility_constraints: string;
  typical_availability: string[];
  bio: string;
  experience_notes: string;
  hp_balance: number;
  hours_provided: number;
  hours_received: number;
  negative_balance_since: string | null;
  repayment_due_at: string | null;
  offers_completed_count: number;
  requests_completed_count: number;
  total_exchanges_count: number;
  average_rating: number;
  reviews_count: number;
  temporary_tier_override: 2 | 3 | null;
  tier_override_expires_at: string | null;
  tier_override_reason: string;
  /** Staff-designated VIP member (set by admins only). */
  is_vip: boolean;
  vip_reason: string;
  /** Staff-assigned groups, e.g. orientation cohorts or residents' committees. */
  staff_groups: string[];
  consent_rules_accepted_at: string | null;
  consent_privacy_accepted_at: string | null;
  consent_safety_accepted_at: string | null;
  walkthrough_completed: boolean;
  onboarding_completed: boolean;
  last_active_at: string;
  created_at: string;
  updated_at: string;
}

export interface ProfileSummary {
  id: string;
  full_name: string;
  role: UserRole;
  planning_area: string;
  nearest_mrt: string;
  average_rating: number;
  reviews_count: number;
  total_exchanges_count: number;
  offers_completed_count: number;
  languages_spoken: string[];
  temporary_tier_override: 2 | 3 | null;
  tier_override_expires_at: string | null;
}

export interface Listing {
  id: string;
  owner_id: string;
  listing_type: ListingType;
  category: ServiceCategory;
  service_name: string;
  risk_tier: RiskTier;
  title: string;
  description: string;
  what_i_cant_do: string[];
  special_requirements: string;
  estimated_hours: number;
  schedule_window: string;
  location_type: LocationType;
  approx_location: string;
  planning_area: string;
  nearest_mrt: string;
  languages: string[];
  item_sharing_rules: string;
  status: ListingStatus;
  created_at: string;
  updated_at: string;
  owner?: ProfileSummary | null;
}

export interface ChatThread {
  id: string;
  listing_id: string;
  owner_id: string;
  responder_id: string;
  is_locked: boolean;
  locked_at: string | null;
  created_at: string;
  updated_at: string;
  listing?: Listing | null;
  owner?: ProfileSummary | null;
  responder?: ProfileSummary | null;
}

export interface ChatMessage {
  id: string;
  thread_id: string;
  sender_id: string;
  body: string;
  is_system: boolean;
  created_at: string;
}

export interface ExchangeRecord {
  id: string;
  listing_id: string;
  thread_id: string;
  provider_id: string;
  receiver_id: string;
  recorded_hours: number;
  status: ExchangeStatus;
  provider_note: string;
  enhanced_consent_accepted: boolean;
  buddy_name: string;
  confirmed_at: string | null;
  editable_until: string | null;
  created_at: string;
  updated_at: string;
  listing?: Listing | null;
  provider?: ProfileSummary | null;
  receiver?: ProfileSummary | null;
}

export interface Review {
  id: string;
  exchange_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  gratitude_note: string;
  category: string;
  service_name: string;
  created_at: string;
  reviewer?: Pick<ProfileSummary, "id" | "full_name"> | null;
}

export interface CommunityPool {
  id: string;
  name: string;
  balance: number;
  updated_at: string;
}

export interface HpLedgerEntry {
  id: string;
  from_user_id: string | null;
  to_user_id: string | null;
  pool_id: string | null;
  exchange_id: string | null;
  amount: number;
  entry_type: "starter_grant" | "exchange_credit" | "pool_donation" | "admin_adjustment";
  note: string;
  reason_code: string;
  created_by: string | null;
  created_at: string;
  from_profile?: Pick<ProfileSummary, "id" | "full_name"> | null;
  to_profile?: Pick<ProfileSummary, "id" | "full_name"> | null;
}

export interface ReportDispute {
  id: string;
  reporter_id: string;
  target_type: ReportTargetType;
  target_id: string;
  category: ReportCategory;
  description: string;
  status: DisputeStatus;
  resolution_note: string;
  resolution_action: string;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  reporter?: Pick<ProfileSummary, "id" | "full_name"> | null;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  tag: string;
  created_at: string;
}

export interface AuditLogEntry {
  id: string;
  actor_id: string | null;
  action: string;
  target_user_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
  actor?: Pick<ProfileSummary, "id" | "full_name"> | null;
  target_user?: Pick<ProfileSummary, "id" | "full_name"> | null;
}

export interface MatchScoreResult {
  score: number;
  tier: "Top Match" | "Great Fit" | "Nearby" | "Across Town";
  topicScore: number;
  proximityScore: number;
  languageScore: number;
  distanceKm: number;
  mrtSummary: string;
  reasons: string[];
}

export interface QualificationCheckResult {
  allowed: boolean;
  effectiveMaxTier: RiskTier;
  requiredTier: RiskTier;
  usingAdminOverride: boolean;
  reasons: string[];
}

export interface CreateListingInput {
  listing_type: ListingType;
  category: ServiceCategory;
  service_name: string;
  title: string;
  description: string;
  what_i_cant_do: string[];
  special_requirements: string;
  estimated_hours: number;
  schedule_window: string;
  location_type: LocationType;
  approx_location: string;
  planning_area: string;
  nearest_mrt: string;
  languages: string[];
  item_sharing_rules?: string;
  status: ListingStatus;
}

/** Fields an admin may change on a member. Omitted fields stay unchanged. */
export interface MemberAdminPatch {
  role?: UserRole;
  account_status?: AccountStatus;
  is_vip?: boolean;
  vip_reason?: string;
  staff_groups?: string[];
}

export interface MemberAdminUpdate {
  id: string;
  patch: MemberAdminPatch;
}

export interface UpdateProfileInput {
  full_name: string;
  mobile_number: string;
  email?: string;
  postal_code: string;
  planning_area: string;
  nearest_mrt: string;
  preferred_language: string;
  languages_spoken: string[];
  emergency_contact: string;
  member_tags: string[];
  skills_offered: string[];
  interests: string[];
  help_needed: string[];
  mobility_constraints: string;
  typical_availability: string[];
  bio: string;
  experience_notes: string;
  consent_rules_accepted_at?: string | null;
  consent_privacy_accepted_at?: string | null;
  consent_safety_accepted_at?: string | null;
  walkthrough_completed?: boolean;
  onboarding_completed?: boolean;
}
