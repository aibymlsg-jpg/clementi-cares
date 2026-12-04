-- Clementi Cares (TBC) v2 Schema:
-- Intergenerational Timebanking Platform in Clementi, Singapore
-- Rules confirmed:
--   1. Starter HP = 5.0; Minimum HP = -2.0 with 2-month repayment tracking
--   2. Donate-only to Caregiver Support Pool (peer-to-peer transfers disabled at MVP)
--   3. Service Categories & Risk Tier Matrix (Tier 1 / Tier 2 / Tier 3)
--   4. Admin temporary Tier 2/3 override + audit logs + disputes + navigator support
--   5. Listing-tied In-App Chat (locks after completion) + 0.5h Record Hours confirmation + Reviews

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. PROFILES TABLE (Members, Volunteer Navigators, System Admins)
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('member', 'navigator', 'admin')),
  account_status text not null default 'active' check (account_status in ('active', 'restricted', 'suspended')),
  full_name text not null default '',
  mobile_number text not null default '',
  email text not null default '',
  postal_code text not null default '',
  planning_area text not null default 'Clementi',
  nearest_mrt text not null default 'Clementi',
  preferred_language text not null default 'English',
  languages_spoken text[] not null default array['English'],
  emergency_contact text not null default '',
  member_tags text[] not null default '{}',
  skills_offered text[] not null default '{}',
  interests text[] not null default '{}',
  help_needed text[] not null default '{}',
  mobility_constraints text not null default '',
  typical_availability text[] not null default '{}',
  bio text not null default '',
  experience_notes text not null default '',

  -- HP Wallet & 2-month negative balance tracking
  hp_balance numeric(8,1) not null default 5.0,
  hours_provided numeric(8,1) not null default 0.0,
  hours_received numeric(8,1) not null default 0.0,
  negative_balance_since timestamptz,
  repayment_due_at timestamptz,

  -- Reputation & Qualification stats
  offers_completed_count integer not null default 0,
  requests_completed_count integer not null default 0,
  total_exchanges_count integer not null default 0,
  average_rating numeric(3,2) not null default 0.00,
  reviews_count integer not null default 0,

  -- Admin temporary tier override
  temporary_tier_override integer check (temporary_tier_override in (2, 3)),
  tier_override_expires_at timestamptz,
  tier_override_reason text not null default '',

  -- Consent & Onboarding
  consent_rules_accepted_at timestamptz,
  consent_privacy_accepted_at timestamptz,
  consent_safety_accepted_at timestamptz,
  walkthrough_completed boolean not null default false,
  onboarding_completed boolean not null default false,
  last_active_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint hp_balance_min_floor check (hp_balance >= -2.0),
  constraint sg_mobile_format check (
    mobile_number = '' or mobile_number ~ '^(\+65\s?)?[89][0-9]{3}\s?[0-9]{4}$'
  ),
  constraint sg_postal_format check (
    postal_code = '' or postal_code ~ '^[0-9]{6}$'
  )
);

create index if not exists idx_profiles_area on public.profiles (planning_area);
create index if not exists idx_profiles_role on public.profiles (role);
create index if not exists idx_profiles_last_active on public.profiles (last_active_at);

-- ============================================================================
-- 2. LISTINGS TABLE (Offers & Requests with Risk Tiers)
-- ============================================================================
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  listing_type text not null check (listing_type in ('offer', 'request')),
  category text not null check (
    category in (
      'Home Help',
      'Technology and Digital Help',
      'Errands and Transportation',
      'Caregiving and Companionship',
      'Skills Sharing',
      'Item Sharing',
      'Community Activities'
    )
  ),
  service_name text not null,
  risk_tier integer not null check (risk_tier in (1, 2, 3)),
  title text not null check (char_length(trim(title)) >= 3 and char_length(title) <= 140),
  description text not null default '',
  what_i_cant_do text[] not null default '{}',
  special_requirements text not null default '',
  estimated_hours numeric(8,1) not null check (
    estimated_hours >= 0.5 and estimated_hours <= 12 and mod((estimated_hours * 10)::integer, 5) = 0
  ),
  schedule_window text not null default 'Flexible',
  location_type text not null default 'public' check (location_type in ('public', 'home', 'remote')),
  approx_location text not null default 'Near Clementi MRT',
  planning_area text not null default 'Clementi',
  nearest_mrt text not null default 'Clementi',
  languages text[] not null default array['English'],
  item_sharing_rules text not null default '',
  status text not null default 'published' check (status in ('draft', 'published', 'paused', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_listings_status_type on public.listings (status, listing_type, created_at desc);
create index if not exists idx_listings_owner on public.listings (owner_id);
create index if not exists idx_listings_category on public.listings (category, risk_tier);

-- ============================================================================
-- 3. CHAT THREADS & MESSAGES (Locked after exchange completion)
-- ============================================================================
create table if not exists public.chat_threads (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  responder_id uuid not null references public.profiles(id) on delete cascade,
  is_locked boolean not null default false,
  locked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint unique_thread_per_listing_responder unique (listing_id, responder_id),
  constraint different_chat_parties check (owner_id <> responder_id)
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.chat_threads(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) >= 1 and char_length(body) <= 2000),
  is_system boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_chat_messages_thread on public.chat_messages (thread_id, created_at asc);

-- ============================================================================
-- 4. EXCHANGES TABLE (0.5h Record Hours -> Confirm -> Lock Chat)
-- ============================================================================
create table if not exists public.exchanges (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  thread_id uuid not null references public.chat_threads(id) on delete cascade,
  provider_id uuid not null references public.profiles(id) on delete restrict,
  receiver_id uuid not null references public.profiles(id) on delete restrict,
  recorded_hours numeric(8,1) not null check (
    recorded_hours >= 0.5 and recorded_hours <= 12 and mod((recorded_hours * 10)::integer, 5) = 0
  ),
  status text not null default 'pending_confirmation' check (
    status in ('pending_confirmation', 'confirmed', 'disputed', 'cancelled')
  ),
  provider_note text not null default '',
  enhanced_consent_accepted boolean not null default false,
  buddy_name text not null default '',
  confirmed_at timestamptz,
  editable_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint different_exchange_parties check (provider_id <> receiver_id)
);

create index if not exists idx_exchanges_provider on public.exchanges (provider_id, created_at desc);
create index if not exists idx_exchanges_receiver on public.exchanges (receiver_id, created_at desc);

-- ============================================================================
-- 5. REVIEWS & GRATITUDE NOTES
-- ============================================================================
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  exchange_id uuid not null references public.exchanges(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  reviewee_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  gratitude_note text not null default '',
  category text not null default '',
  service_name text not null default '',
  created_at timestamptz not null default now(),
  constraint unique_review_per_party unique (exchange_id, reviewer_id),
  constraint different_review_parties check (reviewer_id <> reviewee_id)
);

-- ============================================================================
-- 6. HP CREDIT LEDGER & CAREGIVER SUPPORT POOL
-- ============================================================================
create table if not exists public.community_pools (
  id text primary key,
  name text not null,
  balance numeric(10,1) not null default 0.0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

insert into public.community_pools (id, name, balance)
values ('caregiver_support_pool', 'Caregiver Support Pool', 0.0)
on conflict (id) do nothing;

create table if not exists public.hp_ledger (
  id uuid primary key default gen_random_uuid(),
  from_user_id uuid references public.profiles(id) on delete restrict,
  to_user_id uuid references public.profiles(id) on delete restrict,
  pool_id text references public.community_pools(id) on delete restrict,
  exchange_id uuid references public.exchanges(id) on delete set null,
  amount numeric(8,1) not null check (amount > 0),
  entry_type text not null check (
    entry_type in ('starter_grant', 'exchange_credit', 'pool_donation', 'admin_adjustment')
  ),
  note text not null default '',
  reason_code text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_hp_ledger_unique_exchange
  on public.hp_ledger (exchange_id)
  where entry_type = 'exchange_credit';

create index if not exists idx_hp_ledger_from on public.hp_ledger (from_user_id, created_at desc);
create index if not exists idx_hp_ledger_to on public.hp_ledger (to_user_id, created_at desc);

-- ============================================================================
-- 7. SAFEGUARDING REPORTS, DISPUTES, ANNOUNCEMENTS & AUDIT LOGS
-- ============================================================================
create table if not exists public.reports_disputes (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('listing', 'user', 'message', 'exchange')),
  target_id text not null,
  category text not null check (
    category in ('unsafe', 'spam', 'inappropriate', 'no-show', 'boundary_violation', 'hours_disagreement')
  ),
  description text not null default '',
  status text not null default 'open' check (status in ('open', 'under_review', 'resolved')),
  resolution_note text not null default '',
  resolution_action text not null default '',
  resolved_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  tag text not null default 'Community',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_user_id uuid references public.profiles(id) on delete set null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 8. TRIGGERS: TIMESTAMPS, BALANCE GUARD & 5.0 HP STARTER GRANT
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_listings_updated_at on public.listings;
create trigger trg_listings_updated_at before update on public.listings
  for each row execute function public.set_updated_at();

drop trigger if exists trg_chat_threads_updated_at on public.chat_threads;
create trigger trg_chat_threads_updated_at before update on public.chat_threads
  for each row execute function public.set_updated_at();

drop trigger if exists trg_exchanges_updated_at on public.exchanges;
create trigger trg_exchanges_updated_at before update on public.exchanges
  for each row execute function public.set_updated_at();

create or replace function public.guard_profile_sensitive_fields()
returns trigger
language plpgsql
as $$
begin
  if new.hp_balance is distinct from old.hp_balance
     or new.hours_provided is distinct from old.hours_provided
     or new.hours_received is distinct from old.hours_received
     or new.role is distinct from old.role
     or new.temporary_tier_override is distinct from old.temporary_tier_override then
    if coalesce(current_setting('app.allow_sensitive_profile_mutation', true), 'false') <> 'true' then
      raise exception 'Balance, role, and tier overrides can only be changed via authorized RPCs.';
    end if;
  end if;

  if new.hp_balance < -2.0 then
    raise exception 'Balance cannot dip below -2.0 HP credits.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_profile_sensitive on public.profiles;
create trigger trg_guard_profile_sensitive
  before update on public.profiles
  for each row execute function public.guard_profile_sensitive_fields();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    split_part(coalesce(new.email, 'Neighbour'), '@', 1)
  );

  insert into public.profiles (id, full_name, email, hp_balance, onboarding_completed)
  values (new.id, v_name, coalesce(new.email, ''), 5.0, false)
  on conflict (id) do nothing;

  insert into public.hp_ledger (
    from_user_id, to_user_id, amount, entry_type, note, created_by
  ) values (
    null, new.id, 5.0, 'starter_grant', 'Welcome to Clementi Cares (+5.0 HP Starter Credits)', new.id
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 9. HELPER: TIER QUALIFICATION CHECK (WITH ADMIN TEMP OVERRIDE)
-- ============================================================================
create or replace function public.get_effective_max_tier(
  p_profile public.profiles,
  p_is_offering boolean
)
returns integer
language plpgsql
stable
as $$
declare
  v_base_tier integer := 1;
  v_override integer := 1;
begin
  if p_is_offering then
    if p_profile.offers_completed_count >= 5
       and p_profile.average_rating >= 4.5
       and char_length(trim(p_profile.experience_notes)) > 0 then
      v_base_tier := 3;
    elsif p_profile.offers_completed_count >= 3
       and p_profile.average_rating >= 4.5
       and char_length(trim(p_profile.experience_notes)) > 0 then
      v_base_tier := 2;
    end if;
  else
    if p_profile.total_exchanges_count >= 5 and p_profile.average_rating >= 4.5 then
      v_base_tier := 3;
    elsif p_profile.total_exchanges_count >= 3 and p_profile.average_rating >= 4.5 then
      v_base_tier := 2;
    end if;
  end if;

  if p_profile.temporary_tier_override is not null
     and (p_profile.tier_override_expires_at is null or p_profile.tier_override_expires_at > now()) then
    v_override := p_profile.temporary_tier_override;
  end if;

  return greatest(v_base_tier, v_override);
end;
$$;

-- ============================================================================
-- 10. ATOMIC WORKFLOW RPCs
-- ============================================================================

-- Record hours (0.5h increments) by service provider in chat
create or replace function public.record_exchange_hours(
  p_thread_id uuid,
  p_hours numeric,
  p_note text default '',
  p_enhanced_consent boolean default false,
  p_buddy_name text default ''
)
returns public.exchanges
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_thread public.chat_threads;
  v_listing public.listings;
  v_provider_id uuid;
  v_receiver_id uuid;
  v_provider_profile public.profiles;
  v_receiver_profile public.profiles;
  v_exchange public.exchanges;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_thread from public.chat_threads where id = p_thread_id for update;
  if not found then raise exception 'Chat thread not found.'; end if;
  if v_thread.is_locked then raise exception 'This exchange chat is already locked.'; end if;
  if v_uid <> v_thread.owner_id and v_uid <> v_thread.responder_id then
    raise exception 'Only thread participants can record hours.';
  end if;

  select * into v_listing from public.listings where id = v_thread.listing_id;

  if v_listing.listing_type = 'offer' then
    v_provider_id := v_thread.owner_id;
    v_receiver_id := v_thread.responder_id;
  else
    v_provider_id := v_thread.responder_id;
    v_receiver_id := v_thread.owner_id;
  end if;

  if v_uid <> v_provider_id then
    raise exception 'Only the service provider can record hours for confirmation.';
  end if;

  select * into v_provider_profile from public.profiles where id = v_provider_id;
  select * into v_receiver_profile from public.profiles where id = v_receiver_id;

  if public.get_effective_max_tier(v_provider_profile, true) < v_listing.risk_tier then
    raise exception 'Provider does not currently meet Tier % qualification requirements.', v_listing.risk_tier;
  end if;
  if public.get_effective_max_tier(v_receiver_profile, false) < v_listing.risk_tier then
    raise exception 'Receiver does not currently meet Tier % qualification requirements.', v_listing.risk_tier;
  end if;

  if v_listing.risk_tier >= 2 and not p_enhanced_consent then
    raise exception 'Enhanced safety consent is required for Tier % services.', v_listing.risk_tier;
  end if;

  insert into public.exchanges (
    listing_id, thread_id, provider_id, receiver_id, recorded_hours,
    status, provider_note, enhanced_consent_accepted, buddy_name
  ) values (
    v_listing.id, v_thread.id, v_provider_id, v_receiver_id, p_hours,
    'pending_confirmation', coalesce(trim(p_note), ''), p_enhanced_consent, coalesce(trim(p_buddy_name), '')
  )
  returning * into v_exchange;

  return v_exchange;
end;
$$;

-- Receiver confirms hours -> transfers HP (allows down to -2.0 with 2-month repayment tracking) & locks chat
create or replace function public.confirm_exchange_and_transfer(p_exchange_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_ex public.exchanges;
  v_listing public.listings;
  v_receiver public.profiles;
  v_provider public.profiles;
  v_new_receiver_bal numeric(8,1);
  v_new_provider_bal numeric(8,1);
  v_neg_since timestamptz;
  v_repay_due timestamptz;
  v_ledger_id uuid;
begin
  if v_uid is null then raise exception 'Authentication required.'; end if;

  select * into v_ex from public.exchanges where id = p_exchange_id for update;
  if not found then raise exception 'Exchange record not found.'; end if;
  if v_ex.receiver_id <> v_uid then
    raise exception 'Only the Receiver of help can confirm hours and release HP credits.';
  end if;
  if v_ex.status <> 'pending_confirmation' then
    raise exception 'Exchange is already %.', v_ex.status;
  end if;

  select * into v_listing from public.listings where id = v_ex.listing_id;

  -- Lock both profiles in deterministic UUID order
  perform 1 from public.profiles
  where id in (v_ex.receiver_id, v_ex.provider_id)
  order by id
  for update;

  select * into v_receiver from public.profiles where id = v_ex.receiver_id;
  select * into v_provider from public.profiles where id = v_ex.provider_id;

  if v_receiver.account_status = 'suspended' then
    raise exception 'Your account is currently suspended. Please contact a Navigator or Admin.';
  end if;

  v_new_receiver_bal := v_receiver.hp_balance - v_ex.recorded_hours;
  if v_new_receiver_bal < -2.0 then
    raise exception 'Balance cannot dip below -2.0 HP (current: % HP, needed: % HP).',
      v_receiver.hp_balance, v_ex.recorded_hours;
  end if;

  v_new_provider_bal := v_provider.hp_balance + v_ex.recorded_hours;

  -- 2-month repayment tracking when receiver enters negative balance
  if v_new_receiver_bal < 0 then
    v_neg_since := coalesce(v_receiver.negative_balance_since, now());
    v_repay_due := coalesce(v_receiver.repayment_due_at, v_neg_since + interval '2 months');
  else
    v_neg_since := null;
    v_repay_due := null;
  end if;

  perform set_config('app.allow_sensitive_profile_mutation', 'true', true);

  update public.profiles
  set
    hp_balance = v_new_receiver_bal,
    hours_received = hours_received + v_ex.recorded_hours,
    negative_balance_since = v_neg_since,
    repayment_due_at = v_repay_due,
    requests_completed_count = requests_completed_count + 1,
    total_exchanges_count = total_exchanges_count + 1,
    last_active_at = now()
  where id = v_ex.receiver_id;

  -- Clear provider's negative balance deadline if they recovered >= 0
  update public.profiles
  set
    hp_balance = v_new_provider_bal,
    hours_provided = hours_provided + v_ex.recorded_hours,
    negative_balance_since = case when v_new_provider_bal >= 0 then null else negative_balance_since end,
    repayment_due_at = case when v_new_provider_bal >= 0 then null else repayment_due_at end,
    offers_completed_count = offers_completed_count + 1,
    total_exchanges_count = total_exchanges_count + 1,
    last_active_at = now()
  where id = v_ex.provider_id;

  insert into public.hp_ledger (
    from_user_id, to_user_id, exchange_id, amount, entry_type, note, created_by
  ) values (
    v_ex.receiver_id,
    v_ex.provider_id,
    v_ex.id,
    v_ex.recorded_hours,
    'exchange_credit',
    format('%s (%s)', v_listing.service_name, v_listing.category),
    v_uid
  )
  returning id into v_ledger_id;

  update public.exchanges
  set
    status = 'confirmed',
    confirmed_at = now(),
    editable_until = now() + interval '3 days'
  where id = v_ex.id;

  -- Lock chat thread after exchange completion (MVP spec 2.3.5.1)
  update public.chat_threads
  set is_locked = true, locked_at = now()
  where id = v_ex.thread_id;

  return jsonb_build_object(
    'exchange_id', v_ex.id,
    'ledger_id', v_ledger_id,
    'transferred_hp', v_ex.recorded_hours,
    'receiver_balance', v_new_receiver_bal,
    'provider_balance', v_new_provider_bal
  );
end;
$$;

-- Donate-only to Caregiver Support Pool (peer-to-peer transfers disabled at MVP)
create or replace function public.donate_to_caregiver_pool(
  p_amount numeric,
  p_note text default 'Donation to Caregiver Support Pool'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_new_bal numeric(8,1);
  v_pool_bal numeric(10,1);
begin
  if v_uid is null then raise exception 'Authentication required.'; end if;
  if p_amount < 0.5 or mod((p_amount * 10)::integer, 5) <> 0 then
    raise exception 'Donation must be in 0.5 HP increments.';
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if v_profile.hp_balance - p_amount < 0 then
    raise exception 'You can only donate positive surplus HP credits (available: % HP).', v_profile.hp_balance;
  end if;

  v_new_bal := v_profile.hp_balance - p_amount;

  perform set_config('app.allow_sensitive_profile_mutation', 'true', true);
  update public.profiles
  set hp_balance = v_new_bal, last_active_at = now()
  where id = v_uid;

  update public.community_pools
  set balance = balance + p_amount, updated_at = now()
  where id = 'caregiver_support_pool'
  returning balance into v_pool_bal;

  insert into public.hp_ledger (
    from_user_id, pool_id, amount, entry_type, note, created_by
  ) values (
    v_uid, 'caregiver_support_pool', p_amount, 'pool_donation', coalesce(nullif(trim(p_note), ''), 'Donated to Caregiver Support Pool'), v_uid
  );

  return jsonb_build_object(
    'new_balance', v_new_bal,
    'pool_balance', v_pool_bal
  );
end;
$$;

-- Admin: Grant temporary Tier 2 or Tier 3 override with audit log
create or replace function public.admin_grant_temporary_tier(
  p_target_user_id uuid,
  p_tier integer,
  p_days integer default 30,
  p_reason text default ''
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_actor public.profiles;
  v_updated public.profiles;
begin
  if v_uid is null then raise exception 'Authentication required.'; end if;
  select * into v_actor from public.profiles where id = v_uid;
  if v_actor.role <> 'admin' then
    raise exception 'Only System Admins can grant temporary tier overrides.';
  end if;
  if p_tier is not null and p_tier not in (2, 3) then
    raise exception 'Tier override must be 2, 3, or NULL to clear.';
  end if;

  perform set_config('app.allow_sensitive_profile_mutation', 'true', true);

  update public.profiles
  set
    temporary_tier_override = p_tier,
    tier_override_expires_at = case when p_tier is null then null else now() + make_interval(days => greatest(1, p_days)) end,
    tier_override_reason = coalesce(trim(p_reason), '')
  where id = p_target_user_id
  returning * into v_updated;

  insert into public.audit_logs (actor_id, action, target_user_id, details)
  values (
    v_uid,
    'grant_temporary_tier',
    p_target_user_id,
    jsonb_build_object('tier', p_tier, 'days', p_days, 'reason', p_reason)
  );

  return v_updated;
end;
$$;

-- Admin / Navigator: Ledger adjustment with mandatory reason code & audit log
create or replace function public.admin_adjust_hp_balance(
  p_target_user_id uuid,
  p_delta numeric,
  p_reason_code text,
  p_note text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_actor public.profiles;
  v_target public.profiles;
  v_new_bal numeric(8,1);
begin
  if v_uid is null then raise exception 'Authentication required.'; end if;
  select * into v_actor from public.profiles where id = v_uid;
  if v_actor.role not in ('admin', 'navigator') then
    raise exception 'Only Admins or Navigators can perform ledger adjustments.';
  end if;
  if p_delta = 0 then raise exception 'Adjustment delta cannot be zero.'; end if;
  if char_length(trim(coalesce(p_reason_code, ''))) = 0 then
    raise exception 'Reason code is required for ledger adjustments.';
  end if;

  select * into v_target from public.profiles where id = p_target_user_id for update;
  v_new_bal := v_target.hp_balance + p_delta;
  if v_new_bal < -2.0 then
    raise exception 'Adjusted balance cannot dip below -2.0 HP.';
  end if;

  perform set_config('app.allow_sensitive_profile_mutation', 'true', true);

  update public.profiles
  set
    hp_balance = v_new_bal,
    negative_balance_since = case when v_new_bal >= 0 then null else coalesce(negative_balance_since, now()) end,
    repayment_due_at = case when v_new_bal >= 0 then null else coalesce(repayment_due_at, now() + interval '2 months') end
  where id = p_target_user_id;

  insert into public.hp_ledger (
    from_user_id, to_user_id, amount, entry_type, note, reason_code, created_by
  ) values (
    case when p_delta < 0 then p_target_user_id else null end,
    case when p_delta > 0 then p_target_user_id else null end,
    abs(p_delta),
    'admin_adjustment',
    coalesce(trim(p_note), 'Admin adjustment'),
    trim(p_reason_code),
    v_uid
  );

  insert into public.audit_logs (actor_id, action, target_user_id, details)
  values (
    v_uid,
    'admin_adjust_hp_balance',
    p_target_user_id,
    jsonb_build_object('delta', p_delta, 'reason_code', p_reason_code, 'note', p_note)
  );

  return jsonb_build_object('new_balance', v_new_bal);
end;
$$;

grant execute on function public.record_exchange_hours(uuid, numeric, text, boolean, text) to authenticated;
grant execute on function public.confirm_exchange_and_transfer(uuid) to authenticated;
grant execute on function public.donate_to_caregiver_pool(numeric, text) to authenticated;
grant execute on function public.admin_grant_temporary_tier(uuid, integer, integer, text) to authenticated;
grant execute on function public.admin_adjust_hp_balance(uuid, numeric, text, text) to authenticated;

-- ============================================================================
-- 11. ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.chat_threads enable row level security;
alter table public.chat_messages enable row level security;
alter table public.exchanges enable row level security;
alter table public.reviews enable row level security;
alter table public.community_pools enable row level security;
alter table public.hp_ledger enable row level security;
alter table public.reports_disputes enable row level security;
alter table public.announcements enable row level security;
alter table public.audit_logs enable row level security;

drop policy if exists "Profiles readable by authenticated" on public.profiles;
create policy "Profiles readable by authenticated" on public.profiles
  for select to authenticated using (true);

drop policy if exists "Own profile updatable" on public.profiles;
create policy "Own profile updatable" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Published listings readable" on public.listings;
create policy "Published listings readable" on public.listings
  for select to authenticated using (status = 'published' or auth.uid() = owner_id);

drop policy if exists "Create own listings" on public.listings;
create policy "Create own listings" on public.listings
  for insert to authenticated with check (auth.uid() = owner_id);

drop policy if exists "Update own listings" on public.listings;
create policy "Update own listings" on public.listings
  for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Participants view chat threads" on public.chat_threads;
create policy "Participants view chat threads" on public.chat_threads
  for select to authenticated using (auth.uid() = owner_id or auth.uid() = responder_id);

drop policy if exists "Responders can start threads" on public.chat_threads;
create policy "Responders can start threads" on public.chat_threads
  for insert to authenticated with check (auth.uid() = responder_id);

drop policy if exists "Participants view messages" on public.chat_messages;
create policy "Participants view messages" on public.chat_messages
  for select to authenticated using (
    exists (
      select 1 from public.chat_threads t
      where t.id = thread_id and (t.owner_id = auth.uid() or t.responder_id = auth.uid())
    )
  );

drop policy if exists "Participants send messages when unlocked" on public.chat_messages;
create policy "Participants send messages when unlocked" on public.chat_messages
  for insert to authenticated with check (
    auth.uid() = sender_id and
    exists (
      select 1 from public.chat_threads t
      where t.id = thread_id
        and t.is_locked = false
        and (t.owner_id = auth.uid() or t.responder_id = auth.uid())
    )
  );

drop policy if exists "Participants view exchanges" on public.exchanges;
create policy "Participants view exchanges" on public.exchanges
  for select to authenticated using (
    auth.uid() = provider_id or auth.uid() = receiver_id or
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'navigator'))
  );

drop policy if exists "Reviews readable by authenticated" on public.reviews;
create policy "Reviews readable by authenticated" on public.reviews
  for select to authenticated using (true);

drop policy if exists "Exchange participants leave reviews" on public.reviews;
create policy "Exchange participants leave reviews" on public.reviews
  for insert to authenticated with check (auth.uid() = reviewer_id);

drop policy if exists "Community pool readable" on public.community_pools;
create policy "Community pool readable" on public.community_pools
  for select to authenticated using (true);

drop policy if exists "Users view own ledger or admin" on public.hp_ledger;
create policy "Users view own ledger or admin" on public.hp_ledger
  for select to authenticated using (
    auth.uid() = from_user_id or auth.uid() = to_user_id or
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'navigator'))
  );

drop policy if exists "Users create reports and view own or staff" on public.reports_disputes;
create policy "Users create reports and view own or staff" on public.reports_disputes
  for select to authenticated using (
    auth.uid() = reporter_id or
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'navigator'))
  );

drop policy if exists "Authenticated users submit reports" on public.reports_disputes;
create policy "Authenticated users submit reports" on public.reports_disputes
  for insert to authenticated with check (auth.uid() = reporter_id);

drop policy if exists "Staff update reports" on public.reports_disputes;
create policy "Staff update reports" on public.reports_disputes
  for update to authenticated using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'navigator'))
  );

drop policy if exists "Announcements readable" on public.announcements;
create policy "Announcements readable" on public.announcements
  for select to authenticated using (true);

drop policy if exists "Staff create announcements" on public.announcements;
create policy "Staff create announcements" on public.announcements
  for insert to authenticated with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'navigator'))
  );

drop policy if exists "Admins view audit logs" on public.audit_logs;
create policy "Admins view audit logs" on public.audit_logs
  for select to authenticated using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- Automatically recalculate reviewee rating stats when a review is posted
create or replace function public.update_profile_rating_stats()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_avg numeric(3,2);
  v_cnt integer;
begin
  select coalesce(round(avg(rating)::numeric, 2), 0.00), count(*)
  into v_avg, v_cnt
  from public.reviews
  where reviewee_id = new.reviewee_id;

  update public.profiles
  set average_rating = v_avg, reviews_count = v_cnt
  where id = new.reviewee_id;

  return new;
end;
$$;

drop trigger if exists trg_reviews_update_rating on public.reviews;
create trigger trg_reviews_update_rating
  after insert on public.reviews
  for each row execute function public.update_profile_rating_stats();
