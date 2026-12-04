"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  MessageCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useTimebank } from "@/context/TimebankProvider";
import { QUALIFYING_SERVICES } from "@/lib/clementi/catalog";
import {
  AVAILABILITY_WINDOWS,
  DISALLOWED_ACTIVITIES,
  isValidSingaporeMobile,
  LANGUAGES_LIST,
  MEMBER_TAGS,
  normalizeSingaporeMobile,
} from "@/lib/constants";
import { lookupSingaporePostal, MRT_STATIONS, PLANNING_AREAS } from "@/lib/singapore/locations";

export function OnboardingClient() {
  const router = useRouter();
  const { profile, saveProfile } = useTimebank();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [mobileNumber, setMobileNumber] = useState(profile?.mobile_number ?? "");
  const [postalCode, setPostalCode] = useState(profile?.postal_code ?? "120325");
  const [planningArea, setPlanningArea] = useState(profile?.planning_area || "Clementi");
  const [nearestMrt, setNearestMrt] = useState(profile?.nearest_mrt || "Clementi");
  const [preferredLanguage, setPreferredLanguage] = useState(
    profile?.preferred_language || "English"
  );
  const [languagesSpoken, setLanguagesSpoken] = useState<string[]>(
    profile?.languages_spoken?.length ? profile.languages_spoken : ["English"]
  );
  const [emergencyContact, setEmergencyContact] = useState(profile?.emergency_contact ?? "");
  const [memberTags, setMemberTags] = useState<string[]>(profile?.member_tags ?? []);
  const [skillsOffered, setSkillsOffered] = useState<string[]>(profile?.skills_offered ?? []);
  const [interests, setInterests] = useState<string[]>(profile?.interests ?? []);
  const [mobilityConstraints, setMobilityConstraints] = useState(
    profile?.mobility_constraints ?? ""
  );
  const [availability, setAvailability] = useState<string[]>(
    profile?.typical_availability?.length ? profile.typical_availability : ["Weekends", "Mornings"]
  );

  // Step 3: Mandatory Consent Screens (2.3.1.1)
  const [consentRules, setConsentRules] = useState(Boolean(profile?.consent_rules_accepted_at));
  const [consentPrivacy, setConsentPrivacy] = useState(
    Boolean(profile?.consent_privacy_accepted_at)
  );
  const [consentSafety, setConsentSafety] = useState(Boolean(profile?.consent_safety_accepted_at));

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handlePostal = (val: string) => {
    const cleaned = val.replace(/\D/g, "").slice(0, 6);
    setPostalCode(cleaned);
    if (cleaned.length >= 2) {
      const match = lookupSingaporePostal(cleaned);
      if (match) {
        setPlanningArea(match.planningArea);
        setNearestMrt(match.nearestMrt);
      }
    }
  };

  const toggle = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const validateStep1 = () => {
    setError(null);
    if (!fullName.trim()) return setError("Please enter your name or preferred name.");
    if (!isValidSingaporeMobile(mobileNumber)) {
      return setError("Enter a valid 8-digit Singapore mobile number (starts with 8 or 9).");
    }
    if (!/^[0-9]{6}$/.test(postalCode)) {
      return setError("Enter your 6-digit Singapore postal code (e.g. 120325 for Clementi).");
    }
    setStep(2);
  };

  const validateStep3 = () => {
    setError(null);
    if (!consentRules || !consentPrivacy || !consentSafety) {
      return setError("Please accept all three community consent notices to continue.");
    }
    setStep(4);
  };

  const finishOnboarding = async () => {
    setSaving(true);
    setError(null);
    const nowIso = new Date().toISOString();
    try {
      await saveProfile({
        full_name: fullName.trim(),
        mobile_number: normalizeSingaporeMobile(mobileNumber),
        postal_code: postalCode,
        planning_area: planningArea,
        nearest_mrt: nearestMrt,
        preferred_language: preferredLanguage,
        languages_spoken: languagesSpoken.length ? languagesSpoken : [preferredLanguage],
        emergency_contact: emergencyContact,
        member_tags: memberTags,
        skills_offered: skillsOffered,
        interests,
        help_needed: profile?.help_needed ?? [],
        mobility_constraints: mobilityConstraints,
        typical_availability: availability,
        bio: profile?.bio ?? "",
        experience_notes: profile?.experience_notes ?? "",
        consent_rules_accepted_at: nowIso,
        consent_privacy_accepted_at: nowIso,
        consent_safety_accepted_at: nowIso,
        walkthrough_completed: true,
        onboarding_completed: true,
      });
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete onboarding.");
    } finally {
      setSaving(false);
    }
  };

  const popularSkills = Array.from(new Set(QUALIFYING_SERVICES.map((s) => s.service))).slice(0, 12);

  return (
    <div className="min-h-dvh flex flex-col justify-between p-5 bg-[#faf9f5]">
      <div className="space-y-4">
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-xs font-extrabold text-slate-800">
            <span>Clementi Cares Registration</span>
            <span>Step {step} of 4</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className={`h-2 rounded-full ${
                  step >= idx ? "bg-clementi-400" : "bg-slate-200"
                }`}
              />
            ))}
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-soft space-y-4">
          {step === 1 && (
            <>
              <div>
                <h1 className="text-lg font-extrabold text-slate-900">Personal Details</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Personal accounts only (no organisational accounts). You start with{" "}
                  <strong>5.0 HP</strong>.
                </p>
              </div>
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Name / Preferred Name *</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. May Fern"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">SG Mobile *</label>
                    <input
                      type="tel"
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value)}
                      placeholder="9123 4567"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Postal Code *</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={postalCode}
                      onChange={(e) => handlePostal(e.target.value)}
                      placeholder="120325"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Neighbourhood</label>
                    <select
                      value={planningArea}
                      onChange={(e) => setPlanningArea(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                    >
                      {PLANNING_AREAS.map((a) => (
                        <option key={a.name} value={a.name}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Nearest MRT</label>
                    <select
                      value={nearestMrt}
                      onChange={(e) => setNearestMrt(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                    >
                      {MRT_STATIONS.map((s) => (
                        <option key={s.name} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Preferred Language *</label>
                  <select
                    value={preferredLanguage}
                    onChange={(e) => setPreferredLanguage(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  >
                    {LANGUAGES_LIST.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Emergency Contact (Optional)
                  </label>
                  <input
                    type="text"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    placeholder="e.g. David Tan (+65 9888 1122)"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Community Tags (Optional)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {MEMBER_TAGS.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggle(memberTags, setMemberTags, tag)}
                        className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                          memberTags.includes(tag)
                            ? "bg-care-600 text-white border-care-600"
                            : "bg-care-50 text-care-800 border-care-200"
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div>
                <h1 className="text-lg font-extrabold text-slate-900">Your Profile & Availability</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Helps neighbours discover and match with you safely.
                </p>
              </div>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Skills & Services</label>
                  <div className="flex flex-wrap gap-1.5">
                    {popularSkills.map((sk) => (
                      <button
                        key={sk}
                        type="button"
                        onClick={() => toggle(skillsOffered, setSkillsOffered, sk)}
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
                          skillsOffered.includes(sk)
                            ? "bg-care-600 text-white border-care-600"
                            : "bg-care-50 text-care-900 border-care-200"
                        }`}
                      >
                        {sk}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Languages Spoken</label>
                  <div className="flex flex-wrap gap-1.5">
                    {LANGUAGES_LIST.map((l) => (
                      <button
                        key={l}
                        type="button"
                        onClick={() => toggle(languagesSpoken, setLanguagesSpoken, l)}
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
                          languagesSpoken.includes(l)
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-slate-50 text-slate-700 border-slate-200"
                        }`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Typical Availability</label>
                  <div className="flex flex-wrap gap-1.5">
                    {AVAILABILITY_WINDOWS.map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => toggle(availability, setAvailability, w)}
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
                          availability.includes(w)
                            ? "bg-clementi-400 text-slate-950 border-clementi-500"
                            : "bg-slate-50 text-slate-700 border-slate-200"
                        }`}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Interests (comma separated)
                  </label>
                  <input
                    type="text"
                    value={interests.join(", ")}
                    onChange={(e) =>
                      setInterests(
                        e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean)
                      )
                    }
                    placeholder="e.g. Photography, Chess, Walking"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Mobility Constraints (Optional)
                  </label>
                  <input
                    type="text"
                    value={mobilityConstraints}
                    onChange={(e) => setMobilityConstraints(e.target.value)}
                    placeholder="e.g. Avoid stairs / prefers lift lobby meetup"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-care-600" />
                <h1 className="text-lg font-extrabold text-slate-900">Community Consents</h1>
              </div>
              <p className="text-xs text-slate-600">
                Clementi Cares is a neighbourly timebank — not a cash gig app, barter site, or
                clinical medical platform.
              </p>

              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 space-y-1">
                <p className="text-[11px] font-extrabold text-rose-800">Disallowed Activities:</p>
                <ul className="list-disc pl-4 text-[11px] text-rose-700 space-y-0.5">
                  {DISALLOWED_ACTIVITIES.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2.5">
                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentRules}
                    onChange={(e) => setConsentRules(e.target.checked)}
                    className="mt-0.5 accent-care-600"
                  />
                  <span>
                    <strong>Community Rules:</strong> I will use this personal account only for
                    non-commercial neighbourly exchanges (1 hour = 1 HP credit).
                  </span>
                </label>

                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentPrivacy}
                    onChange={(e) => setConsentPrivacy(e.target.checked)}
                    className="mt-0.5 accent-care-600"
                  />
                  <span>
                    <strong>Privacy Notice (PDPA):</strong> Listings show approximate location by
                    default; exact address is only shared in chat after establishing trust.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentSafety}
                    onChange={(e) => setConsentSafety(e.target.checked)}
                    className="mt-0.5 accent-care-600"
                  />
                  <span>
                    <strong>Safety Disclaimer:</strong> I understand Risk Tier 1–3 rules, enhanced
                    consent for Tier 2/3 tasks, and my responsibility to act safely.
                  </span>
                </label>
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-clementi-600" />
                <h1 className="text-lg font-extrabold text-slate-900">Quick App Walkthrough</h1>
              </div>
              <div className="space-y-3">
                <div className="p-3.5 rounded-2xl bg-clementi-50 border border-clementi-300 flex gap-3">
                  <Sparkles className="w-5 h-5 text-clementi-700 shrink-0" />
                  <div className="text-xs">
                    <p className="font-extrabold text-slate-900">1. Post Offers or Requests</p>
                    <p className="text-slate-600 mt-0.5">
                      Share what you can offer or ask for help using approved categories. Everyone
                      starts with 5.0 HP and can go down to -2.0 HP (repaid within 2 months).
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-care-50 border border-care-200 flex gap-3">
                  <MessageCircle className="w-5 h-5 text-care-700 shrink-0" />
                  <div className="text-xs">
                    <p className="font-extrabold text-slate-900">2. Chat & Arrange Safely</p>
                    <p className="text-slate-600 mt-0.5">
                      Use in-app chat templates to agree on meeting spot & time. Exact unit address
                      is only shared once both sides feel comfortable.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-pandan-50 border border-pandan-200 flex gap-3">
                  <Clock className="w-5 h-5 text-pandan-700 shrink-0" />
                  <div className="text-xs">
                    <p className="font-extrabold text-slate-900">
                      3. Record Hours (0.5h) & Confirm
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      The helper records hours in 0.5h steps. Once the receiver confirms, HP credits
                      transfer, chat locks, and you can leave a gratitude review!
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}
        </div>
      </div>

      <div className="pt-5 flex items-center gap-2.5">
        {step > 1 && (
          <button
            type="button"
            onClick={() => setStep((s) => (s === 4 ? 3 : s === 3 ? 2 : 1))}
            className="px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-bold inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
        )}

        {step === 1 && (
          <button
            type="button"
            onClick={validateStep1}
            className="flex-1 py-3 px-4 rounded-xl bg-clementi-400 hover:bg-clementi-500 text-slate-950 text-sm font-extrabold inline-flex items-center justify-center gap-1.5"
          >
            <span>Continue</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}

        {step === 2 && (
          <button
            type="button"
            onClick={() => setStep(3)}
            className="flex-1 py-3 px-4 rounded-xl bg-clementi-400 hover:bg-clementi-500 text-slate-950 text-sm font-extrabold inline-flex items-center justify-center gap-1.5"
          >
            <span>Review Consents</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}

        {step === 3 && (
          <button
            type="button"
            onClick={validateStep3}
            className="flex-1 py-3 px-4 rounded-xl bg-clementi-400 hover:bg-clementi-500 text-slate-950 text-sm font-extrabold inline-flex items-center justify-center gap-1.5"
          >
            <span>Accept & View Walkthrough</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}

        {step === 4 && (
          <button
            type="button"
            disabled={saving}
            onClick={finishOnboarding}
            className="flex-1 py-3 px-4 rounded-xl bg-care-600 hover:bg-care-700 disabled:opacity-60 text-white text-sm font-extrabold inline-flex items-center justify-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{saving ? "Activating..." : "Start Exploring Clementi Cares"}</span>
          </button>
        )}
      </div>
    </div>
  );
}
