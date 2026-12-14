-- 017: Maker plan (Harsh, 14 Dec 2026).
-- Makers who open a shop from 15 Dec 2026 (IST) are free until the LATER of 3 completed orders or
-- 30 days after joining. Cancelled or refunded orders don't count. Then 7 days' grace, then they need
-- the subscription (₹199 a month or ₹1,999 a year, set as Razorpay plans). Without it the shop leaves
-- search and can't take orders or send prices; its page and reviews stay open by link.
-- Shops opened before 15 Dec 2026 keep the old terms ('legacy'): no subscription needed.
-- Safe to run more than once.

-- ---------- columns ----------

alter table public.shops
  add column if not exists plan text not null default 'legacy',
  add column if not exists free_until timestamptz,
  add column if not exists grace_until timestamptz,
  add column if not exists paid_until timestamptz;

do $$ begin
  alter table public.shops add constraint shops_plan_check check (plan in ('legacy', 'new'));
exception when duplicate_object then null; end $$;

create or replace function public.plan_cutoff() returns timestamptz language sql immutable as $$
  select timestamptz '2026-12-15 00:00:00+05:30';
$$;

-- Anyone who opened a shop from the cutoff is on the new plan, even if this runs late.
update public.shops set plan = 'new' where created_at >= public.plan_cutoff() and plan <> 'new';

-- ---------- nobody but the server sets these ----------

create or replace function public.protect_shop_plan_cols() returns trigger language plpgsql as $$
begin
  if public.privileged() then return new; end if;
  if tg_op = 'INSERT' then
    new.plan := case when now() < public.plan_cutoff() then 'legacy' else 'new' end;
    new.free_until := null; new.grace_until := null; new.paid_until := null;
  else
    new.plan := old.plan; new.free_until := old.free_until; new.grace_until := old.grace_until; new.paid_until := old.paid_until;
  end if;
  return new;
end;
$$;
drop trigger if exists shops_protect_plan_cols on public.shops;
create trigger shops_protect_plan_cols before insert or update on public.shops
  for each row execute function public.protect_shop_plan_cols();

-- ---------- free period ----------

-- free_until stays empty until the 3rd completed order; then it is the later of that order and 30 days
-- after joining. grace_until is 7 days after free_until.
create or replace function public.refresh_shop_plan(p_shop uuid) returns void
language plpgsql security definer set search_path = public as $$
declare s public.shops; third timestamptz; fu timestamptz;
begin
  select * into s from public.shops where id = p_shop;
  if s.id is null or s.plan <> 'new' then return; end if;
  select coalesce(o.completed_at, o.created_at) into third from public.orders o
   where o.shop_id = p_shop and o.status = 'completed'
     and not exists (select 1 from public.payments p where p.order_id = o.id and p.status = 'refunded')
   order by coalesce(o.completed_at, o.created_at)
   offset 2 limit 1;
  fu := case when third is null then null else greatest(s.created_at + interval '30 days', third) end;
  if fu is distinct from s.free_until then
    update public.shops set free_until = fu, grace_until = fu + interval '7 days' where id = p_shop;
  end if;
end;
$$;
revoke execute on function public.refresh_shop_plan(uuid) from public, anon, authenticated;

create or replace function public.plan_on_order() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and (new.status = 'completed' or old.status = 'completed') then
    perform public.refresh_shop_plan(new.shop_id);
  end if;
  return null;
end;
$$;
drop trigger if exists orders_plan on public.orders;
create trigger orders_plan after update of status on public.orders for each row execute function public.plan_on_order();

create or replace function public.plan_on_payment() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'refunded' and new.order_id is not null then
    perform public.refresh_shop_plan(coalesce(new.shop_id, (select shop_id from public.orders where id = new.order_id)));
  end if;
  return null;
end;
$$;
drop trigger if exists payments_plan on public.payments;
create trigger payments_plan after insert or update of status on public.payments for each row execute function public.plan_on_payment();

-- ---------- paid ----------

-- The Razorpay webhook writes subscriptions; copy the paid-up date onto the shop so everyone can see it.
-- A cancelled subscription stays paid until the end of the period already paid for.
create or replace function public.plan_on_subscription() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.shops set paid_until =
    case when new.status = 'active' then coalesce(new.current_period_end, 'infinity'::timestamptz)
         else new.current_period_end end
  where id = new.shop_id;
  return null;
end;
$$;
drop trigger if exists subscriptions_plan on public.subscriptions;
create trigger subscriptions_plan after insert or update on public.subscriptions for each row execute function public.plan_on_subscription();

-- ---------- what the plan allows ----------

create or replace function public.shop_plan_ok(s public.shops) returns boolean language sql stable as $$
  select s.plan <> 'new' or s.grace_until is null or s.grace_until > now() or coalesce(s.paid_until, '-infinity'::timestamptz) > now();
$$;

-- Same rule as 005, plus the plan. Blocks new orders (guard_order_insert) and prices (guard_quote).
create or replace function public.can_take_orders(s public.shops) returns boolean language sql stable as $$
  select s.level = 'verified' and not s.holiday and not s.suspended
    and (s.category not in ('cakes', 'sweets', 'meals') or coalesce(s.fssai, '') <> '')
    and public.shop_plan_ok(s);
$$;

-- Lapsed shops leave search. Their page still opens by link.
create or replace function public.shops_near(p_pin text, p_limit int default 60)
returns setof public.shops
language sql stable security invoker set search_path = public as $$
  select s.* from public.shops s
  where p_pin ~ '^[1-9][0-9]{5}$'
    and s.state = public.pin_state(p_pin)
    and not s.suspended
    and public.shop_plan_ok(s)
  order by case
      when s.pincode = p_pin then 0
      when left(s.pincode, 4) = left(p_pin, 4) then 1
      when left(s.pincode, 3) = left(p_pin, 3) then 2
      else 3 end,
    s.created_at
  limit least(greatest(coalesce(p_limit, 60), 1), 200)
$$;
grant execute on function public.shops_near(text, int) to anon, authenticated;
grant execute on function public.shop_plan_ok(public.shops) to anon, authenticated;

-- Fill in shops that already have completed orders.
do $$ declare r record; begin
  for r in select id from public.shops where plan = 'new' loop perform public.refresh_shop_plan(r.id); end loop;
end $$;
