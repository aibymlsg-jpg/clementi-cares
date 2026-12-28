"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { evaluateTierQualification, getServiceDefinition } from "@/lib/clementi/catalog";
import {
  DEMO_ANNOUNCEMENTS,
  DEMO_AUDIT_LOGS,
  DEMO_EXCHANGES,
  DEMO_LEDGER,
  DEMO_LISTINGS,
  DEMO_MESSAGES,
  DEMO_POOL,
  DEMO_PROFILES,
  DEMO_REPORTS,
  DEMO_REVIEWS,
  DEMO_THREADS,
  toSummary,
} from "@/lib/demo/seedData";
import { disablePush, kickNotificationDispatch } from "@/lib/push/client";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  adminAdjustBalanceRpc,
  adminGrantTemporaryTierRpc,
  adminUpdateMemberRpc,
  confirmExchangeRpc,
  createAnnouncement,
  createListing,
  createReport,
  createReview,
  donateToPoolRpc,
  fetchAllProfiles,
  fetchAnnouncements,
  fetchAuditLogs,
  fetchCaregiverPool,
  fetchChatMessages,
  fetchChatThreads,
  fetchExchanges,
  fetchLedger,
  fetchListings,
  fetchReports,
  fetchReviews,
  openOrCreateThread,
  recordExchangeHoursRpc,
  resolveReport,
  sendChatMessage,
  updateListingStatus,
  updateProfile,
} from "@/lib/supabase/repository";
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
  MemberAdminUpdate,
  Profile,
  ReportCategory,
  ReportDispute,
  ReportTargetType,
  Review,
  UpdateProfileInput,
} from "@/lib/types";

interface DemoState {
  activeUserId: string;
  profiles: Profile[];
  listings: Listing[];
  threads: ChatThread[];
  messages: ChatMessage[];
  exchanges: ExchangeRecord[];
  reviews: Review[];
  pool: CommunityPool;
  ledger: HpLedgerEntry[];
  reports: ReportDispute[];
  announcements: Announcement[];
  auditLogs: AuditLogEntry[];
}

interface TimebankContextValue {
  mode: "supabase" | "demo";
  loading: boolean;
  isAuthenticated: boolean;
  profile: Profile | null;
  profiles: Profile[];
  listings: Listing[];
  threads: ChatThread[];
  messages: ChatMessage[];
  exchanges: ExchangeRecord[];
  reviews: Review[];
  pool: CommunityPool;
  ledger: HpLedgerEntry[];
  reports: ReportDispute[];
  announcements: Announcement[];
  auditLogs: AuditLogEntry[];
  error: string | null;
  toast: string | null;
  clearToast: () => void;
  clearError: () => void;
  refresh: () => Promise<void>;
  saveProfile: (input: UpdateProfileInput) => Promise<void>;
  publishListing: (input: CreateListingInput) => Promise<void>;
  setListingStatus: (listingId: string, status: ListingStatus) => Promise<void>;
  startChatForListing: (listing: Listing) => Promise<string | null>;
  postMessage: (threadId: string, body: string) => Promise<void>;
  recordHours: (
    threadId: string,
    hours: number,
    note: string,
    enhancedConsent: boolean,
    buddyName: string
  ) => Promise<void>;
  confirmExchange: (exchangeId: string) => Promise<void>;
  submitReview: (
    exchangeId: string,
    revieweeId: string,
    rating: number,
    gratitudeNote: string,
    category: string,
    serviceName: string
  ) => Promise<void>;
  donateToPool: (amount: number, note: string) => Promise<void>;
  submitReport: (
    targetType: ReportTargetType,
    targetId: string,
    category: ReportCategory,
    description: string
  ) => Promise<void>;
  adminGrantTier: (
    targetUserId: string,
    tier: 2 | 3 | null,
    days: number,
    reason: string
  ) => Promise<void>;
  adminAdjustBalance: (
    targetUserId: string,
    delta: number,
    reasonCode: string,
    note: string
  ) => Promise<void>;
  staffResolveDispute: (
    reportId: string,
    status: DisputeStatus,
    action: string,
    note: string
  ) => Promise<void>;
  staffPostAnnouncement: (title: string, body: string, tag: string) => Promise<void>;
  /** Admin only: change role, status, VIP or groups for one or more members, audited. */
  adminUpdateMembers: (updates: MemberAdminUpdate[], reason: string) => Promise<void>;
  signOut: () => Promise<void>;
  switchDemoPersona: (profileId: string) => void;
  resetDemoData: () => void;
}

const DEMO_STORAGE_KEY = "clementi_cares_demo_v3";

function initialDemoState(): DemoState {
  return {
    activeUserId: DEMO_PROFILES[0].id,
    profiles: DEMO_PROFILES.map((p) => ({ ...p })),
    listings: DEMO_LISTINGS.map((l) => ({ ...l })),
    threads: DEMO_THREADS.map((t) => ({ ...t })),
    messages: DEMO_MESSAGES.map((m) => ({ ...m })),
    exchanges: DEMO_EXCHANGES.map((e) => ({ ...e })),
    reviews: DEMO_REVIEWS.map((r) => ({ ...r })),
    pool: { ...DEMO_POOL },
    ledger: DEMO_LEDGER.map((l) => ({ ...l })),
    reports: DEMO_REPORTS.map((r) => ({ ...r })),
    announcements: DEMO_ANNOUNCEMENTS.map((a) => ({ ...a })),
    auditLogs: DEMO_AUDIT_LOGS.map((a) => ({ ...a })),
  };
}

const TimebankContext = createContext<TimebankContextValue | null>(null);

export function TimebankProvider({ children }: { children: React.ReactNode }) {
  const mode: "supabase" | "demo" = isSupabaseConfigured() ? "supabase" : "demo";

  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [exchanges, setExchanges] = useState<ExchangeRecord[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [pool, setPool] = useState<CommunityPool>(DEMO_POOL);
  const [ledger, setLedger] = useState<HpLedgerEntry[]>([]);
  const [reports, setReports] = useState<ReportDispute[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [demoState, setDemoState] = useState<DemoState>(initialDemoState);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const persistDemo = useCallback((next: DemoState) => {
    setDemoState(next);
    try {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const loadSupabaseData = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setLoading(true);
    setError(null);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setUserId(null);
        setProfiles([]);
        setListings([]);
        setThreads([]);
        setMessages([]);
        setExchanges([]);
        setReviews([]);
        setLedger([]);
        setReports([]);
        setAnnouncements([]);
        setAuditLogs([]);
        return;
      }

      setUserId(user.id);
      const [
        allProfs,
        allListings,
        allThreads,
        allMessages,
        allExchanges,
        allReviews,
        poolData,
        allLedger,
        allReports,
        allAnnouncements,
        allAudits,
      ] = await Promise.all([
        fetchAllProfiles(supabase),
        fetchListings(supabase),
        fetchChatThreads(supabase),
        fetchChatMessages(supabase),
        fetchExchanges(supabase),
        fetchReviews(supabase),
        fetchCaregiverPool(supabase),
        fetchLedger(supabase),
        fetchReports(supabase),
        fetchAnnouncements(supabase),
        fetchAuditLogs(supabase).catch(() => []),
      ]);

      setProfiles(allProfs);
      setListings(allListings);
      setThreads(allThreads);
      setMessages(allMessages);
      setExchanges(allExchanges);
      setReviews(allReviews);
      if (poolData) setPool(poolData);
      setLedger(allLedger);
      setReports(allReports);
      setAnnouncements(allAnnouncements);
      setAuditLogs(allAudits);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load Clementi Cares data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (mode === "demo") {
      try {
        const saved = window.localStorage.getItem(DEMO_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as DemoState;
          if (parsed && Array.isArray(parsed.profiles) && Array.isArray(parsed.listings)) {
            setDemoState(parsed);
          }
        }
      } catch {
        // Fallback to seed state
      }
      setLoading(false);
      return;
    }

    loadSupabaseData();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      loadSupabaseData();
    });
    return () => subscription.unsubscribe();
  }, [mode, loadSupabaseData]);

  const activeProfiles = mode === "supabase" ? profiles : demoState.profiles;
  const activeProfile = useMemo(() => {
    if (mode === "supabase") {
      return profiles.find((p) => p.id === userId) ?? null;
    }
    return demoState.profiles.find((p) => p.id === demoState.activeUserId) ?? demoState.profiles[0];
  }, [mode, profiles, userId, demoState]);

  const activeListings = mode === "supabase" ? listings : demoState.listings;
  const activeThreads = useMemo(() => {
    if (mode === "supabase") return threads;
    const uid = activeProfile?.id;
    return demoState.threads.filter((t) => t.owner_id === uid || t.responder_id === uid);
  }, [mode, threads, demoState.threads, activeProfile?.id]);

  const activeMessages = mode === "supabase" ? messages : demoState.messages;
  const activeExchanges = mode === "supabase" ? exchanges : demoState.exchanges;
  const activeReviews = mode === "supabase" ? reviews : demoState.reviews;
  const activePool = mode === "supabase" ? pool : demoState.pool;
  const activeLedger = mode === "supabase" ? ledger : demoState.ledger;
  const activeReports = mode === "supabase" ? reports : demoState.reports;
  const activeAnnouncements = mode === "supabase" ? announcements : demoState.announcements;
  const activeAuditLogs = mode === "supabase" ? auditLogs : demoState.auditLogs;

  const saveProfile = useCallback(
    async (input: UpdateProfileInput) => {
      if (mode === "supabase") {
        const supabase = getSupabaseBrowserClient();
        if (!supabase || !userId) throw new Error("Sign in required.");
        await updateProfile(supabase, userId, input);
        await loadSupabaseData();
        setToast("Profile saved!");
        return;
      }
      if (!activeProfile) return;
      const nowIso = new Date().toISOString();
      const nextProfiles = demoState.profiles.map((p) =>
        p.id === activeProfile.id ? { ...p, ...input, updated_at: nowIso } : p
      );
      persistDemo({ ...demoState, profiles: nextProfiles });
      setToast("Profile saved!");
    },
    [mode, userId, loadSupabaseData, activeProfile, demoState, persistDemo]
  );

  const publishListing = useCallback(
    async (input: CreateListingInput) => {
      if (mode === "supabase") {
        const supabase = getSupabaseBrowserClient();
        if (!supabase || !userId) throw new Error("Sign in required.");
        await createListing(supabase, userId, input);
        await loadSupabaseData();
        setToast(input.status === "draft" ? "Saved as draft." : "Listing published!");
        return;
      }
      if (!activeProfile) return;
      const svc = getServiceDefinition(input.category, input.service_name);
      const nowIso = new Date().toISOString();
      const newListing: Listing = {
        id: `lst-${Date.now()}`,
        owner_id: activeProfile.id,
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
        created_at: nowIso,
        updated_at: nowIso,
        owner: toSummary(activeProfile),
      };
      persistDemo({ ...demoState, listings: [newListing, ...demoState.listings] });
      setToast(input.status === "draft" ? "Saved as draft." : "Listing published!");
    },
    [mode, userId, loadSupabaseData, activeProfile, demoState, persistDemo]
  );

  const setListingStatus = useCallback(
    async (listingId: string, status: ListingStatus) => {
      if (mode === "supabase") {
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return;
        try {
          await updateListingStatus(supabase, listingId, status);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Could not update the listing.");
          return;
        }
        await loadSupabaseData();
        setToast(`Listing marked as ${status}.`);
        return;
      }
      const target = demoState.listings.find((l) => l.id === listingId);
      const owner = demoState.profiles.find((p) => p.id === target?.owner_id);
      if (
        status === "published" &&
        target &&
        owner &&
        !evaluateTierQualification(owner, target.risk_tier, target.listing_type === "offer").allowed
      ) {
        setError(
          `You do not currently meet the Tier ${target.risk_tier} requirements to publish this listing.`
        );
        return;
      }
      const next = demoState.listings.map((l) =>
        l.id === listingId ? { ...l, status, updated_at: new Date().toISOString() } : l
      );
      persistDemo({ ...demoState, listings: next });
      setToast(`Listing marked as ${status}.`);
    },
    [mode, loadSupabaseData, demoState, persistDemo]
  );

  const startChatForListing = useCallback(
    async (listing: Listing): Promise<string | null> => {
      if (!activeProfile) return null;
      if (listing.owner_id === activeProfile.id) {
        setToast("This is your own listing.");
        return null;
      }

      if (mode === "supabase") {
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return null;
        let thread: ChatThread;
        try {
          thread = await openOrCreateThread(supabase, listing, activeProfile.id);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Could not open the chat.");
          return null;
        }
        kickNotificationDispatch();
        await loadSupabaseData();
        return thread.id;
      }

      const existing = demoState.threads.find(
        (t) => t.listing_id === listing.id && t.responder_id === activeProfile.id
      );
      if (existing) return existing.id;

      const ownerProf = demoState.profiles.find((p) => p.id === listing.owner_id);
      const nowIso = new Date().toISOString();
      const newThread: ChatThread = {
        id: `thr-${Date.now()}`,
        listing_id: listing.id,
        owner_id: listing.owner_id,
        responder_id: activeProfile.id,
        is_locked: false,
        locked_at: null,
        created_at: nowIso,
        updated_at: nowIso,
        listing,
        owner: ownerProf ? toSummary(ownerProf) : listing.owner ?? null,
        responder: toSummary(activeProfile),
      };
      persistDemo({ ...demoState, threads: [newThread, ...demoState.threads] });
      return newThread.id;
    },
    [activeProfile, mode, loadSupabaseData, demoState, persistDemo]
  );

  const postMessage = useCallback(
    async (threadId: string, body: string) => {
      if (!activeProfile || !body.trim()) return;
      if (mode === "supabase") {
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return;
        await sendChatMessage(supabase, threadId, activeProfile.id, body);
        kickNotificationDispatch();
        await loadSupabaseData();
        return;
      }
      const thread = demoState.threads.find((t) => t.id === threadId);
      if (!thread || thread.is_locked) {
        throw new Error("This chat is locked after exchange completion.");
      }
      const msg: ChatMessage = {
        id: `msg-${Date.now()}`,
        thread_id: threadId,
        sender_id: activeProfile.id,
        body: body.trim(),
        is_system: false,
        created_at: new Date().toISOString(),
      };
      persistDemo({ ...demoState, messages: [...demoState.messages, msg] });
    },
    [activeProfile, mode, loadSupabaseData, demoState, persistDemo]
  );

  const recordHours = useCallback(
    async (
      threadId: string,
      hours: number,
      note: string,
      enhancedConsent: boolean,
      buddyName: string
    ) => {
      if (!activeProfile) return;
      if (mode === "supabase") {
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return;
        await recordExchangeHoursRpc(supabase, threadId, hours, note, enhancedConsent, buddyName);
        kickNotificationDispatch();
        await loadSupabaseData();
        setToast(`Sent ${hours.toFixed(1)} hrs for confirmation!`);
        return;
      }

      const thread = demoState.threads.find((t) => t.id === threadId);
      const listing = demoState.listings.find((l) => l.id === thread?.listing_id);
      if (!thread || !listing) throw new Error("Thread or listing missing.");
      if (thread.is_locked) throw new Error("Chat is locked.");

      const providerId = listing.listing_type === "offer" ? thread.owner_id : thread.responder_id;
      const receiverId = listing.listing_type === "offer" ? thread.responder_id : thread.owner_id;
      if (activeProfile.id !== providerId) {
        throw new Error("Only the service provider can record hours.");
      }
      if (listing.risk_tier >= 2 && !enhancedConsent) {
        throw new Error(`Enhanced safety consent is required for Tier ${listing.risk_tier} services.`);
      }

      const prov = demoState.profiles.find((p) => p.id === providerId);
      const recv = demoState.profiles.find((p) => p.id === receiverId);
      const nowIso = new Date().toISOString();

      const newEx: ExchangeRecord = {
        id: `exc-${Date.now()}`,
        listing_id: listing.id,
        thread_id: thread.id,
        provider_id: providerId,
        receiver_id: receiverId,
        recorded_hours: hours,
        status: "pending_confirmation",
        provider_note: note.trim(),
        enhanced_consent_accepted: enhancedConsent,
        buddy_name: buddyName.trim(),
        confirmed_at: null,
        editable_until: null,
        created_at: nowIso,
        updated_at: nowIso,
        listing,
        provider: prov ? toSummary(prov) : null,
        receiver: recv ? toSummary(recv) : null,
      };

      const sysMsg: ChatMessage = {
        id: `msg-${Date.now()}`,
        thread_id: thread.id,
        sender_id: activeProfile.id,
        body: `Recorded ${hours.toFixed(1)} hrs (${note.trim() || listing.service_name}) — awaiting confirmation.`,
        is_system: true,
        created_at: nowIso,
      };

      persistDemo({
        ...demoState,
        exchanges: [newEx, ...demoState.exchanges],
        messages: [...demoState.messages, sysMsg],
      });
      setToast(`Sent ${hours.toFixed(1)} hrs for confirmation!`);
    },
    [activeProfile, mode, loadSupabaseData, demoState, persistDemo]
  );

  const confirmExchange = useCallback(
    async (exchangeId: string) => {
      if (!activeProfile) return;
      if (mode === "supabase") {
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return;
        await confirmExchangeRpc(supabase, exchangeId);
        kickNotificationDispatch();
        await loadSupabaseData();
        setToast("Exchange confirmed & HP credits transferred! Chat locked.");
        return;
      }

      const ex = demoState.exchanges.find((e) => e.id === exchangeId);
      if (!ex) throw new Error("Exchange not found.");
      if (ex.receiver_id !== activeProfile.id) {
        throw new Error("Only the Receiver of help can confirm hours.");
      }
      if (ex.status !== "pending_confirmation") {
        throw new Error("Exchange already processed.");
      }

      const recv = demoState.profiles.find((p) => p.id === ex.receiver_id);
      const prov = demoState.profiles.find((p) => p.id === ex.provider_id);
      if (!recv || !prov) throw new Error("Participant missing.");

      const newRecvBal = Math.round((recv.hp_balance - ex.recorded_hours) * 10) / 10;
      if (newRecvBal < -2.0) {
        throw new Error(
          `Minimum balance limit is -2.0 HP (current: ${recv.hp_balance.toFixed(1)} HP, needed: ${ex.recorded_hours.toFixed(1)} HP).`
        );
      }

      const newProvBal = Math.round((prov.hp_balance + ex.recorded_hours) * 10) / 10;
      const nowIso = new Date().toISOString();
      const twoMonthsIso = new Date(Date.now() + 60 * 86400 * 1000).toISOString();

      const nextProfiles = demoState.profiles.map((p) => {
        if (p.id === recv.id) {
          return {
            ...p,
            hp_balance: newRecvBal,
            hours_received: Math.round((p.hours_received + ex.recorded_hours) * 10) / 10,
            negative_balance_since: newRecvBal < 0 ? p.negative_balance_since ?? nowIso : null,
            repayment_due_at: newRecvBal < 0 ? p.repayment_due_at ?? twoMonthsIso : null,
            requests_completed_count: p.requests_completed_count + 1,
            total_exchanges_count: p.total_exchanges_count + 1,
            last_active_at: nowIso,
          };
        }
        if (p.id === prov.id) {
          return {
            ...p,
            hp_balance: newProvBal,
            hours_provided: Math.round((p.hours_provided + ex.recorded_hours) * 10) / 10,
            negative_balance_since: newProvBal >= 0 ? null : p.negative_balance_since,
            repayment_due_at: newProvBal >= 0 ? null : p.repayment_due_at,
            offers_completed_count: p.offers_completed_count + 1,
            total_exchanges_count: p.total_exchanges_count + 1,
            last_active_at: nowIso,
          };
        }
        return p;
      });

      const nextExchanges = demoState.exchanges.map((e) =>
        e.id === ex.id
          ? {
              ...e,
              status: "confirmed" as const,
              confirmed_at: nowIso,
              editable_until: new Date(Date.now() + 3 * 86400 * 1000).toISOString(),
            }
          : e
      );

      const nextThreads = demoState.threads.map((t) =>
        t.id === ex.thread_id ? { ...t, is_locked: true, locked_at: nowIso } : t
      );

      const ledEntry: HpLedgerEntry = {
        id: `led-${Date.now()}`,
        from_user_id: recv.id,
        to_user_id: prov.id,
        pool_id: null,
        exchange_id: ex.id,
        amount: ex.recorded_hours,
        entry_type: "exchange_credit",
        note: `${ex.listing?.service_name ?? "Service"} (${ex.listing?.category ?? "Exchange"})`,
        reason_code: "EXCHANGE",
        created_by: recv.id,
        created_at: nowIso,
        from_profile: { id: recv.id, full_name: recv.full_name },
        to_profile: { id: prov.id, full_name: prov.full_name },
      };

      persistDemo({
        ...demoState,
        profiles: nextProfiles,
        exchanges: nextExchanges,
        threads: nextThreads,
        ledger: [ledEntry, ...demoState.ledger],
      });
      setToast(`Confirmed ${ex.recorded_hours.toFixed(1)} HP! Chat is now locked.`);
    },
    [activeProfile, mode, loadSupabaseData, demoState, persistDemo]
  );

  const submitReview = useCallback(
    async (
      exchangeId: string,
      revieweeId: string,
      rating: number,
      gratitudeNote: string,
      category: string,
      serviceName: string
    ) => {
      if (!activeProfile) return;
      if (mode === "supabase") {
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return;
        await createReview(supabase, {
          exchange_id: exchangeId,
          reviewer_id: activeProfile.id,
          reviewee_id: revieweeId,
          rating,
          gratitude_note: gratitudeNote.trim(),
          category,
          service_name: serviceName,
        });
        await loadSupabaseData();
        setToast("Thank you for sharing your gratitude!");
        return;
      }

      const newRev: Review = {
        id: `rev-${Date.now()}`,
        exchange_id: exchangeId,
        reviewer_id: activeProfile.id,
        reviewee_id: revieweeId,
        rating,
        gratitude_note: gratitudeNote.trim(),
        category,
        service_name: serviceName,
        created_at: new Date().toISOString(),
        reviewer: { id: activeProfile.id, full_name: activeProfile.full_name },
      };

      const nextReviews = [newRev, ...demoState.reviews];
      const revieweeReviews = nextReviews.filter((r) => r.reviewee_id === revieweeId);
      const avg =
        revieweeReviews.reduce((s, r) => s + r.rating, 0) / Math.max(1, revieweeReviews.length);

      const nextProfiles = demoState.profiles.map((p) =>
        p.id === revieweeId
          ? {
              ...p,
              average_rating: Math.round(avg * 100) / 100,
              reviews_count: revieweeReviews.length,
            }
          : p
      );

      persistDemo({ ...demoState, reviews: nextReviews, profiles: nextProfiles });
      setToast("Gratitude & rating posted!");
    },
    [activeProfile, mode, loadSupabaseData, demoState, persistDemo]
  );

  const donateToPool = useCallback(
    async (amount: number, note: string) => {
      if (!activeProfile) return;
      if (mode === "supabase") {
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return;
        await donateToPoolRpc(supabase, amount, note);
        await loadSupabaseData();
        setToast(`Donated ${amount.toFixed(1)} HP to Caregiver Support Pool!`);
        return;
      }

      if (activeProfile.hp_balance - amount < 0) {
        throw new Error("You can only donate positive surplus HP credits.");
      }

      const nowIso = new Date().toISOString();
      const nextProfiles = demoState.profiles.map((p) =>
        p.id === activeProfile.id
          ? { ...p, hp_balance: Math.round((p.hp_balance - amount) * 10) / 10 }
          : p
      );
      const nextPool: CommunityPool = {
        ...demoState.pool,
        balance: Math.round((demoState.pool.balance + amount) * 10) / 10,
        updated_at: nowIso,
      };
      const ledEntry: HpLedgerEntry = {
        id: `led-${Date.now()}`,
        from_user_id: activeProfile.id,
        to_user_id: null,
        pool_id: "caregiver_support_pool",
        exchange_id: null,
        amount,
        entry_type: "pool_donation",
        note: note.trim() || "Donated to Caregiver Support Pool",
        reason_code: "POOL_DONATION",
        created_by: activeProfile.id,
        created_at: nowIso,
        from_profile: { id: activeProfile.id, full_name: activeProfile.full_name },
        to_profile: null,
      };
      persistDemo({
        ...demoState,
        profiles: nextProfiles,
        pool: nextPool,
        ledger: [ledEntry, ...demoState.ledger],
      });
      setToast(`Donated ${amount.toFixed(1)} HP to Caregiver Support Pool!`);
    },
    [activeProfile, mode, loadSupabaseData, demoState, persistDemo]
  );

  const submitReport = useCallback(
    async (
      targetType: ReportTargetType,
      targetId: string,
      category: ReportCategory,
      description: string
    ) => {
      if (!activeProfile) return;
      if (mode === "supabase") {
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return;
        await createReport(supabase, activeProfile.id, targetType, targetId, category, description);
        await loadSupabaseData();
        setToast("Report submitted to Volunteer Navigators & Admin.");
        return;
      }
      const newRep: ReportDispute = {
        id: `rep-${Date.now()}`,
        reporter_id: activeProfile.id,
        target_type: targetType,
        target_id: targetId,
        category,
        description: description.trim(),
        status: "open",
        resolution_note: "",
        resolution_action: "",
        resolved_by: null,
        resolved_at: null,
        created_at: new Date().toISOString(),
        reporter: { id: activeProfile.id, full_name: activeProfile.full_name },
      };
      persistDemo({ ...demoState, reports: [newRep, ...demoState.reports] });
      setToast("Report submitted to Volunteer Navigators & Admin.");
    },
    [activeProfile, mode, loadSupabaseData, demoState, persistDemo]
  );

  const adminGrantTier = useCallback(
    async (targetUserId: string, tier: 2 | 3 | null, days: number, reason: string) => {
      if (!activeProfile) return;
      if (activeProfile.role !== "admin") {
        throw new Error("Only System Admins can grant temporary tier overrides.");
      }
      if (mode === "supabase") {
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return;
        await adminGrantTemporaryTierRpc(supabase, targetUserId, tier, days, reason);
        await loadSupabaseData();
        setToast(tier ? `Granted temporary Tier ${tier} access.` : "Tier override cleared.");
        return;
      }

      const expIso = tier ? new Date(Date.now() + Math.max(1, days) * 86400 * 1000).toISOString() : null;
      const targetProf = demoState.profiles.find((p) => p.id === targetUserId);
      const nextProfiles = demoState.profiles.map((p) =>
        p.id === targetUserId
          ? {
              ...p,
              temporary_tier_override: tier,
              tier_override_expires_at: expIso,
              tier_override_reason: reason.trim(),
            }
          : p
      );
      const audit: AuditLogEntry = {
        id: `aud-${Date.now()}`,
        actor_id: activeProfile.id,
        action: "grant_temporary_tier",
        target_user_id: targetUserId,
        details: { tier, days, reason },
        created_at: new Date().toISOString(),
        actor: { id: activeProfile.id, full_name: activeProfile.full_name },
        target_user: targetProf ? { id: targetProf.id, full_name: targetProf.full_name } : null,
      };
      persistDemo({
        ...demoState,
        profiles: nextProfiles,
        auditLogs: [audit, ...demoState.auditLogs],
      });
      setToast(tier ? `Granted temporary Tier ${tier} access.` : "Tier override cleared.");
    },
    [activeProfile, mode, loadSupabaseData, demoState, persistDemo]
  );

  const adminAdjustBalance = useCallback(
    async (targetUserId: string, delta: number, reasonCode: string, note: string) => {
      if (!activeProfile) return;
      if (!["admin", "navigator"].includes(activeProfile.role)) {
        throw new Error("Admin or Navigator role required.");
      }
      if (mode === "supabase") {
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return;
        await adminAdjustBalanceRpc(supabase, targetUserId, delta, reasonCode, note);
        await loadSupabaseData();
        setToast("Ledger adjustment recorded in audit log.");
        return;
      }

      const target = demoState.profiles.find((p) => p.id === targetUserId);
      if (!target) throw new Error("User not found.");
      const nextBal = Math.round((target.hp_balance + delta) * 10) / 10;
      if (nextBal < -2.0) throw new Error("Balance cannot dip below -2.0 HP.");

      const nowIso = new Date().toISOString();
      const nextProfiles = demoState.profiles.map((p) =>
        p.id === targetUserId ? { ...p, hp_balance: nextBal } : p
      );
      const ledEntry: HpLedgerEntry = {
        id: `led-${Date.now()}`,
        from_user_id: delta < 0 ? targetUserId : null,
        to_user_id: delta > 0 ? targetUserId : null,
        pool_id: null,
        exchange_id: null,
        amount: Math.abs(delta),
        entry_type: "admin_adjustment",
        note: note.trim() || "Admin adjustment",
        reason_code: reasonCode.trim() || "DISPUTE_RESOLUTION",
        created_by: activeProfile.id,
        created_at: nowIso,
        from_profile: delta < 0 ? { id: target.id, full_name: target.full_name } : null,
        to_profile: delta > 0 ? { id: target.id, full_name: target.full_name } : null,
      };
      const audit: AuditLogEntry = {
        id: `aud-${Date.now()}`,
        actor_id: activeProfile.id,
        action: "admin_adjust_hp_balance",
        target_user_id: targetUserId,
        details: { delta, reasonCode, note },
        created_at: nowIso,
        actor: { id: activeProfile.id, full_name: activeProfile.full_name },
        target_user: { id: target.id, full_name: target.full_name },
      };

      persistDemo({
        ...demoState,
        profiles: nextProfiles,
        ledger: [ledEntry, ...demoState.ledger],
        auditLogs: [audit, ...demoState.auditLogs],
      });
      setToast("Ledger adjustment recorded.");
    },
    [activeProfile, mode, loadSupabaseData, demoState, persistDemo]
  );

  const staffResolveDispute = useCallback(
    async (reportId: string, status: DisputeStatus, action: string, note: string) => {
      if (!activeProfile) return;
      if (mode === "supabase") {
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return;
        await resolveReport(supabase, reportId, activeProfile.id, status, action, note);
        await loadSupabaseData();
        setToast(`Dispute updated (${status}).`);
        return;
      }

      const nowIso = new Date().toISOString();
      const nextReports = demoState.reports.map((r) =>
        r.id === reportId
          ? {
              ...r,
              status,
              resolution_action: action,
              resolution_note: note,
              resolved_by: status === "resolved" ? activeProfile.id : null,
              resolved_at: status === "resolved" ? nowIso : null,
            }
          : r
      );
      persistDemo({ ...demoState, reports: nextReports });
      setToast(`Dispute updated (${status}).`);
    },
    [activeProfile, mode, loadSupabaseData, demoState, persistDemo]
  );

  const staffPostAnnouncement = useCallback(
    async (title: string, body: string, tag: string) => {
      if (!activeProfile) return;
      if (activeProfile.role !== "admin") {
        throw new Error("Only System Admins can post announcements.");
      }
      if (mode === "supabase") {
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return;
        await createAnnouncement(supabase, activeProfile.id, title, body, tag);
        kickNotificationDispatch();
        await loadSupabaseData();
        setToast("Announcement published!");
        return;
      }
      const ann: Announcement = {
        id: `ann-${Date.now()}`,
        title: title.trim(),
        body: body.trim(),
        tag: tag.trim() || "Community",
        created_at: new Date().toISOString(),
      };
      persistDemo({ ...demoState, announcements: [ann, ...demoState.announcements] });
      setToast("Announcement published!");
    },
    [activeProfile, mode, loadSupabaseData, demoState, persistDemo]
  );

  const adminUpdateMembers = useCallback(
    async (updates: MemberAdminUpdate[], reason: string) => {
      if (!activeProfile || updates.length === 0) return;
      if (activeProfile.role !== "admin") {
        throw new Error("Only System Admins can manage members.");
      }
      if (!reason.trim()) {
        throw new Error("A reason is required for the audit log.");
      }
      const selfLockout = updates.some(
        (u) =>
          u.id === activeProfile.id &&
          ((u.patch.role && u.patch.role !== "admin") ||
            (u.patch.account_status && u.patch.account_status !== "active"))
      );
      if (selfLockout) {
        throw new Error("You cannot remove your own admin role or restrict your own account.");
      }
      const label = updates.length === 1 ? "Member updated." : `${updates.length} members updated.`;

      if (mode === "supabase") {
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return;
        try {
          for (const u of updates) {
            await adminUpdateMemberRpc(supabase, u.id, u.patch, reason.trim());
          }
          setToast(label);
        } finally {
          await loadSupabaseData();
        }
        return;
      }

      const byId = new Map(updates.map((u) => [u.id, u.patch]));
      const audits: AuditLogEntry[] = [];
      const nextProfiles = demoState.profiles.map((p) => {
        const patch = byId.get(p.id);
        if (!patch) return p;
        const next: Profile = {
          ...p,
          ...patch,
          staff_groups: patch.staff_groups
            ? Array.from(new Set(patch.staff_groups.map((g) => g.trim()).filter(Boolean))).sort()
            : p.staff_groups,
          vip_reason:
            patch.is_vip === false ? "" : (patch.vip_reason ?? p.vip_reason).trim(),
        };
        const details: Record<string, unknown> = { reason: reason.trim() };
        (["role", "account_status", "is_vip", "staff_groups"] as const).forEach((key) => {
          if (JSON.stringify(next[key]) !== JSON.stringify(p[key])) {
            details[key] = { from: p[key], to: next[key] };
          }
        });
        audits.push({
          id: `aud-${Date.now()}-${p.id}`,
          actor_id: activeProfile.id,
          action: "update_member",
          target_user_id: p.id,
          details,
          created_at: new Date().toISOString(),
          actor: { id: activeProfile.id, full_name: activeProfile.full_name },
          target_user: { id: p.id, full_name: p.full_name },
        });
        return next;
      });
      persistDemo({
        ...demoState,
        profiles: nextProfiles,
        auditLogs: [...audits, ...demoState.auditLogs],
      });
      setToast(label);
    },
    [activeProfile, mode, loadSupabaseData, demoState, persistDemo]
  );

  const signOut = useCallback(async () => {
    if (mode === "supabase") {
      const supabase = getSupabaseBrowserClient();
      // Shared phones: stop this device receiving the previous member's alerts.
      await disablePush(supabase).catch(() => undefined);
      await supabase?.auth.signOut();
      await loadSupabaseData();
    }
  }, [mode, loadSupabaseData]);

  const switchDemoPersona = useCallback(
    (profileId: string) => {
      if (mode !== "demo") return;
      persistDemo({ ...demoState, activeUserId: profileId });
      const chosen = demoState.profiles.find((p) => p.id === profileId);
      if (chosen) setToast(`Switched to ${chosen.full_name} (${chosen.role})`);
    },
    [mode, demoState, persistDemo]
  );

  const resetDemoData = useCallback(() => {
    if (mode !== "demo") return;
    persistDemo(initialDemoState());
    setToast("Demo data reset.");
  }, [mode, persistDemo]);

  return (
    <TimebankContext.Provider
      value={{
        mode,
        loading,
        isAuthenticated: mode === "demo" ? true : Boolean(userId),
        profile: activeProfile,
        profiles: activeProfiles,
        listings: activeListings,
        threads: activeThreads,
        messages: activeMessages,
        exchanges: activeExchanges,
        reviews: activeReviews,
        pool: activePool,
        ledger: activeLedger,
        reports: activeReports,
        announcements: activeAnnouncements,
        auditLogs: activeAuditLogs,
        error,
        toast,
        clearToast: () => setToast(null),
        clearError: () => setError(null),
        refresh: mode === "supabase" ? loadSupabaseData : async () => undefined,
        saveProfile,
        publishListing,
        setListingStatus,
        startChatForListing,
        postMessage,
        recordHours,
        confirmExchange,
        submitReview,
        donateToPool,
        submitReport,
        adminGrantTier,
        adminAdjustBalance,
        staffResolveDispute,
        staffPostAnnouncement,
        adminUpdateMembers,
        signOut,
        switchDemoPersona,
        resetDemoData,
      }}
    >
      {children}
    </TimebankContext.Provider>
  );
}

export function useTimebank() {
  const ctx = useContext(TimebankContext);
  if (!ctx) throw new Error("useTimebank must be used inside <TimebankProvider>");
  return ctx;
}
