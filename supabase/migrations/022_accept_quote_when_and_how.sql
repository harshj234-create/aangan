-- 022: accepting a price now keeps the buyer's chosen time and pickup or delivery (journey test, 15 Dec 2026).
-- Before this, accept_quote always wrote 'evening' and 'pickup', whatever the buyer picked.
-- The old two-argument call still works (the new arguments have defaults), so an older app keeps working.
-- Safe to run more than once.

drop function if exists public.accept_quote(uuid, uuid);

create or replace function public.accept_quote(
  p_request uuid, p_quote uuid,
  p_slot text default 'evening', p_mode text default 'pickup', p_address text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare r public.requests; q public.quotes; s public.shops; oid uuid; item text; fee int;
begin
  select * into r from public.requests where id = p_request for update;
  select * into q from public.quotes where id = p_quote and request_id = p_request;
  select * into s from public.shops where id = q.shop_id;
  if r.id is null or r.buyer_id <> auth.uid() or r.status <> 'open' then raise exception 'This request is not open'; end if;
  if q.id is null or s.id is null or not public.can_take_orders(s) or s.owner_id = auth.uid() then raise exception 'This price is no longer available'; end if;
  if q.ready_by < public.today_ist() or not (extract(dow from q.ready_by)::smallint = any (s.days)) then raise exception 'The ready date has passed'; end if;
  if p_slot is null or p_slot not in ('morning', 'afternoon', 'evening') then raise exception 'Pick a time'; end if;
  if p_mode is null or p_mode not in ('pickup', 'delivery') then raise exception 'Pick pickup or delivery'; end if;
  -- Same rule as orders_guard_slot (019), which only looks at 'placed' orders; this order starts as 'accepted'.
  if q.ready_by = public.today_ist()
     and extract(hour from (now() at time zone 'Asia/Kolkata')) >= public.slot_start_hour(p_slot) then
    raise exception 'That time has already passed. Pick a later time or day';
  end if;
  if p_mode = 'delivery' and (not s.deliver or length(btrim(coalesce(p_address, ''))) < 5)
     or p_mode = 'pickup' and not s.pickup then
    raise exception 'This shop does not offer that';
  end if;
  fee := case when p_mode = 'delivery' then coalesce(s.delivery_charge, 0) else 0 end;
  -- The price is for the whole request, so the order is one line; the count the buyer asked for stays in its name.
  item := case when coalesce(r.qty, '') <> '' then r.text || ' (' || r.qty || ' pcs)' else r.text end;
  insert into public.orders (buyer_id, shop_id, items, needed_on, slot, mode, address, delivery_charge, total, status, request_id)
  values (auth.uid(), s.id, jsonb_build_array(jsonb_build_object('name', item, 'price', q.price, 'qty', 1)), q.ready_by,
    p_slot, p_mode, case when p_mode = 'delivery' then left(p_address, 300) end,
    fee, q.price + fee, 'accepted', r.id)
  returning id into oid;
  update public.requests set status = 'accepted', accepted_quote_id = q.id where id = r.id;
  return oid;
end;
$$;
revoke execute on function public.accept_quote(uuid, uuid, text, text, text) from public, anon;
grant execute on function public.accept_quote(uuid, uuid, text, text, text) to authenticated;
