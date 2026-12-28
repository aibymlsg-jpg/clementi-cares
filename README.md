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
4. **Noticeboard Matching, Directory & Explore Profiles**
   - **Matching is member-driven on the noticeboard** (client decision, 8 Dec 2026; see spec Section 5.2). A match happens only when a member actively taps to respond to a listing, from either side:
     - **Demand side:** a member posts a **Request**, and a helper taps to respond to it.
     - **Supply side:** a member posts an **Offer**, and a neighbour who needs help taps to respond to it.
   - There is **no automatic dispatch** to helpers and **no central or AI allocation** in the prototype; these remain possible V2 features.
   - **Dual Offers & Requests Directory** (`Draft / Published / Paused / Closed`) with category, language, setting (`public` / `home` / `remote`) and weekday/weekend filters.
   - **"Best match" sorting** (`src/lib/matching/engine.ts`) ranks listings by topic, proximity, language and schedule fit and shows a relevance score. It only helps members browse; it never creates a match by itself.
   - **Explore Neighbours** (`/explore`) with profile detail modals showing tenure, star ratings, Offers vs Requests bar counts, and reviews.
   - **7 Approved Categories & 36 Qualifying Services** with **Tier 1 / 2 / 3 Risk Matrix** & `"What I can't do"` scope boundaries (`src/lib/clementi/catalog.ts`).
5. **In-App Chat, Record Hours & Safeguarding**
   - Listing-tied chat (`/exchanges`) with quick reply templates, approximate-address privacy guard, **`±0.5h` Record Hours** confirmation flow, **automatic chat lock** after completion, and **Gratitude Reviews**.
   - Flagging/reporting (`unsafe`, `spam`, `inappropriate`, `no-show`, `boundary_violation`, `hours_disagreement`), Navigator/Admin Dispute Queue, Inactive Member Nudges, and Announcements (`/admin`).
   - **Announcements:** an admin owns announcement content (client decision, 8 Dec 2026). The same admin also handles UI admin and membership admin. Planned: send to all members or to targeted groups, with the groups to be specified later. The prototype currently sends every announcement to all members.

## Local Setup

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck  # optional: TypeScript check
```

- **Demo Mode:** leave `.env.local` unset to explore the app with pre-seeded Clementi personas (no Supabase needed).
- **Supabase:** copy `.env.example` to `.env.local`, fill in your project keys, then apply the migrations in `supabase/migrations/` in order:
  1. `202611270001_init_kampung_timebank.sql` (core schema, ledger, roles)
  2. `202612040001_push_notifications.sql` (push notifications, see below)
  3. `202612280001_admin_member_management.sql` (VIP, staff groups, audited member changes)
  4. `202612280002_security_hardening.sql` (tier rules, private profile data, review and chat checks). On a live site, deploy the app **before** applying this one; older app versions cannot load profiles after it.

### Docker

```bash
docker compose up dev                                            # dev server in Docker, http://localhost:3000
docker compose --env-file .env.local --profile prod up --build app  # production image, as on the cloud server
```

Hosting runs in two stages: serverless (Vercel) to confirm features, then Docker on a cloud server for
production testing. See the roadmap, [Section 4.3](docs/roadmap.md#43-hosting-in-two-stages).

## Admin Console (`/admin`)

For System Admins and Community Navigators, with a wide desktop layout that also works on phones.

- **Members:** browse by **status** (active, restricted, suspended, registration incomplete, inactive,
  negative balance), **privilege** (role, risk tier, temporary tier access), **segment** (seniors,
  caregivers, volunteers, youth helpers), **VIP**, and staff-assigned **groups** (orientation cohorts,
  residents' committees). Search, sort, CSV export, a detail panel per member, and bulk actions.
- Only admins change role, status, VIP or groups, always with a reason saved to the audit log
  (`admin_update_member`). Admins cannot remove their own admin role or restrict themselves.
- **Overview** (what needs attention), **Safeguarding**, **Credits & tiers**, **Announcements**
  (admins only) and the **Audit log**.

## Documentation

- Product specification and open questions for the owner: [`docs/timebanking-app-specs-v2.md`](docs/timebanking-app-specs-v2.md)
- Build roadmap (web app, phases and open decisions): [`docs/roadmap.md`](docs/roadmap.md)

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
