-- Fail-safe rules on the server. Run after 004_online_hardening.sql.
-- The app checks the same things, but a modified app can skip its own checks, so the database
-- refuses anything a normal user should not be able to do. Tested by tests/db/fake-users.db.ts.

-- ---------- helpers ----------

-- India date, so "today" doesn't flip at 5:30 am.
-- is_admin() and my_shop() read profiles and shops, whose own rules call them again. On Supabase that
-- loops until the database gives up, so every signed-in read of profiles failed. Run them as the owner.
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;
create or replace function public.my_shop() returns uuid language sql stable security definer set search_path = public as $$
  select id from public.shops where owner_id = auth.uid();
$$;

create or replace function public.today_ist() returns date language sql stable as $$
  select (now() at time zone 'Asia/Kolkata')::date;
$$;

-- Staff, the service role (Edge Functions, SQL editor) and our own security-definer functions
-- may change protected columns. Everyone else is a normal app user.
create or replace function public.privileged() returns boolean language sql stable as $$
  select current_user not in ('anon', 'authenticated') or public.is_admin();
$$;

-- Same rules as src/lib/mask.ts: hide phone numbers (also spelled out, Hindi digits, emoji digits),
-- UPI IDs, emails, social handles and chat links.
create or replace function public.mask_contact(t text) returns text language plpgsql immutable as $$
declare
  d text := t;
  o text;
  w text[] := array[
    'zero','0','one','1','two','2','three','3','four','4','five','5','six','6','seven','7','eight','8','nine','9',
    'shunya','0','ek','1','do','2','teen','3','char','4','paanch','5','panch','5','chhe','6','che','6','saat','7','aath','8','nau','9'];
  hw text[] := array['शून्य','0','एक','1','दो','2','तीन','3','चार','4','पांच','5','पाँच','5','छह','6','छः','6','सात','7','आठ','8','नौ','9'];
  i int;
begin
  if t is null then return null; end if;
  d := translate(d, '०१२३४५६७८९', '0123456789');
  d := regexp_replace(d, '([0-9])' || chr(65039) || '?' || chr(8419), '\1', 'g');
  i := 1;
  while i < array_length(w, 1) loop
    d := regexp_replace(d, '(^|[^a-zA-Z])' || w[i] || '(?=[^a-zA-Z]|$)', '\1' || w[i + 1], 'gi');
    i := i + 2;
  end loop;
  i := 1;
  while i < array_length(hw, 1) loop
    d := regexp_replace(d, '(^|[^ऀ-ॿ])' || hw[i] || '(?=[^ऀ-ॿ]|$)', '\1' || hw[i + 1], 'g');
    i := i + 2;
  end loop;
  o := d;
  o := regexp_replace(o, '(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|t\.me|telegram\.me|instagram\.com|instagr\.am|fb\.me|facebook\.com)/\S*', '••••••', 'gi');
  o := regexp_replace(o, '(\+?\s*91|(^|[^0-9a-zA-Z_])0)?[\s.()-]*[6-9]([\s.,()-]*[0-9]){9}', ' ••••••', 'g');
  o := regexp_replace(o, '[a-zA-Z0-9_.]{2,}\s+(at|@)\s+[a-zA-Z0-9_]+\s+(dot|\.)\s+[a-zA-Z0-9_]+', '••••••', 'gi');
  o := regexp_replace(o, '[a-zA-Z0-9._-]{2,}\s*@\s*[a-zA-Z][a-zA-Z0-9.]*[a-zA-Z]', '••••••', 'g');
  o := regexp_replace(o, '(^|\s)@[a-zA-Z0-9_.]{3,}', '\1••••••', 'g');
  if o = d then return t; end if;
  o := regexp_replace(o, '[0-9]([\s.,()-]*[0-9]){4,}', '••••••', 'g');
  return btrim(regexp_replace(o, '\s{2,}', ' ', 'g'));
end;
$$;

-- Too many writes in a short time: refuse. Counts only the caller's own rows.
create or replace function public.too_many(tbl text, col text, since interval, max_rows int) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare n int;
  time_col text := case tbl when 'messages' then 'at' when 'reports' then 'at' when 'feedback' then 'at' else 'created_at' end;
begin
  execute format('select count(*) from public.%I where %I = $1 and %I > now() - $2', tbl, col, time_col) into n using auth.uid(), since;
  return n >= max_rows;
end;
$$;
revoke execute on function public.too_many(text, text, interval, int) from public, anon;

create or replace function public.can_take_orders(s public.shops) returns boolean language sql stable as $$
  select s.level = 'verified' and not s.holiday and not s.suspended
    and (s.category not in ('cakes', 'sweets', 'meals') or coalesce(s.fssai, '') <> '');
$$;

-- Orders already booked for a shop on a day (all buyers), for the daily capacity check.
create or replace function public.booked(p_shop uuid, p_day date) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.orders
  where shop_id = p_shop and needed_on = p_day and status not in ('declined', 'cancelled', 'expired');
$$;
revoke execute on function public.booked(uuid, date) from public, anon;

-- ---------- people ----------

-- Names others may see. Phone numbers, admin flags and consent stay private in profiles.
create or replace view public.people as select id, name, area, cluster, is_maker, created_at from public.profiles;
grant select on public.people to authenticated;
revoke all on public.people from anon;

create or replace function public.guard_profile() returns trigger language plpgsql as $$
begin
  if public.privileged() then return new; end if;
  if tg_op = 'INSERT' then
    new.is_admin := false;
  else
    new.is_admin := old.is_admin;
    new.id := old.id;
    new.created_at := old.created_at;
  end if;
  new.name := left(btrim(coalesce(new.name, '')), 60);
  new.area := left(btrim(coalesce(new.area, '')), 60);
  new.address := left(new.address, 300);
  return new;
end;
$$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before insert or update on public.profiles for each row execute function public.guard_profile();

-- ---------- shops ----------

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
  new.name := left(btrim(new.name), 80);
  new.owner_name := left(btrim(new.owner_name), 60);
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
-- Was security definer in 004, which made every caller look like staff. Replaced trigger keeps the name.
drop trigger if exists shops_protect_admin_cols on public.shops;
create trigger shops_protect_admin_cols before insert or update on public.shops for each row execute function public.protect_shop_admin_cols();

-- ---------- products ----------

create or replace function public.guard_product() returns trigger language plpgsql as $$
begin
  if public.privileged() then return new; end if;
  if tg_op = 'UPDATE' then new.id := old.id; new.shop_id := old.shop_id; new.created_at := old.created_at; end if;
  new.name := left(btrim(coalesce(new.name, '')), 120);
  new.title_en := left(btrim(new.title_en), 120);
  new.title_hi := left(btrim(new.title_hi), 120);
  new.description := left(public.mask_contact(new.description), 500);
  new.description_en := left(public.mask_contact(new.description_en), 500);
  new.description_hi := left(public.mask_contact(new.description_hi), 500);
  if new.name = '' then raise exception 'Product needs a name'; end if;
  if new.price not between 1 and 100000 then raise exception 'Price must be between 1 and 1,00,000'; end if;
  if new.notice_days not between 0 and 30 or coalesce(new.lead_time_hours, 0) not between 0 and 720 then raise exception 'Notice is out of range'; end if;
  if tg_op = 'INSERT' and (select count(*) from public.products where shop_id = new.shop_id) >= 200 then raise exception 'Too many products'; end if;
  return new;
end;
$$;
drop trigger if exists products_guard on public.products;
create trigger products_guard before insert or update on public.products for each row execute function public.guard_product();

-- ---------- requests ----------

drop policy if exists "open requests visible" on public.requests;
create policy "open requests visible" on public.requests for select
  using (auth.uid() is not null and (status = 'open' or buyer_id = auth.uid() or public.is_admin()));

create or replace function public.guard_request() returns trigger language plpgsql as $$
begin
  if public.privileged() then return new; end if;
  if tg_op = 'UPDATE' then
    -- The buyer may only close an open request. Accepting happens in accept_quote().
    if not (old.status = 'open' and new.status = 'closed') then raise exception 'Only closing an open request is allowed'; end if;
    new := old; new.status := 'closed';
    return new;
  end if;
  new.status := 'open'; new.accepted_quote_id := null;
  new.text := left(public.mask_contact(btrim(coalesce(new.text, ''))), 500);
  new.qty := nullif(left(regexp_replace(coalesce(new.qty, ''), '[^0-9]', '', 'g'), 5), '');
  if length(new.text) < 4 then raise exception 'Describe what you need'; end if;
  if new.needed_by < public.today_ist() or new.needed_by > public.today_ist() + 90 then raise exception 'Pick a date in the next 90 days'; end if;
  if new.budget is not null and new.budget not between 1 and 100000 then raise exception 'Budget is out of range'; end if;
  if public.too_many('requests', 'buyer_id', interval '1 day', 10) then raise exception 'Too many requests today'; end if;
  return new;
end;
$$;
drop trigger if exists requests_guard on public.requests;
create trigger requests_guard before insert or update on public.requests for each row execute function public.guard_request();

-- ---------- quotes ----------

create or replace function public.guard_quote() returns trigger language plpgsql as $$
declare r public.requests; s public.shops;
begin
  if public.privileged() then return new; end if;
  select * into r from public.requests where id = new.request_id;
  select * into s from public.shops where id = new.shop_id;
  if r.id is null or r.status <> 'open' then raise exception 'This request is closed'; end if;
  if s.id is null or not public.can_take_orders(s) then raise exception 'Finish verification to send prices'; end if;
  if r.buyer_id = s.owner_id then raise exception 'You cannot price your own request'; end if;
  if new.price not between 1 and 100000 then raise exception 'Price must be between 1 and 1,00,000'; end if;
  if new.ready_by < public.today_ist() or new.ready_by > public.today_ist() + 90 then raise exception 'Pick a ready date in the next 90 days'; end if;
  new.note := left(public.mask_contact(btrim(coalesce(new.note, ''))), 500);
  if tg_op = 'UPDATE' then new.request_id := old.request_id; new.shop_id := old.shop_id; end if;
  return new;
end;
$$;
drop trigger if exists quotes_guard on public.quotes;
create trigger quotes_guard before insert or update on public.quotes for each row execute function public.guard_quote();

-- ---------- orders ----------

alter table public.orders add column if not exists guest_name text;

-- Prices, names and totals always come from the products table, never from the app.
create or replace function public.guard_order_insert() returns trigger language plpgsql as $$
declare s public.shops; p public.products; it jsonb; items jsonb := '[]'::jsonb; qty int; notice int := 0; total int := 0;
begin
  if public.privileged() then return new; end if;
  select * into s from public.shops where id = new.shop_id;
  if s.id is null or not public.can_take_orders(s) then raise exception 'This shop is not taking orders'; end if;
  if s.owner_id = auth.uid() then raise exception 'You cannot order from your own shop'; end if;
  if new.mode = 'delivery' and not s.deliver or new.mode = 'pickup' and not s.pickup then raise exception 'This shop does not offer that'; end if;
  if jsonb_typeof(new.items) <> 'array' or jsonb_array_length(new.items) not between 1 and 20 then raise exception 'Add 1 to 20 items'; end if;
  for it in select * from jsonb_array_elements(new.items) loop
    select * into p from public.products where id::text = coalesce(it->>'productId', it->>'product_id') and shop_id = s.id and available;
    if p.id is null then raise exception 'An item is no longer available'; end if;
    if jsonb_typeof(it->'qty') <> 'number' or (it->>'qty')::numeric <> floor((it->>'qty')::numeric) then raise exception 'Quantity must be a whole number'; end if;
    qty := (it->>'qty')::int;
    if qty not between 1 and 99 then raise exception 'Quantity must be 1 to 99'; end if;
    notice := greatest(notice, p.notice_days, ceil(coalesce(p.lead_time_hours, 0) / 24.0)::int);
    total := total + p.price * qty;
    items := items || jsonb_build_object('productId', p.id, 'price', p.price, 'qty', qty,
      'name', case when coalesce(p.title_hi, '') <> '' then jsonb_build_object('en', coalesce(p.title_en, p.name), 'hi', p.title_hi) else to_jsonb(coalesce(p.title_en, p.name)) end);
  end loop;
  if new.needed_on < public.today_ist() + notice or new.needed_on > public.today_ist() + 60 then raise exception 'Pick a date the maker can make it'; end if;
  if not (extract(dow from new.needed_on)::smallint = any (s.days)) then raise exception 'The shop is closed that day'; end if;
  if public.booked(s.id, new.needed_on) >= s.capacity then raise exception 'The shop is fully booked that day'; end if;
  if public.too_many('orders', 'buyer_id', interval '1 day', 20) then raise exception 'Too many orders today'; end if;
  if new.mode = 'delivery' and length(btrim(coalesce(new.address, ''))) < 5 then raise exception 'Add your address'; end if;
  new.items := items;
  new.delivery_charge := case when new.mode = 'delivery' then s.delivery_charge else 0 end;
  new.total := total + new.delivery_charge;
  new.status := 'placed'; new.completed_at := null; new.request_id := null; new.guest_name := null;
  new.pay_mode := 'direct'; new.paid_at := null;
  new.note := left(public.mask_contact(new.note), 500);
  new.address := case when new.mode = 'delivery' then left(btrim(new.address), 300) end;
  return new;
end;
$$;
drop trigger if exists orders_guard_insert on public.orders;
create trigger orders_guard_insert before insert on public.orders for each row execute function public.guard_order_insert();

-- After an order is placed only its status moves, one allowed step at a time.
create or replace function public.guard_order_update() returns trigger language plpgsql as $$
declare maker boolean; buyer boolean; ok boolean := false; st text := new.status::text;
begin
  if public.privileged() then return new; end if;
  maker := exists (select 1 from public.shops where id = old.shop_id and owner_id = auth.uid());
  buyer := old.buyer_id = auth.uid() and not maker;
  if maker then
    ok := (old.status::text, st) in (('placed','accepted'), ('placed','declined'), ('accepted','making'), ('making','ready'), ('ready','delivered'));
  elsif buyer then
    ok := (old.status::text, st) in (('placed','cancelled'), ('delivered','completed'));
  end if;
  if not ok then raise exception 'That step is not allowed'; end if;
  -- Everything else stays as it was.
  new := old; new.status := st::order_status;
  return new;
end;
$$;
drop trigger if exists orders_guard_update on public.orders;
create trigger orders_guard_update before update on public.orders for each row execute function public.guard_order_update();

-- 004 logged the status in a BEFORE trigger, before the order row existed, so every new order failed
-- its foreign key. Set completed_at before; write the log after.
create or replace function public.set_completed_at() returns trigger language plpgsql as $$
begin
  if new.status = 'completed' and new.completed_at is null then new.completed_at := now(); end if;
  return new;
end;
$$;
create or replace function public.log_order_status() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.order_events (order_id, status, at) values (new.id, new.status, now());
  end if;
  return null;
end;
$$;
drop trigger if exists orders_log_status on public.orders;
create trigger orders_set_completed before insert or update of status on public.orders for each row execute function public.set_completed_at();
create trigger orders_log_status after insert or update of status on public.orders for each row execute function public.log_order_status();

drop policy if exists "order events" on public.order_events;
create policy "order events" on public.order_events for select using (
  public.is_admin() or exists (select 1 from public.orders o where o.id = order_id and (o.buyer_id = auth.uid() or o.shop_id = public.my_shop())));

-- ---------- chat ----------

alter table public.messages add column if not exists slip jsonb;

create or replace function public.in_thread(p_thread text) returns boolean language sql stable as $$
  select case
    when p_thread like 'ask:%:%' then
      split_part(p_thread, ':', 3) = auth.uid()::text and split_part(p_thread, ':', 2) <> coalesce(public.my_shop()::text, '-')
      or split_part(p_thread, ':', 2) = coalesce(public.my_shop()::text, '-') and split_part(p_thread, ':', 3) <> auth.uid()::text
    else exists (select 1 from public.orders o where o.id::text = p_thread and (o.buyer_id = auth.uid() or o.shop_id = public.my_shop()))
  end;
$$;

drop policy if exists "chat members" on public.messages;
create policy "read chat" on public.messages for select using (public.is_admin() or public.in_thread(thread));
create policy "write chat" on public.messages for insert with check (from_id = auth.uid() and public.in_thread(thread));
-- No update or delete policy: a sent message can't be edited to slip a number in later.

create or replace function public.guard_message() returns trigger language plpgsql as $$
declare shop_owner uuid; masked text;
begin
  if public.privileged() then return new; end if;
  masked := left(public.mask_contact(btrim(coalesce(new.text, ''))), 2000);
  if masked = '' then raise exception 'Empty message'; end if;
  new.hidden := masked is distinct from left(btrim(new.text), 2000);
  new.text := masked;
  new.at := now();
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
drop trigger if exists messages_guard on public.messages;
create trigger messages_guard before insert on public.messages for each row execute function public.guard_message();

-- ---------- reviews ----------

drop policy if exists "reply to reviews" on public.reviews;
create policy "reply to reviews" on public.reviews for update using (by = 'buyer' and to_id = public.my_shop());

create or replace function public.guard_review() returns trigger language plpgsql as $$
declare o public.orders; owner uuid; rep text;
begin
  if public.privileged() then return new; end if;
  if tg_op = 'UPDATE' then
    -- The shop may add or change its reply. Nothing else changes.
    rep := nullif(left(public.mask_contact(btrim(coalesce(new.reply, ''))), 500), '');
    new := old; new.reply := rep;
    return new;
  end if;
  select * into o from public.orders where id = new.order_id;
  select owner_id into owner from public.shops where id = o.shop_id;
  if o.id is null or o.status <> 'completed' or o.completed_at < now() - interval '7 days' then raise exception 'You can rate within 7 days of a completed order'; end if;
  if owner = auth.uid() then
    new.by := 'maker'; new.to_id := o.buyer_id;
    if o.guest_name is not null then raise exception 'Walk-in orders are not rated'; end if;
  elsif o.buyer_id = auth.uid() then
    new.by := 'buyer'; new.to_id := o.shop_id;
  else
    raise exception 'Only the buyer and the maker can rate this order';
  end if;
  new.from_id := auth.uid(); new.reply := null; new.at := now();
  new.tags := new.tags[1:6];
  new.comment := left(public.mask_contact(btrim(new.comment)), 500);
  return new;
end;
$$;
drop trigger if exists reviews_guard on public.reviews;
create trigger reviews_guard before insert or update on public.reviews for each row execute function public.guard_review();

-- ---------- reports, feedback, bulk ----------

create or replace function public.guard_note() returns trigger language plpgsql as $$
begin
  if public.privileged() then return new; end if;
  if tg_table_name = 'reports' then
    new.status := 'open'; new.reason := left(new.reason, 100); new.note := left(new.note, 1000);
    if public.too_many('reports', 'by_id', interval '1 day', 20) then raise exception 'Too many reports today'; end if;
  elsif tg_table_name = 'feedback' then
    new.text := left(new.text, 1000);
    if new.stars is not null and new.stars not between 1 and 5 then raise exception 'Stars must be 1 to 5'; end if;
    if public.too_many('feedback', 'by_id', interval '1 day', 20) then raise exception 'Too much feedback today'; end if;
  elsif tg_table_name = 'bulk_enquiries' then
    new.status := 'new'; new.makers := '[]'::jsonb;
    new.org := left(btrim(new.org), 120); new.qty := left(new.qty, 40); new.note := left(public.mask_contact(new.note), 1000);
    if new.org = '' then raise exception 'Add the organisation name'; end if;
    if public.too_many('bulk_enquiries', 'from_id', interval '1 day', 5) then raise exception 'Too many enquiries today'; end if;
  end if;
  return new;
end;
$$;
drop trigger if exists reports_guard on public.reports;
create trigger reports_guard before insert on public.reports for each row execute function public.guard_note();
drop trigger if exists feedback_guard on public.feedback;
create trigger feedback_guard before insert on public.feedback for each row execute function public.guard_note();
drop trigger if exists bulk_guard on public.bulk_enquiries;
create trigger bulk_guard before insert on public.bulk_enquiries for each row execute function public.guard_note();

-- Buyers may not edit bulk enquiries after sending; only staff move them along.
drop policy if exists "buyer insert bulk" on public.bulk_enquiries;
create policy "buyer insert bulk" on public.bulk_enquiries for insert with check (from_id = auth.uid());

-- Follow anyone but yourself.
drop policy if exists "follows" on public.follows;
create policy "follows read" on public.follows for select using (true);
create policy "follow" on public.follows for insert with check (user_id = auth.uid() and shop_id is distinct from public.my_shop());
create policy "unfollow" on public.follows for delete using (user_id = auth.uid());

-- ---------- actions that need more than one row ----------

-- Buyer picks a maker's price: creates the order and marks the request accepted, together.
create or replace function public.accept_quote(p_request uuid, p_quote uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare r public.requests; q public.quotes; s public.shops; oid uuid;
begin
  select * into r from public.requests where id = p_request for update;
  select * into q from public.quotes where id = p_quote and request_id = p_request;
  select * into s from public.shops where id = q.shop_id;
  if r.id is null or r.buyer_id <> auth.uid() or r.status <> 'open' then raise exception 'This request is not open'; end if;
  if q.id is null or s.id is null or not public.can_take_orders(s) or s.owner_id = auth.uid() then raise exception 'This price is no longer available'; end if;
  if q.ready_by < public.today_ist() or not (extract(dow from q.ready_by)::smallint = any (s.days)) then raise exception 'The ready date has passed'; end if;
  insert into public.orders (buyer_id, shop_id, items, needed_on, slot, mode, delivery_charge, total, status, request_id)
  values (auth.uid(), s.id, jsonb_build_array(jsonb_build_object('name', r.text, 'price', q.price, 'qty', 1)), q.ready_by, 'evening', 'pickup', 0, q.price, 'accepted', r.id)
  returning id into oid;
  update public.requests set status = 'accepted', accepted_quote_id = q.id where id = r.id;
  return oid;
end;
$$;

-- Buyer orders from a price slip the maker sent in chat.
create or replace function public.place_from_slip(p_message uuid, p_slot text, p_mode text, p_address text, p_note text) returns uuid
language plpgsql security definer set search_path = public as $$
declare m public.messages; s public.shops; buyer uuid; oid uuid; day date;
begin
  select * into m from public.messages where id = p_message;
  if m.id is null or m.slip is null then raise exception 'Price slip not found'; end if;
  if m.thread like 'ask:%' then
    select * into s from public.shops where id::text = split_part(m.thread, ':', 2);
    buyer := split_part(m.thread, ':', 3)::uuid;
  else
    select sh.* into s from public.orders o join public.shops sh on sh.id = o.shop_id where o.id::text = m.thread;
    select buyer_id into buyer from public.orders where id::text = m.thread;
  end if;
  if buyer is distinct from auth.uid() or m.from_id is distinct from s.owner_id then raise exception 'Only the buyer can order from this slip'; end if;
  if exists (select 1 from public.orders where buyer_id = auth.uid() and items->0->>'slipId' = m.id::text and status not in ('cancelled', 'declined', 'expired')) then
    raise exception 'Already ordered';
  end if;
  day := (m.slip->>'readyBy')::date;
  if not public.can_take_orders(s) or day < public.today_ist() or not (extract(dow from day)::smallint = any (s.days)) then raise exception 'This slip can no longer be ordered'; end if;
  if p_mode = 'delivery' and (not s.deliver or length(btrim(coalesce(p_address, ''))) < 5) or p_mode = 'pickup' and not s.pickup then raise exception 'This shop does not offer that'; end if;
  if public.booked(s.id, day) >= s.capacity then raise exception 'The shop is fully booked that day'; end if;
  insert into public.orders (buyer_id, shop_id, items, needed_on, slot, mode, address, note, delivery_charge, total, status)
  values (auth.uid(), s.id, jsonb_build_array(jsonb_build_object('name', m.slip->>'item', 'price', (m.slip->>'price')::int, 'qty', 1, 'slipId', m.id)),
    day, p_slot, p_mode, case when p_mode = 'delivery' then left(p_address, 300) end, left(public.mask_contact(p_note), 500),
    case when p_mode = 'delivery' then s.delivery_charge else 0 end,
    (m.slip->>'price')::int + case when p_mode = 'delivery' then s.delivery_charge else 0 end, 'placed')
  returning id into oid;
  return oid;
end;
$$;

-- Maker writes down a walk-in or phone order. Recorded under the maker, with the guest's name.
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
  values (auth.uid(), s.id, items, p_day, p_slot, p_mode, left(public.mask_contact(p_note), 500), 0, total, 'accepted', left(btrim(p_guest), 60))
  returning id into oid;
  return oid;
end;
$$;

revoke execute on function public.accept_quote(uuid, uuid) from public, anon;
revoke execute on function public.place_from_slip(uuid, text, text, text, text) from public, anon;
revoke execute on function public.create_manual_order(text, jsonb, date, text, text, text) from public, anon;
grant execute on function public.accept_quote(uuid, uuid) to authenticated;
grant execute on function public.place_from_slip(uuid, text, text, text, text) to authenticated;
grant execute on function public.create_manual_order(text, jsonb, date, text, text, text) to authenticated;
-- Internal helpers are not callable from the app.
revoke execute on function public.privileged() from anon;
revoke execute on function public.mask_contact(text) from anon;

-- ---------- photos ----------

-- Product and shop photos: anyone can see; a person uploads only into their own folder.
drop policy if exists "upload own photos" on storage.objects;
create policy "upload own photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "change own photos" on storage.objects;
create policy "change own photos" on storage.objects for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "delete own photos" on storage.objects;
create policy "delete own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "see photos" on storage.objects;
create policy "see photos" on storage.objects for select using (bucket_id = 'photos');
-- Verification photos: the maker uploads and sees their own; staff can read (003).
drop policy if exists "upload own verification" on storage.objects;
create policy "upload own verification" on storage.objects for insert to authenticated
  with check (bucket_id = 'verification' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "read own verification" on storage.objects;
create policy "read own verification" on storage.objects for select to authenticated
  using (bucket_id = 'verification' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- deleting an account ----------

-- Deleting a person who had orders, chats or reviews failed on foreign keys, so "Delete my account"
-- (DPDP) could not work. Keep the records for the other side, with the person's link removed.
do $$
declare r record;
begin
  for r in select * from (values
    ('orders', 'buyer_id', 'profiles'), ('orders', 'shop_id', 'shops'), ('messages', 'from_id', 'profiles'),
    ('reviews', 'from_id', 'profiles'), ('reports', 'by_id', 'profiles'), ('feedback', 'by_id', 'profiles'),
    ('bulk_enquiries', 'from_id', 'profiles'), ('payments', 'buyer_id', 'profiles'), ('payments', 'shop_id', 'shops'),
    ('admin_audit', 'actor_id', 'profiles')) as t(tbl, col, ref)
  loop
    execute format('alter table public.%I drop constraint if exists %I', r.tbl, r.tbl || '_' || r.col || '_fkey');
    execute format('alter table public.%I alter column %I drop not null', r.tbl, r.col);
    execute format('alter table public.%I add constraint %I foreign key (%I) references public.%I on delete set null', r.tbl, r.tbl || '_' || r.col || '_fkey', r.col, r.ref);
  end loop;
end $$;
