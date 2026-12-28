import type { SupabaseClient } from "@supabase/supabase-js";
import { getServiceDefinition } from "../clementi/catalog";
import type {
  Announcement,
  AuditLogEntry,
  ChatMessage,
  ChatThread,
  CommunityPool,
  CreateListingInput,
  DisputeStatus,
  ExchangeRecord,
  HpLedgerEntry,
  Listing,
  ListingStatus,
  Profile,
  ReportCategory,
  ReportDispute,
  ReportTargetType,
  Review,
  UpdateProfileInput,
  MemberAdminPatch,
} from "../types";

const PROFILE_SUMMARY_COLS =
  "id, full_name, role, planning_area, nearest_mrt, average_rating, reviews_count, total_exchanges_count, offers_completed_count, languages_spoken, temporary_tier_override, tier_override_expires_at";

/** Columns any member may read; must match the grant in migration 202612280002. */
const PUBLIC_PROFILE_COLS =
  "id, role, full_name, planning_area, nearest_mrt, languages_spoken, member_tags, skills_offered, interests, typical_availability, bio, offers_completed_count, requests_completed_count, total_exchanges_count, average_rating, reviews_count, temporary_tier_override, tier_override_expires_at, onboarding_completed, created_at";

/** Placeholders for the private fields of other members, which the database does not return. */
const PRIVATE_PROFILE_DEFAULTS = {
  account_status: "active",
  mobile_number: "",
  email: "",
  postal_code: "",
  preferred_language: "",
  emergency_contact: "",
  help_needed: [],
  mobility_constraints: "",
  experience_notes: "",
  negative_balance_since: null,
  repayment_due_at: null,
  tier_override_reason: "",
  consent_rules_accepted_at: null,
  consent_privacy_accepted_at: null,
  consent_safety_accepted_at: null,
  walkthrough_completed: false,
  last_active_at: "",
  updated_at: "",
} satisfies Partial<Profile>;

function toProfile(row: Partial<Profile>): Profile {
  return {
    ...PRIVATE_PROFILE_DEFAULTS,
    ...(row as Profile),
    hp_balance: Number(row.hp_balance ?? 0),
    hours_provided: Number(row.hours_provided ?? 0),
    hours_received: Number(row.hours_received ?? 0),
    average_rating: Number(row.average_rating ?? 0),
    // Defaults keep the app working before migration 202612280001 is applied.
    is_vip: Boolean(row.is_vip),
    vip_reason: row.vip_reason ?? "",
    staff_groups: Array.isArray(row.staff_groups) ? row.staff_groups : [],
  };
}

/**
 * Everyone's public profile, plus full details for the signed-in member
 * (or for all members, if they are an admin or Community Navigator).
 */
export async function fetchAllProfiles(supabase: SupabaseClient): Promise<Profile[]> {
  const [publicRes, fullRes] = await Promise.all([
    supabase
      .from("profiles")
      .select(PUBLIC_PROFILE_COLS)
      .order("created_at", { ascending: true }),
    supabase.rpc("get_full_profiles"),
  ]);
  if (publicRes.error) throw new Error(publicRes.error.message);

  let fullRows = (fullRes.data ?? []) as Partial<Profile>[];
  if (fullRes.error) {
    // PGRST202: function not found, so migration 202612280002 is not applied yet.
    if (fullRes.error.code !== "PGRST202") throw new Error(fullRes.error.message);
    const legacy = await supabase.from("profiles").select("*");
    if (legacy.error) throw new Error(legacy.error.message);
    fullRows = (legacy.data ?? []) as Partial<Profile>[];
  }

  const fullById = new Map(fullRows.map((row) => [row.id, row]));
  return ((publicRes.data ?? []) as Partial<Profile>[]).map((row) =>
    toProfile(fullById.get(row.id) ?? row)
  );
}

export async function updateProfile(
  supabase: SupabaseClient,
  userId: string,
  input: UpdateProfileInput
): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: input.full_name.trim(),
      mobile_number: input.mobile_number.trim(),
      postal_code: input.postal_code.trim(),
      planning_area: input.planning_area.trim(),
      nearest_mrt: input.nearest_mrt.trim(),
      preferred_language: input.preferred_language,
      languages_spoken: input.languages_spoken,
      emergency_contact: input.emergency_contact.trim(),
      member_tags: input.member_tags,
      skills_offered: input.skills_offered,
      interests: input.interests,
      help_needed: input.help_needed,
      mobility_constraints: input.mobility_constraints.trim(),
      typical_availability: input.typical_availability,
      bio: input.bio.trim(),
      experience_notes: input.experience_notes.trim(),
      ...(input.consent_rules_accepted_at !== undefined
        ? { consent_rules_accepted_at: input.consent_rules_accepted_at }
        : {}),
      ...(input.consent_privacy_accepted_at !== undefined
        ? { consent_privacy_accepted_at: input.consent_privacy_accepted_at }
        : {}),
      ...(input.consent_safety_accepted_at !== undefined
        ? { consent_safety_accepted_at: input.consent_safety_accepted_at }
        : {}),
      ...(typeof input.walkthrough_completed === "boolean"
        ? { walkthrough_completed: input.walkthrough_completed }
        : {}),
      ...(typeof input.onboarding_completed === "boolean"
        ? { onboarding_completed: input.onboarding_completed }
        : {}),
    })
    .eq("id", userId);
  if (error) throw new Error(error.message);
}

export async function fetchListings(supabase: SupabaseClient): Promise<Listing[]> {
  const { data, error } = await supabase
    .from("listings")
    .select(`*, owner:profiles!listings_owner_id_fkey(${PROFILE_SUMMARY_COLS})`)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    ...(row as Listing),
    estimated_hours: Number(row.estimated_hours ?? 1),
  }));
}

export async function createListing(
  supabase: SupabaseClient,
  ownerId: string,
  input: CreateListingInput
): Promise<Listing> {
  const svc = getServiceDefinition(input.category, input.service_name);
  const { data, error } = await supabase
    .from("listings")
    .insert({
      owner_id: ownerId,
      listing_type: input.listing_type,
      category: input.category,
      service_name: input.service_name,
      risk_tier: svc.tier,
      title: input.title.trim(),
      description: input.description.trim(),
      what_i_cant_do: input.what_i_cant_do,
      special_requirements: input.special_requirements.trim(),
      estimated_hours: input.estimated_hours,
      schedule_window: input.schedule_window,
      location_type: input.location_type,
      approx_location: input.approx_location.trim(),
      planning_area: input.planning_area,
      nearest_mrt: input.nearest_mrt,
      languages: input.languages,
      item_sharing_rules: input.item_sharing_rules?.trim() ?? "",
      status: input.status,
    })
    .select(`*, owner:profiles!listings_owner_id_fkey(${PROFILE_SUMMARY_COLS})`)
    .single();
  if (error) throw new Error(error.message);
  return { ...(data as Listing), estimated_hours: Number(data.estimated_hours ?? 1) };
}

export async function updateListingStatus(
  supabase: SupabaseClient,
  listingId: string,
  status: ListingStatus
): Promise<void> {
  const { error } = await supabase.from("listings").update({ status }).eq("id", listingId);
  if (error) throw new Error(error.message);
}

export async function fetchChatThreads(supabase: SupabaseClient): Promise<ChatThread[]> {
  const { data, error } = await supabase
    .from("chat_threads")
    .select(
      `*,
       listing:listings(*),
       owner:profiles!chat_threads_owner_id_fkey(${PROFILE_SUMMARY_COLS}),
       responder:profiles!chat_threads_responder_id_fkey(${PROFILE_SUMMARY_COLS})`
    )
    .order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as ChatThread[];
}

export async function fetchChatMessages(supabase: SupabaseClient): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from("chat_messages")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as ChatMessage[];
}

export async function openOrCreateThread(
  supabase: SupabaseClient,
  listing: Listing,
  responderId: string
): Promise<ChatThread> {
  const { data: existing } = await supabase
    .from("chat_threads")
    .select("*")
    .eq("listing_id", listing.id)
    .eq("responder_id", responderId)
    .maybeSingle();

  if (existing) return existing as ChatThread;

  const { data, error } = await supabase
    .from("chat_threads")
    .insert({
      listing_id: listing.id,
      owner_id: listing.owner_id,
      responder_id: responderId,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as ChatThread;
}

export async function sendChatMessage(
  supabase: SupabaseClient,
  threadId: string,
  senderId: string,
  body: string
): Promise<ChatMessage> {
  const { data, error } = await supabase
    .from("chat_messages")
    .insert({ thread_id: threadId, sender_id: senderId, body: body.trim() })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as ChatMessage;
}

export async function fetchExchanges(supabase: SupabaseClient): Promise<ExchangeRecord[]> {
  const { data, error } = await supabase
    .from("exchanges")
    .select(
      `*,
       listing:listings(*),
       provider:profiles!exchanges_provider_id_fkey(${PROFILE_SUMMARY_COLS}),
       receiver:profiles!exchanges_receiver_id_fkey(${PROFILE_SUMMARY_COLS})`
    )
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    ...(row as ExchangeRecord),
    recorded_hours: Number(row.recorded_hours ?? 1),
  }));
}

export async function recordExchangeHoursRpc(
  supabase: SupabaseClient,
  threadId: string,
  hours: number,
  note: string,
  enhancedConsent: boolean,
  buddyName: string
): Promise<void> {
  const { error } = await supabase.rpc("record_exchange_hours", {
    p_thread_id: threadId,
    p_hours: hours,
    p_note: note,
    p_enhanced_consent: enhancedConsent,
    p_buddy_name: buddyName,
  });
  if (error) throw new Error(error.message);
}

export async function confirmExchangeRpc(
  supabase: SupabaseClient,
  exchangeId: string
): Promise<void> {
  const { error } = await supabase.rpc("confirm_exchange_and_transfer", {
    p_exchange_id: exchangeId,
  });
  if (error) throw new Error(error.message);
}

export async function donateToPoolRpc(
  supabase: SupabaseClient,
  amount: number,
  note: string
): Promise<void> {
  const { error } = await supabase.rpc("donate_to_caregiver_pool", {
    p_amount: amount,
    p_note: note,
  });
  if (error) throw new Error(error.message);
}

export async function fetchReviews(supabase: SupabaseClient): Promise<Review[]> {
  const { data, error } = await supabase
    .from("reviews")
    .select("*, reviewer:profiles!reviews_reviewer_id_fkey(id, full_name)")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Review[];
}

export async function createReview(
  supabase: SupabaseClient,
  input: {
    exchange_id: string;
    reviewer_id: string;
    reviewee_id: string;
    rating: number;
    gratitude_note: string;
    category: string;
    service_name: string;
  }
): Promise<void> {
  const { error } = await supabase.from("reviews").insert(input);
  if (error) throw new Error(error.message);
}

export async function fetchCaregiverPool(supabase: SupabaseClient): Promise<CommunityPool | null> {
  const { data, error } = await supabase
    .from("community_pools")
    .select("*")
    .eq("id", "caregiver_support_pool")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? { ...(data as CommunityPool), balance: Number(data.balance ?? 0) } : null;
}

export async function fetchLedger(supabase: SupabaseClient): Promise<HpLedgerEntry[]> {
  const { data, error } = await supabase
    .from("hp_ledger")
    .select(
      `*,
       from_profile:profiles!hp_ledger_from_user_id_fkey(id, full_name),
       to_profile:profiles!hp_ledger_to_user_id_fkey(id, full_name)`
    )
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    ...(row as HpLedgerEntry),
    amount: Number(row.amount ?? 0),
  }));
}

export async function fetchReports(supabase: SupabaseClient): Promise<ReportDispute[]> {
  const { data, error } = await supabase
    .from("reports_disputes")
    .select("*, reporter:profiles!reports_disputes_reporter_id_fkey(id, full_name)")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as ReportDispute[];
}

export async function createReport(
  supabase: SupabaseClient,
  reporterId: string,
  targetType: ReportTargetType,
  targetId: string,
  category: ReportCategory,
  description: string
): Promise<void> {
  const { error } = await supabase.from("reports_disputes").insert({
    reporter_id: reporterId,
    target_type: targetType,
    target_id: targetId,
    category,
    description: description.trim(),
  });
  if (error) throw new Error(error.message);
}

export async function resolveReport(
  supabase: SupabaseClient,
  reportId: string,
  resolverId: string,
  status: DisputeStatus,
  resolutionAction: string,
  resolutionNote: string
): Promise<void> {
  const { error } = await supabase
    .from("reports_disputes")
    .update({
      status,
      resolution_action: resolutionAction,
      resolution_note: resolutionNote,
      resolved_by: status === "resolved" ? resolverId : null,
      resolved_at: status === "resolved" ? new Date().toISOString() : null,
    })
    .eq("id", reportId);
  if (error) throw new Error(error.message);
}

export async function fetchAnnouncements(supabase: SupabaseClient): Promise<Announcement[]> {
  const { data, error } = await supabase
    .from("announcements")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Announcement[];
}

export async function createAnnouncement(
  supabase: SupabaseClient,
  createdBy: string,
  title: string,
  body: string,
  tag: string
): Promise<void> {
  const { error } = await supabase.from("announcements").insert({
    created_by: createdBy,
    title: title.trim(),
    body: body.trim(),
    tag: tag.trim() || "Community",
  });
  if (error) throw new Error(error.message);
}

export async function fetchAuditLogs(supabase: SupabaseClient): Promise<AuditLogEntry[]> {
  const { data, error } = await supabase
    .from("audit_logs")
    .select(
      `*,
       actor:profiles!audit_logs_actor_id_fkey(id, full_name),
       target_user:profiles!audit_logs_target_user_id_fkey(id, full_name)`
    )
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as AuditLogEntry[];
}

export async function adminGrantTemporaryTierRpc(
  supabase: SupabaseClient,
  targetUserId: string,
  tier: 2 | 3 | null,
  days: number,
  reason: string
): Promise<void> {
  const { error } = await supabase.rpc("admin_grant_temporary_tier", {
    p_target_user_id: targetUserId,
    p_tier: tier,
    p_days: days,
    p_reason: reason,
  });
  if (error) throw new Error(error.message);
}

export async function adminAdjustBalanceRpc(
  supabase: SupabaseClient,
  targetUserId: string,
  delta: number,
  reasonCode: string,
  note: string
): Promise<void> {
  const { error } = await supabase.rpc("admin_adjust_hp_balance", {
    p_target_user_id: targetUserId,
    p_delta: delta,
    p_reason_code: reasonCode,
    p_note: note,
  });
  if (error) throw new Error(error.message);
}

export async function adminUpdateMemberRpc(
  supabase: SupabaseClient,
  targetUserId: string,
  patch: MemberAdminPatch,
  reason: string
): Promise<void> {
  const { error } = await supabase.rpc("admin_update_member", {
    p_target_user_id: targetUserId,
    p_role: patch.role ?? null,
    p_account_status: patch.account_status ?? null,
    p_is_vip: patch.is_vip ?? null,
    p_vip_reason: patch.vip_reason ?? null,
    p_staff_groups: patch.staff_groups ?? null,
    p_reason: reason,
  });
  if (error) throw new Error(error.message);
}
