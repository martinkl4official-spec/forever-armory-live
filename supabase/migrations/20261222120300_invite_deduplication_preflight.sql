begin;

-- Run before the social-state migration adds the same index. Preserve the
-- oldest open invitation for each pair and leave answered history intact.
lock table public.play_invites in share row exclusive mode;

with ranked_open as (
  select id, row_number() over (
    partition by least(from_user, to_user), greatest(from_user, to_user)
    order by created_at, id
  ) as position
  from public.play_invites
  where status = 'sent'
)
delete from public.play_invites as invite
using ranked_open
where invite.id = ranked_open.id and ranked_open.position > 1;

-- Create the constraint in the same transaction as the cleanup.
create unique index if not exists play_invites_one_open_pair
  on public.play_invites (least(from_user, to_user), greatest(from_user, to_user))
  where status = 'sent';

commit;
