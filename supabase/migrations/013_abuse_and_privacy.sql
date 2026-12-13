-- 013: privacy and anti-abuse, found by tests/security/attack2.mjs (13 Dec 2026).
-- Run after 012. Safe to run twice.
--
-- 1. Any signed-in account could download every user's name and area (the people list).
--    Now you see only people you deal with: makers, your own customers, people who asked
--    your shop something, buyers with an open request (makers only), and buyers who wrote a review.
-- 2. Every signed-in buyer could read every open request. Now only makers (who price them) do.
-- 3. Anyone, even signed out, could see which user follows which shop. Now you see your own
--    follows (and a maker sees their followers); everyone sees only the count, via shop_follow_counts.
-- 4. A maker could start a chat with any user. Now the buyer has to write first.
-- 5. One account could open chats with dozens of shops a minute. Now at most 10 new chats an hour, 30 a day.
-- 6. One buyer could fill a small shop's whole day with fake orders. Now at most 3 waiting orders per shop.

-- ---------- 1. people ----------
-- Works out "who may I see" once per query (a set of ids), not once per profile row:
-- the first version did the lookups per row and managed only 10 reads a second under load.
create or replace view public.people as
with me as materialized (select auth.uid() as uid, public.my_shop() as shop, public.is_admin() as adm),
allowed as materialized (
  select me.uid as id from me
  union select s.owner_id from public.shops s
  union select o.buyer_id from public.orders o, me where o.shop_id = me.shop
  union select case when m.thread ~ '^ask:[0-9a-f-]{36}:[0-9a-f-]{36}$' then split_part(m.thread, ':', 3)::uuid end
        from public.messages m, me where me.shop is not null and left(m.thread, 41) = 'ask:' || me.shop::text || ':'
  union select r.buyer_id from public.requests r, me where me.shop is not null and r.status = 'open'
  union select v.from_id from public.reviews v where v.by = 'buyer'
)
-- Staff see everyone; everyone else is looked up by primary key from the allowed set
-- (an "in (...)" here got a slow nested-loop plan once the server cached it).
select p.id, p.name, p.area, p.cluster, p.is_maker, p.created_at
from public.profiles p where (select adm from me)
union all
select p.id, p.name, p.area, p.cluster, p.is_maker, p.created_at
from allowed a join public.profiles p on p.id = a.id where not (select adm from me);
grant select on public.people to authenticated;
revoke all on public.people from anon;

create index if not exists messages_ask_shop_idx on public.messages (left(thread, 41));
create index if not exists reviews_from_idx on public.reviews (from_id);
create index if not exists shops_owner_idx on public.shops (owner_id);

-- ---------- 2. requests ----------
drop policy if exists "open requests visible" on public.requests;
create policy "open requests visible" on public.requests for select using (
  buyer_id = (select auth.uid())
  or (status = 'open' and (select public.my_shop()) is not null)
  or (select public.is_admin())
);

-- ---------- 3. follows ----------
drop policy if exists "follows read" on public.follows;
create policy "follows read" on public.follows for select using (
  user_id = (select auth.uid()) or shop_id = (select public.my_shop()) or (select public.is_admin())
);
create index if not exists follows_shop_idx on public.follows (shop_id);

-- Counts only, for everyone. Runs as its owner so it can count rows the reader can't see.
create or replace view public.shop_follow_counts as
  select shop_id, count(*)::int as n from public.follows group by shop_id;
grant select on public.shop_follow_counts to anon, authenticated;

-- ---------- 4 + 5. chat ----------
create or replace function public.guard_message() returns trigger language plpgsql as $$
declare shop_owner uuid; masked text; ask_shop text; ask_buyer text; started int;
begin
  if public.privileged() then return new; end if;
  masked := left(public.mask_contact(btrim(coalesce(new.text, ''))), 2000);
  if masked = '' then raise exception 'Empty message'; end if;
  new.hidden := masked is distinct from left(btrim(new.text), 2000);
  new.text := masked;
  new.at := now();
  if new.thread like 'ask:%' then
    ask_shop := split_part(new.thread, ':', 2);
    ask_buyer := split_part(new.thread, ':', 3);
    -- The maker replies; the buyer always writes first.
    if ask_buyer <> auth.uid()::text
       and not exists (select 1 from public.messages m where m.thread = new.thread and m.from_id::text = ask_buyer) then
      raise exception 'The buyer has to write first';
    end if;
    -- A buyer opening many new chats: at most 10 an hour, 30 a day.
    if ask_buyer = auth.uid()::text and not exists (select 1 from public.messages m where m.thread = new.thread) then
      select count(distinct m.thread) into started from public.messages m
        where m.from_id = auth.uid() and m.thread like 'ask:%' and m.at > now() - interval '1 hour';
      if started >= 10 then raise exception 'You have started many chats. Try again in an hour'; end if;
      select count(distinct m.thread) into started from public.messages m
        where m.from_id = auth.uid() and m.thread like 'ask:%' and m.at > now() - interval '1 day';
      if started >= 30 then raise exception 'You have started many chats today. Try again tomorrow'; end if;
    end if;
  end if;
  if new.slip is not null then
    select owner_id into shop_owner from public.shops where id::text = case
      when new.thread like 'ask:%' then split_part(new.thread, ':', 2)
      else (select shop_id::text from public.orders where id::text = new.thread) end;
    if shop_owner is distinct from auth.uid() then raise exception 'Only the maker can send a price slip'; end if;
    if jsonb_typeof(new.slip->'price') <> 'number' or (new.slip->>'price')::numeric not between 1 and 100000
       or (new.slip->>'price')::numeric <> floor((new.slip->>'price')::numeric)
       or (new.slip->>'readyBy')::date < public.today_ist() or length(btrim(coalesce(new.slip->>'item', ''))) = 0 then
      raise exception 'Price slip is not valid';
    end if;
    new.slip := jsonb_build_object('item', left(public.mask_contact(btrim(new.slip->>'item')), 200), 'price', (new.slip->>'price')::int,
      'readyBy', new.slip->>'readyBy', 'eggless', coalesce((new.slip->>'eggless')::boolean, false), 'photo', new.slip->>'photo');
  end if;
  if public.too_many('messages', 'from_id', interval '1 minute', 30) then raise exception 'Slow down a little'; end if;
  return new;
end;
$$;

-- ---------- 6. orders: at most 3 waiting orders per buyer per shop ----------
create or replace function public.guard_order_waiting() returns trigger language plpgsql as $$
begin
  if public.privileged() then return new; end if;
  if (select count(*) from public.orders where buyer_id = auth.uid() and shop_id = new.shop_id and status = 'placed') >= 3 then
    raise exception 'You already have 3 orders waiting at this shop. Wait for the maker to reply';
  end if;
  return new;
end;
$$;
drop trigger if exists orders_guard_waiting on public.orders;
create trigger orders_guard_waiting before insert on public.orders for each row execute function public.guard_order_waiting();

-- ---------- 7. "Asked recently" on the laptop home, without who asked ----------
-- Buyers no longer read the requests table (2), so the home page reads this instead:
-- the newest open requests from the last 14 days, with no buyer id, short text and a price count.
create or replace view public.open_requests_feed as
  select r.id, left(r.text, 140) as text, r.category, r.area, r.created_at,
         (select count(*)::int from public.quotes q where q.request_id = r.id) as n_quotes
  from public.requests r
  where r.status = 'open' and r.created_at > now() - interval '14 days'
  order by r.created_at desc
  limit 20;
grant select on public.open_requests_feed to authenticated;
revoke all on public.open_requests_feed from anon;

-- ---------- 8. faster reads: three old rules looked up "my shop" once per row ----------
-- Found by the 1,000-user load test: reading quotes took 150 ms per call under load because
-- schema.sql's rules called my_shop() for every row. Same people see the same rows; it is
-- now worked out once per query, like 010 did for the other tables.
drop policy if exists "send quote" on public.quotes;
create policy "send quote" on public.quotes for all
  using (shop_id = (select public.my_shop())) with check (shop_id = (select public.my_shop()));
drop policy if exists "own products" on public.products;
create policy "own products" on public.products for all
  using (shop_id = (select public.my_shop())) with check (shop_id = (select public.my_shop()));
drop policy if exists "read own reviews" on public.reviews;
create policy "read own reviews" on public.reviews for select using (
  from_id = (select auth.uid()) or (select public.is_admin()) or (by = 'maker' and (select public.my_shop()) is not null)
);
