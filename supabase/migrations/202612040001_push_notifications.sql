-- Clementi Cares (TBC): Web Push notifications
--
-- Design:
--   * push_subscriptions   one row per device/browser that has enabled notifications.
--   * notification_queue   outbox. Rows are written ONLY by the triggers below (security definer),
--                          in the same transaction as the event, so notifications cannot be lost
--                          or forged by clients. The server route /api/push/dispatch (service role)
--                          claims pending rows and delivers them with web-push.
--   * Lock-screen privacy: notification text names WHO and WHAT LISTING, never chat message
--                          content (addresses are shared in chat; devices are often shared).
--
-- Any future sender (staff UI, scheduled inactive-member nudges, an AI agent) should enqueue via
-- public.enqueue_notification() from trusted server code, never directly from the browser.

-- ============================================================================
-- 1. TABLES
-- ============================================================================
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text not null default '',
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create index if not exists idx_push_subscriptions_user on public.push_subscriptions (user_id);

create table if not exists public.notification_queue (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (
    kind in ('chat_message', 'new_response', 'hours_to_confirm', 'hours_confirmed', 'announcement', 'test')
  ),
  title text not null,
  body text not null default '',
  url text not null default '/',
  tag text,
  status text not null default 'pending' check (status in ('pending', 'sending', 'sent', 'failed', 'skipped')),
  attempts integer not null default 0,
  last_error text,
  -- clock_timestamp(), not now(): several events in one transaction (e.g. respond + first
  -- message) must keep their real order, because same-tag alerts replace each other on phones.
  created_at timestamptz not null default clock_timestamp(),
  claimed_at timestamptz,
  sent_at timestamptz
);

create index if not exists idx_notification_queue_pending
  on public.notification_queue (created_at) where status in ('pending', 'sending');

-- RLS: users manage only their own subscriptions (via the RPCs below). The queue has no
-- policies at all, so only the service role (server) can read or change it.
alter table public.push_subscriptions enable row level security;
alter table public.notification_queue enable row level security;

drop policy if exists "Users view own push subscriptions" on public.push_subscriptions;
create policy "Users view own push subscriptions" on public.push_subscriptions
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users delete own push subscriptions" on public.push_subscriptions;
create policy "Users delete own push subscriptions" on public.push_subscriptions
  for delete to authenticated using (auth.uid() = user_id);

-- ============================================================================
-- 2. SUBSCRIPTION RPCs (called from the browser)
-- ============================================================================
-- Upsert by endpoint and (re)assign it to the current user. Handles a shared phone where a
-- different member signs in and enables notifications on the same browser.
create or replace function public.register_push_subscription(
  p_endpoint text,
  p_p256dh text,
  p_auth text,
  p_user_agent text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Authentication required.'; end if;
  if p_endpoint !~ '^https://' then raise exception 'Invalid push endpoint.'; end if;

  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, left(coalesce(p_user_agent, ''), 300))
  on conflict (endpoint) do update
    set user_id = excluded.user_id,
        p256dh = excluded.p256dh,
        auth = excluded.auth,
        user_agent = excluded.user_agent,
        last_seen_at = now();
end;
$$;

create or replace function public.unregister_push_subscription(p_endpoint text)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid();
$$;

revoke all on function public.register_push_subscription(text, text, text, text) from public, anon;
revoke all on function public.unregister_push_subscription(text) from public, anon;
grant execute on function public.register_push_subscription(text, text, text, text) to authenticated;
grant execute on function public.unregister_push_subscription(text) to authenticated;

-- ============================================================================
-- 3. ENQUEUE + DISPATCH HELPERS (server / triggers only)
-- ============================================================================
create or replace function public.enqueue_notification(
  p_user_id uuid,
  p_kind text,
  p_title text,
  p_body text,
  p_url text,
  p_tag text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Skip users with no device subscribed, and suspended accounts.
  if not exists (select 1 from public.push_subscriptions s where s.user_id = p_user_id) then
    return;
  end if;
  if exists (select 1 from public.profiles p where p.id = p_user_id and p.account_status = 'suspended') then
    return;
  end if;

  insert into public.notification_queue (user_id, kind, title, body, url, tag)
  values (p_user_id, p_kind, left(p_title, 120), left(coalesce(p_body, ''), 240), coalesce(p_url, '/'), p_tag);
end;
$$;

-- Atomically claim a batch for delivery. Rows stuck in 'sending' for > 5 minutes
-- (e.g. a crashed dispatcher) become claimable again.
create or replace function public.claim_notification_batch(p_limit integer default 50)
returns setof public.notification_queue
language sql
security definer
set search_path = public
as $$
  update public.notification_queue q
  set status = 'sending', claimed_at = now(), attempts = q.attempts + 1
  where q.id in (
    select id from public.notification_queue
    where (status = 'pending')
       or (status = 'sending' and claimed_at < now() - interval '5 minutes')
    order by created_at
    limit greatest(1, least(p_limit, 200))
    for update skip locked
  )
  returning q.*;
$$;

revoke all on function public.enqueue_notification(uuid, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.claim_notification_batch(integer) from public, anon, authenticated;
grant execute on function public.enqueue_notification(uuid, text, text, text, text, text) to service_role;
grant execute on function public.claim_notification_batch(integer) to service_role;

-- The member's name as they entered it (registration asks for "name or preferred name").
-- Deliberately not split into "first name": honorifics ("Mdm Tan"), surname-first Chinese names
-- ("Tan Ah Hock") and prefixes ("Ah Hock") make any word-splitting wrong for Singapore names.
create or replace function public.notification_display_name(p_user_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(nullif(left(trim(full_name), 40), ''), 'A neighbour')
  from public.profiles where id = p_user_id;
$$;

-- ============================================================================
-- 4. EVENT TRIGGERS
-- ============================================================================

-- 4a. New chat message -> the other participant
create or replace function public.notify_on_chat_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_thread public.chat_threads;
  v_title text;
  v_recipient uuid;
begin
  if new.is_system then return new; end if;

  select * into v_thread from public.chat_threads where id = new.thread_id;
  if not found then return new; end if;

  v_recipient := case when new.sender_id = v_thread.owner_id then v_thread.responder_id else v_thread.owner_id end;
  select title into v_title from public.listings where id = v_thread.listing_id;

  perform public.enqueue_notification(
    v_recipient,
    'chat_message',
    format('New message from %s', public.notification_display_name(new.sender_id)),
    format('About "%s". Tap to read and reply.', coalesce(v_title, 'your listing')),
    format('/exchanges?thread=%s', v_thread.id),
    format('thread-%s', v_thread.id)          -- collapses repeated messages into one alert
  );
  return new;
end;
$$;

drop trigger if exists trg_notify_chat_message on public.chat_messages;
create trigger trg_notify_chat_message
  after insert on public.chat_messages
  for each row execute function public.notify_on_chat_message();

-- 4b. Someone responds to a listing (new thread) -> listing owner
create or replace function public.notify_on_new_thread()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_listing public.listings;
begin
  select * into v_listing from public.listings where id = new.listing_id;
  if not found then return new; end if;

  perform public.enqueue_notification(
    new.owner_id,
    'new_response',
    format('%s responded to your %s', public.notification_display_name(new.responder_id), v_listing.listing_type),
    format('"%s". Tap to chat and arrange a time.', v_listing.title),
    format('/exchanges?thread=%s', new.id),
    format('thread-%s', new.id)
  );
  return new;
end;
$$;

drop trigger if exists trg_notify_new_thread on public.chat_threads;
create trigger trg_notify_new_thread
  after insert on public.chat_threads
  for each row execute function public.notify_on_new_thread();

-- 4c. Hours recorded -> receiver must confirm; 4d. Confirmed -> provider earned HP
create or replace function public.notify_on_exchange_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_service text;
begin
  select service_name into v_service from public.listings where id = new.listing_id;

  if tg_op = 'INSERT' and new.status = 'pending_confirmation' then
    perform public.enqueue_notification(
      new.receiver_id,
      'hours_to_confirm',
      'Please confirm hours',
      format('%s recorded %s hr for %s. Tap to confirm.',
             public.notification_display_name(new.provider_id), new.recorded_hours, coalesce(v_service, 'your exchange')),
      format('/exchanges?thread=%s', new.thread_id),
      format('exchange-%s', new.id)
    );
  elsif tg_op = 'UPDATE' and new.status = 'confirmed' and old.status is distinct from 'confirmed' then
    perform public.enqueue_notification(
      new.provider_id,
      'hours_confirmed',
      format('You earned %s HP', new.recorded_hours),
      format('%s confirmed your help with %s. Thank you!',
             public.notification_display_name(new.receiver_id), coalesce(v_service, 'an exchange')),
      '/wallet',
      format('exchange-%s', new.id)
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notify_exchange_change on public.exchanges;
create trigger trg_notify_exchange_change
  after insert or update of status on public.exchanges
  for each row execute function public.notify_on_exchange_change();

-- 4e. Staff announcement -> all members with notifications enabled (except the author)
create or replace function public.notify_on_announcement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notification_queue (user_id, kind, title, body, url, tag)
  select distinct s.user_id, 'announcement', left(new.title, 120), left(new.body, 240), '/', format('announcement-%s', new.id)
  from public.push_subscriptions s
  join public.profiles p on p.id = s.user_id
  where p.account_status <> 'suspended'
    and s.user_id is distinct from new.created_by;
  return new;
end;
$$;

drop trigger if exists trg_notify_announcement on public.announcements;
create trigger trg_notify_announcement
  after insert on public.announcements
  for each row execute function public.notify_on_announcement();

-- Trigger functions must not be callable directly.
revoke all on function public.notify_on_chat_message() from public, anon, authenticated;
revoke all on function public.notify_on_new_thread() from public, anon, authenticated;
revoke all on function public.notify_on_exchange_change() from public, anon, authenticated;
revoke all on function public.notify_on_announcement() from public, anon, authenticated;
revoke all on function public.notification_display_name(uuid) from public, anon, authenticated;
