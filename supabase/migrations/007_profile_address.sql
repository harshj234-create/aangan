-- Full address with pincode. Private like the phone: the people view (005) does not show it.
alter table public.profiles add column if not exists pincode text, add column if not exists address_parts jsonb;

create or replace function public.guard_profile_address() returns trigger language plpgsql as $$
begin
  if public.privileged() then return new; end if;
  new.pincode := nullif(btrim(coalesce(new.pincode, '')), '');
  if new.pincode is not null and new.pincode !~ '^[1-9][0-9]{5}$' then raise exception 'Pincode has 6 digits'; end if;
  if new.address_parts is not null and (jsonb_typeof(new.address_parts) <> 'object' or length(new.address_parts::text) > 1000) then
    raise exception 'Address is not valid';
  end if;
  return new;
end; $$;
drop trigger if exists profiles_guard_address on public.profiles;
create trigger profiles_guard_address before insert or update on public.profiles for each row execute function public.guard_profile_address();
