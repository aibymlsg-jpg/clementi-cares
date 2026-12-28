# Clementi Cares (TBC): Build Roadmap

*Draft, 8 Dec 2026. Based on the [MVP Requirement Document v2](timebanking-app-specs-v2.md) and the client decisions recorded in it so far.*

This roadmap sets out how to build Clementi Cares as a **web app**. It covers the app that runs in a phone or computer browser, including adding it to the Home Screen (PWA). It does **not** cover native iOS or Android apps for the App Store or Google Play.

---

## 1. Scope

### 1.1 In scope

- A mobile-first web app for members, Community Navigators and admins (Section 2.1 of the spec).
- Everything in the MVP goals (Section 1.3.1): offering and requesting help, completing exchanges, and earning, spending, donating and tracking time credits.
- Safeguarding, disputes, announcements and admin tools (Sections 2.3.7–2.3.8).
- Privacy and data protection to Singapore PDPA expectations (Section 3.3).
- A pilot in Clementi, with the success metrics in Section 4.1.

### 1.2 Out of scope

- Native iOS and Android apps.
- The MVP non-goals in Section 1.3.2: automated or AI matching, government system integration, complex rewards, and calendar integration. These are listed as V2 candidates in [Phase 7](#phase-7-v2-candidates).

### 1.3 Decisions so far

| Decision | Date | Effect on the build |
|---|---|---|
| **Matching is on the noticeboard only.** A member taps to respond to a listing from either side: a helper responds to a Request, or a member in need responds to an Offer. No automatic dispatch, no central or AI allocation. | 8 Dec 2026 | No matching engine is needed. "Best match" sorting may stay as a browsing aid only. |
| **One admin role owns content, UI admin and membership admin.** The admin writes announcements and sends them to all members or to targeted groups (groups to be specified later). | 8 Dec 2026 | Announcements are posted by admins only. The data model must allow targeting groups later. |
| **Hosting in two stages.** Stage 1: serverless hosting to confirm all features with the project manager and client. Stage 2: develop locally in Docker, and run production testing on a cloud server using the same Docker image. | 28 Dec 2026 | See [Section 4.3](#43-hosting-in-two-stages). The database stays on hosted Supabase in both stages. |

---

## 2. Technology and Architecture

| Layer | Choice | Notes |
|---|---|---|
| Front end | **Next.js (App Router)**, React, TypeScript | Mobile-first pages under `src/app/` |
| Styling | **Tailwind CSS** | Large text and high contrast for older members |
| Back end and database | **Supabase** (Postgres, Auth, Row Level Security) | Business rules (ledger, balances, tier checks) live in the database, not only in the browser |
| Sign-in | Supabase Auth with email verification and email link | Matches the orientation QR invite flow (Section 2.3.1.2) |
| Notifications | Web Push through a service worker, queued in Postgres | Already built (see README) |
| Hosting | Stage 1: **Vercel** (serverless, Singapore region). Stage 2: **Docker** locally and on a cloud server | HTTPS is required for push alerts in both stages. See [Section 4.3](#43-hosting-in-two-stages) |
| Demo Mode | Seeded Clementi personas, no database | For workshops and design reviews |

**Main principle:** anything that affects credits, eligibility or safety must be enforced in the database through Postgres functions, constraints and Row Level Security. Checks in the browser are for convenience only, because anything in the browser can be bypassed.

---

## 3. Where the Prototype Stands

| Area | Status | Gaps to close |
|---|---|---|
| Registration, consent screens, walkthrough | Built | Confirm all required fields from Section 2.3.1.1 (email is required) |
| Orientation QR invite and email verification | Email verification built; invite **not built** | The sign-in page only has explanatory text. Needs real invite links/QR codes per orientation session and an admin view of who activated |
| Profiles and Explore Neighbours | Built | Review fields against Section 2.3.3 mock-ups |
| Offers and Requests directory, filters, statuses | Built | Tier rules when **publishing** are enforced in the database by migration `202612280002` |
| Responding to a listing (noticeboard matching) | Built | Tier eligibility when **responding** is enforced in the database by migration `202612280002` |
| Chat tied to a listing, templates, lock after completion | Built | — |
| Record hours, confirm, ledger, -2 floor | Partly built | Wrong hours cannot be edited, rejected or cancelled: a 3-day edit window is saved but never used, and X is undecided. One chat can hold several pending exchanges, and each can be confirmed even after the chat locks |
| Ratings and reviews | Built | Limited to the two people in a confirmed exchange by migration `202612280002` |
| Statements | Partly built | Full ledger list and CSV only; no monthly statement view |
| Starter credits | Built as **5.0** | **The spec says 2.** Needs confirming. Granted at sign-up, but the spec says on activation |
| Transfers | Donate-only to the Caregiver Support Pool | No daily or weekly limits; admins cannot allocate credits from the pool. Spec lists peer-to-peer transfers with limits as an option. Needs confirming |
| Suspension after 2 months below zero | Tracked, not automated | Scheduled job to restrict or suspend accounts. Suspension must also take effect first: today it only stops a member confirming hours as receiver, and "restricted" stops nothing |
| Private member data | Built | Members see only neighbours' public profile fields; contact details, mobility notes and balance are limited to the member and staff by migration `202612280002`. Full review in Phase 4 |
| Flags, disputes, ledger adjustments, audit logs | Built | Full Open → Under Review → Resolved workflow review |
| Announcements | Built, sent to all | Only admins should post; targeting groups later |
| Inactive member prompts | Admin list built | Sending the prompt; depends on the answers to questions 2–4 in Section 5.1 |
| Push notifications | Built | Needs a production HTTPS deployment |
| Admin metrics and ledger export | Partly built | All Section 4.1 metrics, including median time to match |
| Data retention settings | Not built | Section 2.1.3 and 3.3 |
| Automated tests and CI | Not built | No test script or CI workflow. `npm run lint` fails: Next 16 removed `next lint`, and there is no ESLint config |

---

## 4. Timeline: First Prototype and Testing

**Target:** a prototype on DigitalOcean for the project manager and client to review the UI and essential features within **2 weeks**, then **1 week** to act on feedback, then testing.

**Is this realistic?** Yes, for a review prototype. Most screens and flows already exist (Section 3) and the production build passes. The 3 weeks go on deployment, closing the essential gaps and polishing, not building from scratch. It is **not** enough time for the full MVP: Phases 3–5 (full safeguarding workflow, privacy review, languages, accessibility testing, pilot readiness) continue after testing starts.

### 4.1 Schedule

*Starting Wed 9 Dec 2026. Christmas Day (Fri 25 Dec) and New Year's Day (Fri 1 Jan) are public holidays in Singapore.*

| When | Milestone | Work |
|---|---|---|
| **Week 1**<br>Wed 9 – Tue 15 Dec | **Staging live (by Fri 11 Dec)**<br>Essential fixes | <ul><li>Create the Supabase staging project and apply the migrations</li><li>Deploy to DigitalOcean App Platform with HTTPS; share the link with the project manager</li><li>Seed test accounts: member, Community Navigator, admin</li><li>Enforce tier requirements in the database when **publishing** and **responding**</li><li>Only admins can post announcements; add an audience field (all members for now)</li><li>Orientation invite link and QR code</li></ul> |
| **Week 2**<br>Wed 16 – Tue 22 Dec | **Prototype ready for review (Tue 22 Dec)** | <ul><li>Admin console basics: member list, roles, restrict/suspend, announcements, ledger adjustments, ledger export</li><li>UI polish for older members: text size, tap targets, clear wording</li><li>Check both matching directions end to end (respond to a Request, respond to an Offer)</li><li>Smoke test every screen on iPhone and Android browsers</li><li>Short review guide: what to try, with which test account</li></ul> |
| **Week 3**<br>Wed 23 – Tue 29 Dec | **Feedback and fixes**<br>Test build frozen (Tue 29 Dec) | <ul><li>Review session with the project manager and client (Wed 23 Dec)</li><li>Feedback collected by Thu 24 Dec, sorted into "fix before testing" and "later"</li><li>Fix the "before testing" items (fewer working days because of Christmas)</li><li>Settle starter credits and edit window if the client has decided</li></ul> |
| **From Wed 30 Dec** | **Testing starts** | Acceptance testing on staging with staff, Community Navigators and a small group of members |

**Risks to the dates**
- **Holidays:** if feedback arrives after 24 Dec, testing moves to **Mon 4 Jan 2027**.
- **Accounts:** the DigitalOcean and Supabase accounts must exist by Wed 9 Dec, or staging slips.
- **Scope creep:** new feature requests during review go to "later" unless they block testing.

### 4.2 What the review prototype includes

| Included | Not yet (after testing starts) |
|---|---|
| Sign-up, consent screens, walkthrough | Data retention settings and PDPA review |
| Profiles and Explore Neighbours | App text in other languages |
| Offers and Requests, filters, noticeboard matching | Announcements to targeted groups |
| Chat, record and confirm hours, credits, statements | Automated suspension after 2 months below zero |
| Caregiver Support Pool donations | Full dispute workflow review |
| Flags and basic dispute queue | Inactive-member nudges sent automatically |
| Admin console basics, announcements to all members | Full Section 4.1 metrics |
| Push notifications (on HTTPS) | Automated test suite and CI (started, not complete) |
| Demo Mode for quick UI walkthroughs | |

### 4.3 Hosting in two stages

The database stays on **Supabase** (hosted) in both stages, because the app relies on Supabase sign-in and database rules. Only the web app moves.

#### Stage 1: serverless, to confirm all features

Recommended: **Vercel**, which builds Next.js from GitHub with no server to manage. Each branch gets its own preview link, so the project manager and client can check a feature before it reaches `main`. Functions run in Singapore (`vercel.json` sets region `sin1`).

1. In Vercel, import the GitHub repository. It detects Next.js; keep the default build settings.
2. Add the environment variables from `.env.example` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `PUSH_DISPATCH_SECRET`). Leaving the two Supabase variables unset runs the app in Demo Mode, which is enough for a UI-only review.
3. In Supabase → Authentication → URL Configuration, set the Site URL to the Vercel URL and add `<app URL>/auth/callback` as a redirect URL, or email verification links will fail.
4. Add the Supabase webhook for push alerts described in the README, pointing at `<app URL>/api/push/dispatch`.
5. Every push to `main` redeploys the review link; other branches get preview links.

Vercel's free Hobby plan is for non-commercial personal use. Check whether the pilot needs the Pro plan before sharing the link widely.

#### Stage 2: Docker, for development and production testing

- **Local development:** `docker compose up dev` runs the hot-reloading dev server on http://localhost:3000 with the same Node version as production. It reads `.env.local` if present, otherwise Demo Mode.
- **Production image:** the `Dockerfile` builds a small standalone Next.js server (about 300 MB, runs as a non-root user, with a health check). Test it locally with `docker compose --env-file .env.local --profile prod up --build app`.
- **Cloud server for production testing:** run the same image on a Linux server in Singapore (for example a DigitalOcean Droplet), behind a reverse proxy that provides HTTPS, such as Caddy or Nginx with Let's Encrypt. Build with the `NEXT_PUBLIC_*` values as build arguments (they are baked into the browser code) and pass the server-only secrets at run time with `--env-file`.
- Point the Supabase Site URL, redirect URL and push webhook at the server's domain, as in Stage 1.

---

## 5. Phases

Each phase lists what it delivers and how we know it is finished. Phases 2 and 3 can run in parallel once Phase 1 is done. The [3-week timeline](#4-timeline-first-prototype-and-testing) delivers the essential parts of Phases 0–2 first; the rest follows after testing starts.

### Phase 0: Foundations

**Goal:** a safe base to build on.

- Set up separate **development, staging and production** Supabase projects. Migrations are applied in order from `supabase/migrations/`, never edited by hand in the dashboard.
- Deploy staging over HTTPS: serverless first, then Docker on a cloud server (see [Section 4.3](#43-hosting-in-two-stages)).
- **Repair lint:** replace `next lint` (removed in Next 16) with ESLint and add a config.
- Add **continuous integration**: lint, type check and tests on every pull request.
- Add a test setup: unit tests for business rules, database tests for Postgres functions, and end-to-end tests for the main journeys (e.g. Playwright).
- Settle the spec mismatches in [Section 6](#6-open-decisions) before building on them (starter credits, transfers, edit window).

**Done when:** every change goes through a pull request with passing checks and is visible on staging.

### Phase 1: Core Member Journey

**Goal:** a member can join, post, respond, chat, complete an exchange and see their credits, with every rule enforced on the server.

1. **Onboarding (Sections 2.3.1–2.3.2)**
   - Invite link and QR code per orientation session; email verified on the spot activates the account.
   - Required fields, consent screens (community rules, privacy notice, safety disclaimer), and the short walkthrough.
2. **Profiles (Section 2.3.3):** skills, interests, mobility constraints, languages, availability.
3. **Listings (Sections 2.3.4, 3.1):**
   - Create Offers and Requests using the 7 categories and 36 qualifying services with their risk tiers.
   - Approximate location only; "What I can't do" checklist; Draft → Published → Paused → Closed.
   - **Enforce tier requirements in the database when publishing** (Section 3.2). *Written: migration `202612280002`.*
4. **Noticeboard matching (Section 5.2 decision):**
   - Browse, keyword search and filters (language, remote/in-person, weekday/weekend, category).
   - Tap to respond to an Offer or a Request, which opens a chat tied to the listing.
   - **Check tier eligibility when responding**, so members are not matched to services they cannot take part in. *Written: migration `202612280002`.*
5. **Chat (Section 2.3.5):** quick templates, address shared only in chat, chat locked once the exchange is complete.
6. **Exchange and credits (Section 2.3.6):**
   - Provider records hours (0.5-hour steps), receiver confirms, credits move in one database transaction.
   - Starter credits (granted on activation), -2 minimum balance and the 2-month rule, run as a scheduled job.
   - Make **suspended** and **restricted** accounts take effect when posting, responding, chatting and recording hours. Do this before the scheduled job.
   - Let the receiver reject, and the provider correct or cancel, hours that are still pending. Allow only one pending exchange per chat.
   - Edit window of X days, after which only an admin can adjust.
   - Donate to the Caregiver Support Pool with daily or weekly limits, and let admins allocate credits from it to members (and peer-to-peer transfers with daily or weekly limits, if confirmed).
7. **Statements (Section 2.3.6.4):** balance, monthly statement, exchange history, download.

**Done when:** the full journey works on staging for both directions (respond to a Request, respond to an Offer), and the ledger always balances in automated tests.

### Phase 2: Admin Console

**Goal:** one admin can run the community: content, UI admin and membership admin (Section 2.1.3).

- **Access control:** separate permissions for admins and Community Navigators. Navigators keep onboarding and dispute support; only admins post announcements, manage members and change settings.
- **Membership admin:** view and search members, see who activated at each orientation, change roles, restrict or suspend accounts, grant temporary tier access with an expiry, all recorded in the audit log.
- **Content admin (announcements):**
  - Write, preview, publish and archive announcements.
  - Audience: **all members** now. Build the data model so an announcement can later target groups. Candidate groups are tags (caregiver, senior, volunteer), language and postal area, but the client will specify them later.
  - Push alert goes only to the chosen audience.
- **UI admin:** the admin screens for configuration, such as the service catalogue, risk tiers, credit rules and the edit window, so these can change without a code release where practical.
- **Ledger:** adjustments with reason codes, system ledger export (CSV).
- **Metrics (Section 4.1):** activation after orientation, median time to first exchange, exchanges per active member, neighbours exchanged with, caregiver-relevant, repeat and intergenerational exchanges, incidents per 100 exchanges and resolution time.

**Done when:** an admin can run a week of community operations from the console without database access.

### Phase 3: Safeguarding and Communications

**Goal:** members are safe and stay engaged.

- **Flags (Section 2.3.7.1):** flag a listing, user or message, with the reasons in the spec.
- **Disputes (Section 2.3.7.2):** Open → Under Review → Resolved, with outcomes of adjusting hours, a warning or suspension.
- **Higher-risk services (Section 2.3.7.3):** enhanced consent, emergency contact and a "buddy" option for home visits, transport, childcare and heavy lifting; disallowed services blocked.
- **Engagement (Sections 2.3.7.4, 2.3.8):**
  - Monthly prompts to inactive members with suggested listings.
  - Nudges such as "Your request has no responses — broaden the time window?"
  - Gratitude notes after exchanges.
  - How these are sent depends on the open questions 2–4 in Section 5.1 (AI involvement, channels, quiet hours).

**Done when:** a test incident can be flagged, reviewed and resolved end to end, and nudges respect the agreed limits.

### Phase 4: Privacy, Accessibility and Languages

**Goal:** the app is fit for older members and meets PDPA expectations.

- **Privacy (Section 3.3):** collect only what is needed, retention periods and deletion, member data export, Row Level Security review so each role sees only what it needs. Confirm at the co-design workshop.
- **Accessibility:** large tap targets and text, simple wording, screen reader labels, tested with older members and caregivers.
- **Languages:** the app's own text in the languages the client chooses (members already record a preferred language).

**Done when:** a privacy review and an accessibility check with older members are complete and their issues fixed.

### Phase 5: Pilot Readiness

**Goal:** ready to run with real neighbours.

- User acceptance testing with seniors, caregivers, younger volunteers and Navigators.
- Production deployment, domain, backups and restore test, error monitoring and uptime alerts.
- Security review of database functions, permissions and API routes.
- Orientation kit: QR invite posters, Navigator guide, help for adding the app to the Home Screen (needed for iPhone push alerts).
- Support process: who answers members' questions and handles incidents.

**Done when:** the client signs off the acceptance tests and the first orientation session is scheduled.

### Phase 6: Pilot and Measure

**Goal:** learn from real use.

- Run orientation sessions and onboard the first members.
- Review the Section 4.1 metrics and safety incidents regularly with the client.
- Fix issues quickly; collect feedback for V2.

### Phase 7: V2 Candidates

To be decided after the pilot. None of these are in the MVP.

- Faster matching: sending Tier 1 requests to nearby helpers, Navigator allocation for seniors who do not use the app, AI-suggested matches with human approval (options B and C in Section 5.2).
- Targeted announcement groups, if not delivered earlier.
- WhatsApp, SMS or email channels, depending on question 3 in Section 5.1.
- Calendar integration.
- Integration with government systems.

---

## 6. Open Decisions

These need an answer from the client before or during the phase shown.

| # | Question | Needed by | Source |
|---|---|---|---|
| 1 | Starter credits: **2** (spec) or **5.0** (prototype)? | Testing (prototype keeps 5.0 until decided) | Section 2.3.6.3 |
| 2 | Allow peer-to-peer transfers with limits, or donate-only? | Testing (prototype stays donate-only) | Section 2.3.6.2 |
| 3 | Edit window: how many days (X) before only an admin can change an exchange? | Phase 1 | Section 2.3.6.1 |
| 4 | Which groups can announcements target? | Phase 2 (data model), later (feature) | Section 5.1, question 1 |
| 5 | May an AI agent draft or send nudges, and must a human approve each one? | Phase 3 | Section 5.1, question 2 |
| 6 | Official channels: push only, or also WhatsApp, SMS or email? | Phase 3 | Section 5.1, question 3 |
| 7 | Quiet hours and contact limits | Phase 3 | Section 5.1, question 4 |
| 8 | Which languages must the app's text support? | Phase 4 | Section 2.3.1.1 |
| 9 | Data retention periods and PDPA requirements | Phase 4 | Section 3.3 |
| 10 | Who owns the hosting (Vercel, cloud server) and Supabase accounts (project manager or client)? | Week 1 | — |
| 11 | Which cloud server provider for Stage 2 production testing (for example a DigitalOcean Droplet in Singapore)? | Stage 2 | Section 4.3 |
| 12 | **Basic repairs:** confirm Tier 3. The spec scores it 7 points (Tier 3) but labels it Tier 2. | Testing (prototype now uses Tier 3) | Section 3.1.2 |
| 13 | What should a **restricted** account be unable to do, compared with a suspended one? | Phase 1 | Section 2.3.6.3 |

---

## 7. Ways of Working

- **Spec first:** client decisions are written into `docs/timebanking-app-specs-v2.md`, then built.
- **Small pull requests** with passing checks, reviewed before merging to `main`.
- **Database changes only through new migration files**, never by editing old ones.
- **Demo Mode kept working** so the client can try changes at workshops without real data.
- **Staging before production:** every release is checked on staging first.
