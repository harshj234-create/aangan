-- Admin operations desk (Next.js apps/admin). Run after 002 on Mumbai Supabase.
-- Writes are role-checked via public.is_admin(). Never auto-pass bank / FSSAI.

alter table public.shops
  add column if not exists bank_name text,
  add column if not exists upi_vpa text;

create type bulk_status as enum ('new', 'proposal', 'approved', 'production', 'delivered', 'invoiced');

create table if not exists public.bulk_enquiries (
  id uuid primary key default gen_random_uuid(),
  org text not null,
  qty text not null default '',
  needed_by date,
  note text not null default '',
  area text not null default '',
  from_id uuid references public.profiles,
  status bulk_status not null default 'new',
  -- [{ shop_id, name, qty }]
  makers jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.societies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  cluster text not null,
  towers text not null default '',
  members int not null default 0,
  ambassador text,
  featured_shop_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.digest_messages (
  id uuid primary key default gen_random_uuid(),
  society_id uuid not null references public.societies on delete cascade,
  body text not null,
  approved boolean not null default false,
  copied_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_audit (
  id bigserial primary key,
  actor_id uuid references public.profiles,
  action text not null,
  target text,
  meta jsonb,
  at timestamptz not null default now()
);

alter table public.bulk_enquiries enable row level security;
alter table public.societies enable row level security;
alter table public.digest_messages enable row level security;
alter table public.admin_audit enable row level security;

create policy "admin bulk" on public.bulk_enquiries for all using (public.is_admin()) with check (public.is_admin());
create policy "buyer insert bulk" on public.bulk_enquiries for insert with check (from_id = auth.uid());
create policy "admin societies" on public.societies for all using (public.is_admin()) with check (public.is_admin());
create policy "admin digests" on public.digest_messages for all using (public.is_admin()) with check (public.is_admin());
create policy "admin audit read" on public.admin_audit for select using (public.is_admin());
create policy "admin audit insert" on public.admin_audit for insert with check (public.is_admin());

-- Private verification photos: admins may view; makers upload their own.
create policy "admin read verification" on storage.objects
  for select using (bucket_id = 'verification' and public.is_admin());
