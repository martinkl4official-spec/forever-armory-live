-- Intelligence V4 foundation (additive only).
-- Forever talent builds, gear snapshots/targets, source registry, sharing.
-- Does NOT alter profiles, heroes, friendships, or play_invites.

-- ---------------------------------------------------------------------------
-- Source registry + sync history (public catalog metadata)
-- ---------------------------------------------------------------------------

create table if not exists public.intel_sources (
  id text primary key,
  label text not null,
  license text not null,
  homepage_url text,
  attribution_html text,
  capabilities jsonb not null default '[]'::jsonb,
  status text not null default 'available'
    check (status in ('available', 'unconfigured', 'degraded', 'disabled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.intel_sources (id, label, license, homepage_url, attribution_html, capabilities, status)
values
  (
    'blizzard',
    'Blizzard Battle.net Forever API',
    'Blizzard API Terms of Use',
    'https://develop.battle.net/',
    null,
    '["character","equipment","specializations","media"]'::jsonb,
    'available'
  ),
  (
    'talentsforever',
    'Talents Forever',
    'CC BY 4.0',
    'https://talentsforever.com',
    'Talent data from <a href="https://talentsforever.com">Talents Forever</a> (CC BY 4.0).',
    '["talent_trees","legacy","spellbooks"]'::jsonb,
    'available'
  ),
  (
    'wowhead',
    'Wowhead Forever (tooltips / links)',
    'Wowhead Power.js widget terms',
    'https://www.wowhead.com/tooltips',
    'Item tooltips by <a href="https://www.wowhead.com/forever/">Wowhead</a>.',
    '["tooltips","deep_links"]'::jsonb,
    'available'
  ),
  (
    'foreverdb',
    'ForeverDB API',
    'GPL-3.0 with attribution term',
    'https://foreverdb.net/developers',
    'Data from <a href="https://foreverdb.net">ForeverDB.net</a>.',
    '["items","bis","dungeons","loot"]'::jsonb,
    'unconfigured'
  )
on conflict (id) do nothing;

create table if not exists public.intel_sync_runs (
  id uuid primary key default gen_random_uuid(),
  source_id text not null references public.intel_sources (id) on delete cascade,
  status text not null check (status in ('ok', 'partial', 'failed', 'skipped')),
  game_build text,
  detail text,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create index if not exists intel_sync_runs_source_idx
  on public.intel_sync_runs (source_id, started_at desc);

-- ---------------------------------------------------------------------------
-- Private user builds & snapshots
-- ---------------------------------------------------------------------------

create table if not exists public.intel_talent_builds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  hero_id uuid references public.heroes (id) on delete set null,
  name text not null check (char_length(name) between 1 and 80),
  description text check (description is null or char_length(description) <= 2000),
  notes text check (notes is null or char_length(notes) <= 4000),
  activity text not null default 'custom'
    check (activity in ('leveling', 'pve', 'pvp', 'custom')),
  class_slug text not null,
  level_cap integer not null default 60 check (level_cap between 1 and 60),
  allocation jsonb not null default '{}'::jsonb,
  points_spent integer not null default 0 check (points_spent >= 0),
  data_source text not null default 'talentsforever',
  data_license text not null default 'CC BY 4.0',
  game_build text,
  share_token text unique,
  share_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists intel_talent_builds_user_idx
  on public.intel_talent_builds (user_id, updated_at desc);
create index if not exists intel_talent_builds_hero_idx
  on public.intel_talent_builds (hero_id)
  where hero_id is not null;

create table if not exists public.intel_gear_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  hero_id uuid references public.heroes (id) on delete set null,
  name text not null check (char_length(name) between 1 and 80),
  description text check (description is null or char_length(description) <= 2000),
  notes text check (notes is null or char_length(notes) <= 4000),
  activity text not null default 'custom'
    check (activity in ('leveling', 'pve', 'pvp', 'custom')),
  slots jsonb not null default '{}'::jsonb,
  is_bis_claim boolean not null default false,
  data_source text not null default 'user',
  share_token text unique,
  share_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists intel_gear_sets_user_idx
  on public.intel_gear_sets (user_id, updated_at desc);

create table if not exists public.intel_hero_equipment_snaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  hero_id uuid not null references public.heroes (id) on delete cascade,
  items jsonb not null,
  item_level integer,
  fingerprint text not null,
  source text not null default 'blizzard',
  captured_at timestamptz not null default now(),
  unique (hero_id, fingerprint)
);

create index if not exists intel_hero_equipment_snaps_hero_idx
  on public.intel_hero_equipment_snaps (hero_id, captured_at desc);

create table if not exists public.intel_hero_talent_snaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  hero_id uuid not null references public.heroes (id) on delete cascade,
  payload jsonb not null,
  fingerprint text not null,
  source text not null default 'blizzard',
  captured_at timestamptz not null default now(),
  unique (hero_id, fingerprint)
);

create index if not exists intel_hero_talent_snaps_hero_idx
  on public.intel_hero_talent_snaps (hero_id, captured_at desc);

create table if not exists public.intel_build_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  hero_id uuid references public.heroes (id) on delete set null,
  name text not null check (char_length(name) between 1 and 80),
  description text check (description is null or char_length(description) <= 2000),
  notes text check (notes is null or char_length(notes) <= 4000),
  activity text not null default 'custom'
    check (activity in ('leveling', 'pve', 'pvp', 'custom')),
  talent_build_id uuid references public.intel_talent_builds (id) on delete set null,
  gear_set_id uuid references public.intel_gear_sets (id) on delete set null,
  share_token text unique,
  share_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists intel_build_plans_user_idx
  on public.intel_build_plans (user_id, updated_at desc);

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------

create or replace function public.intel_touch_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists intel_talent_builds_touch on public.intel_talent_builds;
create trigger intel_talent_builds_touch
  before update on public.intel_talent_builds
  for each row execute function public.intel_touch_updated_at();

drop trigger if exists intel_gear_sets_touch on public.intel_gear_sets;
create trigger intel_gear_sets_touch
  before update on public.intel_gear_sets
  for each row execute function public.intel_touch_updated_at();

drop trigger if exists intel_build_plans_touch on public.intel_build_plans;
create trigger intel_build_plans_touch
  before update on public.intel_build_plans
  for each row execute function public.intel_touch_updated_at();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.intel_sources enable row level security;
alter table public.intel_sync_runs enable row level security;
alter table public.intel_talent_builds enable row level security;
alter table public.intel_gear_sets enable row level security;
alter table public.intel_hero_equipment_snaps enable row level security;
alter table public.intel_hero_talent_snaps enable row level security;
alter table public.intel_build_plans enable row level security;

-- Catalog: authenticated users may read source registry
drop policy if exists intel_sources_select on public.intel_sources;
create policy intel_sources_select on public.intel_sources
  for select to authenticated using (true);

drop policy if exists intel_sync_runs_select on public.intel_sync_runs;
create policy intel_sync_runs_select on public.intel_sync_runs
  for select to authenticated using (true);

-- Talent builds: owner full access; shared readable when enabled
drop policy if exists intel_talent_builds_owner on public.intel_talent_builds;
create policy intel_talent_builds_owner on public.intel_talent_builds
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists intel_talent_builds_shared_read on public.intel_talent_builds;
create policy intel_talent_builds_shared_read on public.intel_talent_builds
  for select to authenticated
  using (share_enabled = true and share_token is not null);

drop policy if exists intel_gear_sets_owner on public.intel_gear_sets;
create policy intel_gear_sets_owner on public.intel_gear_sets
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists intel_gear_sets_shared_read on public.intel_gear_sets;
create policy intel_gear_sets_shared_read on public.intel_gear_sets
  for select to authenticated
  using (share_enabled = true and share_token is not null);

drop policy if exists intel_equip_snaps_owner on public.intel_hero_equipment_snaps;
create policy intel_equip_snaps_owner on public.intel_hero_equipment_snaps
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists intel_talent_snaps_owner on public.intel_hero_talent_snaps;
create policy intel_talent_snaps_owner on public.intel_hero_talent_snaps
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists intel_build_plans_owner on public.intel_build_plans;
create policy intel_build_plans_owner on public.intel_build_plans
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists intel_build_plans_shared_read on public.intel_build_plans;
create policy intel_build_plans_shared_read on public.intel_build_plans
  for select to authenticated
  using (share_enabled = true and share_token is not null);
