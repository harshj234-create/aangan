-- 016: from the "before you launch" legal checklist (13 Dec 2026).
--
-- 1. Offers on WhatsApp/SMS need their own yes, separate from the Terms. Off by default; the person turns it
--    on or off in Account. We keep when they last changed it, as proof of consent (DPDP).
-- 2. We stop keeping data we no longer need. A daily job clears it:
--      - delivery address and note on an order, 90 days after the order ended (the order itself stays for tax records)
--      - chat messages, 1 year after they were sent
--      - requests that ended 180 days ago and never became an order (their quotes go with them)
--      - app feedback, closed reports and bulk enquiries, after 2 years
--    Deleting an account already removes the profile, shop and photos (delete-account function).
-- Not lawyer-checked. Test on the test project first.

-- ---------- 1. marketing consent ----------
alter table public.profiles
  add column if not exists marketing_opt_in boolean not null default false,
  add column if not exists marketing_opt_in_at timestamptz;

create or replace function public.stamp_marketing_consent() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.marketing_opt_in_at := case when new.marketing_opt_in then now() end;
  elsif new.marketing_opt_in is distinct from old.marketing_opt_in then
    new.marketing_opt_in_at := now();
  else
    new.marketing_opt_in_at := old.marketing_opt_in_at;   -- the app can't backdate it
  end if;
  return new;
end;
$$;
drop trigger if exists profiles_marketing_consent on public.profiles;
create trigger profiles_marketing_consent before insert or update on public.profiles
  for each row execute function public.stamp_marketing_consent();

-- ---------- 2. retention ----------
create or replace function public.purge_old_data() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  n_addr int; n_msg int; n_req int; n_fb int; n_rep int; n_bulk int;
begin
  update public.orders
     set address = null, note = null
   where status in ('completed', 'delivered', 'declined', 'cancelled', 'expired')
     and coalesce(completed_at, created_at) < now() - interval '90 days'
     and (address is not null or note is not null);
  get diagnostics n_addr = row_count;

  delete from public.messages where at < now() - interval '1 year';
  get diagnostics n_msg = row_count;

  delete from public.requests r
   where (r.status <> 'open' or r.needed_by < current_date)
     and greatest(r.created_at, r.needed_by::timestamptz) < now() - interval '180 days'
     and not exists (select 1 from public.orders o where o.request_id = r.id);
  get diagnostics n_req = row_count;

  delete from public.feedback where at < now() - interval '2 years';
  get diagnostics n_fb = row_count;

  delete from public.reports where status <> 'open' and at < now() - interval '2 years';
  get diagnostics n_rep = row_count;

  delete from public.bulk_enquiries where updated_at < now() - interval '2 years';
  get diagnostics n_bulk = row_count;

  return jsonb_build_object('order_addresses', n_addr, 'messages', n_msg, 'requests', n_req,
                            'feedback', n_fb, 'reports', n_rep, 'bulk_enquiries', n_bulk);
end;
$$;
revoke all on function public.purge_old_data() from public, anon, authenticated;

comment on function public.purge_old_data is
  'Retention: clears old order addresses, chats, dead requests, old feedback/reports/bulk enquiries. Runs daily via pg_cron.';

-- Every day at 03:00 India time (21:30 UTC). Needs the pg_cron extension (Database > Extensions).
do $$
begin
  create extension if not exists pg_cron;
  perform cron.unschedule(jobid) from cron.job where jobname = 'aangan-purge-old-data';
  perform cron.schedule('aangan-purge-old-data', '30 21 * * *', 'select public.purge_old_data()');
exception when others then
  raise notice 'pg_cron not available (%). Turn it on, then run this block again.', sqlerrm;
end $$;
