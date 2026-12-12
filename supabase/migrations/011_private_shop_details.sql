-- Found by the attack test before the public (Reddit) test: anyone with the app's public key could
-- read every shop's pickup address (often the maker's home), UPI ID, bank name, exact location and
-- the file names of their ID photos. Shops are public, so those details move to their own table
-- that only the owner and staff can read. A buyer gets the pickup address and UPI ID of a shop only
-- once that shop has accepted their order, exactly as the app already promised.

create table if not exists public.shop_private (
  shop_id uuid primary key references public.shops on delete cascade,
  pickup_address text,
  upi_vpa text,
  bank_name text,
  selfie_path text,
  workspace_path text,
  lat double precision,
  lng double precision,
  updated_at timestamptz not null default now()
);
alter table public.shop_private enable row level security;

insert into public.shop_private (shop_id, pickup_address, upi_vpa, bank_name, selfie_path, workspace_path, lat, lng)
select id, pickup_address, upi_vpa, bank_name, selfie_path, workspace_path, lat, lng from public.shops
on conflict (shop_id) do nothing;

drop policy if exists "owner reads private details" on public.shop_private;
create policy "owner reads private details" on public.shop_private for select to authenticated
  using (shop_id = (select public.my_shop()) or (select public.is_admin()));
drop policy if exists "owner adds private details" on public.shop_private;
create policy "owner adds private details" on public.shop_private for insert to authenticated
  with check (shop_id = (select public.my_shop()));
drop policy if exists "owner changes private details" on public.shop_private;
create policy "owner changes private details" on public.shop_private for update to authenticated
  using (shop_id = (select public.my_shop()) or (select public.is_admin()));

create or replace function public.guard_shop_private() returns trigger language plpgsql as $$
begin
  if public.privileged() then new.updated_at := now(); return new; end if;
  if tg_op = 'UPDATE' then new.shop_id := old.shop_id; end if;
  new.pickup_address := nullif(left(btrim(coalesce(new.pickup_address, '')), 300), '');
  new.bank_name := nullif(left(btrim(coalesce(new.bank_name, '')), 80), '');
  new.upi_vpa := nullif(btrim(coalesce(new.upi_vpa, '')), '');
  if new.upi_vpa is not null and new.upi_vpa !~ '^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$' then raise exception 'UPI ID looks wrong'; end if;
  -- ID photos must be files the maker uploaded to their own folder.
  if new.selfie_path is not null and split_part(new.selfie_path, '/', 1) <> auth.uid()::text
     or new.workspace_path is not null and split_part(new.workspace_path, '/', 1) <> auth.uid()::text then
    raise exception 'Photo not found';
  end if;
  new.lat := null; new.lng := null; -- set by staff tools only
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists shop_private_guard on public.shop_private;
create trigger shop_private_guard before insert or update on public.shop_private for each row execute function public.guard_shop_private();

-- Pickup address and UPI ID of shops that accepted one of my orders.
create or replace function public.order_shop_contacts() returns table (shop_id uuid, pickup_address text, upi_vpa text)
language sql stable security definer set search_path = public as $$
  select p.shop_id, p.pickup_address, p.upi_vpa from public.shop_private p
  where p.shop_id in (select o.shop_id from public.orders o
                      where o.buyer_id = auth.uid() and o.status in ('accepted', 'making', 'ready', 'delivered', 'completed'));
$$;
revoke all on function public.order_shop_contacts() from public, anon;
grant execute on function public.order_shop_contacts() to authenticated;

-- Verification steps now look at the private table.
create or replace function public.maker_set_basic(p_shop uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.shops s set level = 'basic'
  where s.id = p_shop and s.owner_id = auth.uid() and s.level = 'none'
    and exists (select 1 from public.shop_private p where p.shop_id = s.id and p.selfie_path is not null and p.workspace_path is not null);
end;
$$;
create or replace function public.maker_request_pending(p_shop uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.shops s set level = 'pending'
  where s.id = p_shop and s.owner_id = auth.uid() and s.level = 'basic' and s.id_checked and s.bank_checked
    and exists (select 1 from public.shop_private p where p.shop_id = s.id and p.selfie_path is not null and p.workspace_path is not null);
end;
$$;
revoke all on function public.maker_set_basic(uuid) from public, anon;
revoke all on function public.maker_request_pending(uuid) from public, anon;
grant execute on function public.maker_set_basic(uuid) to authenticated;
grant execute on function public.maker_request_pending(uuid) to authenticated;

-- Shop rule without the moved columns.
create or replace function public.protect_shop_admin_cols() returns trigger language plpgsql as $$
begin
  if public.privileged() then return new; end if;
  if tg_op = 'INSERT' then
    new.level := 'none'; new.trusted := false; new.suspended := false; new.id_checked := false; new.bank_checked := false;
  else
    new.id := old.id; new.owner_id := old.owner_id; new.created_at := old.created_at;
    new.level := old.level; new.trusted := old.trusted; new.suspended := old.suspended;
    new.id_checked := old.id_checked; new.bank_checked := old.bank_checked;
  end if;
  new.name := left(btrim(public.mask_contact(coalesce(new.name, ''))), 80);
  new.owner_name := left(btrim(public.mask_contact(coalesce(new.owner_name, ''))), 60);
  new.story := left(public.mask_contact(coalesce(new.story, '')), 500);
  if new.name = '' or new.owner_name = '' then raise exception 'Shop name and your name are needed'; end if;
  if new.capacity not between 1 and 50 or new.from_hour not between 0 and 23 or new.to_hour not between 1 and 24
     or new.to_hour <= new.from_hour or new.radius_km not between 1 and 20 or new.delivery_charge not between 0 and 500
     or not (new.days <@ array[0,1,2,3,4,5,6]::smallint[]) or cardinality(new.days) = 0 then
    raise exception 'Shop settings are out of range';
  end if;
  if new.fssai is not null and new.fssai !~ '^[0-9]{14}$' then raise exception 'FSSAI number has 14 digits'; end if;
  return new;
end;
$$;

alter table public.shops
  drop column if exists pickup_address,
  drop column if exists upi_vpa,
  drop column if exists bank_name,
  drop column if exists selfie_path,
  drop column if exists workspace_path,
  drop column if exists lat,
  drop column if exists lng;

-- Photos: only pictures, at most 5 MB, and nobody can list other people's folders.
-- (Public photo links keep working; they don't need a read rule.)
update storage.buckets set file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/heic']
where id in ('photos', 'verification');
drop policy if exists "see photos" on storage.objects;
drop policy if exists "see own photos" on storage.objects;
create policy "see own photos" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
