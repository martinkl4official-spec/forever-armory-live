-- Project Azeroth: Journey foundation
-- Profiles (with permanent Player ID), heroes, friendships, Let's Play invites.
-- Additive only: creates new objects, drops nothing.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null
    check (char_length(username) between 3 and 24 and username ~ '^[A-Za-z0-9 _.-]+$'),
  -- 12 chars, unambiguous alphabet (no 0/O/1/I). Displayed as XXXX-XXXX-XXXX.
  player_id text not null unique
    check (player_id ~ '^[A-HJ-NP-Z2-9]{12}$'),
  onboarding_done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.profiles.player_id is 'Permanent public social identifier; never updated after creation.';

-- ---------------------------------------------------------------------------
-- Heroes (a user's saved Forever characters + cached display fields)
-- ---------------------------------------------------------------------------

create table public.heroes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  first_name text not null check (first_name ~ '^[[:alpha:]]{2,12}$'),
  last_name text not null check (last_name ~ '^[[:alpha:]]{2,12}$'),
  character_key text generated always as (lower(first_name) || '-' || lower(last_name)) stored,
  race text,
  class_name text,
  spec text,
  faction text check (faction in ('ALLIANCE', 'HORDE', 'NEUTRAL')),
  level integer check (level between 1 and 100),
  item_level integer check (item_level >= 0),
  realm text,
  render_url text,
  avatar_url text,
  is_primary boolean not null default false,
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, character_key)
);

create index heroes_user_id_idx on public.heroes (user_id);
create unique index heroes_one_primary_per_user on public.heroes (user_id) where is_primary;

-- ---------------------------------------------------------------------------
-- Friendships
-- ---------------------------------------------------------------------------

create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (requester_id <> addressee_id)
);

-- One relationship per pair, regardless of who asked.
create unique index friendships_pair_unique
  on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index friendships_requester_idx on public.friendships (requester_id);
create index friendships_addressee_idx on public.friendships (addressee_id);

-- ---------------------------------------------------------------------------
-- Let's Play invites
-- ---------------------------------------------------------------------------

create table public.play_invites (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references public.profiles (id) on delete cascade,
  to_user uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'sent' check (status in ('sent', 'ready', 'maybe_later')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (from_user <> to_user)
);

create index play_invites_from_idx on public.play_invites (from_user, created_at desc);
create index play_invites_to_idx on public.play_invites (to_user, created_at desc);

-- ---------------------------------------------------------------------------
-- Private helpers (not exposed through the Data API)
-- ---------------------------------------------------------------------------

create or replace function private.generate_player_id()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- 32 chars
  bytes bytea;
  candidate text;
  i integer;
begin
  loop
    bytes := extensions.gen_random_bytes(12);
    candidate := '';
    for i in 0..11 loop
      candidate := candidate || substr(alphabet, (get_byte(bytes, i) % 32) + 1, 1);
    end loop;
    exit when not exists (select 1 from public.profiles p where p.player_id = candidate);
  end loop;
  return candidate;
end;
$$;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested text := btrim(coalesce(new.raw_user_meta_data ->> 'username', ''));
begin
  -- Username is display-only (never used for authorization).
  if char_length(requested) not between 3 and 24 or requested !~ '^[A-Za-z0-9 _.-]+$' then
    requested := 'Adventurer';
  end if;

  insert into public.profiles (id, username, player_id)
  values (new.id, requested, private.generate_player_id());
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function private.touch_updated_at();

create or replace function private.are_friends(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester_id = a and f.addressee_id = b) or (f.requester_id = b and f.addressee_id = a))
  );
$$;

revoke all on function private.generate_player_id() from public;
revoke all on function private.handle_new_user() from public;
revoke all on function private.touch_updated_at() from public;
revoke all on function private.are_friends(uuid, uuid) from public;
grant execute on function private.are_friends(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Grants: authenticated only, column-scoped updates. anon gets nothing.
-- ---------------------------------------------------------------------------

revoke all on public.profiles, public.heroes, public.friendships, public.play_invites from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (username, onboarding_done) on public.profiles to authenticated;

grant select, insert, delete on public.heroes to authenticated;
grant update (race, class_name, spec, faction, level, item_level, realm, render_url, avatar_url, is_primary, last_synced_at)
  on public.heroes to authenticated;

grant select, insert, delete on public.friendships to authenticated;
grant update (status, responded_at) on public.friendships to authenticated;

grant select, insert, delete on public.play_invites to authenticated;
grant update (status, responded_at) on public.play_invites to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.heroes enable row level security;
alter table public.friendships enable row level security;
alter table public.play_invites enable row level security;

-- Profiles hold only public card data (username, Player ID), so any signed-in
-- player can read them; this is what makes "find a friend by Player ID" work.
create policy "profiles readable by signed-in players"
  on public.profiles for select to authenticated
  using (true);

create policy "players update own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Heroes: owner has full control; accepted friends can view.
create policy "heroes visible to owner and friends"
  on public.heroes for select to authenticated
  using (
    user_id = (select auth.uid())
    or private.are_friends((select auth.uid()), user_id)
  );

create policy "owner adds heroes"
  on public.heroes for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "owner updates heroes"
  on public.heroes for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "owner removes heroes"
  on public.heroes for delete to authenticated
  using (user_id = (select auth.uid()));

-- Friendships: participants only. Requests start pending; only the addressee responds.
create policy "participants view friendships"
  on public.friendships for select to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));

create policy "players send friend requests"
  on public.friendships for insert to authenticated
  with check (requester_id = (select auth.uid()) and status = 'pending' and responded_at is null);

create policy "addressee responds to requests"
  on public.friendships for update to authenticated
  using (addressee_id = (select auth.uid()))
  with check (addressee_id = (select auth.uid()) and status in ('accepted', 'declined'));

create policy "participants remove friendships"
  on public.friendships for delete to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));

-- Let's Play: only between accepted friends; only the receiver responds.
create policy "participants view invites"
  on public.play_invites for select to authenticated
  using ((select auth.uid()) in (from_user, to_user));

create policy "friends send invites"
  on public.play_invites for insert to authenticated
  with check (
    from_user = (select auth.uid())
    and status = 'sent'
    and responded_at is null
    and private.are_friends(from_user, to_user)
  );

create policy "receiver responds to invites"
  on public.play_invites for update to authenticated
  using (to_user = (select auth.uid()))
  with check (to_user = (select auth.uid()) and status in ('ready', 'maybe_later'));

create policy "sender cancels invites"
  on public.play_invites for delete to authenticated
  using (from_user = (select auth.uid()));
