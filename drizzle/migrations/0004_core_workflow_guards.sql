-- Keep contact details private even when callers bypass the UI.
revoke select on public.profiles from anon, authenticated;
grant select (id, full_name, state, district, bio, skills, avatar_url, business_name, created_at, updated_at) on public.profiles to anon, authenticated;
create or replace function public.my_profile()
returns setof public.profiles language sql stable security definer set search_path=public as $$
  select * from public.profiles where id=auth.uid()
$$;
revoke execute on function public.my_profile() from public, anon;
grant execute on function public.my_profile() to authenticated;
grant insert, update, delete on public.user_roles to authenticated;

create or replace function public.guard_role_scope() returns trigger language plpgsql set search_path=public as $$
begin
  if new.role in ('state_admin','district_admin') and coalesce(trim(new.scope_state),'')='' then raise exception 'A state scope is required'; end if;
  if new.role='district_admin' and coalesce(trim(new.scope_district),'')='' then raise exception 'A district scope is required'; end if;
  return new;
end $$;
create trigger role_scope_guard before insert or update on public.user_roles for each row execute function public.guard_role_scope();

create or replace function public.guard_shg_insert() returns trigger language plpgsql set search_path=public as $$
begin
  if new.coordinator_id is not null then raise exception 'A coordinator must be assigned by an administrator after approval'; end if;
  if trim(new.name)='' or trim(new.state)='' or trim(new.district)='' then raise exception 'SHG name, state and district are required'; end if;
  return new;
end $$;
create trigger shg_insert_guard before insert on public.shgs for each row execute function public.guard_shg_insert();
create or replace function public.guard_shg_update() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.created_by is distinct from old.created_by then raise exception 'SHG creator cannot change'; end if;
  if not public.is_admin_for(auth.uid(),old.state,old.district) then
    if new.status is distinct from old.status or new.coordinator_id is distinct from old.coordinator_id or new.state is distinct from old.state or new.district is distinct from old.district then raise exception 'Only administrators can change status, coordinator or location'; end if;
  elsif not public.is_admin_for(auth.uid(),new.state,new.district) then raise exception 'New location is outside your administrative area'; end if;
  if new.coordinator_id is not null and not public.has_role(new.coordinator_id,'coordinator') then raise exception 'Choose an authorised coordinator'; end if;
  return new;
end $$;
drop policy "members request shg" on public.shgs;
create policy "members request shg" on public.shgs for insert to authenticated with check (created_by=auth.uid() and status='pending' and coordinator_id is null and public.has_role(auth.uid(),'member'));
drop policy "request join" on public.shg_members;
create policy "request join" on public.shg_members for insert to authenticated with check (user_id=auth.uid() and status='pending' and public.has_role(auth.uid(),'member') and exists(select 1 from public.shgs where id=shg_id and status='approved'));
create or replace function public.guard_membership_update() returns trigger language plpgsql set search_path=public as $$
begin
  if new.shg_id is distinct from old.shg_id or new.user_id is distinct from old.user_id then raise exception 'Membership participants cannot change'; end if;
  return new;
end $$;
create trigger membership_guard before update on public.shg_members for each row execute function public.guard_membership_update();
create or replace function public.managed_shgs() returns setof public.shgs language sql stable security definer set search_path=public as $$
 select * from public.shgs where status='approved' and public.can_manage_shg(auth.uid(),id) order by name
$$;
revoke execute on function public.managed_shgs() from public, anon;
grant execute on function public.managed_shgs() to authenticated;
create or replace function public.list_role_users(_role public.app_role)
returns table(id uuid,full_name text,state text,district text,scope_state text,scope_district text)
language plpgsql stable security definer set search_path=public as $$
begin
 if not exists(select 1 from public.user_roles where user_id=auth.uid() and role in ('national_admin','state_admin','district_admin')) then raise exception 'Administrators only'; end if;
 return query select p.id,p.full_name,p.state,p.district,r.scope_state,r.scope_district from public.user_roles r join public.profiles p on p.id=r.user_id where r.role=_role and public.is_admin_for(auth.uid(),p.state,p.district) order by p.full_name;
end $$;

create or replace function public.guard_order_update() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.buyer_id is distinct from old.buyer_id or new.seller_id is distinct from old.seller_id or new.total is distinct from old.total or new.shipping_name is distinct from old.shipping_name or new.shipping_phone is distinct from old.shipping_phone or new.shipping_address is distinct from old.shipping_address or new.notes is distinct from old.notes or new.created_at is distinct from old.created_at then raise exception 'Order details cannot change'; end if;
 if new.status is distinct from old.status then
   if auth.uid()=old.buyer_id then
     if not(old.status='placed' and new.status='cancelled') then raise exception 'Buyers can only cancel placed orders'; end if;
   elsif auth.uid()=old.seller_id then
     if not((old.status='placed' and new.status in ('confirmed','cancelled')) or (old.status='confirmed' and new.status='shipped') or (old.status='shipped' and new.status='delivered')) then raise exception 'Invalid order status transition'; end if;
   else raise exception 'Order participants only'; end if;
 end if;
 if new.status='cancelled' and old.status<>'cancelled' then
   update public.products p set stock=p.stock+i.quantity from (select product_id,sum(quantity)::integer quantity from public.order_items where order_id=old.id group by product_id) i where p.id=i.product_id;
 end if;
 new.updated_at=now(); return new;
end $$;
create or replace function public.place_order(_items jsonb,_name text,_phone text,_address text,_notes text)
returns uuid[] language plpgsql security definer set search_path=public as $$
declare _uid uuid=auth.uid(); _it jsonb; _p public.products; _ids uuid[]='{}'; _order_id uuid; _seller uuid; _total numeric; _quantity int;
begin
 if _uid is null then raise exception 'Sign in required'; end if;
 if jsonb_typeof(_items) is distinct from 'array' then raise exception 'Invalid cart'; end if;
 if jsonb_array_length(_items)=0 then raise exception 'Cart is empty'; end if;
 if coalesce(trim(_name),'')='' or coalesce(trim(_phone),'')='' or coalesce(trim(_address),'')='' then raise exception 'Name, phone and address are required'; end if;
 if exists(select 1 from jsonb_array_elements(_items) e where coalesce(e->>'product_id','')='' or coalesce(e->>'quantity','') !~ '^[1-9][0-9]*$') then raise exception 'Invalid cart item'; end if;
 if exists(select 1 from jsonb_array_elements(_items) e group by e->>'product_id' having count(*)>1) then raise exception 'Duplicate cart items'; end if;
 -- Lock in deterministic order and validate every item before creating any order.
 for _it in select value from jsonb_array_elements(_items) order by value->>'product_id' loop
  select * into _p from public.products where id=(_it->>'product_id')::uuid for update;
  if not found then raise exception 'Product no longer exists'; end if;
  _quantity=(_it->>'quantity')::int;
  if _p.status<>'published' then raise exception '% is not available',_p.name; end if;
  if _p.seller_id=_uid then raise exception 'You cannot buy your own product'; end if;
  if _quantity>_p.stock then raise exception 'Only % of % in stock',_p.stock,_p.name; end if;
 end loop;
 for _seller in select distinct p.seller_id from jsonb_array_elements(_items) e join public.products p on p.id=(e->>'product_id')::uuid order by p.seller_id loop
  select sum(p.price*(e->>'quantity')::int) into _total from jsonb_array_elements(_items) e join public.products p on p.id=(e->>'product_id')::uuid where p.seller_id=_seller;
  insert into public.orders(buyer_id,seller_id,total,shipping_name,shipping_phone,shipping_address,notes) values(_uid,_seller,_total,trim(_name),trim(_phone),trim(_address),_notes) returning id into _order_id;
  for _it in select e.value from jsonb_array_elements(_items) e join public.products p on p.id=(e.value->>'product_id')::uuid where p.seller_id=_seller loop
    select * into _p from public.products where id=(_it->>'product_id')::uuid;
    _quantity=(_it->>'quantity')::int;
    insert into public.order_items(order_id,product_id,product_name,unit_price,quantity) values(_order_id,_p.id,_p.name,_p.price,_quantity);
    update public.products set stock=stock-_quantity where id=_p.id;
  end loop;
  _ids=array_append(_ids,_order_id);
 end loop;
 return _ids;
end $$;

create or replace function public.guard_request_update() returns trigger language plpgsql set search_path=public as $$
begin
 if new.service_id is distinct from old.service_id or new.provider_id is distinct from old.provider_id or new.customer_id is distinct from old.customer_id or new.message is distinct from old.message or new.contact_phone is distinct from old.contact_phone or new.preferred_date is distinct from old.preferred_date then raise exception 'Request details cannot change'; end if;
 if new.status is distinct from old.status and not((old.status='new' and new.status in ('accepted','declined')) or (old.status='accepted' and new.status='completed')) then raise exception 'Invalid request status transition'; end if;
 return new;
end $$;
create trigger request_guard before update on public.service_requests for each row execute function public.guard_request_update();
create or replace function public.guard_listing_shg() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.shg_id is not null and not public.is_shg_member(new.seller_id,new.shg_id) then raise exception 'Only approved members can link a product to an SHG'; end if;
 return new;
end $$;
create trigger listing_shg_guard before insert or update of shg_id,seller_id on public.products for each row execute function public.guard_listing_shg();
-- Helper checks remain callable for RLS. Trigger functions are not external APIs.
revoke execute on function public.handle_new_user(),public.guard_shg_insert(),public.guard_shg_update(),public.guard_order_update(),public.guard_request_update(),public.guard_membership_update(),public.guard_role_scope(),public.guard_listing_shg() from public,anon,authenticated;
