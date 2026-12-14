-- 018: Maker ID and bank details for verification (Harsh, 14 Dec 2026).
-- Three checks before a maker is approved: Aadhaar, PAN and bank account.
-- Aadhaar: only the name on the card and its last 4 digits. Never the full number or a photo of
-- the card (Aadhaar Act s.29). A full Aadhaar check goes through DigiLocker via a KYC provider later.
-- PAN and bank details are readable only by the maker and Aangan staff. Only staff set a check's
-- status; changing details sends that check back for checking. Safe to run more than once.

alter table public.shops add column if not exists pan_checked boolean not null default false;

create table if not exists public.shop_kyc (
  shop_id uuid primary key references public.shops on delete cascade,
  aadhaar_name text,
  aadhaar_last4 text,
  pan text,
  pan_name text,
  bank_holder text,
  bank_account text,
  bank_ifsc text,
  bank_branch text,
  aadhaar_status text not null default 'none',
  pan_status text not null default 'none',
  bank_status text not null default 'none',
  note text,
  checked_at timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

do $$ begin
  alter table public.shop_kyc add constraint shop_kyc_status_check check (
    aadhaar_status in ('none', 'submitted', 'verified', 'rejected')
    and pan_status in ('none', 'submitted', 'verified', 'rejected')
    and bank_status in ('none', 'submitted', 'verified', 'rejected'));
exception when duplicate_object then null; end $$;

alter table public.shop_kyc enable row level security;

drop policy if exists "maker and staff read kyc" on public.shop_kyc;
create policy "maker and staff read kyc" on public.shop_kyc for select to authenticated
  using (shop_id = (select public.my_shop()) or (select public.is_admin()));
drop policy if exists "maker adds kyc" on public.shop_kyc;
create policy "maker adds kyc" on public.shop_kyc for insert to authenticated
  with check (shop_id = (select public.my_shop()));
drop policy if exists "maker and staff change kyc" on public.shop_kyc;
create policy "maker and staff change kyc" on public.shop_kyc for update to authenticated
  using (shop_id = (select public.my_shop()) or (select public.is_admin()));
revoke all on public.shop_kyc from anon;

-- ---------- what a maker may write ----------

create or replace function public.guard_shop_kyc() returns trigger language plpgsql as $$
declare
  a_changed boolean; p_changed boolean; b_changed boolean;
begin
  new.updated_at := now();
  if public.privileged() then return new; end if;

  -- Tidy what was typed.
  new.aadhaar_name := nullif(left(btrim(coalesce(new.aadhaar_name, '')), 80), '');
  new.aadhaar_last4 := nullif(btrim(coalesce(new.aadhaar_last4, '')), '');
  new.pan := nullif(upper(regexp_replace(coalesce(new.pan, ''), '\s', '', 'g')), '');
  new.pan_name := nullif(left(btrim(coalesce(new.pan_name, '')), 80), '');
  new.bank_holder := nullif(left(btrim(coalesce(new.bank_holder, '')), 80), '');
  new.bank_account := nullif(regexp_replace(coalesce(new.bank_account, ''), '\s', '', 'g'), '');
  new.bank_ifsc := nullif(upper(btrim(coalesce(new.bank_ifsc, ''))), '');
  new.bank_branch := nullif(left(btrim(coalesce(new.bank_branch, '')), 120), '');

  if new.aadhaar_last4 is not null and new.aadhaar_last4 !~ '^[0-9]{4}$' then raise exception 'Type only the last 4 digits of your Aadhaar'; end if;
  if new.pan is not null and new.pan !~ '^[A-Z]{5}[0-9]{4}[A-Z]$' then raise exception 'PAN has 10 letters and numbers, like ABCDE1234F'; end if;
  if new.bank_account is not null and new.bank_account !~ '^[0-9]{9,18}$' then raise exception 'Account number has 9 to 18 digits'; end if;
  if new.bank_ifsc is not null and new.bank_ifsc !~ '^[A-Z]{4}0[A-Z0-9]{6}$' then raise exception 'IFSC looks wrong'; end if;
  -- A full Aadhaar number never goes in any field.
  if concat_ws(' ', new.aadhaar_name, new.pan_name, new.bank_holder, new.bank_branch) ~ '[0-9]{4}\s?[0-9]{4}\s?[0-9]{4}' then
    raise exception 'Please don''t type your Aadhaar number here';
  end if;

  -- Only staff set statuses and notes. Changing details sends that check back for checking.
  if tg_op = 'INSERT' then
    new.note := null; new.checked_at := null; new.created_at := now();
    a_changed := true; p_changed := true; b_changed := true;
    new.aadhaar_status := 'none'; new.pan_status := 'none'; new.bank_status := 'none';
  else
    new.shop_id := old.shop_id; new.created_at := old.created_at;
    new.note := old.note; new.checked_at := old.checked_at;
    new.aadhaar_status := old.aadhaar_status; new.pan_status := old.pan_status; new.bank_status := old.bank_status;
    a_changed := (new.aadhaar_name, new.aadhaar_last4) is distinct from (old.aadhaar_name, old.aadhaar_last4);
    p_changed := (new.pan, new.pan_name) is distinct from (old.pan, old.pan_name);
    b_changed := (new.bank_holder, new.bank_account, new.bank_ifsc) is distinct from (old.bank_holder, old.bank_account, old.bank_ifsc);
  end if;
  if a_changed then new.aadhaar_status := case when new.aadhaar_name is not null and new.aadhaar_last4 is not null then 'submitted' else 'none' end; end if;
  if p_changed then new.pan_status := case when new.pan is not null and new.pan_name is not null then 'submitted' else 'none' end; end if;
  if b_changed then new.bank_status := case when new.bank_holder is not null and new.bank_account is not null and new.bank_ifsc is not null then 'submitted' else 'none' end; end if;
  return new;
end;
$$;
drop trigger if exists shop_kyc_guard on public.shop_kyc;
create trigger shop_kyc_guard before insert or update on public.shop_kyc for each row execute function public.guard_shop_kyc();

-- ---------- keep the shop's badges in step ----------

-- id_checked = Aadhaar, pan_checked = PAN, bank_checked = bank. When all three are in, the shop waits
-- for staff approval; if staff ask for a fix, it goes back.
create or replace function public.kyc_to_shop() returns trigger language plpgsql security definer set search_path = public as $$
declare all_in boolean := new.aadhaar_status in ('submitted', 'verified') and new.pan_status in ('submitted', 'verified') and new.bank_status in ('submitted', 'verified');
begin
  update public.shops s set
    id_checked = new.aadhaar_status = 'verified',
    pan_checked = new.pan_status = 'verified',
    bank_checked = new.bank_status = 'verified',
    level = case
      when s.level = 'basic' and all_in then 'pending'::verify_level
      when s.level = 'pending' and not all_in then 'basic'::verify_level
      else s.level end
  where s.id = new.shop_id;
  return null;
end;
$$;
drop trigger if exists shop_kyc_sync on public.shop_kyc;
create trigger shop_kyc_sync after insert or update on public.shop_kyc for each row execute function public.kyc_to_shop();

-- Makers can't set pan_checked themselves (005's guard covers id_checked and bank_checked).
create or replace function public.protect_shop_pan_checked() returns trigger language plpgsql as $$
begin
  if public.privileged() then return new; end if;
  new.pan_checked := case when tg_op = 'INSERT' then false else old.pan_checked end;
  return new;
end;
$$;
drop trigger if exists shops_protect_pan_checked on public.shops;
create trigger shops_protect_pan_checked before insert or update on public.shops
  for each row execute function public.protect_shop_pan_checked();

-- A maker reaches 'basic' after photos, then 'pending' once the three checks are sent (above).
-- The old provider path stays for when a KYC provider sets the flags directly.
create or replace function public.maker_set_basic(p_shop uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.shops s set level = 'basic'
  where s.id = p_shop and s.owner_id = auth.uid() and s.level = 'none'
    and exists (select 1 from public.shop_private p where p.shop_id = s.id and p.selfie_path is not null and p.workspace_path is not null);
  -- Details sent before the photos: move straight on to waiting for approval.
  update public.shops s set level = 'pending'
  where s.id = p_shop and s.owner_id = auth.uid() and s.level = 'basic'
    and exists (select 1 from public.shop_kyc k where k.shop_id = s.id
      and k.aadhaar_status in ('submitted', 'verified') and k.pan_status in ('submitted', 'verified') and k.bank_status in ('submitted', 'verified'));
end;
$$;
revoke all on function public.maker_set_basic(uuid) from public, anon;
grant execute on function public.maker_set_basic(uuid) to authenticated;
