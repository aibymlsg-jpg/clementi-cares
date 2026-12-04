import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { dispatchPendingNotifications, isPushConfigured } from "@/lib/push/server";
import { getSignedInUserId } from "@/lib/push/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Sends a test notification to the signed-in user's devices. */
export async function POST() {
  const userId = await getSignedInUserId();
  if (!userId) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });

  const admin = getSupabaseAdminClient();
  if (!admin || !isPushConfigured()) {
    return NextResponse.json({ error: "Notifications are not set up on the server yet." }, { status: 503 });
  }

  const { count } = await admin
    .from("push_subscriptions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);
  if (!count) {
    return NextResponse.json({ error: "Turn on notifications on this device first." }, { status: 409 });
  }

  const { error } = await admin.rpc("enqueue_notification", {
    p_user_id: userId,
    p_kind: "test",
    p_title: "Notifications are working 🎉",
    p_body: "You'll be told about new messages and hours to confirm.",
    p_url: "/profile",
    p_tag: "test",
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const result = await dispatchPendingNotifications();
  return NextResponse.json(result);
}
