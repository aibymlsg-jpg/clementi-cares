"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clock, Mail, QrCode, Sparkles } from "lucide-react";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";

export function AuthClient() {
  const router = useRouter();
  const configured = isSupabaseConfigured();

  const [authTab, setAuthTab] = useState<"signup" | "signin" | "magic">("signup");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      router.push("/onboarding");
      return;
    }

    setLoading(true);
    try {
      if (authTab === "magic") {
        const { error: otpError } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (otpError) throw otpError;
        setMessage("Verification link sent! Open it on your phone to activate your profile.");
      } else if (authTab === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName.trim() || "Neighbour" },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (signUpError) throw signUpError;
        if (data.session) {
          router.push("/onboarding");
        } else {
          setMessage("Account created! Verify your email on the spot to become an active member.");
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
        router.push("/");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#faf9f5] p-5 flex flex-col justify-center space-y-5">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Clementi Cares
      </Link>

      <div className="text-center space-y-2">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-clementi-400 text-slate-950 flex items-center justify-center shadow-md">
          <Clock className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-extrabold text-slate-900">Clementi Cares (TBC)</h1>
        <p className="text-xs text-slate-600">
          Start with <span className="font-extrabold text-care-700">5.0 Starter HP</span> · 1
          credit = 1 hour (0.5h minimum)
        </p>
      </div>

      <div className="rounded-2xl bg-care-50 border border-care-200 p-3.5 text-xs text-care-900 flex items-start gap-2.5">
        <QrCode className="w-5 h-5 text-care-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">Orientation QR Invite Flow</p>
          <p className="text-[11px] text-care-800 mt-0.5">
            Verify your email on the spot during orientation to activate your personal account and
            start exchanging hours.
          </p>
        </div>
      </div>

      {!configured && (
        <div className="rounded-2xl bg-clementi-100 border border-clementi-400 p-4 text-xs text-slate-900 space-y-2">
          <div className="flex items-center gap-1.5 font-extrabold">
            <Sparkles className="w-4 h-4 text-clementi-700" />
            Local Demo Mode Active
          </div>
          <p className="text-[11px] leading-relaxed">
            Supabase keys are not configured yet. You can preview the orientation onboarding,
            consents, and walkthrough right now.
          </p>
          <Link
            href="/onboarding"
            className="inline-block bg-slate-900 text-clementi-300 font-bold px-3.5 py-2 rounded-xl"
          >
            Preview Registration & Walkthrough →
          </Link>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-soft space-y-4">
        <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
          {(
            [
              { id: "signup", label: "Join" },
              { id: "signin", label: "Sign In" },
              { id: "magic", label: "Email Link" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setAuthTab(t.id);
                setError(null);
                setMessage(null);
              }}
              className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                authTab === t.id ? "bg-clementi-400 text-slate-950 shadow-sm" : "text-slate-600"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {authTab === "signup" && (
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Name / Preferred Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. May Fern"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="neighbour@clementi.sg"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
            />
          </div>

          {authTab !== "magic" && (
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}
          {message && (
            <div className="rounded-xl bg-pandan-50 border border-pandan-200 px-3 py-2 text-xs text-pandan-800 font-medium">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !configured}
            className="w-full py-3 px-4 rounded-xl bg-clementi-400 hover:bg-clementi-500 disabled:opacity-50 text-slate-950 text-sm font-extrabold flex items-center justify-center gap-2"
          >
            <Mail className="w-4 h-4" />
            <span>
              {loading
                ? "Please wait..."
                : authTab === "magic"
                ? "Send Email Verification Link"
                : authTab === "signup"
                ? "Verify & Join (+5.0 HP)"
                : "Sign In"}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
