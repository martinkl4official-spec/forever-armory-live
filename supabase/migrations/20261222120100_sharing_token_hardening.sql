-- Token-scoped sharing. Direct table reads stay owner-only.
-- A signed-in caller may load one shared talent build only by presenting its token.
-- Notes, hero id, owner id, and the token itself are not returned.

drop policy if exists intel_talent_builds_shared_read on public.intel_talent_builds;
drop policy if exists intel_gear_sets_shared_read on public.intel_gear_sets;
drop policy if exists intel_build_plans_shared_read on public.intel_build_plans;

create or replace function public.get_shared_talent_build(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  if p_token is null or char_length(p_token) < 16 or char_length(p_token) > 128 then
    return null;
  end if;

  select jsonb_build_object(
    'name', b.name,
    'description', b.description,
    'activity', b.activity,
    'class_slug', b.class_slug,
    'level_cap', b.level_cap,
    'allocation', b.allocation,
    'points_spent', b.points_spent,
    'updated_at', b.updated_at
  )
  into result
  from public.intel_talent_builds b
  where b.share_enabled = true
    and b.share_token = p_token;

  return result;
end;
$$;

revoke all on function public.get_shared_talent_build(text) from public, anon;
grant execute on function public.get_shared_talent_build(text) to authenticated;
