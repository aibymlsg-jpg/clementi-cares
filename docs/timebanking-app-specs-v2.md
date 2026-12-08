<!-- Converted from public/Timebanking App Specs Doc (v2)_26 Nov26.docx with pandoc 3.9.
     Content is unchanged from the source document. -->

**MVP Requirement Document (v2 – 26 Nov 2026):**

**Timebanking Platform for Intergenerational Care in Clementi**

# 1. Product Overview

## 1.1 App Name

Clementi Cares *(TBC)*

## 1.2 What The App Is

A hyper-local timebanking platform that helps neighbours exchange practical and social support using **time credits** (1 hour **given** = 1 time credit **earned**; 1 time credit **spent** = 1 hour **received**), with the goal of:

- Reducing social isolation among older adults

- Encouraging micro-volunteerism among younger adults

- Building neighbourhood social infrastructure through reciprocity

This follows common timebank mechanics used by networks like **hOurworld**, where members **post offers/requests**, **arrange an exchange**, and **record hours in a shared system**. 

### 1.2.1 What The App Is Not

- Not a cash marketplace or gig platform

- Not barter (time is the unit of value) 

- Not a medical/clinical care platform

## 1.3 Development Goals

### 1.3.1 MVP Goals

- Enable members to **offer** help, **request** help, and **complete exchanges**.

- Provide a trustworthy mechanism to **earn, spend, transfer/donate, and track** time credits.

- Support “micro-volunteering” and neighbourly reciprocity with low friction.

### 1.3.2 MVP Non-Goals

- Automated matching/AI recommendations (can be a V2 feature). Confirmed by the client on 8 Dec 2026: the prototype matches only on the noticeboard, where members tap to respond to an offer or a request (see Section 5.2).

- Full integration with government systems (evaluate later)

- Complex rewards/points (keep “time as currency” simple)

- Integration with calendar app (can be a V2 feature)

# 2. App Features

## 2.1 User Roles

### 2.1.1 Member (default role)

- Can create profile, post offers/requests, message, confirm exchanges, view balance/statement.

- Accounts should be personal (no organisational accounts)

### 2.1.2 Volunteer/Community Navigator (trusted helper role)

- Helps onboard seniors/caregivers, supports scheduling, assists with logging, can mediate disputes.

### 2.1.3 System Admin (internal research team and AIBYML team)

- Configuration, audit logs, access control, data retention settings.

- One admin role covers three areas (client decision, 8 Dec 2026):

  - **Content admin:** owns announcements to members, sent to all members or to targeted groups (groups to be specified later).

  - **UI admin:** the usual admin screens in the app.

  - **Membership admin:** managing members and their accounts.

## 2.2 Core Concepts and Definitions

**Time Credit**

- Standard unit: **1 credit = 1 hour** (smallest unit is 0.5h / 30 mins).

- Principle: everyone’s hour is valued equally. 

**Offer**: A service a member is willing to provide.

**Request**: A service a member needs.

**Exchange**: A completed service interaction that results in credit movement.

**Ledger**: The system-of-record that tracks all earned/spent/adjusted credits; members can view their personal statements (common in hOurworld-based timebanks). 

## 2.3 User Journey

### 2.3.1 Onboarding and Membership

#### 2.3.1.1 Registration

- Required: name (or preferred name), mobile, email, postal code (for locality), preferred language, emergency contact (optional), caregiver/senior/volunteer tags (optional).

- Consent screens: community rules (e.g. app should be used for personal needs), privacy notice, safety disclaimer.

#### 2.3.1.2 Application workflow

- At the scheduled orientation sessions, interested applicants will be invited to create a profile through a general invitation link accessible via QR code → Applicants verify their email addresses on the spot → They become approved/active users

### 2.3.2 App Walkthrough

- Short tutorial on basic functions, i.e. making offers and requests and arranging for exchanges

### 2.3.3 Profiles and Exploration

> Profile fields: skills, interests, mobility constraints, languages spoken, typical availability.

<img src="timebanking-app-specs-v2/media/image1.png" style="width:3.16765in;height:5.05359in" />

<img src="timebanking-app-specs-v2/media/image2.png" style="width:5.49261in;height:4.82931in" />

<img src="timebanking-app-specs-v2/media/image3.png" style="width:4.54752in;height:5.19496in" />

### 2.3.4 Service Directory (Offers and Requests)

#### 2.3.4.1 Create Offer/Request listing

- Category, service, details/description

- Title, description, category, location (approximate – users will be prompted to only reveal address via chat once they have ascertained the other user can be trusted), time estimate, schedule windows, remote/in-person, special requirements.

<img src="timebanking-app-specs-v2/media/image4.png" style="width:6.26806in;height:3.76736in" />

Listing statuses: Draft → Published → Paused → Closed.

#### 2.3.4.2 Browse and search

- Categories + keyword search

- Filter by: language, remote/in-person, weekday/weekend, service category

- Limits placed on which offers/requests can be made, based on participants’ profiles (see Section 3.2)

### 2.3.5 Messaging and arranging an exchange

#### 2.3.5.1 Messaging

- In-app chat (or secure message thread) tied to a listing

- Users to clarify exact location, date and time of exchange

- Quick templates: “I can help”, “Can we do Tuesday?”, “Any special instructions?”

- Chat will be locked after the exchange is complete

<img src="timebanking-app-specs-v2/media/image5.png" style="width:6.00914in;height:4.43762in" />

<img src="timebanking-app-specs-v2/media/image6.png" style="width:6.40624in;height:4.2832in" />

### 2.3.6 Exchange + credit flows (earn, transfer, consume, track)

#### 2.3.6.1 Standard earn/spend flow (primary)

1.  Member A responds to Member B’s request (or B responds to A).

2.  They complete the service.

3.  An **exchange record** is created and confirmed.

4.  Credits move: **provider earns** hours; **receiver spends** hours.

#### Exchange record fields:

- Confirmation: Before carrying out service, service provider requests hours, receiver confirms.

- Edits allowed within X days; after that requires admin.

#### 2.3.6.2 Transfer/donate credits (secondary, but valuable for caregiving context)

Allow members to:

- **Donate** credits to a “Caregiver Support Pool” (community pot)

- **Transfer** credits to a specific member (e.g., adult child transfers to an isolated senior neighbour)

Controls:

- Daily/weekly limits

- Admin visibility in audit logs

- Optional: donation only (disable peer-to-peer transfers if risk concerns)

#### 2.3.6.3 Negative balances and starter credits

- Maximum negative balance of -2, with rules (need to carry out an offer within the next 2 months, if not account will be suspended)

- 2 starter credits granted on activation

#### 2.3.6.4. Tracking and statements

Member views:

- Current balance

- Monthly statement: earned/spent/transfers/adjustments

- Exchange history with counterparties

- Download/share (for caregiver reporting, optional)

Admin views:

- System ledger export

- Participation metrics: active users, exchanges/week, category mix, median time-to-match.

### 2.3.7 Safeguarding, quality, and disputes

#### 2.3.7.1 Reporting/flagging

- Flag listing, flag user, flag message.

- Reasons: unsafe, spam, inappropriate, no-show, boundary violation.

#### 2.3.7.2 Disputes

- Dispute types: hours disagreement, no-show, inappropriate conduct.

- Workflow: Open → Under Review → Resolved (adjust hours / warning / suspension)

- Admin ability to post ledger **adjustments** with reason codes.

#### 2.3.7.3 Safety constraints (MVP defaults; validate locally)

- Disallow: illegal activity, financial investment advice, medical procedures, handling controlled medication, anything requiring licensing that the provider cannot evidence.

- Higher-risk services require extra steps: home visits, transport, childcare, heavy lifting (e.g., enhanced consent + emergency contact + “buddy” option).

#### 2.3.7.4 Maintaining Community Exchanges

- Inactive users: Monthly admin prompts for inactive users (i.e. no activity for 1 month). Admin prompt to suggest offers and requests to user based on listed interests and skills.

  - Hi neighbour, we haven’t seen you on Clementi Cares (TBC) for a while. Here are some offers and requests you may be interested in.”

### 2.3.8 Communications and engagement

- Announcements: orientations, community events, success stories. An admin owns announcement content and can send each announcement to all members or to targeted groups (groups to be specified later; see Section 5.1, question 1).

- Lightweight nudges: “Your request has no responses—broaden time window?”

- Gratitude note after exchanges so the helper feels the impact they have made – e.g. could include simple prompts: “I appreciated how you have helped me!”

# 3. Governing Policies for Service Exchange

## 3.1 Service Categories and Qualification Rules

Services will be classified into risk tiers based on considerations of safety and liability, privacy and data protection, and the level of skills and competence required.

### 3.1.1 Risk Matrix

<table>
<colgroup>
<col style="width: 17%" />
<col style="width: 26%" />
<col style="width: 27%" />
<col style="width: 27%" />
</colgroup>
<thead>
<tr>
<th></th>
<th><p><strong>Low Risk</strong></p>
<p><strong>(1 point)</strong></p></th>
<th><p><strong>Moderate Risk</strong></p>
<p><strong>(2 points)</strong></p></th>
<th><p><strong>Higher Risk</strong></p>
<p><strong>(3 points)</strong></p></th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>Safety and Liability</strong></td>
<td>Minimal risk of physical harm, property damage, or other adverse consequences.</td>
<td>Some risk of physical injury, property damage, or other adverse consequences.</td>
<td>Greater risk of physical injury, property damage, or other adverse consequences, particularly where vulnerable individuals are involved.</td>
</tr>
<tr>
<td><strong>Privacy and Data Protection</strong></td>
<td>Little to no access to personal information or private spaces required.</td>
<td>Some access to personal information or private spaces.</td>
<td>Greater access to personal or sensitive information, or private spaces.</td>
</tr>
<tr>
<td><strong>Skills and Competence</strong></td>
<td>Requires basic, everyday skills, with little to no specialised knowledge.</td>
<td>Requires some specific skills, knowledge, or experience.</td>
<td>Requires more specialised skills, knowledge, experience, or training.</td>
</tr>
</tbody>
</table>

**Tier 1:** 3-4 points total

**Tier 2:** 5-6 points total

**Tier 3:** 7-9 points total

### 3.1.2 Qualifying services

<table style="width:100%;">
<colgroup>
<col style="width: 20%" />
<col style="width: 35%" />
<col style="width: 12%" />
<col style="width: 31%" />
</colgroup>
<thead>
<tr>
<th><strong>Service Category</strong></th>
<th><strong>Service</strong></th>
<th><strong>Tier</strong></th>
<th><strong>Key Risk Considerations</strong></th>
</tr>
</thead>
<tbody>
<tr>
<td rowspan="5">Home Help</td>
<td>House cleaning</td>
<td>1 + 3 + 1 = Tier 2</td>
<td>Access to home and personal belongings.</td>
</tr>
<tr>
<td>Basic repairs</td>
<td>2 + 3 + 2 = Tier 2</td>
<td>Potential physical injury or property damage; access to home and personal belongings; requires some level of technical competence.</td>
</tr>
<tr>
<td>Water plants</td>
<td>1 + 1 + 1 = Tier 1</td>
<td>Potential access to private premises (i.e. corridor outside home).</td>
</tr>
<tr>
<td>Feeding pets</td>
<td><p>2 + 3 + 2</p>
<p>= Tier 3</p></td>
<td>Potential animal-related injuries and responsibility for animal welfare; access to home and personal belongings.</td>
</tr>
<tr>
<td>Cooking (and eating together)</td>
<td>2 + 2 + 2 = Tier 2</td>
<td>Food hygiene; possible access to home and personal belongings; requires some level of skill.</td>
</tr>
<tr>
<td rowspan="7">Technology and Digital Help</td>
<td>Using social media</td>
<td>1 + 2 + 1 = Tier 1</td>
<td>Potential exposure to personal information.</td>
</tr>
<tr>
<td>Using AI</td>
<td>2 + 1 + 2 = Tier 2</td>
<td>Potential misinformation and inappropriate reliance on AI-generated content.</td>
</tr>
<tr>
<td>PHV booking</td>
<td>2 + 2 + 1 = Tier 2</td>
<td>Potential booking errors or payment-related concerns; potential access to location.</td>
</tr>
<tr>
<td>Device troubleshooting</td>
<td>2 + 1 + 2 = Tier 2</td>
<td>Potential device damage; requires some level of technical competence.</td>
</tr>
<tr>
<td>Internet research</td>
<td>1 + 1 + 1 = Tier 1</td>
<td>Potential misinformation or use of unreliable sources.</td>
</tr>
<tr>
<td>Sending emails</td>
<td>1 + 2 + 1 = Tier 1</td>
<td>Exposure to private correspondence; potential accidental disclosure of personal information.</td>
</tr>
<tr>
<td>Making appointments online</td>
<td>1 + 3 + 1 = Tier 2</td>
<td>Exposure to personal information (Singpass).</td>
</tr>
<tr>
<td rowspan="5">Errands and Transportation</td>
<td>Getting groceries</td>
<td>1 + 1 + 1 = Tier 1</td>
<td>Handling payments.</td>
</tr>
<tr>
<td>Ferrying service</td>
<td>3 + 1 + 1 = Tier 2</td>
<td>Safeguarding and responsibility for passengers.</td>
</tr>
<tr>
<td>Food deliveries</td>
<td>1 + 1 + 1 = Tier 1</td>
<td>Food hygiene; handling payments.</td>
</tr>
<tr>
<td>Moving furniture</td>
<td>3 + 2 + 2 = Tier 3</td>
<td>Risk of physical injury from heavy lifting and property damage; potential access to home.</td>
</tr>
<tr>
<td>Ferrying to medical appointments</td>
<td>3 + 2 + 3 = Tier 3</td>
<td>Liability for patient; potential access to home; requires skills in mobility assistance and attending to medical vulnerabilities.</td>
</tr>
<tr>
<td rowspan="6">Caregiving and Companionship</td>
<td>Childminding</td>
<td>3 + 3 + 2 = Tier 3</td>
<td>Child safeguarding, possible emergency response and responsibility for child’s wellbeing; access to home and personal belongings.</td>
</tr>
<tr>
<td>Seniorminding</td>
<td>3 + 3 + 2 = Tier 3</td>
<td>Senior safeguarding, possible emergency response and responsibility for senior’s wellbeing; access to home and personal belongings.</td>
</tr>
<tr>
<td>Petminding</td>
<td>3 + 3 + 2 = Tier 3</td>
<td>Potential animal-related injuries and responsibility for animal welfare; access to home and personal belongings.</td>
</tr>
<tr>
<td>Conversation buddies</td>
<td>1 + 1 + 1 = Tier 1</td>
<td>Need for appropriate boundaries.</td>
</tr>
<tr>
<td>Game buddies (Rummy O, Mahjong)</td>
<td>1 + 1 + 1 = Tier 1</td>
<td>Potential interpersonal disagreements and monetary stakes.</td>
</tr>
<tr>
<td>Exercise buddies (could be group-based)</td>
<td>2 + 1 + 1 = Tier 1</td>
<td>Potential physical injury, particularly among older residents.</td>
</tr>
<tr>
<td rowspan="7">Skills Sharing</td>
<td>Languages (translation, speaking, writing)</td>
<td>1 + 1 + 2 = Tier 1</td>
<td>Requires language proficiency, should exclude specialised legal or medical translation.</td>
</tr>
<tr>
<td>Photography</td>
<td>1 + 1 + 2 = Tier 1</td>
<td>Requires basic photography skills.</td>
</tr>
<tr>
<td>Exercises</td>
<td>2 + 1 + 2 = Tier 2</td>
<td>Potential physical injury, particularly among older residents; requires some level of skill.</td>
</tr>
<tr>
<td>Cooking help</td>
<td>2 + 2 + 2 = Tier 2</td>
<td>Food hygiene; possible access to home and personal belongings; requires some level of skill.</td>
</tr>
<tr>
<td>Homework help</td>
<td>1 + 2 + 2 = Tier 2</td>
<td>Child safeguarding; requires subject knowledge.</td>
</tr>
<tr>
<td>Resume help</td>
<td><p>1 + 2 + 2</p>
<p>= Tier 2</p></td>
<td>Exposure to personal and employment information; requires basic resume-writing competence.</td>
</tr>
<tr>
<td>Mentoring younger persons</td>
<td>1 + 2 + 3 = Tier 2</td>
<td>Potential disclosure of sensitive personal details; requires strong mentoring and interpersonal skills.</td>
</tr>
<tr>
<td rowspan="2"><p>Item Sharing</p>
<p><mark>* Additional prompt in Offer Listing:</mark></p>
<p><mark>Only lend low-value, non-sentimental items. All lending is free.</mark></p>
<p><mark>You may decide to take a cash deposit or limit borrowing to those wish 4 ⭐ and above. Please state this clearly below.</mark></p></td>
<td>Book library – borrowing and lending books</td>
<td>1 + 1 + 1 = Tier 1</td>
<td>Potential loss or damage of books.</td>
</tr>
<tr>
<td>Tool library – borrowing and lending carpentry, gardening, entertainment tools, etc.</td>
<td>2 + 1 + 1 = Tier 1</td>
<td>Potential injury inflicted by tools; loss or damage of tools.</td>
</tr>
<tr>
<td rowspan="4">Community Activities</td>
<td>Setting up event spaces</td>
<td>2 + 1 + 1 = Tier 1</td>
<td>Potential physical injury.</td>
</tr>
<tr>
<td>Designing posters</td>
<td>1 + 1 + 2 = Tier 1</td>
<td>Requires basic design skills.</td>
</tr>
<tr>
<td>Sorting recyclables</td>
<td>2 + 1 + 1 = Tier 1</td>
<td>Potential exposure to sharp objects, contaminated materials, or other physical hazards.</td>
</tr>
<tr>
<td>Community facilitation roles</td>
<td>1 + 1 + 3 = Tier 2</td>
<td>Requires facilitation skills, especially in managing group dynamics, interpersonal conflicts and potentially sensitive discussions.</td>
</tr>
</tbody>
</table>

### 3.1.2 Service listing requirements (MVP)

- Clear scope and time estimate

- Location type (public / home / remote)

- “What I can’t do” checklist to prevent scope creep

## 3.2. Participant requirements for service exchanges

<table>
<colgroup>
<col style="width: 25%" />
<col style="width: 25%" />
<col style="width: 25%" />
<col style="width: 25%" />
</colgroup>
<thead>
<tr>
<th></th>
<th><strong>Tier 1</strong></th>
<th><strong>Tier 2</strong></th>
<th><strong>Tier 3</strong></th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>Requesting</strong></td>
<td>No restrictions</td>
<td><ul>
<li><p>3 exchanges made</p></li>
<li><p>Minimum 4.5-star rating</p></li>
</ul></td>
<td><ul>
<li><p>5 exchanges made</p></li>
<li><p>Minimum 4.5-star rating</p></li>
</ul></td>
</tr>
<tr>
<td><strong>Offering</strong></td>
<td>No restrictions</td>
<td><ul>
<li><p>3 offers made</p></li>
<li><p>Minimum 4.5-star rating</p></li>
<li><p>Share relevant experience/ qualification</p></li>
</ul></td>
<td><ul>
<li><p>5 offers made</p></li>
<li><p>Minimum 4.5-star rating</p></li>
<li><p>Share relevant experience/ qualification</p></li>
</ul></td>
</tr>
</tbody>
</table>

## 3.3. Data, privacy, and compliance (Singapore-local considerations to validate)

- Minimum data collection; clear consent and retention.

- Role-based access: partners/admins only see what they need.

- Approximate location by default; exact address only shared after agreement.

- Audit logs for ledger adjustments.

To use co-design workshop to confirm PDPA expectations, partner requirements, and acceptable verification.)

# 4. MVP TARGETS

## 4.1 MVP success metrics (draft)

- % of members activated after orientation

- Median time to first exchange

- Exchanges per active member per month

- No. of neighbours exchanged with per active member per month

- Caregiver-relevant exchanges

- Repeat exchanges and intergenerational exchanges

- Safety: \# incidents per 100 exchanges; resolution time

# 5. Open Questions for the Owner

*Raised 4 Dec 2026 during development.*

## 5.1 Notifications and communications

*Questions 1–4 affect how announcements, reminders and nudges (Sections 2.3.7.4 and 2.3.8) are sent. Automatic alerts triggered by member activity (new messages, responses to listings, hours to confirm, credits earned) do not depend on these answers.*

1. **Central communications owner:** Will there be a central team (e.g. the internal research team, the AIBYML team, or Community Navigators) that owns outgoing community messages such as announcements and reminders, or should each staff member post their own?

   *Answer (client decision, 8 Dec 2026):* An **admin** takes the role of owning the content of announcements to members. When posting, the admin can choose to send an announcement to **all members** or to **targeted groups**. The target groups will be specified later. The same admin also handles UI admin and membership admin (Section 2.1.3).

2. **AI agent involvement:** Should an AI agent be allowed to draft or send notifications (e.g. inactive-member nudges, suggested offers and requests)? If yes, must a human approve each message before it is sent?

   *Answer:*

3. **Official channels:** Which channels count as official: in-app push notifications only, or also WhatsApp, SMS or email for seniors who do not install the app?

   *Answer:*

4. **Quiet hours and frequency limits:** Are there times when notifications must not be sent (e.g. no pushes after 9pm), or limits on how often a member is contacted (e.g. at most one nudge per month)?

   *Answer:*

## 5.2 Matching process

*The MVP works like a noticeboard: members browse offers and requests, chat, and agree an exchange (Section 2.3.4–2.3.5). Automated matching is listed as an MVP non-goal (Section 1.3.2), so any change below needs the owner's decision.*

5. **How should requests be matched with helpers?** Options considered:

   | Model | How it works | Trade-offs |
   |---|---|---|
   | **A. Noticeboard (current)** | Members browse listings, chat and choose each other | Slow, but builds relationships; requester controls who comes to their home |
   | **B. Helper accepts ("Uber-style")** | A request (with estimated hours) is sent to qualified helpers nearby; the first to tap "I'll help" takes it, and the requester can approve or decline | Fast; less chance to build trust before meeting |
   | **C. Central allocation** | A Community Navigator (or, later, an AI agent suggesting matches for human approval) assigns a helper | Helps seniors who cannot use the app; volunteers must still agree, and requesters lose some choice |

   **Proposed approach for discussion:** use **B for Tier 1 services only** (e.g. groceries, tech help, conversation buddies), with requests passed to a Community Navigator if no one accepts within a set time (e.g. 24 hours). Keep **A for Tier 2 and Tier 3 services** (home visits, childminding, transport), so members still chat and choose before sharing an address (Section 2.3.4.1). Offer **C through Community Navigators** for seniors who do not use the app.

   Sub-questions:
   - Is moving beyond the noticeboard model acceptable for the MVP, or should it wait for V2?
   - Which services, if any, should allow "first helper to accept" matching?
   - Should requesters always approve the helper before the exchange is confirmed?
   - If no helper responds, who takes over, and after how long?
   - May an AI agent suggest matches, and must a Navigator approve every suggestion?

   *Answer (client decision, 8 Dec 2026):* For the prototype, matching happens **only on the noticeboard (Model A)**. A match is made when a member actively taps to respond to a listing, from either side: a helper responds to a **request** (demand side), or a member in need responds to an **offer** (supply side). There is no automatic dispatch to helpers (Model B) and no central or AI allocation (Model C) in the prototype; these stay as possible V2 features (Section 1.3.2).
