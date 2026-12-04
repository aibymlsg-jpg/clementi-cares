import { timingSafeEqual } from "node:crypto";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** SERVER ONLY. True if the request carries the dispatch secret (cron / DB webhook / agent). */
export function hasDispatchSecret(request: Request): boolean {
  const secret = process.env.PUSH_DISPATCH_SECRET;
  const header = request.headers.get("authorization") ?? "";
  if (!secret || !header.startsWith("Bearer ")) return false;
  const given = Buffer.from(header.slice("Bearer ".length));
  const expected = Buffer.from(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** SERVER ONLY. The signed-in user's id from the session cookie, or null. */
export async function getSignedInUserId(): Promise<string | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}
