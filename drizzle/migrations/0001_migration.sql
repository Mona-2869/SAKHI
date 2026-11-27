
create or replace function public.is_shg_member(_user uuid, _shg uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.shg_members where shg_id = _shg and user_id = _user and status = 'approved')
$$;
drop policy "see memberships" on public.shg_members;
create policy "see memberships" on public.shg_members for select to authenticated using (
  user_id = auth.uid() or public.can_manage_shg(auth.uid(), shg_id) or public.is_shg_member(auth.uid(), shg_id));
drop policy "view activities" on public.shg_activities;
create policy "view activities" on public.shg_activities for select to authenticated using (
  public.can_manage_shg(auth.uid(), shg_id) or public.is_shg_member(auth.uid(), shg_id));
