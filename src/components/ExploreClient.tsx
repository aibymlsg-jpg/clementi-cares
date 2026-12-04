"use client";

import { useMemo, useState } from "react";
import { ChevronRight, Flag, Search, ShieldCheck, Star, X } from "lucide-react";
import { useTimebank } from "@/context/TimebankProvider";
import { formatTenure } from "@/lib/constants";
import type { Profile } from "@/lib/types";
import { ReportModal } from "./ReportModal";

const QUICK_FILTERS = [
  "Exercise buddies",
  "Weekends",
  "Mornings",
  "Mandarin",
  "Tamil",
  "Cooking",
  "Caregiver",
  "Senior",
];

export function ExploreClient() {
  const { profile, profiles, reviews } = useTimebank();
  const [selectedFilters, setSelectedFilters] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [selectedMember, setSelectedMember] = useState<Profile | null>(null);
  const [reportUser, setReportUser] = useState<Profile | null>(null);

  const toggleFilter = (f: string) => {
    setSelectedFilters((prev) =>
      prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]
    );
  };

  const visibleMembers = useMemo(() => {
    return profiles
      .filter((p) => p.id !== profile?.id)
      .filter((p) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          p.full_name.toLowerCase().includes(q) ||
          p.skills_offered.some((s) => s.toLowerCase().includes(q)) ||
          p.interests.some((i) => i.toLowerCase().includes(q)) ||
          p.languages_spoken.some((l) => l.toLowerCase().includes(q))
        );
      })
      .filter((p) => {
        if (selectedFilters.length === 0) return true;
        const corpus = [
          ...p.skills_offered,
          ...p.interests,
          ...p.typical_availability,
          ...p.languages_spoken,
          ...p.member_tags,
        ]
          .join(" ")
          .toLowerCase();
        return selectedFilters.every((f) => corpus.includes(f.toLowerCase()));
      });
  }, [profiles, profile?.id, search, selectedFilters]);

  const memberReviews = useMemo(() => {
    if (!selectedMember) return [];
    return reviews.filter((r) => r.reviewee_id === selectedMember.id);
  }, [reviews, selectedMember]);

  const uniqueNeighboursCount = useMemo(() => {
    if (!selectedMember) return 0;
    const unique = new Set(memberReviews.map((r) => r.reviewer_id));
    return Math.max(unique.size, selectedMember.total_exchanges_count > 0 ? 1 : 0);
  }, [selectedMember, memberReviews]);

  return (
    <div className="space-y-3.5">
      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search neighbour name, skill, or language..."
          className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-clementi-400"
        />
      </div>

      {/* Filters strip matching Mockup 1 */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        <span className="text-xs font-extrabold text-slate-700 shrink-0 mr-1">Filters:</span>
        {QUICK_FILTERS.map((f) => {
          const active = selectedFilters.includes(f);
          return (
            <button
              key={f}
              type="button"
              onClick={() => toggleFilter(f)}
              className={`shrink-0 text-[11px] font-bold px-3 py-1 rounded-full transition-colors ${
                active
                  ? "bg-care-600 text-white"
                  : "bg-care-100 text-care-900 hover:bg-care-200"
              }`}
            >
              {f}
            </button>
          );
        })}
      </div>

      {/* Profile List matching Mockup 1 */}
      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 shadow-soft">
        {visibleMembers.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-500">
            No neighbours match all selected filters.
          </p>
        ) : (
          visibleMembers.map((member) => (
            <button
              key={member.id}
              type="button"
              onClick={() => setSelectedMember(member)}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-clementi-50/50 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-full bg-care-100 text-care-800 font-extrabold text-base flex items-center justify-center shrink-0 border border-care-200">
                  {member.full_name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-extrabold text-slate-900 truncate">
                      {member.full_name}
                    </p>
                    {member.role !== "member" && (
                      <span className="text-[9px] font-extrabold uppercase bg-clementi-200 text-slate-900 px-1.5 py-0.5 rounded">
                        {member.role}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] italic text-slate-500">
                    {formatTenure(member.created_at)}
                  </p>
                  <div className="flex items-center gap-1 mt-0.5">
                    <Star className="w-3.5 h-3.5 fill-clementi-400 text-clementi-500" />
                    <span className="text-xs font-extrabold text-slate-800">
                      {member.reviews_count > 0 ? member.average_rating.toFixed(1) : "New"}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      · {member.languages_spoken.slice(0, 2).join(", ")}
                    </span>
                  </div>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-care-400 shrink-0" />
            </button>
          ))
        )}
      </div>

      {/* Member Detail Modal matching Mockup 3 */}
      {selectedMember && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-[#faf9f5] rounded-3xl shadow-2xl border border-slate-200">
            <div className="bg-clementi-400 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
              <h3 className="text-sm font-extrabold text-slate-950">Neighbour Profile</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setReportUser(selectedMember)}
                  className="p-1.5 rounded-full bg-white/70 text-rose-700"
                  title="Flag member"
                >
                  <Flag className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedMember(null)}
                  className="p-1.5 rounded-full bg-white/70 text-slate-900"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 space-y-4">
              {/* Top Profile Header */}
              <div className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center gap-3.5">
                <div className="w-16 h-16 rounded-full bg-care-100 text-care-800 font-extrabold text-xl flex items-center justify-center shrink-0">
                  {selectedMember.full_name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h4 className="text-base font-extrabold text-slate-900">
                    {selectedMember.full_name}
                  </h4>
                  <p className="text-xs italic text-slate-500">
                    {formatTenure(selectedMember.created_at)}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <Star className="w-4 h-4 fill-clementi-400 text-clementi-500" />
                    <span className="text-xs font-extrabold">
                      {selectedMember.reviews_count > 0
                        ? selectedMember.average_rating.toFixed(1)
                        : "New Member"}
                    </span>
                    {selectedMember.temporary_tier_override && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold bg-care-100 text-care-800 px-2 py-0.5 rounded-full">
                        <ShieldCheck className="w-3 h-3" />
                        Temp Tier {selectedMember.temporary_tier_override}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Skills / Interests / Languages / Availability Pills */}
              <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2.5 text-xs">
                <div>
                  <span className="font-bold text-slate-700 mr-1.5">Skills:</span>
                  <div className="inline-flex flex-wrap gap-1 mt-1">
                    {selectedMember.skills_offered.map((s) => (
                      <span
                        key={s}
                        className="bg-care-100 text-care-900 font-semibold px-2.5 py-0.5 rounded-full text-[11px]"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="font-bold text-slate-700 mr-1.5">Interests:</span>
                  <div className="inline-flex flex-wrap gap-1 mt-1">
                    {selectedMember.interests.map((i) => (
                      <span
                        key={i}
                        className="bg-care-100 text-care-900 font-semibold px-2.5 py-0.5 rounded-full text-[11px]"
                      >
                        {i}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="font-bold text-slate-700 mr-1.5">Languages:</span>
                  <div className="inline-flex flex-wrap gap-1 mt-1">
                    {selectedMember.languages_spoken.map((l) => (
                      <span
                        key={l}
                        className="bg-care-100 text-care-900 font-semibold px-2.5 py-0.5 rounded-full text-[11px]"
                      >
                        {l}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="font-bold text-slate-700 mr-1.5">Typical Availability:</span>
                  <div className="inline-flex flex-wrap gap-1 mt-1">
                    {selectedMember.typical_availability.map((a) => (
                      <span
                        key={a}
                        className="bg-care-100 text-care-900 font-semibold px-2.5 py-0.5 rounded-full text-[11px]"
                      >
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
                {selectedMember.mobility_constraints && (
                  <p className="text-[11px] text-slate-600 pt-1">
                    <strong>Mobility note:</strong> {selectedMember.mobility_constraints}
                  </p>
                )}
              </div>

              {/* Exchanges Made Bars matching Mockup 3 */}
              <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2.5">
                <p className="text-sm font-extrabold text-slate-900">
                  <span className="text-care-700">{selectedMember.total_exchanges_count}</span>{" "}
                  Exchanges Made
                </p>
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-16 font-bold text-slate-700">Offers</span>
                    <div className="flex-1 bg-slate-100 rounded-full h-3 overflow-hidden">
                      <div
                        className="bg-care-400 h-full rounded-full"
                        style={{
                          width: `${Math.min(
                            100,
                            (selectedMember.offers_completed_count /
                              Math.max(1, selectedMember.total_exchanges_count)) *
                              100
                          )}%`,
                        }}
                      />
                    </div>
                    <span className="w-6 text-right font-extrabold">
                      {selectedMember.offers_completed_count}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-16 font-bold text-slate-700">Requests</span>
                    <div className="flex-1 bg-slate-100 rounded-full h-3 overflow-hidden">
                      <div
                        className="bg-care-700 h-full rounded-full"
                        style={{
                          width: `${Math.min(
                            100,
                            (selectedMember.requests_completed_count /
                              Math.max(1, selectedMember.total_exchanges_count)) *
                              100
                          )}%`,
                        }}
                      />
                    </div>
                    <span className="w-6 text-right font-extrabold">
                      {selectedMember.requests_completed_count}
                    </span>
                  </div>
                </div>
                <p className="text-center text-xs text-slate-600">
                  With <strong className="text-care-700">{uniqueNeighboursCount}</strong> neighbours
                </p>
              </div>

              {/* Reviews */}
              <div className="space-y-2">
                <h4 className="text-sm font-extrabold text-slate-900">Reviews</h4>
                {memberReviews.length === 0 ? (
                  <p className="text-xs text-slate-500 bg-white rounded-2xl p-3 border border-slate-200">
                    No reviews yet.
                  </p>
                ) : (
                  memberReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="bg-white rounded-2xl p-3.5 border border-slate-200 space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-extrabold text-slate-900">
                          {rev.reviewer?.full_name ?? "Neighbour"}
                        </span>
                        <span className="inline-flex items-center gap-0.5 font-bold">
                          <Star className="w-3.5 h-3.5 fill-clementi-400 text-clementi-500" />
                          {rev.rating}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500">
                        {rev.category} · {rev.service_name}
                      </p>
                      <p className="text-xs text-slate-700">{rev.gratitude_note}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {reportUser && (
        <ReportModal
          targetType="user"
          targetId={reportUser.id}
          targetLabel={reportUser.full_name}
          onClose={() => setReportUser(null)}
        />
      )}
    </div>
  );
}
