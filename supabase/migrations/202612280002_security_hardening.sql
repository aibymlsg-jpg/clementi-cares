-- ============================================================================
-- Security hardening: tiers, ratings, private profile data, chats and reviews
-- ============================================================================
-- Fixes:
--   1. Members could edit their own rating, exchange counts, repayment deadline
--      and tier override expiry, which unlocked higher-risk services.
--   2. The browser chose a listing's risk tier, and tier rules were not checked
--      when publishing or responding (roadmap Phase 1, items 3 and 4).
--   3. Every signed-in member could read all members' contact details, emergency
--      contact, mobility notes and balance.
--   4. A chat could name someone other than the listing's owner, or be opened on
--      a listing that is not published.
--   5. Anyone could review anyone, without a completed exchange between them.
--
-- DEPLOY ORDER: deploy the matching app version first, then apply this file.
-- The new app works before and after it; older app versions cannot load profiles
-- once it is applied.
-- ============================================================================

-- ============================================================================
-- 1. Protect every staff- or system-managed profile field
-- ============================================================================
create or replace function public.guard_profile_sensitive_fields()
returns trigger
language plpgsql
as $$
begin
  if new.hp_balance is distinct from old.hp_balance
     or new.hours_provided is distinct from old.hours_provided
     or new.hours_received is distinct from old.hours_received
     or new.negative_balance_since is distinct from old.negative_balance_since
     or new.repayment_due_at is distinct from old.repayment_due_at
     or new.offers_completed_count is distinct from old.offers_completed_count
     or new.requests_completed_count is distinct from old.requests_completed_count
     or new.total_exchanges_count is distinct from old.total_exchanges_count
     or new.average_rating is distinct from old.average_rating
     or new.reviews_count is distinct from old.reviews_count
     or new.role is distinct from old.role
     or new.account_status is distinct from old.account_status
     or new.is_vip is distinct from old.is_vip
     or new.vip_reason is distinct from old.vip_reason
     or new.staff_groups is distinct from old.staff_groups
     or new.temporary_tier_override is distinct from old.temporary_tier_override
     or new.tier_override_expires_at is distinct from old.tier_override_expires_at
     or new.tier_override_reason is distinct from old.tier_override_reason
     or new.email is distinct from old.email
     or new.created_at is distinct from old.created_at then
    if coalesce(current_setting('app.allow_sensitive_profile_mutation', true), 'false') <> 'true' then
      raise exception 'Balance, rating, exchange counts, role, status, VIP, groups, tier overrides and email cannot be edited directly.';
    end if;
  end if;

  if new.hp_balance < -2.0 then
    raise exception 'Balance cannot dip below -2.0 HP credits.';
  end if;

  return new;
end;
$$;

-- Ratings are now guarded, so the review trigger must declare itself authorised.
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

  perform set_config('app.allow_sensitive_profile_mutation', 'true', true);

  update public.profiles
  set average_rating = v_avg, reviews_count = v_cnt
  where id = new.reviewee_id;

  perform set_config('app.allow_sensitive_profile_mutation', 'false', true);

  return new;
end;
$$;

-- ============================================================================
-- 2. Service catalogue: the database decides each listing's tier
-- ============================================================================
-- Keep in step with src/lib/clementi/catalog.ts.
create table if not exists public.service_catalogue (
  category text not null,
  service_name text not null,
  risk_tier integer not null check (risk_tier in (1, 2, 3)),
  primary key (category, service_name)
);

insert into public.service_catalogue (category, service_name, risk_tier) values
  ('Home Help', 'House cleaning', 2),
  ('Home Help', 'Basic repairs', 3),
  ('Home Help', 'Water plants', 1),
  ('Home Help', 'Feeding pets', 3),
  ('Home Help', 'Cooking (and eating together)', 2),
  ('Technology and Digital Help', 'Using social media', 1),
  ('Technology and Digital Help', 'Using AI', 2),
  ('Technology and Digital Help', 'PHV booking', 2),
  ('Technology and Digital Help', 'Device troubleshooting', 2),
  ('Technology and Digital Help', 'Internet research', 1),
  ('Technology and Digital Help', 'Sending emails', 1),
  ('Technology and Digital Help', 'Making appointments online', 2),
  ('Errands and Transportation', 'Getting groceries', 1),
  ('Errands and Transportation', 'Ferrying service', 2),
  ('Errands and Transportation', 'Food deliveries', 1),
  ('Errands and Transportation', 'Moving furniture', 3),
  ('Errands and Transportation', 'Ferrying to medical appointments', 3),
  ('Caregiving and Companionship', 'Childminding', 3),
  ('Caregiving and Companionship', 'Seniorminding', 3),
  ('Caregiving and Companionship', 'Petminding', 3),
  ('Caregiving and Companionship', 'Conversation buddies', 1),
  ('Caregiving and Companionship', 'Game buddies (Rummy O, Mahjong)', 1),
  ('Caregiving and Companionship', 'Exercise buddies', 1),
  ('Skills Sharing', 'Languages (translation, speaking, writing)', 1),
  ('Skills Sharing', 'Photography', 1),
  ('Skills Sharing', 'Exercises', 2),
  ('Skills Sharing', 'Cooking help', 2),
  ('Skills Sharing', 'Homework help', 2),
  ('Skills Sharing', 'Resume help', 2),
  ('Skills Sharing', 'Mentoring younger persons', 2),
  ('Item Sharing', 'Book library', 1),
  ('Item Sharing', 'Tool library', 1),
  ('Community Activities', 'Setting up event spaces', 1),
  ('Community Activities', 'Designing posters', 1),
  ('Community Activities', 'Sorting recyclables', 1),
  ('Community Activities', 'Community facilitation roles', 2)
on conflict (category, service_name) do update set risk_tier = excluded.risk_tier;

alter table public.service_catalogue enable row level security;

drop policy if exists "Service catalogue readable" on public.service_catalogue;
create policy "Service catalogue readable" on public.service_catalogue
  for select to authenticated using (true);

-- Correct existing listings (done before the trigger below exists, so nothing is blocked).
update public.listings l
set risk_tier = c.risk_tier
from public.service_catalogue c
where c.category = l.category
  and c.service_name = l.service_name
  and l.risk_tier is distinct from c.risk_tier;

create or replace function public.enforce_listing_tier()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tier integer;
  v_owner public.profiles;
  v_check boolean;
begin
  select risk_tier into v_tier
  from public.service_catalogue
  where category = new.category and service_name = new.service_name;
  if not found then
    raise exception '"%" is not an approved service in %.', new.service_name, new.category;
  end if;

  -- Whatever the browser sent is ignored.
  new.risk_tier := v_tier;

  -- Check when a listing becomes published, or changes what it offers while published.
  -- Unrelated edits, pausing and closing are always allowed.
  v_check := new.status = 'published';
  if v_check and tg_op = 'UPDATE' then
    v_check := old.status is distinct from new.status
      or old.listing_type is distinct from new.listing_type
      or old.risk_tier is distinct from new.risk_tier;
  end if;

  if v_check then
    select * into v_owner from public.profiles where id = new.owner_id;
    if public.get_effective_max_tier(v_owner, new.listing_type = 'offer') < v_tier then
      raise exception 'You do not currently meet the Tier % requirements to publish this listing.', v_tier;
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_listing_tier() from public, anon, authenticated;

drop trigger if exists trg_enforce_listing_tier on public.listings;
create trigger trg_enforce_listing_tier
  before insert or update on public.listings
  for each row execute function public.enforce_listing_tier();

-- ============================================================================
-- 3. Responding: real owner, published listing, eligible responder
-- ============================================================================
create or replace function public.enforce_thread_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_listing public.listings;
  v_responder public.profiles;
begin
  select * into v_listing from public.listings where id = new.listing_id;
  if not found or v_listing.status <> 'published' then
    raise exception 'This listing is no longer open for responses.';
  end if;
  if new.owner_id is distinct from v_listing.owner_id then
    raise exception 'A chat must be with the owner of the listing.';
  end if;

  -- Responding to a Request means offering help; responding to an Offer means asking for it.
  select * into v_responder from public.profiles where id = new.responder_id;
  if public.get_effective_max_tier(v_responder, v_listing.listing_type = 'request') < v_listing.risk_tier then
    raise exception 'You do not currently meet the Tier % requirements to respond to this listing.', v_listing.risk_tier;
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_thread_rules() from public, anon, authenticated;

drop trigger if exists trg_enforce_thread_rules on public.chat_threads;
create trigger trg_enforce_thread_rules
  before insert on public.chat_threads
  for each row execute function public.enforce_thread_rules();

-- ============================================================================
-- 4. Reviews: only between the two people in a confirmed exchange
-- ============================================================================
drop policy if exists "Exchange participants leave reviews" on public.reviews;
create policy "Exchange participants leave reviews" on public.reviews
  for insert to authenticated with check (
    auth.uid() = reviewer_id
    and exists (
      select 1 from public.exchanges e
      where e.id = exchange_id
        and e.status = 'confirmed'
        and (
          (e.provider_id = reviewer_id and e.receiver_id = reviewee_id)
          or (e.receiver_id = reviewer_id and e.provider_id = reviewee_id)
        )
    )
  );

-- ============================================================================
-- 5. Private profile data
-- ============================================================================
-- Members may read only the columns a neighbour needs. Columns added to profiles
-- later are private until they are granted here, in a new migration.
revoke select on public.profiles from anon, authenticated;
grant select (
  id, role, full_name, planning_area, nearest_mrt, languages_spoken, member_tags,
  skills_offered, interests, typical_availability, bio,
  offers_completed_count, requests_completed_count, total_exchanges_count,
  average_rating, reviews_count, temporary_tier_override, tier_override_expires_at,
  onboarding_completed, created_at
) on public.profiles to authenticated;

-- Full rows: your own, or everyone's for admins and Community Navigators.
create or replace function public.get_full_profiles()
returns setof public.profiles
language sql
stable
security definer
set search_path = public
as $$
  select p.*
  from public.profiles p
  where p.id = auth.uid()
     or exists (
       select 1 from public.profiles me
       where me.id = auth.uid() and me.role in ('admin', 'navigator')
     );
$$;

revoke all on function public.get_full_profiles() from public, anon;
grant execute on function public.get_full_profiles() to authenticated;
