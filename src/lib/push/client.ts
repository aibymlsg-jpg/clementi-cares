"use client";

import type { SupabaseClient } from "@supabase/supabase-js";

/** Browser-side helpers for Web Push. */

export type PushSupport = "supported" | "unsupported" | "ios-needs-install";

function isIos(): boolean {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function getPushSupport(): PushSupport {
  if (typeof window === "undefined") return "unsupported";
  // iOS only exposes Web Push to apps added to the Home Screen (iOS 16.4+).
  if (isIos() && !isStandalone()) return "ios-needs-install";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return "unsupported";
  }
  return "supported";
}

async function getRegistration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration("/");
  if (!existing) await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  return navigator.serviceWorker.ready;
}

export async function getCurrentSubscription(): Promise<PushSubscription | null> {
  if (getPushSupport() !== "supported") return null;
  const reg = await navigator.serviceWorker.getRegistration("/");
  return reg ? reg.pushManager.getSubscription() : null;
}

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/**
 * Asks permission (must be called from a tap/click), subscribes this device and saves it for
 * the signed-in user. Returns the resulting permission state.
 */
export async function enablePush(supabase: SupabaseClient): Promise<NotificationPermission> {
  const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!vapidKey) throw new Error("Notifications are not set up yet (missing VAPID public key).");

  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission;

  const reg = await getRegistration();
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidKey),
    }));

  const json = sub.toJSON();
  const { error } = await supabase.rpc("register_push_subscription", {
    p_endpoint: sub.endpoint,
    p_p256dh: json.keys?.p256dh ?? "",
    p_auth: json.keys?.auth ?? "",
    p_user_agent: navigator.userAgent,
  });
  if (error) {
    await sub.unsubscribe().catch(() => undefined);
    throw new Error(error.message);
  }
  return permission;
}

/** Removes this device's subscription (server first, while still signed in, then the browser). */
export async function disablePush(supabase: SupabaseClient | null): Promise<void> {
  const sub = await getCurrentSubscription().catch(() => null);
  if (!sub) return;
  if (supabase) {
    await supabase.rpc("unregister_push_subscription", { p_endpoint: sub.endpoint });
  }
  await sub.unsubscribe().catch(() => undefined);
}

/** Ask the server to deliver anything just queued by the database. Fire-and-forget. */
export function kickNotificationDispatch(): void {
  fetch("/api/push/dispatch", { method: "POST", keepalive: true }).catch(() => undefined);
}

/** Demo mode: show a local notification so the experience can be previewed without a server. */
export async function showLocalPreview(): Promise<NotificationPermission> {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission;
  const reg = await getRegistration();
  await reg.showNotification("New message from Mdm Tan", {
    body: 'About "Help with grocery shopping". Tap to read and reply.',
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-maskable-192.png",
    tag: "demo-preview",
    data: { url: "/exchanges" },
  });
  return permission;
}
