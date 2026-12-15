-- 019: fixes from the Reddit beta test (15 Dec 2026).
-- 1. A buyer can't place an order for a time slot that has already started today.
-- 2. Accepting a price keeps the "How many" from the request in the order's item name.
-- Safe to run more than once.

-- When each slot starts, in IST hours. Same as slotStartHour in src/lib/time.ts.
create or replace function public.slot_start_hour(p_slot text) returns int language sql immutable as $$
  select case p_slot when 'morning' then 9 when 'afternoon' then 12 else 16 end;
$$;

create or replace function public.guard_order_slot() returns trigger language plpgsql as $$
begin
  -- Only orders a buyer places. A maker writing down an order they already took (manual orders) is left alone.
  if new.status <> 'placed' then return new; end if;
  if new.needed_on < public.today_ist()
     or (new.needed_on = public.today_ist()
         and extract(hour from (now() at time zone 'Asia/Kolkata')) >= public.slot_start_hour(new.slot::text)) then
    raise exception 'That time has already passed. Pick a later time or day';
  end if;
  return new;
end;
$$;

drop trigger if exists orders_guard_slot on public.orders;
-- Runs after orders_guard_insert (triggers fire in name order), so status is already set.
create trigger orders_guard_slot before insert on public.orders for each row execute function public.guard_order_slot();

create or replace function public.accept_quote(p_request uuid, p_quote uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare r public.requests; q public.quotes; s public.shops; oid uuid; item text;
begin
  select * into r from public.requests where id = p_request for update;
  select * into q from public.quotes where id = p_quote and request_id = p_request;
  select * into s from public.shops where id = q.shop_id;
  if r.id is null or r.buyer_id <> auth.uid() or r.status <> 'open' then raise exception 'This request is not open'; end if;
  if q.id is null or s.id is null or not public.can_take_orders(s) or s.owner_id = auth.uid() then raise exception 'This price is no longer available'; end if;
  if q.ready_by < public.today_ist() or not (extract(dow from q.ready_by)::smallint = any (s.days)) then raise exception 'The ready date has passed'; end if;
  -- The price is for the whole request, so the order is one line; the count the buyer asked for stays in its name.
  item := case when coalesce(r.qty, '') <> '' then r.text || ' (' || r.qty || ' pcs)' else r.text end;
  insert into public.orders (buyer_id, shop_id, items, needed_on, slot, mode, delivery_charge, total, status, request_id)
  values (auth.uid(), s.id, jsonb_build_array(jsonb_build_object('name', item, 'price', q.price, 'qty', 1)), q.ready_by, 'evening', 'pickup', 0, q.price, 'accepted', r.id)
  returning id into oid;
  update public.requests set status = 'accepted', accepted_quote_id = q.id where id = r.id;
  return oid;
end;
$$;
revoke execute on function public.accept_quote(uuid, uuid) from public, anon;
grant execute on function public.accept_quote(uuid, uuid) to authenticated;
