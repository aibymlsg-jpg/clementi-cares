-- ============================================================================
-- Admin member management: VIP, staff-assigned groups, audited member updates
-- ============================================================================
-- Adds:
--   * profiles.is_vip / vip_reason: staff-designated VIP members.
--   * profiles.staff_groups: staff-assigned groups (orientation cohorts, RCs,
--     pilot cohorts). Members cannot set these themselves; they are also the
--     basis for targeting announcements later (roadmap open decision #4).
--   * admin_update_member(): the only way to change a member's role, account
--     status, VIP flag or groups, with an audit log entry for every change.
-- Fixes:
--   * account_status was not protected, so a suspended member could reactivate
--     their own account through the "Own profile updatable" policy.
-- ============================================================================

alter table public.profiles
  add column if not exists is_vip boolean not null default false,
  add column if not exists vip_reason text not null default '',
  add column if not exists staff_groups text[] not null default '{}';

create index if not exists idx_profiles_status on public.profiles (account_status);
create index if not exists idx_profiles_vip on public.profiles (is_vip) where is_vip;
create index if not exists idx_profiles_staff_groups on public.profiles using gin (staff_groups);

-- Protect staff-managed fields from self-service updates.
create or replace function public.guard_profile_sensitive_fields()
returns trigger
language plpgsql
as $$
begin
  if new.hp_balance is distinct from old.hp_balance
     or new.hours_provided is distinct from old.hours_provided
     or new.hours_received is distinct from old.hours_received
     or new.role is distinct from old.role
     or new.account_status is distinct from old.account_status
     or new.is_vip is distinct from old.is_vip
     or new.vip_reason is distinct from old.vip_reason
     or new.staff_groups is distinct from old.staff_groups
     or new.temporary_tier_override is distinct from old.temporary_tier_override then
    if coalesce(current_setting('app.allow_sensitive_profile_mutation', true), 'false') <> 'true' then
      raise exception 'Balance, role, status, VIP, groups and tier overrides can only be changed via authorized RPCs.';
    end if;
  end if;

  if new.hp_balance < -2.0 then
    raise exception 'Balance cannot dip below -2.0 HP credits.';
  end if;

  return new;
end;
$$;

-- Admin: update a member's role, status, VIP flag and groups. NULL = unchanged.
create or replace function public.admin_update_member(
  p_target_user_id uuid,
  p_role text default null,
  p_account_status text default null,
  p_is_vip boolean default null,
  p_vip_reason text default null,
  p_staff_groups text[] default null,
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
  v_before public.profiles;
  v_updated public.profiles;
  v_groups text[];
begin
  if v_uid is null then raise exception 'Authentication required.'; end if;
  select * into v_actor from public.profiles where id = v_uid;
  if v_actor.role is distinct from 'admin' then
    raise exception 'Only System Admins can manage members.';
  end if;
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'A reason is required for the audit log.';
  end if;

  select * into v_before from public.profiles where id = p_target_user_id for update;
  if not found then raise exception 'Member not found.'; end if;

  if p_role is not null and p_role not in ('member', 'navigator', 'admin') then
    raise exception 'Invalid role.';
  end if;
  if p_account_status is not null and p_account_status not in ('active', 'restricted', 'suspended') then
    raise exception 'Invalid account status.';
  end if;
  -- Prevent admins locking themselves out.
  if p_target_user_id = v_uid and (
       (p_role is not null and p_role <> 'admin')
       or (p_account_status is not null and p_account_status <> 'active')
     ) then
    raise exception 'You cannot remove your own admin role or restrict your own account.';
  end if;

  if p_staff_groups is not null then
    select coalesce(array_agg(distinct g order by g), '{}')
      into v_groups
      from unnest(p_staff_groups) as t(raw), lateral (select trim(raw) as g) x
     where g <> '';
  end if;

  perform set_config('app.allow_sensitive_profile_mutation', 'true', true);

  update public.profiles
  set
    role = coalesce(p_role, role),
    account_status = coalesce(p_account_status, account_status),
    is_vip = coalesce(p_is_vip, is_vip),
    vip_reason = case
      when p_is_vip = false then ''
      when p_vip_reason is not null then trim(p_vip_reason)
      else vip_reason
    end,
    staff_groups = coalesce(v_groups, staff_groups)
  where id = p_target_user_id
  returning * into v_updated;

  insert into public.audit_logs (actor_id, action, target_user_id, details)
  values (
    v_uid,
    'update_member',
    p_target_user_id,
    jsonb_strip_nulls(jsonb_build_object(
      'reason', trim(p_reason),
      'role', case when v_updated.role is distinct from v_before.role
                then jsonb_build_object('from', v_before.role, 'to', v_updated.role) end,
      'account_status', case when v_updated.account_status is distinct from v_before.account_status
                then jsonb_build_object('from', v_before.account_status, 'to', v_updated.account_status) end,
      'is_vip', case when v_updated.is_vip is distinct from v_before.is_vip
                then jsonb_build_object('from', v_before.is_vip, 'to', v_updated.is_vip) end,
      'staff_groups', case when v_updated.staff_groups is distinct from v_before.staff_groups
                then jsonb_build_object('from', v_before.staff_groups, 'to', v_updated.staff_groups) end
    ))
  );

  return v_updated;
end;
$$;

grant execute on function public.admin_update_member(uuid, text, text, boolean, text, text[], text) to authenticated;

-- Client decision (8 Dec 2026): only admins post announcements, not Navigators.
drop policy if exists "Staff create announcements" on public.announcements;
drop policy if exists "Admins create announcements" on public.announcements;
create policy "Admins create announcements" on public.announcements
  for insert to authenticated with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );
