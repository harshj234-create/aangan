-- Find makers by PIN code instead of four fixed areas. Starting in Delhi NCR and Uttar Pradesh.
--
-- Each shop gets its PIN code, city and state. A buyer asks for the shops near their PIN code and gets only
-- those, closest first, instead of every shop in the country (keeps the free plan's reads small).
--
-- Same state only: most home makers are not GST-registered, and an unregistered seller may supply only within
-- their own state through an online platform. So a buyer sees makers in their own state.

alter table public.shops
  add column if not exists pincode text,
  add column if not exists city text,
  add column if not exists state text;

-- State from the first digits of a PIN code (India Post's postal circles). Haryana's NCR towns, Delhi and UP
-- are exact; the rest of India is close enough for "same state" until we open there.
create or replace function public.pin_state(p text) returns text
language sql immutable set search_path = public as $$
  select case
    when p is null or p !~ '^[1-9][0-9]{5}$' then null
    when left(p, 2) = '11' then 'Delhi'
    when left(p, 2) between '12' and '13' then 'Haryana'
    when left(p, 2) between '14' and '16' then 'Punjab'
    when left(p, 2) = '17' then 'Himachal Pradesh'
    when left(p, 2) between '18' and '19' then 'Jammu and Kashmir'
    when left(p, 3) in ('244', '246', '247', '248', '249', '262', '263') then 'Uttarakhand'
    when left(p, 2) between '20' and '28' then 'Uttar Pradesh'
    when left(p, 2) between '30' and '34' then 'Rajasthan'
    when left(p, 2) between '36' and '39' then 'Gujarat'
    when left(p, 2) between '40' and '44' then 'Maharashtra'
    when left(p, 2) between '45' and '48' then 'Madhya Pradesh'
    when left(p, 2) = '49' then 'Chhattisgarh'
    when left(p, 2) = '50' then 'Telangana'
    when left(p, 2) between '51' and '53' then 'Andhra Pradesh'
    when left(p, 2) between '56' and '59' then 'Karnataka'
    when left(p, 2) between '60' and '64' then 'Tamil Nadu'
    when left(p, 2) between '67' and '69' then 'Kerala'
    when left(p, 2) between '70' and '74' then 'West Bengal'
    when left(p, 2) between '75' and '77' then 'Odisha'
    when left(p, 2) = '78' then 'Assam'
    when left(p, 2) = '79' then 'North East'
    when left(p, 2) between '80' and '85' then 'Bihar and Jharkhand'
    else null end
$$;

-- Shops that were set up with one of the four launch areas get that area's main PIN code.
update public.shops set pincode = case area
    when 'Indirapuram' then '201014' when 'Vaishali' then '201010'
    when 'Noida' then '201301' when 'Greater Noida West' then '201306' end
  where pincode is null and area in ('Indirapuram', 'Vaishali', 'Noida', 'Greater Noida West');
update public.shops set city = case when pincode like '2010%' then 'Ghaziabad' else 'Gautam Buddha Nagar' end
  where city is null and pincode like '201%';

-- PIN code must be 6 digits; the state always comes from the PIN code, so nobody can claim another state.
create or replace function public.shop_place() returns trigger
language plpgsql set search_path = public as $$
begin
  new.pincode := nullif(btrim(coalesce(new.pincode, '')), '');
  if new.pincode is not null and new.pincode !~ '^[1-9][0-9]{5}$' then raise exception 'PIN code has 6 digits'; end if;
  new.city := nullif(left(btrim(coalesce(new.city, '')), 60), '');
  new.state := public.pin_state(new.pincode);
  return new;
end;
$$;
drop trigger if exists shop_place on public.shops;
create trigger shop_place before insert or update of pincode, city, state on public.shops
  for each row execute function public.shop_place();
update public.shops set state = public.pin_state(pincode) where pincode is not null;

create index if not exists shops_state_pincode on public.shops (state, pincode);

-- The shops near a PIN code, closest first: same PIN, then the same post sorting area (first 4 digits), then the
-- same district (first 3), then the rest of the state. Only what the screen needs (at most 200).
create or replace function public.shops_near(p_pin text, p_limit int default 60)
returns setof public.shops
language sql stable security invoker set search_path = public as $$
  select s.* from public.shops s
  where p_pin ~ '^[1-9][0-9]{5}$'
    and s.state = public.pin_state(p_pin)
    and not s.suspended
  order by case
      when s.pincode = p_pin then 0
      when left(s.pincode, 4) = left(p_pin, 4) then 1
      when left(s.pincode, 3) = left(p_pin, 3) then 2
      else 3 end,
    s.created_at
  limit least(greatest(coalesce(p_limit, 60), 1), 200)
$$;
grant execute on function public.shops_near(text, int) to anon, authenticated;
grant execute on function public.pin_state(text) to anon, authenticated;
