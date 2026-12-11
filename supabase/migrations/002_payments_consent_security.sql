-- Subscriptions, optional order payments, consent / DPDP fields.
-- Run after schema.sql on the Mumbai Supabase project.

-- DPDP: consent + retention markers on the profile
alter table public.profiles
  add column if not exists phone text,
  add column if not exists consent_at timestamptz,
  add column if not exists consent_version text,
  add column if not exists lang text not null default 'en';

-- Maker platform subscription (Razorpay Subscriptions / plans)
create type subscription_status as enum ('none', 'created', 'active', 'past_due', 'cancelled', 'expired');

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null unique references public.shops on delete cascade,
  owner_id uuid not null references public.profiles on delete cascade,
  status subscription_status not null default 'none',
  plan_id text,
  razorpay_subscription_id text,
  razorpay_customer_id text,
  current_period_end timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Optional buyer checkout + maker subscription charges (never store card data)
create type payment_kind as enum ('subscription', 'order');
create type payment_status as enum ('created', 'authorized', 'captured', 'failed', 'refunded');

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  kind payment_kind not null,
  status payment_status not null default 'created',
  amount_paise int not null check (amount_paise > 0),
  currency text not null default 'INR',
  buyer_id uuid references public.profiles,
  shop_id uuid references public.shops,
  order_id uuid references public.orders on delete set null,
  subscription_id uuid references public.subscriptions on delete set null,
  razorpay_order_id text,
  razorpay_payment_id text,
  razorpay_signature text,
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists payments_order_idx on public.payments (order_id);
create index if not exists payments_shop_idx on public.payments (shop_id);

alter table public.orders
  add column if not exists pay_mode text not null default 'direct' check (pay_mode in ('direct', 'online')),
  add column if not exists paid_at timestamptz;

alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;

create policy "own subscription" on public.subscriptions
  for select using (owner_id = auth.uid() or public.is_admin());
create policy "admin write subscription" on public.subscriptions
  for all using (public.is_admin());

create policy "own payments" on public.payments
  for select using (
    buyer_id = auth.uid()
    or shop_id = public.my_shop()
    or public.is_admin()
  );
-- Inserts/updates only via service role (Edge Functions / webhooks)

create or replace function public.shop_subscription_active(p_shop uuid)
returns boolean language sql stable as $$
  select exists (
    select 1 from public.subscriptions s
    where s.shop_id = p_shop and s.status = 'active'
      and (s.current_period_end is null or s.current_period_end > now())
  );
$$;
