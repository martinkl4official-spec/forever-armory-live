-- Primary hero changes and removal run in one transaction per roster owner.
-- The first hero on an empty roster becomes primary even if two inserts race.

create or replace function private.assign_first_primary()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.heroes h
    where h.user_id = new.user_id
      and h.is_primary
  ) then
    new.is_primary := true;
  end if;
  return new;
end;
$$;

drop trigger if exists heroes_assign_first_primary on public.heroes;
create trigger heroes_assign_first_primary
  before insert on public.heroes
  for each row execute function private.assign_first_primary();

create or replace function public.set_primary_hero(p_hero_id uuid)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  owner uuid := (select auth.uid());
  remaining integer;
begin
  if owner is null then
    raise exception 'Sign in required';
  end if;

  perform 1
  from public.heroes
  where user_id = owner
  for update;

  if not exists (
    select 1 from public.heroes where id = p_hero_id and user_id = owner
  ) then
    raise exception 'That hero is not on your journey.';
  end if;

  update public.heroes
  set is_primary = false
  where user_id = owner
    and is_primary
    and id <> p_hero_id;

  update public.heroes
  set is_primary = true
  where id = p_hero_id
    and user_id = owner;

  select count(*)::integer into remaining
  from public.heroes
  where user_id = owner;

  return remaining;
end;
$$;

create or replace function public.remove_hero(p_hero_id uuid)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  owner uuid := (select auth.uid());
  was_primary boolean;
  remaining integer;
  next_id uuid;
begin
  if owner is null then
    raise exception 'Sign in required';
  end if;

  perform 1
  from public.heroes
  where user_id = owner
  for update;

  select is_primary into was_primary
  from public.heroes
  where id = p_hero_id
    and user_id = owner;

  if was_primary is null then
    raise exception 'That hero is not on your journey.';
  end if;

  delete from public.heroes
  where id = p_hero_id
    and user_id = owner;

  if was_primary then
    select id into next_id
    from public.heroes
    where user_id = owner
    order by created_at, id
    limit 1;

    if next_id is not null then
      update public.heroes
      set is_primary = true
      where id = next_id
        and user_id = owner;
    end if;
  end if;

  select count(*)::integer into remaining
  from public.heroes
  where user_id = owner;

  return remaining;
end;
$$;

revoke all on function public.set_primary_hero(uuid) from public, anon;
revoke all on function public.remove_hero(uuid) from public, anon;
grant execute on function public.set_primary_hero(uuid) to authenticated;
grant execute on function public.remove_hero(uuid) to authenticated;

-- Saved plans and snapshots may only point at a hero owned by the same account.
create or replace function private.enforce_owned_hero_ref()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.hero_id is not null and not exists (
    select 1
    from public.heroes h
    where h.id = new.hero_id
      and h.user_id = new.user_id
  ) then
    raise exception 'hero does not belong to this account';
  end if;
  return new;
end;
$$;

drop trigger if exists intel_talent_builds_owned_hero on public.intel_talent_builds;
create trigger intel_talent_builds_owned_hero
  before insert or update of hero_id, user_id on public.intel_talent_builds
  for each row execute function private.enforce_owned_hero_ref();

drop trigger if exists intel_gear_sets_owned_hero on public.intel_gear_sets;
create trigger intel_gear_sets_owned_hero
  before insert or update of hero_id, user_id on public.intel_gear_sets
  for each row execute function private.enforce_owned_hero_ref();

drop trigger if exists intel_build_plans_owned_hero on public.intel_build_plans;
create trigger intel_build_plans_owned_hero
  before insert or update of hero_id, user_id on public.intel_build_plans
  for each row execute function private.enforce_owned_hero_ref();

drop trigger if exists intel_equip_snaps_owned_hero on public.intel_hero_equipment_snaps;
create trigger intel_equip_snaps_owned_hero
  before insert or update of hero_id, user_id on public.intel_hero_equipment_snaps
  for each row execute function private.enforce_owned_hero_ref();

drop trigger if exists intel_talent_snaps_owned_hero on public.intel_hero_talent_snaps;
create trigger intel_talent_snaps_owned_hero
  before insert or update of hero_id, user_id on public.intel_hero_talent_snaps
  for each row execute function private.enforce_owned_hero_ref();
