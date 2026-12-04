import { sendNotification, WebPushError } from "web-push";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/** SERVER ONLY. Delivers queued notifications (public.notification_queue) via Web Push. */

const MAX_ATTEMPTS = 3;
const BATCH_SIZE = 50;
const MAX_BATCHES_PER_RUN = 10;

interface QueuedNotification {
  id: string;
  user_id: string;
  kind: string;
  title: string;
  body: string;
  url: string;
  tag: string | null;
  attempts: number;
  created_at: string;
}

interface StoredSubscription {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface DispatchResult {
  configured: boolean;
  sent: number;
  failed: number;
  retrying: number;
  skipped: number;
  removedSubscriptions: number;
}

function getVapidDetails() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return null;
  return { publicKey, privateKey, subject };
}

export function isPushConfigured(): boolean {
  return Boolean(getVapidDetails() && getSupabaseAdminClient());
}

/** Chat and exchange alerts are time-sensitive; announcements can wait for the phone to wake. */
function deliveryOptions(kind: string) {
  const urgent = kind !== "announcement";
  return {
    TTL: urgent ? 24 * 60 * 60 : 3 * 24 * 60 * 60,
    urgency: (urgent ? "high" : "normal") as "high" | "normal",
    timeout: 10_000,
  };
}

async function deliverBatch(
  admin: SupabaseClient,
  batch: QueuedNotification[],
  vapidDetails: NonNullable<ReturnType<typeof getVapidDetails>>,
  result: DispatchResult
) {
  const userIds = [...new Set(batch.map((n) => n.user_id))];
  const { data: subs, error } = await admin
    .from("push_subscriptions")
    .select("id, user_id, endpoint, p256dh, auth")
    .in("user_id", userIds);
  if (error) throw new Error(`Loading subscriptions failed: ${error.message}`);

  const byUser = new Map<string, StoredSubscription[]>();
  for (const s of (subs ?? []) as StoredSubscription[]) {
    byUser.set(s.user_id, [...(byUser.get(s.user_id) ?? []), s]);
  }

  const deadSubscriptionIds = new Set<string>();

  // Same-tag alerts replace each other on the phone, so each member's notifications must arrive
  // in the order they happened. Different members are still delivered in parallel.
  const queueByUser = new Map<string, QueuedNotification[]>();
  // UPDATE ... RETURNING does not guarantee row order, so sort explicitly.
  const ordered = [...batch].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  for (const n of ordered) queueByUser.set(n.user_id, [...(queueByUser.get(n.user_id) ?? []), n]);

  const deliverOne = async (n: QueuedNotification) => {
    const targets = (byUser.get(n.user_id) ?? []).filter((s) => !deadSubscriptionIds.has(s.id));
    if (targets.length === 0) {
      result.skipped++;
      await admin.from("notification_queue").update({ status: "skipped" }).eq("id", n.id);
      return;
    }

    const payload = JSON.stringify({ title: n.title, body: n.body, url: n.url, tag: n.tag ?? undefined });
    const outcomes = await Promise.allSettled(
      targets.map((s) =>
        sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
          ...deliveryOptions(n.kind),
          vapidDetails,
        })
      )
    );

    let delivered = false;
    const errors: string[] = [];
    outcomes.forEach((o, i) => {
      if (o.status === "fulfilled") {
        delivered = true;
        return;
      }
      const err = o.reason;
      // 404/410: the browser unsubscribed or the app was removed — forget this device.
      if (err instanceof WebPushError && (err.statusCode === 404 || err.statusCode === 410)) {
        deadSubscriptionIds.add(targets[i].id);
      } else {
        errors.push(err instanceof Error ? err.message : String(err));
      }
    });

    if (delivered) {
      result.sent++;
      await admin
        .from("notification_queue")
        .update({ status: "sent", sent_at: new Date().toISOString(), last_error: null })
        .eq("id", n.id);
    } else if (errors.length > 0 && n.attempts < MAX_ATTEMPTS) {
      result.retrying++;
      await admin
        .from("notification_queue")
        .update({ status: "pending", last_error: errors.join("; ").slice(0, 500) })
        .eq("id", n.id);
    } else {
      result.failed++;
      await admin
        .from("notification_queue")
        .update({
          status: "failed",
          last_error: (errors.join("; ") || "All devices unsubscribed").slice(0, 500),
        })
        .eq("id", n.id);
    }
  };

  await Promise.all(
    [...queueByUser.values()].map(async (userQueue) => {
      for (const n of userQueue) await deliverOne(n);
    })
  );

  if (deadSubscriptionIds.size > 0) {
    await admin.from("push_subscriptions").delete().in("id", [...deadSubscriptionIds]);
    result.removedSubscriptions += deadSubscriptionIds.size;
  }
}

/** Claims and delivers pending notifications until the queue is empty (bounded per run). */
export async function dispatchPendingNotifications(): Promise<DispatchResult> {
  const result: DispatchResult = {
    configured: false,
    sent: 0,
    failed: 0,
    retrying: 0,
    skipped: 0,
    removedSubscriptions: 0,
  };
  const admin = getSupabaseAdminClient();
  const vapidDetails = getVapidDetails();
  if (!admin || !vapidDetails) return result;
  result.configured = true;

  for (let i = 0; i < MAX_BATCHES_PER_RUN; i++) {
    const { data, error } = await admin.rpc("claim_notification_batch", { p_limit: BATCH_SIZE });
    if (error) throw new Error(`Claiming notifications failed: ${error.message}`);
    const batch = (data ?? []) as QueuedNotification[];
    if (batch.length === 0) break;
    await deliverBatch(admin, batch, vapidDetails, result);
    if (batch.length < BATCH_SIZE) break;
  }
  return result;
}
