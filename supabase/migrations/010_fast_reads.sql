-- Faster reads when many people are signed in.
-- Found by the 1,000-user load test: reading chat took 20 seconds for one buyer, because the
-- chat rule looked up the orders table once for every message (and could not use an index).
-- Rules now work out "my user id", "my shop" and "my orders" once per query, not once per row.
-- Who can see what is unchanged.

-- Indexes for the columns the rules and the app filter on.
create index if not exists orders_buyer_idx on public.orders (buyer_id);
create index if not exists orders_shop_day_idx on public.orders (shop_id, needed_on);
create index if not exists order_events_order_idx on public.order_events (order_id);
create index if not exists quotes_request_idx on public.quotes (request_id);
create index if not exists quotes_shop_idx on public.quotes (shop_id);
create index if not exists products_shop_idx on public.products (shop_id);
create index if not exists requests_buyer_idx on public.requests (buyer_id);
create index if not exists requests_open_idx on public.requests (status, category);
create index if not exists follows_user_idx on public.follows (user_id);
create index if not exists messages_from_idx on public.messages (from_id);

-- Is this person part of this chat thread? Used when sending one message, so per-row cost is fine,
-- but the order lookup now uses the primary key instead of comparing text.
create or replace function public.in_thread(p_thread text) returns boolean language sql stable as $$
  select case
    when p_thread like 'ask:%:%' then
      split_part(p_thread, ':', 3) = auth.uid()::text and split_part(p_thread, ':', 2) <> coalesce(public.my_shop()::text, '-')
      or split_part(p_thread, ':', 2) = coalesce(public.my_shop()::text, '-') and split_part(p_thread, ':', 3) <> auth.uid()::text
    when p_thread ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      exists (select 1 from public.orders o where o.id = p_thread::uuid and (o.buyer_id = auth.uid() or o.shop_id = public.my_shop()))
    else false
  end;
$$;

-- Reading chat: same people as before (admins, the two sides of an order, the two sides of a question).
drop policy if exists "read chat" on public.messages;
create policy "read chat" on public.messages for select using (
  (select public.is_admin())
  or thread in (select o.id::text from public.orders o
                where o.buyer_id = (select auth.uid()) or o.shop_id = (select public.my_shop()))
  or (thread like 'ask:%:%' and (
        split_part(thread, ':', 3) = (select auth.uid())::text and split_part(thread, ':', 2) <> coalesce((select public.my_shop())::text, '-')
     or split_part(thread, ':', 2) = coalesce((select public.my_shop())::text, '-') and split_part(thread, ':', 3) <> (select auth.uid())::text))
);

drop policy if exists "order events" on public.order_events;
create policy "order events" on public.order_events for select using (
  (select public.is_admin())
  or order_id in (select o.id from public.orders o where o.buyer_id = (select auth.uid()) or o.shop_id = (select public.my_shop()))
);

drop policy if exists "orders for both sides" on public.orders;
create policy "orders for both sides" on public.orders for select using (
  buyer_id = (select auth.uid()) or shop_id = (select public.my_shop()) or (select public.is_admin())
);

drop policy if exists "quotes visible to both" on public.quotes;
create policy "quotes visible to both" on public.quotes for select using (
  shop_id = (select public.my_shop())
  or request_id in (select r.id from public.requests r where r.buyer_id = (select auth.uid()))
  or (select public.is_admin())
);

drop policy if exists "open requests visible" on public.requests;
create policy "open requests visible" on public.requests for select using (
  (select auth.uid()) is not null and (status = 'open' or buyer_id = (select auth.uid()) or (select public.is_admin()))
);

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));
