-- Friendship and play-invite transitions must start from the open state.
-- One open Let's Play invite per pair.

drop policy if exists "addressee responds to requests" on public.friendships;
create policy "addressee responds to requests"
  on public.friendships for update to authenticated
  using (addressee_id = (select auth.uid()) and status = 'pending')
  with check (addressee_id = (select auth.uid()) and status in ('accepted', 'declined'));

drop policy if exists "receiver responds to invites" on public.play_invites;
create policy "receiver responds to invites"
  on public.play_invites for update to authenticated
  using (to_user = (select auth.uid()) and status = 'sent')
  with check (to_user = (select auth.uid()) and status in ('ready', 'maybe_later'));

drop policy if exists "sender cancels invites" on public.play_invites;
create policy "sender cancels invites"
  on public.play_invites for delete to authenticated
  using (from_user = (select auth.uid()) and status = 'sent');

create unique index if not exists play_invites_one_open_pair
  on public.play_invites (least(from_user, to_user), greatest(from_user, to_user))
  where status = 'sent';
