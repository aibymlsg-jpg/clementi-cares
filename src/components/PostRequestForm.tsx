"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Lock, Send, ShieldAlert } from "lucide-react";
import { useTimebank } from "@/context/TimebankProvider";
import {
  evaluateTierQualification,
  getServiceDefinition,
  getServicesForCategory,
  RISK_TIER_META,
  SERVICE_CATEGORIES_META,
} from "@/lib/clementi/catalog";
import {
  AVAILABILITY_WINDOWS,
  LANGUAGES_LIST,
  WHAT_I_CANT_DO_OPTIONS,
} from "@/lib/constants";
import type { ListingType, LocationType, ServiceCategory } from "@/lib/types";

export function PostRequestForm() {
  const router = useRouter();
  const { profile, isAuthenticated, publishListing } = useTimebank();

  const [listingType, setListingType] = useState<ListingType>("offer");
  const [category, setCategory] = useState<ServiceCategory>("Skills Sharing");
  const [serviceName, setServiceName] = useState<string>(
    getServicesForCategory("Skills Sharing")[0].service
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [specialReq, setSpecialReq] = useState("");
  const [whatICantDo, setWhatICantDo] = useState<string[]>([
    "No medical or clinical procedures",
  ]);
  const [hours, setHours] = useState<number>(1.0);
  const [scheduleWindow, setScheduleWindow] = useState("Weekends · Mornings");
  const [locationType, setLocationType] = useState<LocationType>("public");
  const [approxLocation, setApproxLocation] = useState("Near Clementi MRT");
  const [languages, setLanguages] = useState<string[]>(
    profile?.languages_spoken?.length ? profile.languages_spoken : ["English"]
  );
  const [itemSharingRules, setItemSharingRules] = useState(
    "Only lending low-value, non-sentimental items. Free lending. Open to 4★+ members."
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isAuthenticated || !profile) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-600">
        Please sign in to create an Offer or Request.
      </div>
    );
  }

  const servicesInCat = getServicesForCategory(category);
  const serviceDef = getServiceDefinition(category, serviceName);
  const tierMeta = RISK_TIER_META[serviceDef.tier];
  const qualification = evaluateTierQualification(
    profile,
    serviceDef.tier,
    listingType === "offer"
  );

  const handleCategoryChange = (nextCat: ServiceCategory) => {
    setCategory(nextCat);
    const list = getServicesForCategory(nextCat);
    if (list[0]) {
      setServiceName(list[0].service);
      setLocationType(list[0].defaultLocationType);
    }
  };

  const handleServiceChange = (nextSvc: string) => {
    setServiceName(nextSvc);
    const def = getServiceDefinition(category, nextSvc);
    setLocationType(def.defaultLocationType);
  };

  const toggleCantDo = (item: string) => {
    setWhatICantDo((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const toggleLang = (lang: string) => {
    setLanguages((prev) =>
      prev.includes(lang) ? prev.filter((x) => x !== lang) : [...prev, lang]
    );
  };

  const submitWithStatus = async (status: "draft" | "published") => {
    setError(null);
    if (title.trim().length < 3) {
      setError("Please describe your offer/request (at least 3 characters).");
      return;
    }
    if (status === "published" && !qualification.allowed) {
      setError(`Tier ${serviceDef.tier} requirement not met: ${qualification.reasons.join("; ")}`);
      return;
    }

    setSubmitting(true);
    try {
      await publishListing({
        listing_type: listingType,
        category,
        service_name: serviceName,
        title,
        description,
        what_i_cant_do: whatICantDo,
        special_requirements: specialReq,
        estimated_hours: hours,
        schedule_window: scheduleWindow,
        location_type: locationType,
        approx_location:
          locationType === "remote" ? "Remote / Online" : approxLocation || "Near Clementi MRT",
        planning_area: profile.planning_area || "Clementi",
        nearest_mrt: profile.nearest_mrt || "Clementi",
        languages: languages.length ? languages : ["English"],
        item_sharing_rules: category === "Item Sharing" ? itemSharingRules : "",
        status,
      });
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save listing.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl border border-slate-200 p-4 shadow-soft space-y-4">
        {/* Offer vs Request Switch matching Mockup 4 */}
        <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setListingType("offer")}
            className={`py-2.5 rounded-lg text-xs font-extrabold uppercase tracking-wide ${
              listingType === "offer"
                ? "bg-clementi-400 text-slate-950 shadow-sm"
                : "text-slate-600"
            }`}
          >
            Make Offer
          </button>
          <button
            type="button"
            onClick={() => setListingType("request")}
            className={`py-2.5 rounded-lg text-xs font-extrabold uppercase tracking-wide ${
              listingType === "request"
                ? "bg-care-600 text-white shadow-sm"
                : "text-slate-600"
            }`}
          >
            Make Request
          </button>
        </div>

        {/* Approved Category & Service Dropdowns */}
        <div className="space-y-2.5">
          <div className="space-y-1">
            <label className="text-xs font-extrabold text-slate-700">
              Approved Category
            </label>
            <select
              value={category}
              onChange={(e) => handleCategoryChange(e.target.value as ServiceCategory)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-900"
            >
              {SERVICE_CATEGORIES_META.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-extrabold text-slate-700">Service</label>
            <select
              value={serviceName}
              onChange={(e) => handleServiceChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-care-800"
            >
              {servicesInCat.map((s) => (
                <option key={s.service} value={s.service}>
                  {s.service} (Tier {s.tier})
                </option>
              ))}
            </select>
          </div>

          {/* Risk Tier & Qualification Info */}
          <div className={`rounded-xl border p-3 text-xs space-y-1 ${tierMeta.badgeClass}`}>
            <div className="flex items-center justify-between font-extrabold">
              <span>{tierMeta.label}</span>
              <span className="text-[10px]">Risk matrix: {serviceDef.pointsBreakdown}</span>
            </div>
            <p className="text-[11px]">{serviceDef.riskNotes}</p>
          </div>

          {!qualification.allowed && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 space-y-1">
              <div className="flex items-center gap-1.5 font-extrabold">
                <Lock className="w-4 h-4 shrink-0" />
                Qualification Required to Publish Tier {serviceDef.tier}
              </div>
              <p className="text-[11px]">{qualification.reasons.join(" · ")}</p>
              <p className="text-[10px] text-rose-600">
                An Admin can grant a temporary Tier {serviceDef.tier} override if you were vetted at
                orientation.
              </p>
            </div>
          )}

          {qualification.allowed && qualification.usingAdminOverride && (
            <div className="rounded-xl bg-care-50 border border-care-200 px-3 py-2 text-[11px] font-semibold text-care-900">
              ✓ Unlocked via Admin temporary Tier {qualification.effectiveMaxTier} override.
            </div>
          )}
        </div>

        {/* Item Sharing Special Prompt (Section 3.1.2) */}
        {category === "Item Sharing" && (
          <div className="rounded-xl bg-teal-50 border border-teal-200 p-3 space-y-1.5">
            <p className="text-[11px] font-extrabold text-teal-900 flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" />
              Item Sharing Policy
            </p>
            <p className="text-[11px] text-teal-800">
              Only lend low-value, non-sentimental items. All lending is free. You may state a cash
              deposit or 4★+ borrower requirement below:
            </p>
            <input
              type="text"
              value={itemSharingRules}
              onChange={(e) => setItemSharingRules(e.target.value)}
              className="w-full rounded-lg border border-teal-300 bg-white px-2.5 py-1.5 text-xs"
            />
          </div>
        )}

        {/* Title & Details */}
        <div className="space-y-1">
          <label className="text-xs font-extrabold text-slate-700">
            What is it? (Clear scope) *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              listingType === "offer"
                ? "e.g., Cooking herbal soup & lunch chat"
                : "e.g., Need help setting up chairs at RC"
            }
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700">
            Details & Special Requirements
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Share helpful context (e.g., bring walking stick, allergy notes)..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={specialReq}
            onChange={(e) => setSpecialReq(e.target.value)}
            placeholder="Optional special requirements (e.g., Mandarin speaker preferred)"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
          />
        </div>

        {/* "What I can't do" checklist (Section 3.1.2) */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">
            &quot;What I can&apos;t do&quot; Scope Boundaries
          </label>
          <div className="flex flex-wrap gap-1.5">
            {WHAT_I_CANT_DO_OPTIONS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => toggleCantDo(item)}
                className={`text-[10px] font-semibold px-2.5 py-1 rounded-full border ${
                  whatICantDo.includes(item)
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 text-slate-600 border-slate-200"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {/* Time Estimate (0.5h steps) & Schedule */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">
            Time Estimate (1 credit = 1 hour, 0.5h min)
          </label>
          <div className="grid grid-cols-6 gap-1.5">
            {[0.5, 1.0, 1.5, 2.0, 2.5, 3.0].map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setHours(h)}
                className={`py-2 rounded-xl text-xs font-bold border ${
                  hours === h
                    ? "bg-clementi-400 text-slate-950 border-clementi-500"
                    : "bg-white text-slate-700 border-slate-200"
                }`}
              >
                {h.toFixed(1)}h
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Schedule Window</label>
            <select
              value={scheduleWindow}
              onChange={(e) => setScheduleWindow(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            >
              {AVAILABILITY_WINDOWS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
              <option value="Weekdays · Mornings">Weekdays · Mornings</option>
              <option value="Weekends · Mornings">Weekends · Mornings</option>
              <option value="Weekdays · Evenings">Weekdays · Evenings</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Location Type</label>
            <select
              value={locationType}
              onChange={(e) => setLocationType(e.target.value as LocationType)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            >
              <option value="public">Public Place</option>
              <option value="home">Home Visit</option>
              <option value="remote">Remote / Online</option>
            </select>
          </div>
        </div>

        {/* Approximate Location Guard (Section 2.3.4.1 & 3.3) */}
        {locationType !== "remote" && (
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">
              Approximate Location (Never post exact unit number here)
            </label>
            <input
              type="text"
              value={approxLocation}
              onChange={(e) => setApproxLocation(e.target.value)}
              placeholder="e.g., Clementi Ave 3 / Clementi CC"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            />
            <p className="text-[10px] text-amber-700 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              Share exact block/address only via In-App Chat after confirming trust.
            </p>
          </div>
        )}

        {/* Languages */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700">Languages</label>
          <div className="flex flex-wrap gap-1">
            {LANGUAGES_LIST.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => toggleLang(l)}
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
                  languages.includes(l)
                    ? "bg-care-600 text-white border-care-600"
                    : "bg-slate-50 text-slate-600 border-slate-200"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            disabled={submitting}
            onClick={() => submitWithStatus("draft")}
            className="px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-bold"
          >
            Save Draft
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => submitWithStatus("published")}
            className="flex-1 py-3 px-4 rounded-xl bg-clementi-400 hover:bg-clementi-500 text-slate-950 text-sm font-extrabold uppercase tracking-wide flex items-center justify-center gap-2 shadow-sm"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? "Publishing..." : `Publish ${listingType}`}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
