alter table public.heroes
  add column gender text check (gender in ('male', 'female'));

grant update (gender) on public.heroes to authenticated;
