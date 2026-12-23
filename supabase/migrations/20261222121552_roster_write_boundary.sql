begin;

-- Reserve primary selection and removal for the owner-checked RPCs. Keep
-- metadata updates available through the existing column grants.
lock table public.heroes in share row exclusive mode;

revoke update (is_primary), delete on public.heroes from authenticated;

-- Every roster-changing path takes the same transaction lock before deciding
-- which hero is primary. A new row cannot choose or skip the primary flag.
create or replace function private.assign_first_primary()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text, 20752));
  new.is_primary := not exists (
    select 1 from public.heroes h where h.user_id = new.user_id and h.is_primary
  );
  return new;
end;
$$;

-- Repair rosters left without a primary by the old multi-statement path.
with successors as (
  select distinct on (h.user_id) h.id
  from public.heroes h
  where not exists (
    select 1 from public.heroes primary_hero
    where primary_hero.user_id = h.user_id and primary_hero.is_primary
  )
  order by h.user_id, h.created_at, h.id
)
update public.heroes h
set is_primary = true
from successors
where h.id = successors.id;

create or replace function public.set_primary_hero(p_hero_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner uuid := (select auth.uid());
  remaining integer;
begin
  if owner is null then
    raise exception 'Sign in required';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(owner::text, 20752));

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
security definer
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

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(owner::text, 20752));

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

commit;
