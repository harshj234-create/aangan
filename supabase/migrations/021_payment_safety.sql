-- 021: payment safety (council fixes, approved by Harsh, 15 Dec 2026).
-- 1. shops.upi_checked: staff tick it once the name on the maker's UPI ID matches their checked bank account.
--    Changing the UPI ID clears the tick. A buyer gets a shop's UPI ID (and the app its Pay button) only when ticked.
-- 2. Paid only when the maker says so: orders.utr is an optional 12-digit UPI reference the buyer can add after
--    paying (set_order_utr); only the shop owner can mark the order paid (confirm_order_paid). No screenshots.
-- 3. New-maker limits: until a shop has 5 completed orders AND is 30 days old (whichever ends later), orders over
--    ₹1,500 are paid at handover. shops.limits_end says when the limits ended (null = still on);
--    orders.pay_on_handover is set when such an order is made.
-- 4. Complaint numbers: reports.no, shown to the reporter as AG-C-<no>. A reporter can read their own reports.
-- Safe to run more than once.

-- ---------- 1. UPI checked by staff ----------

alter table public.shops add column if not exists upi_checked boolean not null default false;
alter table public.shops add column if not exists limits_end timestamptz;

-- Only staff (and our own security-definer functions) set upi_checked and limits_end.
create or replace function public.protect_payment_flags() returns trigger language plpgsql as $$
begin
  if public.privileged() then return new; end if;
  if tg_op = 'INSERT' then
    new.upi_checked := false; new.limits_end := null;
  else
    new.upi_checked := old.upi_checked; new.limits_end := old.limits_end;
  end if;
  return new;
end;
$$;
drop trigger if exists shops_protect_payment_flags on public.shops;
create trigger shops_protect_payment_flags before insert or update on public.shops
  for each row execute function public.protect_payment_flags();

-- A new or changed UPI ID needs checking again, whoever changes it.
create or replace function public.upi_changed() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.upi_vpa is distinct from old.upi_vpa then
    update public.shops set upi_checked = false where id = new.shop_id and upi_checked;
  end if;
  return null;
end;
$$;
drop trigger if exists shop_private_upi_changed on public.shop_private;
create trigger shop_private_upi_changed after insert or update of upi_vpa on public.shop_private
  for each row execute function public.upi_changed();

-- ---------- 3. new-maker limits ----------

create or replace function public.refresh_new_limits(p_shop uuid) returns void
language plpgsql security definer set search_path = public as $$
declare s public.shops; fifth timestamptz; le timestamptz;
begin
  select * into s from public.shops where id = p_shop;
  if s.id is null then return; end if;
  select coalesce(completed_at, created_at) into fifth from public.orders
    where shop_id = p_shop and status = 'completed'
    order by coalesce(completed_at, created_at) offset 4 limit 1;
  le := case when fifth is null then null else greatest(s.created_at + interval '30 days', fifth) end;
  if le is distinct from s.limits_end then update public.shops set limits_end = le where id = p_shop; end if;
end;
$$;
revoke execute on function public.refresh_new_limits(uuid) from public, anon, authenticated;

create or replace function public.new_limits_on_order() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and (new.status = 'completed' or old.status = 'completed') then
    perform public.refresh_new_limits(new.shop_id);
  end if;
  return null;
end;
$$;
drop trigger if exists orders_new_limits on public.orders;
create trigger orders_new_limits after update of status on public.orders for each row execute function public.new_limits_on_order();

select public.refresh_new_limits(id) from public.shops;

create or replace function public.shop_is_new(p_shop uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select s.limits_end is null or s.limits_end > now() from public.shops s where s.id = p_shop), true);
$$;

-- ---------- 2. paid, UTR, pay at handover ----------

alter table public.orders add column if not exists utr text;
alter table public.orders add column if not exists pay_on_handover boolean not null default false;
do $$ begin
  alter table public.orders add constraint orders_utr_12_digits check (utr is null or utr ~ '^[0-9]{12}$');
exception when duplicate_object then null; end $$;

-- Every new order, including accept_quote and place_from_slip. Named to run after orders_guard_insert has
-- worked out the real total.
create or replace function public.set_pay_on_handover() returns trigger language plpgsql as $$
begin
  new.pay_on_handover := new.total > 1500 and public.shop_is_new(new.shop_id);
  if not public.privileged() then new.utr := null; new.paid_at := null; end if;
  return new;
end;
$$;
drop trigger if exists orders_pay_on_handover on public.orders;
create trigger orders_pay_on_handover before insert on public.orders for each row execute function public.set_pay_on_handover();

-- Same rule as canPayNow in src/lib/paySafety.ts.
create or replace function public.order_can_pay(o public.orders) returns boolean language sql stable as $$
  select o.status::text in ('accepted', 'making', 'ready', 'delivered', 'completed')
     and (not o.pay_on_handover or o.status::text in ('delivered', 'completed'));
$$;

create or replace function public.set_order_utr(p_order uuid, p_utr text) returns void
language plpgsql security definer set search_path = public as $$
declare o public.orders; u text := regexp_replace(coalesce(p_utr, ''), '\s', '', 'g');
begin
  select * into o from public.orders where id = p_order for update;
  if o.id is null or o.buyer_id is distinct from auth.uid() then raise exception 'Not your order'; end if;
  if u !~ '^[0-9]{12}$' then raise exception 'The UTR is the 12-digit number in your UPI app'; end if;
  if not public.order_can_pay(o) then raise exception 'This order can''t be paid yet'; end if;
  if o.paid_at is not null then raise exception 'The maker has already marked this order paid'; end if;
  update public.orders set utr = u where id = o.id;
end;
$$;
revoke all on function public.set_order_utr(uuid, text) from public, anon;
grant execute on function public.set_order_utr(uuid, text) to authenticated;

-- Only the maker who got the money can say it arrived.
create or replace function public.confirm_order_paid(p_order uuid) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  select * into o from public.orders where id = p_order for update;
  if o.id is null or not exists (select 1 from public.shops where id = o.shop_id and owner_id = auth.uid()) then
    raise exception 'Only the maker can mark this order paid';
  end if;
  if o.status::text not in ('accepted', 'making', 'ready', 'delivered', 'completed') then raise exception 'This order can''t be paid'; end if;
  if o.paid_at is null then update public.orders set paid_at = now() where id = o.id returning paid_at into o.paid_at; end if;
  return o.paid_at;
end;
$$;
revoke all on function public.confirm_order_paid(uuid) from public, anon;
grant execute on function public.confirm_order_paid(uuid) to authenticated;

-- Pickup address once accepted (as in 011). The UPI ID only when staff checked it and one of my orders
-- with that shop can be paid now and isn't paid yet.
create or replace function public.order_shop_contacts() returns table (shop_id uuid, pickup_address text, upi_vpa text)
language sql stable security definer set search_path = public as $$
  select p.shop_id, p.pickup_address,
    case when s.upi_checked and exists (
      select 1 from public.orders o2 where o2.shop_id = p.shop_id and o2.buyer_id = auth.uid()
        and o2.paid_at is null and public.order_can_pay(o2)) then p.upi_vpa end
  from public.shop_private p join public.shops s on s.id = p.shop_id
  where p.shop_id in (select o.shop_id from public.orders o
                      where o.buyer_id = auth.uid() and o.status in ('accepted', 'making', 'ready', 'delivered', 'completed'));
$$;
revoke all on function public.order_shop_contacts() from public, anon;
grant execute on function public.order_shop_contacts() to authenticated;

-- ---------- 4. complaint numbers ----------

create sequence if not exists public.report_no_seq start 1001;
alter table public.reports add column if not exists no bigint not null default nextval('public.report_no_seq');
create unique index if not exists reports_no_idx on public.reports (no);

create or replace function public.report_number() returns trigger language plpgsql as $$
begin
  if not public.privileged() then new.no := nextval('public.report_no_seq'); end if;
  return new;
end;
$$;
drop trigger if exists reports_number on public.reports;
create trigger reports_number before insert on public.reports for each row execute function public.report_number();

drop policy if exists "reporter reads own reports" on public.reports;
create policy "reporter reads own reports" on public.reports for select to authenticated using (by_id = auth.uid());
