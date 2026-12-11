-- Online marketplace hardening. Run after 003_admin_desk.sql on Mumbai Supabase.
-- Order event log, admin-only shop trust columns, profile cluster, product extras, realtime.

-- Profile: launch cluster (Indirapuram | Vaishali | Noida | Greater Noida West).
-- `lang` already added in 002.
alter table public.profiles
  add column if not exists cluster text not null default 'Indirapuram';

-- Product extras used by the Expo app (bilingual + eggless + lead time).
alter table public.products
  add column if not exists title_en text,
  add column if not exists title_hi text,
  add column if not exists description_en text,
  add column if not exists description_hi text,
  add column if not exists is_eggless boolean not null default false,
  add column if not exists lead_time_hours smallint;

-- Append order_events whenever orders.status changes (or on insert).
create or replace function public.log_order_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.order_events (order_id, status, at)
    values (new.id, new.status, now());
  end if;
  if new.status = 'completed' and new.completed_at is null then
    new.completed_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists orders_log_status on public.orders;
create trigger orders_log_status
  before insert or update of status on public.orders
  for each row execute function public.log_order_status();

-- Makers cannot self-approve: lock trust / KYC admin columns unless is_admin().
create or replace function public.protect_shop_admin_cols()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() then
    return new;
  end if;
  if tg_op = 'UPDATE' then
    new.level := old.level;
    new.trusted := old.trusted;
    new.suspended := old.suspended;
    new.id_checked := old.id_checked;
    new.bank_checked := old.bank_checked;
  end if;
  return new;
end;
$$;

drop trigger if exists shops_protect_admin_cols on public.shops;
create trigger shops_protect_admin_cols
  before update on public.shops
  for each row execute function public.protect_shop_admin_cols();

-- Buyers may read their own bulk enquiries (admin already has full access via 003).
drop policy if exists "own bulk read" on public.bulk_enquiries;
create policy "own bulk read" on public.bulk_enquiries
  for select using (from_id = auth.uid() or public.is_admin());

-- Societies: buyers/makers may read for featured makers on society page.
drop policy if exists "societies public read" on public.societies;
create policy "societies public read" on public.societies
  for select using (true);

-- Realtime: publish marketplace tables (Dashboard → Replication if this fails on older projects).
do $$
begin
  begin
    alter publication supabase_realtime add table public.orders;
  exception when duplicate_object then null; when undefined_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.messages;
  exception when duplicate_object then null; when undefined_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.quotes;
  exception when duplicate_object then null; when undefined_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.bulk_enquiries;
  exception when duplicate_object then null; when undefined_object then null;
  end;
end $$;

comment on function public.expire_orders is
  'Mark placed orders older than 4 hours as expired. Schedule with pg_cron every 10 minutes.';

-- Maker may promote own shop from none → basic after uploading selfie + workspace.
create or replace function public.maker_set_basic(p_shop uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.shops
  set level = 'basic'
  where id = p_shop
    and owner_id = auth.uid()
    and level = 'none'
    and selfie_path is not null
    and workspace_path is not null;
end;
$$;

grant execute on function public.maker_set_basic(uuid) to authenticated;

-- Maker may request pending after selfie/workspace when id/bank flags are already set by provider.
create or replace function public.maker_request_pending(p_shop uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.shops
  set level = 'pending'
  where id = p_shop
    and owner_id = auth.uid()
    and level = 'basic'
    and selfie_path is not null
    and workspace_path is not null
    and id_checked = true
    and bank_checked = true;
end;
$$;

grant execute on function public.maker_request_pending(uuid) to authenticated;
