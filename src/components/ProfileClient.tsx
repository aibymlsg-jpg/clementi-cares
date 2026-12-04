"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Edit3,
  LogOut,
  Save,
  ShieldCheck,
  Star,
  Wallet,
} from "lucide-react";
import { useTimebank } from "@/context/TimebankProvider";
import { NotificationSettings } from "./NotificationSettings";
import {
  AVAILABILITY_WINDOWS,
  formatHp,
  formatTenure,
  isValidSingaporeMobile,
  LANGUAGES_LIST,
  normalizeSingaporeMobile,
} from "@/lib/constants";
import { lookupSingaporePostal, MRT_STATIONS, PLANNING_AREAS } from "@/lib/singapore/locations";

export function ProfileClient() {
  const { mode, loading, isAuthenticated, profile, reviews, saveProfile, signOut } = useTimebank();

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [postal, setPostal] = useState("");
  const [planningArea, setPlanningArea] = useState("Clementi");
  const [nearestMrt, setNearestMrt] = useState("Clementi");
  const [languagesSpoken, setLanguagesSpoken] = useState<string[]>(["English"]);
  const [skillsOffered, setSkillsOffered] = useState<string[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [availability, setAvailability] = useState<string[]>([]);
  const [mobility, setMobility] = useState("");
  const [experienceNotes, setExperienceNotes] = useState("");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name);
    setMobile(profile.mobile_number);
    setPostal(profile.postal_code);
    setPlanningArea(profile.planning_area || "Clementi");
    setNearestMrt(profile.nearest_mrt || "Clementi");
    setLanguagesSpoken(profile.languages_spoken);
    setSkillsOffered(profile.skills_offered);
    setInterests(profile.interests);
    setAvailability(profile.typical_availability);
    setMobility(profile.mobility_constraints);
    setExperienceNotes(profile.experience_notes);
    setBio(profile.bio);
  }, [profile]);

  if (loading) return <div className="h-48 rounded-2xl bg-white animate-pulse mt-2" />;

  if (!isAuthenticated || !profile) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-3">
        <p className="text-sm font-bold text-slate-800">Sign in to view your Profile</p>
        <Link
          href="/auth"
          className="inline-block bg-clementi-400 text-slate-950 text-xs font-extrabold px-4 py-2.5 rounded-xl"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const myReviews = reviews.filter((r) => r.reviewee_id === profile.id);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mobile && !isValidSingaporeMobile(mobile)) {
      return setError("Please enter a valid 8-digit SG mobile number.");
    }
    setSaving(true);
    try {
      await saveProfile({
        full_name: fullName.trim(),
        mobile_number: mobile ? normalizeSingaporeMobile(mobile) : "",
        postal_code: postal,
        planning_area: planningArea,
        nearest_mrt: nearestMrt,
        preferred_language: languagesSpoken[0] ?? "English",
        languages_spoken: languagesSpoken,
        emergency_contact: profile.emergency_contact,
        member_tags: profile.member_tags,
        skills_offered: skillsOffered,
        interests,
        help_needed: profile.help_needed,
        mobility_constraints: mobility,
        typical_availability: availability,
        bio,
        experience_notes: experienceNotes,
        onboarding_completed: true,
      });
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Own Profile Header matching Mockup 2 */}
      <section className="bg-white rounded-3xl border border-slate-200 p-4 shadow-soft space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-16 h-16 rounded-full bg-care-100 text-care-800 font-extrabold text-xl flex items-center justify-center shrink-0">
              {profile.full_name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold text-slate-900 truncate">
                {profile.full_name}
              </h2>
              <p className="text-xs italic text-slate-500">{formatTenure(profile.created_at)}</p>
              <div className="flex items-center gap-1.5 mt-1">
                <Star className="w-4 h-4 fill-clementi-400 text-clementi-500" />
                <span className="text-xs font-extrabold">
                  {profile.reviews_count > 0 ? profile.average_rating.toFixed(1) : "New"}
                </span>
                {profile.temporary_tier_override && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold bg-care-100 text-care-800 px-2 py-0.5 rounded-full">
                    <ShieldCheck className="w-3 h-3" />
                    Admin Tier {profile.temporary_tier_override}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-bold bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-xl"
            >
              <Edit3 className="w-3.5 h-3.5" />
              {editing ? "Close" : "Edit"}
            </button>
            {mode === "supabase" && (
              <button
                type="button"
                onClick={signOut}
                className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 px-3 py-1.5 rounded-xl hover:bg-rose-50"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            )}
          </div>
        </div>

        {/* Pills matching Mockup 2 */}
        <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
          <div>
            <span className="font-bold text-slate-700 mr-1.5">Skills:</span>
            {profile.skills_offered.map((s) => (
              <span
                key={s}
                className="inline-block mr-1 mb-1 bg-care-100 text-care-900 font-semibold px-2.5 py-0.5 rounded-full text-[11px]"
              >
                {s}
              </span>
            ))}
          </div>
          <div>
            <span className="font-bold text-slate-700 mr-1.5">Interests:</span>
            {profile.interests.map((i) => (
              <span
                key={i}
                className="inline-block mr-1 mb-1 bg-care-100 text-care-900 font-semibold px-2.5 py-0.5 rounded-full text-[11px]"
              >
                {i}
              </span>
            ))}
          </div>
          <div>
            <span className="font-bold text-slate-700 mr-1.5">Languages:</span>
            {profile.languages_spoken.map((l) => (
              <span
                key={l}
                className="inline-block mr-1 mb-1 bg-care-100 text-care-900 font-semibold px-2.5 py-0.5 rounded-full text-[11px]"
              >
                {l}
              </span>
            ))}
          </div>
          <div>
            <span className="font-bold text-slate-700 mr-1.5">Typical Availability:</span>
            {profile.typical_availability.map((a) => (
              <span
                key={a}
                className="inline-block mr-1 mb-1 bg-care-100 text-care-900 font-semibold px-2.5 py-0.5 rounded-full text-[11px]"
              >
                {a}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Balance / Hours Provided / Hours Received (Mockup 2) */}
      <section className="bg-white rounded-3xl border border-slate-200 p-4 shadow-soft space-y-3">
        <div className="text-center">
          <p className="text-xs font-bold text-slate-600">Balance</p>
          <p
            className={`text-2xl font-extrabold ${
              profile.hp_balance < 0 ? "text-rose-600" : "text-care-700"
            }`}
          >
            {formatHp(profile.hp_balance)} HP
          </p>
          <p className="text-[11px] text-slate-500">
            Credits that can be spent to get help (min -2.0 HP)
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-center">
          <div>
            <p className="text-xs font-bold text-slate-700">Hours Provided</p>
            <p className="text-lg font-extrabold text-care-700">
              {formatHp(profile.hours_provided)}
            </p>
            <p className="text-[10px] text-slate-500">Credits earned helping others</p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-700">Hours Received</p>
            <p className="text-lg font-extrabold text-care-700">
              {formatHp(profile.hours_received)}
            </p>
            <p className="text-[10px] text-slate-500">Credits spent receiving help</p>
          </div>
        </div>

        {profile.hp_balance < 0 && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-[11px] text-rose-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Negative balance active — complete an Offer within 2 months to stay active.</span>
          </div>
        )}

        <Link
          href="/wallet"
          className="w-full py-2.5 rounded-xl bg-clementi-400 hover:bg-clementi-500 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5"
        >
          <Wallet className="w-4 h-4" />
          <span>Open Statement & Donate to Caregiver Pool</span>
        </Link>
      </section>

      {/* Edit Form */}
      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-3xl border border-slate-200 p-4 shadow-soft space-y-3"
        >
          <h3 className="text-sm font-extrabold text-slate-900">Edit Profile Details</h3>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full Name"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="+65 9123 4567"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={postal}
              onChange={(e) => {
                const c = e.target.value.replace(/\D/g, "").slice(0, 6);
                setPostal(c);
                const match = lookupSingaporePostal(c);
                if (match) {
                  setPlanningArea(match.planningArea);
                  setNearestMrt(match.nearestMrt);
                }
              }}
              placeholder="Postal Code"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={planningArea}
              onChange={(e) => setPlanningArea(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            >
              {PLANNING_AREAS.map((a) => (
                <option key={a.name} value={a.name}>
                  {a.name}
                </option>
              ))}
            </select>
            <select
              value={nearestMrt}
              onChange={(e) => setNearestMrt(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            >
              {MRT_STATIONS.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-700">Languages</label>
            <div className="flex flex-wrap gap-1">
              {LANGUAGES_LIST.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() =>
                    setLanguagesSpoken((prev) =>
                      prev.includes(l) ? prev.filter((x) => x !== l) : [...prev, l]
                    )
                  }
                  className={`text-[10px] font-bold px-2 py-1 rounded-full border ${
                    languagesSpoken.includes(l)
                      ? "bg-care-600 text-white border-care-600"
                      : "bg-slate-50 text-slate-600 border-slate-200"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-700">Availability</label>
            <div className="flex flex-wrap gap-1">
              {AVAILABILITY_WINDOWS.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() =>
                    setAvailability((prev) =>
                      prev.includes(w) ? prev.filter((x) => x !== w) : [...prev, w]
                    )
                  }
                  className={`text-[10px] font-bold px-2 py-1 rounded-full border ${
                    availability.includes(w)
                      ? "bg-clementi-400 text-slate-950 border-clementi-500"
                      : "bg-slate-50 text-slate-600 border-slate-200"
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>
          <input
            type="text"
            value={experienceNotes}
            onChange={(e) => setExperienceNotes(e.target.value)}
            placeholder="Experience / Qualifications (required for Tier 2/3 Offers)"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={mobility}
            onChange={(e) => setMobility(e.target.value)}
            placeholder="Mobility Constraints"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
          />
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Short Bio"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
          />
          {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-care-600 text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "Saving..." : "Save Profile"}</span>
          </button>
        </form>
      )}

      <NotificationSettings />

      {/* Reviews Section (Mockup 2) */}
      <section className="space-y-2">
        <h3 className="text-sm font-extrabold text-slate-900">Reviews</h3>
        {myReviews.length === 0 ? (
          <p className="bg-white rounded-2xl border border-slate-200 p-4 text-xs text-slate-500">
            No reviews received yet.
          </p>
        ) : (
          myReviews.map((rev) => (
            <div
              key={rev.id}
              className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-soft space-y-1"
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
      </section>
    </div>
  );
}
