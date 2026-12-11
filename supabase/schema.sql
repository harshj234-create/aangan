-- Aangan pilot database for Supabase (Postgres). Create the project in the Mumbai region
-- so data stays in India, then run this file in the SQL editor.
-- It mirrors src/data/types.ts. The app runs in demo mode (saved on the phone) until
-- src/data/store.tsx is switched over to these tables.

create extension if not exists "pgcrypto";

-- People. One row per signed-in phone number (Supabase phone OTP auth).
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default '',
  area text not null default '',
  address text,
  is_maker boolean not null default false,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create type verify_level as enum ('none', 'basic', 'pending', 'verified');
create type category as enum ('cakes', 'sweets', 'meals', 'stitching', 'mehndi', 'gifts', 'art', 'other');

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles on delete cascade,
  name text not null,
  owner_name text not null,
  story text not null default '',
  area text not null,
  pickup_address text,            -- shown to a buyer only after an order is accepted
  lat double precision,
  lng double precision,
  category category not null,
  photo_path text,
  fssai text,
  level verify_level not null default 'none',
  trusted boolean not null default false,
  selfie_path text,               -- private storage bucket
  workspace_path text,            -- private storage bucket
  id_checked boolean not null default false,   -- yes/no from the KYC provider; never store Aadhaar numbers
  bank_checked boolean not null default false,
  days smallint[] not null default '{0,1,2,3,4,5,6}',
  from_hour smallint not null default 9,
  to_hour smallint not null default 20,
  capacity smallint not null default 5,
  holiday boolean not null default false,
  pickup boolean not null default true,
  deliver boolean not null default false,
  radius_km smallint not null default 3,
  delivery_charge int not null default 0,
  suspended boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.follows (
  shop_id uuid references public.shops on delete cascade,
  user_id uuid references public.profiles on delete cascade,
  primary key (shop_id, user_id)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  name text not null,
  price int not null check (price > 0),
  unit text,
  description text,
  notice_days smallint not null default 1,
  photo_path text,
  available boolean not null default true,
  created_at timestamptz not null default now()
);

create type order_status as enum ('placed', 'accepted', 'making', 'ready', 'delivered', 'completed', 'declined', 'cancelled', 'expired');

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles on delete cascade,
  text text not null,
  qty text,
  needed_by date not null,
  budget int,
  category category not null,
  area text not null,
  status text not null default 'open' check (status in ('open', 'accepted', 'closed')),
  accepted_quote_id uuid,
  created_at timestamptz not null default now()
);

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests on delete cascade,
  shop_id uuid not null references public.shops on delete cascade,
  price int not null check (price > 0),
  note text not null default '',
  ready_by date not null,
  created_at timestamptz not null default now(),
  unique (request_id, shop_id)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  no serial,
  buyer_id uuid not null references public.profiles,
  shop_id uuid not null references public.shops,
  items jsonb not null,           -- [{product_id, name, price, qty}]
  needed_on date not null,
  slot text not null check (slot in ('morning', 'afternoon', 'evening')),
  mode text not null check (mode in ('pickup', 'delivery')),
  address text,
  note text,
  delivery_charge int not null default 0,
  total int not null,
  status order_status not null default 'placed',
  request_id uuid references public.requests,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table public.order_events (
  id bigserial primary key,
  order_id uuid not null references public.orders on delete cascade,
  status order_status not null,
  at timestamptz not null default now()
);

-- Chat. thread is an order id, or 'ask:<shop_id>:<buyer_id>' for questions before ordering.
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  thread text not null,
  from_id uuid not null references public.profiles,
  text text not null,             -- phone numbers and UPI IDs already hidden
  hidden boolean not null default false,
  at timestamptz not null default now()
);
create index on public.messages (thread, at);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders on delete cascade,
  from_id uuid not null references public.profiles,
  to_id uuid not null,            -- shop id (buyer rates maker) or profile id (maker rates buyer)
  by text not null check (by in ('buyer', 'maker')),
  stars smallint not null check (stars between 1 and 5),
  tags text[] not null default '{}',
  comment text,
  reply text,
  at timestamptz not null default now(),
  unique (order_id, from_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  by_id uuid references public.profiles,
  type text not null,
  target_id text not null,
  reason text not null,
  note text,
  status text not null default 'open',
  at timestamptz not null default now()
);

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  by_id uuid references public.profiles,
  kind text not null,
  stars smallint,
  text text not null,
  at timestamptz not null default now()
);

-- A buyer's review becomes public once the maker has rated too, or after 7 days (blind ratings).
create view public.public_reviews as
select r.* from public.reviews r
where r.by = 'buyer'
  and (exists (select 1 from public.reviews m where m.order_id = r.order_id and m.by = 'maker') or r.at < now() - interval '7 days');

-- Orders nobody answered within 4 hours close by themselves (run every 10 minutes with pg_cron).
create or replace function public.expire_orders() returns void language sql as $$
  update public.orders set status = 'expired' where status = 'placed' and created_at < now() - interval '4 hours';
$$;

-- Row level security: people see and change only what is theirs; admins see everything.
alter table public.profiles enable row level security;
alter table public.shops enable row level security;
alter table public.follows enable row level security;
alter table public.products enable row level security;
alter table public.requests enable row level security;
alter table public.quotes enable row level security;
alter table public.orders enable row level security;
alter table public.order_events enable row level security;
alter table public.messages enable row level security;
alter table public.reviews enable row level security;
alter table public.reports enable row level security;
alter table public.feedback enable row level security;

create or replace function public.is_admin() returns boolean language sql stable as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;
create or replace function public.my_shop() returns uuid language sql stable as $$
  select id from public.shops where owner_id = auth.uid();
$$;

create policy "own profile" on public.profiles for all using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
create policy "shops are public" on public.shops for select using (true);
create policy "own shop" on public.shops for insert with check (owner_id = auth.uid());
-- Makers can't change their own level, trusted or suspended flags; only admins can (enforce with a trigger or a column grant).
create policy "edit own shop" on public.shops for update using (owner_id = auth.uid() or public.is_admin());
create policy "follows" on public.follows for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "products are public" on public.products for select using (true);
create policy "own products" on public.products for all using (shop_id = public.my_shop()) with check (shop_id = public.my_shop());
create policy "open requests visible" on public.requests for select using (status = 'open' or buyer_id = auth.uid() or public.is_admin());
create policy "own requests" on public.requests for insert with check (buyer_id = auth.uid());
create policy "close own requests" on public.requests for update using (buyer_id = auth.uid());
create policy "quotes visible to both" on public.quotes for select using (shop_id = public.my_shop() or exists (select 1 from public.requests r where r.id = request_id and r.buyer_id = auth.uid()) or public.is_admin());
create policy "send quote" on public.quotes for all using (shop_id = public.my_shop()) with check (shop_id = public.my_shop());
create policy "orders for both sides" on public.orders for select using (buyer_id = auth.uid() or shop_id = public.my_shop() or public.is_admin());
create policy "place order" on public.orders for insert with check (buyer_id = auth.uid());
create policy "update order" on public.orders for update using (buyer_id = auth.uid() or shop_id = public.my_shop() or public.is_admin());
create policy "order events" on public.order_events for all using (exists (select 1 from public.orders o where o.id = order_id and (o.buyer_id = auth.uid() or o.shop_id = public.my_shop() or public.is_admin())));
create policy "chat members" on public.messages for all using (
  from_id = auth.uid() or public.is_admin()
  or exists (select 1 from public.orders o where o.id::text = thread and (o.buyer_id = auth.uid() or o.shop_id = public.my_shop()))
  or thread like 'ask:' || coalesce(public.my_shop()::text, '-') || ':%'
  or thread like 'ask:%:' || auth.uid()::text
) with check (from_id = auth.uid());
create policy "write own review" on public.reviews for insert with check (from_id = auth.uid());
create policy "read own reviews" on public.reviews for select using (from_id = auth.uid() or public.is_admin() or (by = 'maker' and public.my_shop() is not null));
create policy "reply to reviews" on public.reviews for update using (to_id = public.my_shop());
create policy "send reports" on public.reports for insert with check (by_id = auth.uid());
create policy "admins read reports" on public.reports for all using (public.is_admin());
create policy "send feedback" on public.feedback for insert with check (by_id = auth.uid());
create policy "admins read feedback" on public.feedback for select using (public.is_admin());

-- Storage: a public bucket for product and shop photos, a private one for verification photos.
insert into storage.buckets (id, name, public) values ('photos', 'photos', true) on conflict do nothing;
insert into storage.buckets (id, name, public) values ('verification', 'verification', false) on conflict do nothing;
