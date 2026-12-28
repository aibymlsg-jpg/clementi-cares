"use client";

import { useState } from "react";
import { Lock, Megaphone } from "lucide-react";
import { useTimebank } from "@/context/TimebankProvider";
import { formatAgo } from "./memberFacets";
import { Badge, buttonPrimary, inputClass, Panel } from "./ui";

const TAGS = ["Community", "Orientation", "Event", "Success story", "Safety"];

export function AnnouncementsPanel() {
  const { profile, profiles, announcements, staffPostAnnouncement } = useTimebank();
  const isAdmin = profile?.role === "admin";
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tag, setTag] = useState("Community");
  const [busy, setBusy] = useState(false);

  const recipients = profiles.filter((p) => p.account_status !== "suspended").length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-extrabold text-slate-900">Announcements</h1>
        <p className="text-sm text-slate-500">
          Orientations, community events and success stories. Members get a push alert.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel title="New announcement" icon={<Megaphone className="w-4 h-4 text-care-600" />}>
          {!isAdmin ? (
            <p className="flex items-center gap-2 text-sm text-slate-500">
              <Lock className="w-4 h-4" /> Only System Admins post announcements (client decision, 8 Dec 2026).
            </p>
          ) : (
            <div className="space-y-2">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Title"
                className={inputClass}
              />
              <textarea
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Orientation dates, community events, success stories…"
                className={inputClass}
              />
              <div className="grid grid-cols-2 gap-2">
                <select value={tag} onChange={(e) => setTag(e.target.value)} className={inputClass} aria-label="Tag">
                  {TAGS.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
                <select disabled className={inputClass} aria-label="Audience">
                  <option>All members ({recipients})</option>
                </select>
              </div>
              <p className="text-xs text-slate-500">
                Sending to groups (e.g. seniors, VIP, an orientation cohort) comes once the client confirms which
                groups to allow.
              </p>
              {(title || body) && (
                <div className="rounded-xl border border-dashed border-slate-300 p-3">
                  <p className="text-[11px] font-bold uppercase text-slate-400 mb-1">Preview</p>
                  <p className="text-sm font-extrabold text-slate-900">{title || "Title"}</p>
                  <p className="text-sm text-slate-700 whitespace-pre-line">{body || "Message"}</p>
                </div>
              )}
              <button
                type="button"
                disabled={busy || !title.trim() || !body.trim()}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await staffPostAnnouncement(title, body, tag);
                    setTitle("");
                    setBody("");
                  } finally {
                    setBusy(false);
                  }
                }}
                className={`${buttonPrimary} w-full`}
              >
                Publish to {recipients} members
              </button>
            </div>
          )}
        </Panel>

        <Panel title={`Published (${announcements.length})`}>
          {announcements.length === 0 ? (
            <p className="text-sm text-slate-400">No announcements yet.</p>
          ) : (
            <ul className="space-y-3">
              {announcements.map((a) => (
                <li key={a.id} className="rounded-xl border border-slate-200 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-extrabold text-slate-900">{a.title}</p>
                    <Badge>{a.tag}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-700 whitespace-pre-line">{a.body}</p>
                  <p className="mt-1 text-xs text-slate-400">{formatAgo(a.created_at)}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
