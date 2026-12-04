"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Clock,
  Flag,
  Lock,
  MapPin,
  Megaphone,
  MessageCircle,
  Search,
  Sparkles,
  Star,
} from "lucide-react";
import { useTimebank } from "@/context/TimebankProvider";
import {
  evaluateTierQualification,
  RISK_TIER_META,
  SERVICE_CATEGORIES_META,
} from "@/lib/clementi/catalog";
import { formatHp, LANGUAGES_LIST } from "@/lib/constants";
import { scoreListingForMember } from "@/lib/matching/engine";
import type { Listing, LocationType, ServiceCategory } from "@/lib/types";
import { CategoryPill } from "./CategoryPill";
import { ReportModal } from "./ReportModal";

type DirectoryTab = "request" | "offer" | "mine";
type SortMode = "match" | "newest" | "hours";

export function DashboardClient() {
  const router = useRouter();
  const {
    loading,
    isAuthenticated,
    profile,
    listings,
    announcements,
    startChatForListing,
    setListingStatus,
  } = useTimebank();

  const [tab, setTab] = useState<DirectoryTab>("request");
  const [category, setCategory] = useState<ServiceCategory | "All">("All");
  const [languageFilter, setLanguageFilter] = useState<string>("All");
  const [locationFilter, setLocationFilter] = useState<LocationType | "All">("All");
  const [scheduleFilter, setScheduleFilter] = useState<"All" | "Weekdays" | "Weekends">("All");
  const [sortBy, setSortBy] = useState<SortMode>("match");
  const [search, setSearch] = useState("");
  const [reportTarget, setReportTarget] = useState<Listing | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredListings = useMemo(() => {
    if (!profile) return [];
    const base = listings
      .filter((l) => {
        if (tab === "mine") return l.owner_id === profile.id;
        return l.status === "published" && l.listing_type === tab && l.owner_id !== profile.id;
      })
      .filter((l) => (category === "All" ? true : l.category === category))
      .filter((l) => (languageFilter === "All" ? true : l.languages.includes(languageFilter)))
      .filter((l) => (locationFilter === "All" ? true : l.location_type === locationFilter))
      .filter((l) =>
        scheduleFilter === "All"
          ? true
          : l.schedule_window.toLowerCase().includes(scheduleFilter.toLowerCase())
      )
      .filter((l) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          l.title.toLowerCase().includes(q) ||
          l.service_name.toLowerCase().includes(q) ||
          l.description.toLowerCase().includes(q) ||
          l.approx_location.toLowerCase().includes(q)
        );
      })
      .map((l) => ({
        listing: l,
        match: scoreListingForMember(profile, l),
        qualification: evaluateTierQualification(profile, l.risk_tier, l.listing_type === "request"),
      }));

    return base.sort((a, b) => {
      if (sortBy === "match") return b.match.score - a.match.score;
      if (sortBy === "hours") return a.listing.estimated_hours - b.listing.estimated_hours;
      return new Date(b.listing.created_at).getTime() - new Date(a.listing.created_at).getTime();
    });
  }, [
    profile,
    listings,
    tab,
    category,
    languageFilter,
    locationFilter,
    scheduleFilter,
    search,
    sortBy,
  ]);

  const handleOpenChat = async (listing: Listing) => {
    setBusyId(listing.id);
    try {
      const threadId = await startChatForListing(listing);
      if (threadId) {
        router.push(`/exchanges?thread=${threadId}`);
      }
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3 py-4">
        <div className="h-24 rounded-2xl bg-clementi-100 animate-pulse" />
        <div className="h-44 rounded-2xl bg-white animate-pulse" />
      </div>
    );
  }

  if (!isAuthenticated || !profile) {
    return (
      <div className="py-6 space-y-4">
        <div className="rounded-3xl bg-clementi-400 text-slate-950 p-6 shadow-soft space-y-3">
          <div className="inline-flex items-center gap-1.5 bg-white/70 px-3 py-1 rounded-full text-xs font-extrabold">
            <Sparkles className="w-3.5 h-3.5 text-care-700" />
            Clementi Intergenerational TimeBank
          </div>
          <h2 className="text-2xl font-extrabold leading-tight">
            1 Hour Given = 1 HP Earned. Build a caring Clementi.
          </h2>
          <p className="text-xs text-slate-800 leading-relaxed">
            Exchange practical errands, tech support, companionship, and skills with neighbours in
            Clementi. New members start with <strong>5.0 HP credits</strong>.
          </p>
          <Link
            href="/auth"
            className="inline-flex items-center justify-center gap-2 w-full bg-slate-900 text-clementi-300 font-extrabold text-sm py-3 px-4 rounded-xl"
          >
            <span>Join Clementi Cares</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {/* Community Announcement Strip */}
      {announcements[0] && (
        <div className="rounded-2xl bg-care-50 border border-care-200 px-3.5 py-2.5 flex items-start gap-2.5">
          <Megaphone className="w-4 h-4 text-care-600 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-care-950 truncate">
              {announcements[0].title}
            </p>
            <p className="text-[11px] text-care-800 line-clamp-2">{announcements[0].body}</p>
          </div>
        </div>
      )}

      {/* Segmented Directory Switch: Requests / Offers / My Listings */}
      <div className="bg-white p-1.5 rounded-2xl border border-slate-200 grid grid-cols-3 gap-1">
        {(
          [
            { id: "request", label: "Requests" },
            { id: "offer", label: "Offers" },
            { id: "mine", label: "My Posts" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`py-2 rounded-xl text-xs font-extrabold transition-colors ${
              tab === item.id
                ? "bg-clementi-400 text-slate-950 shadow-sm"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Search + Smart Match Sort */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search service, Blk, or keyword..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-clementi-400"
          />
        </div>
        <select
          aria-label="Sort listings"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortMode)}
          className="text-xs font-bold bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-slate-800"
        >
          <option value="match">Smart Match</option>
          <option value="newest">Newest</option>
          <option value="hours">Shortest Hrs</option>
        </select>
      </div>

      {/* Attribute Filters (Language / Location Type / Weekday-Weekend) */}
      <div className="grid grid-cols-3 gap-1.5">
        <select
          aria-label="Filter by language"
          value={languageFilter}
          onChange={(e) => setLanguageFilter(e.target.value)}
          className="text-[11px] font-semibold bg-white border border-slate-200 rounded-xl px-2 py-1.5"
        >
          <option value="All">All Languages</option>
          {LANGUAGES_LIST.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by setting"
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value as LocationType | "All")}
          className="text-[11px] font-semibold bg-white border border-slate-200 rounded-xl px-2 py-1.5"
        >
          <option value="All">Any Setting</option>
          <option value="public">Public Place</option>
          <option value="home">Home Visit</option>
          <option value="remote">Remote</option>
        </select>

        <select
          aria-label="Filter by schedule"
          value={scheduleFilter}
          onChange={(e) => setScheduleFilter(e.target.value as "All" | "Weekdays" | "Weekends")}
          className="text-[11px] font-semibold bg-white border border-slate-200 rounded-xl px-2 py-1.5"
        >
          <option value="All">Any Day</option>
          <option value="Weekdays">Weekdays</option>
          <option value="Weekends">Weekends</option>
        </select>
      </div>

      {/* Category Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={() => setCategory("All")}
          className={`shrink-0 text-xs font-bold px-3 py-1.5 rounded-full border ${
            category === "All"
              ? "bg-slate-900 text-white border-slate-900"
              : "bg-white text-slate-600 border-slate-200"
          }`}
        >
          All Categories
        </button>
        {SERVICE_CATEGORIES_META.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id)}
            className={`shrink-0 text-xs font-bold px-3 py-1.5 rounded-full border ${
              category === cat.id
                ? "bg-care-600 text-white border-care-600"
                : "bg-white text-slate-700 border-slate-200"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Listings Feed */}
      <section className="space-y-3">
        {filteredListings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-2">
            <p className="text-sm font-bold text-slate-800">No listings match your filters</p>
            <p className="text-xs text-slate-500">
              Try widening your language or schedule filters, or post a new Offer/Request!
            </p>
          </div>
        ) : (
          filteredListings.map(({ listing, match, qualification }) => {
            const tierMeta = RISK_TIER_META[listing.risk_tier];
            const isOwn = listing.owner_id === profile.id;

            return (
              <article
                key={listing.id}
                className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-soft space-y-3"
              >
                {/* Header Row matching Mockup 5 */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold uppercase tracking-wide text-care-700">
                        {listing.listing_type === "request" ? "REQUEST" : "OFFER"}
                      </span>
                      <span className="text-xs text-slate-500">
                        posted by{" "}
                        <strong className="text-slate-900">
                          {listing.owner?.full_name ?? "Neighbour"}
                        </strong>
                      </span>
                      {listing.owner && listing.owner.reviews_count > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-slate-700">
                          <Star className="w-3 h-3 fill-clementi-400 text-clementi-500" />
                          {listing.owner.average_rating.toFixed(1)}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-bold text-slate-700 mt-0.5">
                      Service:{" "}
                      <span className="text-care-700">{listing.service_name}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {!isOwn && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold bg-care-100 text-care-800 px-2 py-0.5 rounded-full">
                        <Sparkles className="w-2.5 h-2.5" />
                        {match.score}%
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setReportTarget(listing)}
                      title="Flag listing"
                      className="p-1 text-slate-400 hover:text-rose-600 rounded-lg"
                    >
                      <Flag className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Category + Risk Tier + Hours */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <CategoryPill category={listing.category} />
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${tierMeta.badgeClass}`}
                  >
                    Tier {listing.risk_tier}
                  </span>
                  <span className="text-[11px] font-extrabold bg-clementi-100 text-slate-900 px-2.5 py-0.5 rounded-full">
                    ~{formatHp(listing.estimated_hours)} HP
                  </span>
                </div>

                {/* Title & Description */}
                <div>
                  <h3 className="text-sm font-bold text-slate-900 leading-snug">{listing.title}</h3>
                  {listing.description && (
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {listing.description}
                    </p>
                  )}
                </div>

                {/* Item Sharing / What I Can't Do Notes */}
                {listing.item_sharing_rules && (
                  <p className="text-[11px] bg-teal-50 border border-teal-200 text-teal-800 rounded-xl px-2.5 py-1.5 font-medium">
                    {listing.item_sharing_rules}
                  </p>
                )}

                {listing.what_i_cant_do.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {listing.what_i_cant_do.map((item) => (
                      <span
                        key={item}
                        className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md"
                      >
                        ✕ {item}
                      </span>
                    ))}
                  </div>
                )}

                {/* Location & Schedule */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {listing.approx_location} ({listing.location_type})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {listing.schedule_window}
                  </span>
                </div>

                {/* Action Button or My Post Lifecycle Controls */}
                {isOwn ? (
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase text-slate-500">
                      Status: {listing.status}
                    </span>
                    <div className="flex gap-1.5">
                      {listing.status !== "published" && (
                        <button
                          type="button"
                          onClick={() => setListingStatus(listing.id, "published")}
                          className="text-[11px] font-bold bg-clementi-400 text-slate-950 px-2.5 py-1 rounded-lg"
                        >
                          Publish
                        </button>
                      )}
                      {listing.status === "published" && (
                        <button
                          type="button"
                          onClick={() => setListingStatus(listing.id, "paused")}
                          className="text-[11px] font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg"
                        >
                          Pause
                        </button>
                      )}
                      {listing.status !== "closed" && (
                        <button
                          type="button"
                          onClick={() => setListingStatus(listing.id, "closed")}
                          className="text-[11px] font-bold bg-rose-50 text-rose-700 px-2.5 py-1 rounded-lg"
                        >
                          Close
                        </button>
                      )}
                    </div>
                  </div>
                ) : qualification.allowed ? (
                  <button
                    type="button"
                    disabled={busyId === listing.id}
                    onClick={() => handleOpenChat(listing)}
                    className="w-full py-2.5 px-4 rounded-xl bg-clementi-400 hover:bg-clementi-500 text-slate-950 text-xs font-extrabold uppercase tracking-wide flex items-center justify-center gap-2 shadow-sm transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>
                      {busyId === listing.id
                        ? "Opening Chat..."
                        : listing.listing_type === "request"
                        ? "Offer to Help (Open Chat)"
                        : "Request Help (Open Chat)"}
                    </span>
                  </button>
                ) : (
                  <div className="rounded-xl bg-slate-100 border border-slate-200 p-2.5 text-[11px] text-slate-700 space-y-1">
                    <div className="flex items-center gap-1.5 font-extrabold text-slate-800">
                      <Lock className="w-3.5 h-3.5 text-amber-600" />
                      Tier {listing.risk_tier} Qualification Required
                    </div>
                    <p>{qualification.reasons.join(" · ")}</p>
                  </div>
                )}
              </article>
            );
          })
        )}
      </section>

      {reportTarget && (
        <ReportModal
          targetType="listing"
          targetId={reportTarget.id}
          targetLabel={reportTarget.title}
          onClose={() => setReportTarget(null)}
        />
      )}
    </div>
  );
}
