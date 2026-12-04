import { NextResponse } from "next/server";
import { dispatchPendingNotifications } from "@/lib/push/server";
import { getSignedInUserId, hasDispatchSecret } from "@/lib/push/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Flushes the notification queue. Safe to call often: it only delivers rows that database
 * triggers already queued, each exactly once.
 *
 * Callers:
 *   - the app itself, right after a user action (signed-in session cookie) → instant delivery
 *   - a Supabase Database Webhook on notification_queue INSERT, or a cron job
 *     (Authorization: Bearer $PUSH_DISPATCH_SECRET) → backstop if the app call is missed
 */
export async function POST(request: Request) {
  if (!hasDispatchSecret(request) && !(await getSignedInUserId())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await dispatchPendingNotifications();
    return NextResponse.json(result, { status: result.configured ? 200 : 503 });
  } catch (err) {
    console.error("[push] dispatch failed", err);
    return NextResponse.json({ error: "Dispatch failed" }, { status: 500 });
  }
}

// Vercel Cron and some schedulers use GET.
export const GET = POST;
