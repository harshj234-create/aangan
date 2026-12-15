-- 020: food is ask-only until the FSSAI Central Licence (Harsh, 15 Dec 2026), and FSSAI numbers are checked.
-- 1. Cakes, sweets and meals can't become an order (placed, from a slip or from a price). Buyers can still ask
--    food makers for a price and chat. Flip public.food_orders_open() to true once the licence is granted,
--    together with foodOrdersOpen in src/config/launch.ts.
-- 2. A buyer can share their own signed-in number with a food maker in an ask chat, to arrange it directly.
--    Only their own number, only in their own ask chat, only with a food shop, once per chat.
-- 3. shops.fssai_checked: staff tick it after checking the number on FoSCoS. The app shows "FSSAI checked"
--    only then. Changing the number clears the tick.
-- Safe to run more than once.

create or replace function public.food_orders_open() returns boolean language sql immutable as $$
  select false;
$$;

-- ---------- 1. no food orders ----------

create or replace function public.guard_food_order() returns trigger language plpgsql as $$
declare cat text;
begin
  if public.food_orders_open() then return new; end if;
  select category::text into cat from public.shops where id = new.shop_id;
  if cat in ('cakes', 'sweets', 'meals') then
    raise exception 'Food orders open on Aangan soon. For now, ask the maker in chat and arrange it with them';
  end if;
  return new;
end;
$$;

drop trigger if exists orders_guard_food on public.orders;
-- Fires on every insert, including the security-definer accept_quote and place_from_slip.
create trigger orders_guard_food before insert on public.orders for each row execute function public.guard_food_order();

-- ---------- 2. share my number ----------

alter table public.messages add column if not exists shared_number boolean not null default false;

-- Nobody sets shared_number by a plain insert; only share_my_number below.
create or replace function public.guard_shared_number() returns trigger language plpgsql as $$
begin
  if not public.privileged() then new.shared_number := false; end if;
  return new;
end;
$$;
drop trigger if exists messages_guard_shared on public.messages;
create trigger messages_guard_shared before insert on public.messages for each row execute function public.guard_shared_number();

create or replace function public.share_my_number(p_thread text) returns public.messages
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); s public.shops; ph text; m public.messages;
begin
  if me is null then raise exception 'Sign in first'; end if;
  if p_thread not like 'ask:%' or split_part(p_thread, ':', 3) <> me::text then raise exception 'Not your chat'; end if;
  select * into s from public.shops where id::text = split_part(p_thread, ':', 2);
  if s.id is null or s.category::text not in ('cakes', 'sweets', 'meals') or public.food_orders_open() then
    raise exception 'Numbers are shared only to arrange food while food orders are closed';
  end if;
  if s.owner_id = me then raise exception 'This is your own shop'; end if;
  select * into m from public.messages where thread = p_thread and from_id = me and shared_number;
  if m.id is not null then return m; end if;
  select phone into ph from auth.users where id = me;
  if coalesce(ph, '') = '' then raise exception 'No phone number on your account'; end if;
  insert into public.messages (thread, from_id, text, hidden, shared_number)
    values (p_thread, me, '+' || regexp_replace(ph, '^\+', ''), false, true)
    returning * into m;
  return m;
end;
$$;
revoke all on function public.share_my_number(text) from public, anon;
grant execute on function public.share_my_number(text) to authenticated;

-- ---------- 3. FSSAI checked by staff ----------

alter table public.shops add column if not exists fssai_checked boolean not null default false;

create or replace function public.protect_fssai_checked() returns trigger language plpgsql as $$
begin
  if public.privileged() then
    if tg_op = 'UPDATE' and new.fssai is distinct from old.fssai and new.fssai_checked = old.fssai_checked then
      new.fssai_checked := false;
    end if;
    return new;
  end if;
  if tg_op = 'INSERT' then new.fssai_checked := false;
  elsif new.fssai is distinct from old.fssai then new.fssai_checked := false;
  else new.fssai_checked := old.fssai_checked;
  end if;
  return new;
end;
$$;
drop trigger if exists shops_protect_fssai_checked on public.shops;
create trigger shops_protect_fssai_checked before insert or update on public.shops
  for each row execute function public.protect_fssai_checked();
