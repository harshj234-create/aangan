-- UAE test numbers before launch. An Indian number is stored as its 10 digits (as before);
-- a UAE number keeps its 971 country code, so it can't be mistaken for an Indian one.
create or replace function public.phone_from_auth(p text) returns text language sql immutable as $$
  select nullif(case
    when regexp_replace(p, '\D', '', 'g') ~ '^91[0-9]{10}$' then right(regexp_replace(p, '\D', '', 'g'), 10)
    when regexp_replace(p, '\D', '', 'g') ~ '^971' then regexp_replace(p, '\D', '', 'g')
    else right(regexp_replace(p, '\D', '', 'g'), 10)
  end, '')
$$;

create or replace function public.guard_profile() returns trigger language plpgsql as $$
begin
  if public.privileged() then return new; end if;
  if tg_op = 'INSERT' then
    new.is_admin := false;
    -- The number is the one that received the sign-in code, read from the login token, never from the app.
    new.phone := public.phone_from_auth(coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'phone', ''));
  else
    new.is_admin := old.is_admin; new.id := old.id; new.created_at := old.created_at;
    new.phone := old.phone; -- the number comes from sign-in, not from the app
  end if;
  -- Names are shown to makers and on reviews, so no contact details in them.
  new.name := left(btrim(public.mask_contact(coalesce(new.name, ''))), 60);
  new.area := left(btrim(coalesce(new.area, '')), 60);
  new.address := left(btrim(new.address), 300);
  new.email := nullif(lower(btrim(coalesce(new.email, ''))), '');
  if new.email is not null and (length(new.email) > 120 or new.email !~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$') then
    raise exception 'Email looks wrong';
  end if;
  return new;
end; $$;

-- Found by the 10,000-situation test: shop names, owner names and walk-in customer names
-- could carry a phone number. They are masked like stories, notes and chat.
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
  if new.upi_vpa is not null and new.upi_vpa !~ '^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$' then raise exception 'UPI ID looks wrong'; end if;
  return new;
end;
$$;

create or replace function public.create_manual_order(p_guest text, p_items jsonb, p_day date, p_slot text, p_mode text, p_note text) returns uuid
language plpgsql security definer set search_path = public as $$
declare s public.shops; oid uuid; total int := 0; it jsonb; items jsonb := '[]'::jsonb; pr int; qty int;
begin
  select * into s from public.shops where owner_id = auth.uid();
  if s.id is null or length(btrim(coalesce(p_guest, ''))) = 0 then raise exception 'Add the customer name'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 20 then raise exception 'Add 1 to 20 items'; end if;
  for it in select * from jsonb_array_elements(p_items) loop
    pr := (it->>'price')::int; qty := (it->>'qty')::int;
    if pr not between 1 and 100000 or qty not between 1 and 99 then raise exception 'Check the price and quantity'; end if;
    total := total + pr * qty;
    items := items || jsonb_build_object('name', left(coalesce(it->>'name', ''), 120), 'price', pr, 'qty', qty);
  end loop;
  if p_day < public.today_ist() - 1 or p_day > public.today_ist() + 60 then raise exception 'Pick a date within 60 days'; end if;
  if public.too_many('orders', 'buyer_id', interval '1 day', 50) then raise exception 'Too many orders today'; end if;
  insert into public.orders (buyer_id, shop_id, items, needed_on, slot, mode, note, delivery_charge, total, status, guest_name)
  values (auth.uid(), s.id, items, p_day, p_slot, p_mode, left(public.mask_contact(p_note), 500), 0, total, 'accepted', left(btrim(public.mask_contact(p_guest)), 60))
  returning id into oid;
  return oid;
end;
$$;
