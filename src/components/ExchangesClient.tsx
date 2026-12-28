"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ChevronDown,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Flag,
  Lock,
  MessageCircle,
  Minus,
  Plus,
  Send,
  ShieldCheck,
  Star,
} from "lucide-react";
import { useTimebank } from "@/context/TimebankProvider";
import {
  formatHp,
  GRATITUDE_PROMPTS,
  QUICK_CHAT_TEMPLATES,
} from "@/lib/constants";
import type { ChatThread, ExchangeRecord } from "@/lib/types";
import { ReportModal } from "./ReportModal";

export function ExchangesClient() {
  const searchParams = useSearchParams();
  const initialThreadId = searchParams.get("thread");

  const {
    loading,
    isAuthenticated,
    profile,
    threads,
    messages,
    exchanges,
    reviews,
    postMessage,
    recordHours,
    confirmExchange,
    submitReview,
  } = useTimebank();

  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(initialThreadId);
  const [draftMsg, setDraftMsg] = useState("");
  const [showRecordPanel, setShowRecordPanel] = useState(false);
  const [hours, setHours] = useState<number>(1.0);
  const [providerNote, setProviderNote] = useState("");
  const [enhancedConsent, setEnhancedConsent] = useState(false);
  const [buddyName, setBuddyName] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Review state
  const [reviewTarget, setReviewTarget] = useState<ExchangeRecord | null>(null);
  const [rating, setRating] = useState(5);
  const [gratitudeNote, setGratitudeNote] = useState(GRATITUDE_PROMPTS[0]);

  // Flag state
  const [flagThread, setFlagThread] = useState<ChatThread | null>(null);

  useEffect(() => {
    if (initialThreadId) {
      setSelectedThreadId(initialThreadId);
    }
  }, [initialThreadId]);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === selectedThreadId) ?? null,
    [threads, selectedThreadId]
  );

  const threadMessages = useMemo(
    () =>
      activeThread
        ? messages
            .filter((m) => m.thread_id === activeThread.id)
            .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
        : [],
    [messages, activeThread]
  );

  const threadExchange = useMemo(
    () =>
      activeThread
        ? exchanges.find((e) => e.thread_id === activeThread.id) ?? null
        : null,
    [exchanges, activeThread]
  );

  if (loading) {
    return <div className="h-48 rounded-2xl bg-white animate-pulse mt-2" />;
  }

  if (!isAuthenticated || !profile) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-3">
        <p className="text-sm font-bold text-slate-800">Sign in to view your chats & exchanges</p>
        <Link
          href="/auth"
          className="inline-block bg-clementi-400 text-slate-950 text-xs font-extrabold px-4 py-2.5 rounded-xl"
        >
          Sign In
        </Link>
      </div>
    );
  }

  // Thread Detail View (Mockups 5 & 6)
  if (activeThread) {
    const listing = activeThread.listing;
    const isOfferListing = listing?.listing_type === "offer";
    const providerId = isOfferListing ? activeThread.owner_id : activeThread.responder_id;
    const receiverId = isOfferListing ? activeThread.responder_id : activeThread.owner_id;
    const isProvider = profile.id === providerId;
    const isReceiver = profile.id === receiverId;
    const counterparty =
      activeThread.owner_id === profile.id ? activeThread.responder : activeThread.owner;

    const alreadyReviewed = threadExchange
      ? reviews.some(
          (r) => r.exchange_id === threadExchange.id && r.reviewer_id === profile.id
        )
      : false;

    const handleSendMessage = async (text: string) => {
      if (!text.trim()) return;
      setActionError(null);
      try {
        await postMessage(activeThread.id, text);
        setDraftMsg("");
      } catch (err) {
        setActionError(err instanceof Error ? err.message : "Could not send message.");
      }
    };

    const handleRecordHours = async () => {
      setBusy(true);
      setActionError(null);
      try {
        await recordHours(
          activeThread.id,
          hours,
          providerNote,
          listing && listing.risk_tier >= 2 ? enhancedConsent : true,
          buddyName
        );
        setShowRecordPanel(false);
        setProviderNote("");
      } catch (err) {
        setActionError(err instanceof Error ? err.message : "Could not record hours.");
      } finally {
        setBusy(false);
      }
    };

    const handleConfirm = async (exId: string) => {
      setBusy(true);
      setActionError(null);
      try {
        await confirmExchange(exId);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : "Could not confirm exchange.");
      } finally {
        setBusy(false);
      }
    };

    const handleReviewSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!reviewTarget) return;
      const revieweeId =
        reviewTarget.provider_id === profile.id
          ? reviewTarget.receiver_id
          : reviewTarget.provider_id;
      setBusy(true);
      try {
        await submitReview(
          reviewTarget.id,
          revieweeId,
          rating,
          gratitudeNote,
          listing?.category ?? "Community",
          listing?.service_name ?? "Help Exchange"
        );
        setReviewTarget(null);
      } finally {
        setBusy(false);
      }
    };

    return (
      <div className="space-y-3">
        {/* Top Listing Context Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-soft space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedThreadId(null);
                setShowRecordPanel(false);
              }}
              className="inline-flex items-center gap-1 text-xs font-extrabold text-care-700"
            >
              <ArrowLeft className="w-4 h-4" />
              All Chats
            </button>
            <button
              type="button"
              onClick={() => setFlagThread(activeThread)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600"
            >
              <Flag className="w-3.5 h-3.5" />
              Flag
            </button>
          </div>

          <div className="pt-1 border-t border-slate-100">
            <p className="text-[11px] font-extrabold uppercase text-care-700">
              {listing?.listing_type ?? "Exchange"} · Tier {listing?.risk_tier ?? 1}
            </p>
            <p className="text-sm font-extrabold text-slate-900">
              CHAT with {counterparty?.full_name ?? "Neighbour"}
            </p>
            <p className="text-xs text-slate-600">{listing?.title}</p>
          </div>
        </div>

        {/* Locked Banner (Section 2.3.5.1) */}
        {activeThread.is_locked && (
          <div className="rounded-2xl bg-slate-900 text-clementi-300 px-3.5 py-2.5 text-xs font-bold flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" />
            <span>Chat locked after exchange completion.</span>
          </div>
        )}

        {/* Messages Feed */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5 min-h-[220px] max-h-[340px] overflow-y-auto">
          <p className="text-[10px] text-center text-slate-400 bg-slate-50 rounded-lg py-1 px-2">
            Safety tip: Only share exact block/unit address once you feel comfortable.
          </p>

          {threadMessages.map((msg) => {
            const mine = msg.sender_id === profile.id;
            if (msg.is_system) {
              return (
                <div
                  key={msg.id}
                  className="text-center text-[11px] font-semibold text-care-800 bg-care-50 rounded-xl py-1.5 px-3"
                >
                  {msg.body}
                </div>
              );
            }
            return (
              <div
                key={msg.id}
                className={`flex ${mine ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                    mine
                      ? "bg-care-200 text-slate-900 rounded-br-sm"
                      : "bg-slate-100 text-slate-900 rounded-bl-sm"
                  }`}
                >
                  {msg.body}
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick Templates & Input (when unlocked) */}
        {!activeThread.is_locked && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {QUICK_CHAT_TEMPLATES.map((tpl) => (
                <button
                  key={tpl}
                  type="button"
                  onClick={() => handleSendMessage(tpl)}
                  className="shrink-0 text-[11px] font-semibold bg-slate-200/80 hover:bg-slate-300 text-slate-800 px-2.5 py-1 rounded-xl"
                >
                  {tpl}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={draftMsg}
                onChange={(e) => setDraftMsg(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSendMessage(draftMsg);
                  }
                }}
                placeholder="Type message to arrange time & location..."
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-clementi-400"
              />
              <button
                type="button"
                onClick={() => handleSendMessage(draftMsg)}
                className="p-2.5 rounded-xl bg-clementi-400 hover:bg-clementi-500 text-slate-950"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {actionError && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 font-medium">
            {actionError}
          </div>
        )}

        {/* Record Hours / Confirmation Area (Mockup 6) */}
        {!threadExchange && isProvider && !activeThread.is_locked && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            {!showRecordPanel ? (
              <button
                type="button"
                onClick={() => {
                  setHours(listing?.estimated_hours ?? 1.0);
                  setShowRecordPanel(true);
                }}
                className="w-full py-3 rounded-xl bg-clementi-400 hover:bg-clementi-500 text-slate-950 text-xs font-extrabold uppercase tracking-wide"
              >
                Record Hours
              </button>
            ) : (
              <div className="space-y-3">
                <h4 className="text-sm font-extrabold text-slate-900 text-center">Record Hours</h4>
                <div className="flex items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={() => setHours((h) => Math.max(0.5, Math.round((h - 0.5) * 10) / 10))}
                    className="w-10 h-10 rounded-full bg-slate-200 hover:bg-slate-300 flex items-center justify-center"
                    aria-label="Decrease 0.5 hours"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <div className="px-6 py-3 rounded-2xl border-2 border-slate-900 text-xl font-extrabold min-w-[100px] text-center">
                    {hours.toFixed(1)} h
                  </div>
                  <button
                    type="button"
                    onClick={() => setHours((h) => Math.min(12, Math.round((h + 0.5) * 10) / 10))}
                    className="w-10 h-10 rounded-full bg-slate-200 hover:bg-slate-300 flex items-center justify-center"
                    aria-label="Increase 0.5 hours"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-[11px] text-center text-slate-500">
                  Increments of 0.5 hrs · Agreed hours will be confirmed by Receiver
                </p>

                <input
                  type="text"
                  value={providerNote}
                  onChange={(e) => setProviderNote(e.target.value)}
                  placeholder="Optional summary of help provided..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                />

                {listing && listing.risk_tier >= 2 && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-2 text-xs">
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={enhancedConsent}
                        onChange={(e) => setEnhancedConsent(e.target.checked)}
                        className="mt-0.5 accent-care-600"
                      />
                      <span>
                        <strong>Tier {listing.risk_tier} Safety Consent:</strong> I confirm no
                        medical/licensed work was performed and emergency contact is reachable.
                      </span>
                    </label>
                    <input
                      type="text"
                      value={buddyName}
                      onChange={(e) => setBuddyName(e.target.value)}
                      placeholder="Optional buddy / companion name"
                      className="w-full rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowRecordPanel(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleRecordHours}
                    className="flex-1 py-2.5 rounded-xl bg-clementi-400 hover:bg-clementi-500 text-slate-950 text-xs font-extrabold uppercase"
                  >
                    {busy ? "Sending..." : "Send for Confirmation"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Pending Confirmation Card */}
        {threadExchange && threadExchange.status === "pending_confirmation" && (
          <div className="bg-white rounded-2xl border-2 border-clementi-400 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-900">
                Recorded: {formatHp(threadExchange.recorded_hours)} HP (hrs)
              </span>
              <span className="text-[11px] font-bold bg-clementi-100 text-slate-900 px-2.5 py-0.5 rounded-full">
                Awaiting Confirmation
              </span>
            </div>
            {threadExchange.provider_note && (
              <p className="text-xs text-slate-600">{threadExchange.provider_note}</p>
            )}
            {isReceiver ? (
              <div className="space-y-2">
                {profile.hp_balance - threadExchange.recorded_hours < 0 && (
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2">
                    Your balance will become{" "}
                    <strong>
                      {formatHp(profile.hp_balance - threadExchange.recorded_hours)} HP
                    </strong>{" "}
                    (allowed down to -2.0 HP, repayable within 2 months).
                  </p>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleConfirm(threadExchange.id)}
                  className="w-full py-3 rounded-xl bg-care-600 hover:bg-care-700 text-white text-xs font-extrabold uppercase flex items-center justify-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {busy
                      ? "Confirming..."
                      : `Confirm & Transfer ${formatHp(threadExchange.recorded_hours)} HP`}
                  </span>
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Waiting for {counterparty?.full_name} to confirm hours.
              </p>
            )}
          </div>
        )}

        {/* Confirmed + Gratitude Review */}
        {threadExchange && threadExchange.status === "confirmed" && (
          <div className="bg-pandan-50 border border-pandan-200 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-pandan-800 font-extrabold text-xs">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                Exchange Confirmed · {formatHp(threadExchange.recorded_hours)} HP transferred!
              </span>
            </div>
            {!alreadyReviewed ? (
              <button
                type="button"
                onClick={() => setReviewTarget(threadExchange)}
                className="w-full py-2.5 rounded-xl bg-clementi-400 text-slate-950 text-xs font-extrabold"
              >
                Leave Gratitude Note & Star Rating
              </button>
            ) : (
              <p className="text-[11px] text-pandan-700 font-semibold">
                ✓ Thank you! Your gratitude review has been shared.
              </p>
            )}
          </div>
        )}

        {/* Review Modal */}
        {reviewTarget && (
          <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-end sm:items-center justify-center p-4">
            <form
              onSubmit={handleReviewSubmit}
              className="w-full max-w-md bg-white rounded-3xl p-5 space-y-3 shadow-2xl"
            >
              <h3 className="text-sm font-extrabold text-slate-900">
                Share Gratitude with {counterparty?.full_name}
              </h3>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className="p-1"
                  >
                    <Star
                      className={`w-7 h-7 ${
                        n <= rating
                          ? "fill-clementi-400 text-clementi-500"
                          : "text-slate-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {GRATITUDE_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setGratitudeNote(p)}
                    className="text-[10px] bg-care-50 text-care-800 px-2.5 py-1 rounded-full font-semibold"
                  >
                    {p}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                required
                value={gratitudeNote}
                onChange={(e) => setGratitudeNote(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setReviewTarget(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold"
                >
                  Later
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 py-2.5 rounded-xl bg-clementi-400 text-slate-950 text-xs font-extrabold"
                >
                  Post Gratitude
                </button>
              </div>
            </form>
          </div>
        )}

        {flagThread && (
          <ReportModal
            targetType="message"
            targetId={flagThread.id}
            targetLabel={`Chat with ${counterparty?.full_name ?? "Neighbour"}`}
            onClose={() => setFlagThread(null)}
          />
        )}
      </div>
    );
  }

  // Threads & Exchanges List View
  return (
    <div className="space-y-3">
      <details className="group bg-white rounded-2xl border border-slate-200 px-4 py-3">
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-extrabold text-slate-900 [&::-webkit-details-marker]:hidden">
          How exchanges work
          <ChevronDown className="w-4 h-4 text-slate-500 transition-transform group-open:rotate-180" />
        </summary>
        <p className="mt-2 text-sm text-slate-600">
          Arrange meeting details in chat, record hours in 0.5h steps, and confirm to transfer HP.
        </p>
      </details>

      {threads.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-2">
          <MessageCircle className="w-8 h-8 text-care-400 mx-auto" />
          <p className="text-sm font-bold text-slate-800">No active chats yet</p>
          <Link
            href="/"
            className="inline-block bg-clementi-400 text-slate-950 text-xs font-extrabold px-4 py-2 rounded-xl"
          >
            Browse Community Offers & Requests
          </Link>
        </div>
      ) : (
        <div className="space-y-2.5">
          {threads.map((t) => {
            const counterparty = t.owner_id === profile.id ? t.responder : t.owner;
            const ex = exchanges.find((e) => e.thread_id === t.id);

            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedThreadId(t.id)}
                className="w-full text-left bg-white rounded-2xl border border-slate-200 p-4 shadow-soft space-y-1.5 hover:border-clementi-400 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-slate-900">
                    {counterparty?.full_name ?? "Neighbour"}
                  </span>
                  {t.is_locked ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                      <Lock className="w-3 h-3" />
                      Locked
                    </span>
                  ) : ex?.status === "pending_confirmation" ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-clementi-200 text-slate-900 px-2 py-0.5 rounded-full">
                      <Clock className="w-3 h-3" />
                      Confirm {formatHp(ex.recorded_hours)} HP
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold bg-care-50 text-care-700 px-2 py-0.5 rounded-full">
                      Active Chat
                    </span>
                  )}
                </div>
                <p className="text-xs font-bold text-care-700">
                  {t.listing?.service_name ?? "Service"}
                </p>
                <p className="text-xs text-slate-500 truncate">{t.listing?.title}</p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
