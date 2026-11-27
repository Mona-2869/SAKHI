
create or replace function public.list_role_users(_role public.app_role)
returns table (id uuid, full_name text, state text, district text, scope_state text, scope_district text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.user_roles where user_id = auth.uid() and role in ('national_admin','state_admin','district_admin')) then
    raise exception 'Administrators only';
  end if;
  return query select p.id, p.full_name, p.state, p.district, r.scope_state, r.scope_district
    from public.user_roles r join public.profiles p on p.id = r.user_id where r.role = _role order by p.full_name;
end $$;
revoke execute on function public.list_role_users(public.app_role) from anon, public;
grant execute on function public.list_role_users(public.app_role) to authenticated;
