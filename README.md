# Clementi Cares (TBC)

A mobile-first, PWA-ready intergenerational neighbourhood timebanking platform for **Clementi, Singapore**, built with **Next.js (App Router)**, **Tailwind CSS**, and **Supabase**.

## Key Implemented Capabilities (MVP v2)

1. **Roles & Governance**
   - **Member** (personal accounts only), **Volunteer / Community Navigator**, and **System Admin**.
   - **Admin Temporary Tier Override:** Admins can grant temporary Tier 2 or Tier 3 access with expiry & audit log (`admin_grant_temporary_tier`).
2. **Credits & Ledger (`1 HP Credit = 1 Hour`, `0.5h` min unit)**
   - **5.0 Starter HP** provisioned automatically on signup (`handle_new_user`).
   - **-2.0 HP Minimum Balance** allowed with **2-month repayment tracking** (`negative_balance_since`, `repayment_due_at`).
   - **Caregiver Support Pool (Donate-Only):** Peer-to-peer transfers are disabled at MVP; members can donate surplus HP to the community Caregiver Support Pool (`donate_to_caregiver_pool`).
   - Personal monthly statements + CSV export & audited Admin ledger adjustments (`admin_adjust_hp_balance`).
3. **Onboarding, Consent & Walkthrough**
   - Registration capturing name, SG mobile, postal code, preferred language, emergency contact, caregiver/senior/volunteer tags, skills, interests, mobility constraints, and availability.
   - Mandatory Community Rules, PDPA Privacy Notice, and Safety Disclaimer consent screens + interactive 3-step App Walkthrough.
4. **Community Directory, Explore Profiles & Smart Matching**
   - **Dual Offers & Requests Directory** (`Draft / Published / Paused / Closed`) with category, language, setting (`public` / `home` / `remote`), weekday/weekend filters, and **Automated Smart Matching Engine** (`src/lib/matching/engine.ts`).
   - **Explore Neighbours** (`/explore`) with profile detail modals showing tenure, star ratings, Offers vs Requests bar counts, and reviews.
   - **7 Approved Categories & 37 Qualifying Services** with **Tier 1 / 2 / 3 Risk Matrix** & `"What I can't do"` scope boundaries (`src/lib/clementi/catalog.ts`).
5. **In-App Chat, Record Hours & Safeguarding**
   - Listing-tied chat (`/exchanges`) with quick reply templates, approximate-address privacy guard, **`±0.5h` Record Hours** confirmation flow, **automatic chat lock** after completion, and **Gratitude Reviews**.
   - Flagging/reporting (`unsafe`, `spam`, `inappropriate`, `no-show`, `boundary_violation`, `hours_disagreement`), Navigator/Admin Dispute Queue, Inactive Member Nudges, and Announcements (`/admin`).

## Local Setup

```bash
cd /Users/yeeyuanng/.gemini/antigravity/scratch/kampung-timebank
npm install
npm run dev
```

Apply `supabase/migrations/202611270001_init_kampung_timebank.sql` to your Supabase project and copy `.env.example` to `.env.local` (or leave `.env.local` unset to explore Demo Mode with pre-seeded Clementi personas).

## Push Notifications (iOS & Android)

Members get alerts when a neighbour messages them, someone responds to their listing, hours are
waiting for their confirmation, they earn HP, or staff post an announcement. Members turn them on
per device from **Profile → Notifications on this phone**. On iPhone this only works after the app
is added to the Home Screen (iOS 16.4+), so Community Navigators can help with that at orientation.

**How it works**

1. Database triggers (`supabase/migrations/202612040001_push_notifications.sql`) write each alert to
   `notification_queue` in the same transaction as the event. Browsers cannot read or write the queue.
2. `POST /api/push/dispatch` claims queued rows and sends them with Web Push. The app calls it right
   after each action, so alerts arrive within seconds.
3. Lock-screen text says *who* and *which listing*, never chat content (addresses are shared in chat).
4. Signing out removes the device's subscription, so a shared phone stops receiving the last member's alerts.

**Setup (one time)**

1. Apply `supabase/migrations/202612040001_push_notifications.sql`.
2. Run `npm run vapid` and put the keys in `.env.local` along with `SUPABASE_SERVICE_ROLE_KEY`,
   `VAPID_SUBJECT` and `PUSH_DISPATCH_SECRET` (see `.env.example`). Keep the same VAPID keys forever:
   changing them silently breaks every existing subscription.
3. **Recommended backstop:** in Supabase → Database → Webhooks, add a webhook on `INSERT` into
   `notification_queue` that `POST`s to `https://<your-domain>/api/push/dispatch` with header
   `Authorization: Bearer <PUSH_DISPATCH_SECRET>`. This delivers alerts even if the user closed the app
   before the in-app call ran. A cron job hitting the same URL also works.

Push only works in a production build over HTTPS (`npm run build && npm start`, or a deployment);
the service worker is disabled in `npm run dev`. Other trusted senders (e.g. scheduled inactive-member
nudges or an AI agent) should call `public.enqueue_notification()` from server code with the service role.
