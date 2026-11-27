
create type public.app_role as enum ('member','buyer','coordinator','district_admin','state_admin','national_admin');
create type public.shg_status as enum ('pending','approved','rejected');
create type public.membership_status as enum ('pending','approved','rejected');
create type public.listing_status as enum ('draft','published','archived');
create type public.order_status as enum ('placed','confirmed','shipped','delivered','cancelled');
create type public.request_status as enum ('new','accepted','declined','completed');

-- profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  state text,
  district text,
  village text,
  bio text,
  skills text[] not null default '{}',
  avatar_url text,
  business_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.profiles to anon;
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "profiles readable" on public.profiles for select using (true);
create policy "own profile insert" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "own profile update" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  scope_state text,
  scope_district text,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.is_admin_for(_user_id uuid, _state text, _district text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles r where r.user_id = _user_id and (
      r.role = 'national_admin'
      or (r.role = 'state_admin' and r.scope_state = _state)
      or (r.role = 'district_admin' and r.scope_state = _state and r.scope_district = _district)
    )
  )
$$;

create policy "read own roles" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'national_admin'));
create policy "national admin manage roles" on public.user_roles for all to authenticated
  using (public.has_role(auth.uid(),'national_admin')) with check (public.has_role(auth.uid(),'national_admin'));

-- signup trigger: only member or buyer self-selectable
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare _role text := coalesce(new.raw_user_meta_data->>'role','member');
begin
  insert into public.profiles (id, full_name, phone, state, district)
  values (new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    new.raw_user_meta_data->>'phone',
    new.raw_user_meta_data->>'state',
    new.raw_user_meta_data->>'district');
  if _role not in ('member','buyer') then _role := 'member'; end if;
  insert into public.user_roles (user_id, role) values (new.id, _role::public.app_role);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- SHGs
create table public.shgs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  state text not null,
  district text not null,
  village text,
  formed_on date,
  activities text,
  status public.shg_status not null default 'pending',
  created_by uuid not null,
  coordinator_id uuid,
  created_at timestamptz not null default now()
);
grant select on public.shgs to anon;
grant select, insert, update, delete on public.shgs to authenticated;
grant all on public.shgs to service_role;
alter table public.shgs enable row level security;
create policy "approved shgs public" on public.shgs for select using (
  status = 'approved' or created_by = auth.uid() or coordinator_id = auth.uid() or public.is_admin_for(auth.uid(), state, district));
create policy "members request shg" on public.shgs for insert to authenticated with check (created_by = auth.uid() and status = 'pending');
create policy "coordinator or admin update shg" on public.shgs for update to authenticated using (
  coordinator_id = auth.uid() or public.is_admin_for(auth.uid(), state, district));
create policy "admin delete shg" on public.shgs for delete to authenticated using (public.is_admin_for(auth.uid(), state, district));

-- prevent coordinators approving themselves / changing status
create or replace function public.guard_shg_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin_for(auth.uid(), old.state, old.district) then
    if new.status is distinct from old.status or new.coordinator_id is distinct from old.coordinator_id
       or new.state is distinct from old.state or new.district is distinct from old.district then
      raise exception 'Only administrators can change status, coordinator or location';
    end if;
  end if;
  return new;
end $$;
create trigger shg_guard before update on public.shgs for each row execute function public.guard_shg_update();

create or replace function public.can_manage_shg(_user uuid, _shg uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.shgs s where s.id = _shg and (s.coordinator_id = _user or public.is_admin_for(_user, s.state, s.district)))
$$;

create table public.shg_members (
  id uuid primary key default gen_random_uuid(),
  shg_id uuid not null references public.shgs(id) on delete cascade,
  user_id uuid not null,
  status public.membership_status not null default 'pending',
  position text,
  created_at timestamptz not null default now(),
  unique (shg_id, user_id)
);
grant select, insert, update, delete on public.shg_members to authenticated;
grant all on public.shg_members to service_role;
alter table public.shg_members enable row level security;
create policy "see memberships" on public.shg_members for select to authenticated using (user_id = auth.uid() or public.can_manage_shg(auth.uid(), shg_id)
  or exists (select 1 from public.shg_members m where m.shg_id = shg_members.shg_id and m.user_id = auth.uid() and m.status='approved'));
create policy "request join" on public.shg_members for insert to authenticated with check (user_id = auth.uid() and status = 'pending');
create policy "manage memberships" on public.shg_members for update to authenticated using (public.can_manage_shg(auth.uid(), shg_id));
create policy "leave or remove" on public.shg_members for delete to authenticated using (user_id = auth.uid() or public.can_manage_shg(auth.uid(), shg_id));

create table public.shg_activities (
  id uuid primary key default gen_random_uuid(),
  shg_id uuid not null references public.shgs(id) on delete cascade,
  recorded_by uuid not null,
  activity_date date not null default current_date,
  kind text not null default 'meeting',
  title text not null,
  notes text,
  attendance int,
  savings_amount numeric(12,2),
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.shg_activities to authenticated;
grant all on public.shg_activities to service_role;
alter table public.shg_activities enable row level security;
create policy "view activities" on public.shg_activities for select to authenticated using (public.can_manage_shg(auth.uid(), shg_id)
  or exists (select 1 from public.shg_members m where m.shg_id = shg_activities.shg_id and m.user_id = auth.uid() and m.status='approved'));
create policy "manage activities" on public.shg_activities for all to authenticated using (public.can_manage_shg(auth.uid(), shg_id))
  with check (public.can_manage_shg(auth.uid(), shg_id) and recorded_by = auth.uid());

-- products
create table public.products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  shg_id uuid references public.shgs(id) on delete set null,
  name text not null,
  description text,
  category text not null,
  price numeric(10,2) not null check (price >= 0),
  stock int not null default 0 check (stock >= 0),
  unit text default 'piece',
  image_url text,
  state text,
  district text,
  status public.listing_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.products to anon;
grant select, insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "published products public" on public.products for select using (status = 'published' or seller_id = auth.uid());
create policy "seller insert product" on public.products for insert to authenticated with check (seller_id = auth.uid() and public.has_role(auth.uid(),'member'));
create policy "seller update product" on public.products for update to authenticated using (seller_id = auth.uid()) with check (seller_id = auth.uid());
create policy "seller delete product" on public.products for delete to authenticated using (seller_id = auth.uid());

-- services
create table public.services (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  category text not null,
  rate numeric(10,2),
  rate_unit text default 'per job',
  availability text,
  image_url text,
  state text,
  district text,
  status public.listing_status not null default 'published',
  created_at timestamptz not null default now()
);
grant select on public.services to anon;
grant select, insert, update, delete on public.services to authenticated;
grant all on public.services to service_role;
alter table public.services enable row level security;
create policy "published services public" on public.services for select using (status = 'published' or provider_id = auth.uid());
create policy "provider insert service" on public.services for insert to authenticated with check (provider_id = auth.uid() and public.has_role(auth.uid(),'member'));
create policy "provider update service" on public.services for update to authenticated using (provider_id = auth.uid()) with check (provider_id = auth.uid());
create policy "provider delete service" on public.services for delete to authenticated using (provider_id = auth.uid());

create table public.service_requests (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id) on delete cascade,
  provider_id uuid not null,
  customer_id uuid not null,
  message text not null,
  preferred_date date,
  contact_phone text,
  status public.request_status not null default 'new',
  created_at timestamptz not null default now()
);
grant select, insert, update on public.service_requests to authenticated;
grant all on public.service_requests to service_role;
alter table public.service_requests enable row level security;
create policy "parties see requests" on public.service_requests for select to authenticated using (customer_id = auth.uid() or provider_id = auth.uid());
create policy "customer creates request" on public.service_requests for insert to authenticated with check (
  customer_id = auth.uid() and status = 'new'
  and exists (select 1 from public.services s where s.id = service_id and s.provider_id = service_requests.provider_id and s.status='published'));
create policy "provider updates request" on public.service_requests for update to authenticated using (provider_id = auth.uid());

-- orders: one order per seller
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null,
  seller_id uuid not null,
  status public.order_status not null default 'placed',
  total numeric(12,2) not null default 0,
  shipping_name text not null,
  shipping_phone text not null,
  shipping_address text not null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit_price numeric(10,2) not null,
  quantity int not null check (quantity > 0)
);
grant select, update on public.orders to authenticated;
grant select on public.order_items to authenticated;
grant all on public.orders, public.order_items to service_role;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
create policy "parties see orders" on public.orders for select to authenticated using (buyer_id = auth.uid() or seller_id = auth.uid());
create policy "parties update orders" on public.orders for update to authenticated using (buyer_id = auth.uid() or seller_id = auth.uid());
create policy "parties see items" on public.order_items for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and (o.buyer_id = auth.uid() or o.seller_id = auth.uid())));

-- status transitions: seller drives fulfilment, buyer may cancel only while placed
create or replace function public.guard_order_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.buyer_id <> old.buyer_id or new.seller_id <> old.seller_id or new.total <> old.total then
    raise exception 'Order parties and total cannot change';
  end if;
  if auth.uid() = old.buyer_id and auth.uid() <> old.seller_id then
    if not (old.status = 'placed' and new.status = 'cancelled') then
      raise exception 'Buyers can only cancel orders that are still placed';
    end if;
  end if;
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    update public.products p set stock = p.stock + i.quantity
      from public.order_items i where i.order_id = old.id and i.product_id = p.id;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger order_guard before update on public.orders for each row execute function public.guard_order_update();

-- checkout: validates stock, prices from DB, splits by seller
create or replace function public.place_order(_items jsonb, _name text, _phone text, _address text, _notes text)
returns uuid[] language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _it jsonb; _p public.products; _order_id uuid; _ids uuid[] := '{}'; _seller uuid;
begin
  if _uid is null then raise exception 'Sign in required'; end if;
  if jsonb_array_length(_items) = 0 then raise exception 'Cart is empty'; end if;
  if coalesce(trim(_name),'') = '' or coalesce(trim(_phone),'') = '' or coalesce(trim(_address),'') = '' then
    raise exception 'Name, phone and address are required'; end if;
  for _seller in
    select distinct pr.seller_id from jsonb_array_elements(_items) e join public.products pr on pr.id = (e->>'product_id')::uuid
  loop
    insert into public.orders (buyer_id, seller_id, shipping_name, shipping_phone, shipping_address, notes)
      values (_uid, _seller, _name, _phone, _address, _notes) returning id into _order_id;
    for _it in select * from jsonb_array_elements(_items) loop
      select * into _p from public.products where id = (_it->>'product_id')::uuid for update;
      if _p.seller_id <> _seller then continue; end if;
      if _p.status <> 'published' then raise exception '% is not available', _p.name; end if;
      if _p.seller_id = _uid then raise exception 'You cannot buy your own product'; end if;
      if (_it->>'quantity')::int < 1 or (_it->>'quantity')::int > _p.stock then
        raise exception 'Only % of % in stock', _p.stock, _p.name; end if;
      insert into public.order_items (order_id, product_id, product_name, unit_price, quantity)
        values (_order_id, _p.id, _p.name, _p.price, (_it->>'quantity')::int);
      update public.products set stock = stock - (_it->>'quantity')::int where id = _p.id;
    end loop;
    update public.orders set total = (select coalesce(sum(unit_price*quantity),0) from public.order_items where order_id = _order_id) where id = _order_id;
    _ids := _ids || _order_id;
  end loop;
  return _ids;
end $$;
revoke execute on function public.place_order(jsonb,text,text,text,text) from anon, public;
grant execute on function public.place_order(jsonb,text,text,text,text) to authenticated;

-- reviews (verified purchase only)
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);
grant select on public.reviews to anon;
grant select, insert, delete on public.reviews to authenticated;
grant all on public.reviews to service_role;
alter table public.reviews enable row level security;
create policy "reviews public" on public.reviews for select using (true);
create policy "verified buyers review" on public.reviews for insert to authenticated with check (
  user_id = auth.uid() and exists (select 1 from public.order_items i join public.orders o on o.id = i.order_id
    where i.product_id = reviews.product_id and o.buyer_id = auth.uid() and o.status = 'delivered'));
create policy "delete own review" on public.reviews for delete to authenticated using (user_id = auth.uid());

-- public stats
create or replace function public.platform_stats()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'shgs', (select count(*) from public.shgs where status='approved'),
    'members', (select count(*) from public.user_roles where role='member'),
    'products', (select count(*) from public.products where status='published'),
    'services', (select count(*) from public.services where status='published'),
    'states', (select count(distinct state) from public.shgs where status='approved'))
$$;
grant execute on function public.platform_stats() to anon, authenticated;
