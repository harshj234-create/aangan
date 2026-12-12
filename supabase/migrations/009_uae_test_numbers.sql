-- UAE test numbers before launch. An Indian number is stored as its 10 digits (as before);
-- a UAE number keeps its 971 country code, so it can't be mistaken for an Indian one.
create or replace function public.phone_from_auth(p text) returns text language sql immutable as $$
  select nullif(case
    when regexp_replace(p, '\D', '', 'g') ~ '^91[0-9]{10}$' then right(regexp_replace(p, '\D', '', 'g'), 10)
    when regexp_replace(p, '\D', '', 'g') ~ '^971' then regexp_replace(p, '\D', '', 'g')
    else right(regexp_replace(p, '\D', '', 'g'), 10)
  end, '')
$$;

create or replace function public.guard_profile() returns trigger language plpgsql as $$
begin
  if public.privileged() then return new; end if;
  if tg_op = 'INSERT' then
    new.is_admin := false;
    -- The number is the one that received the sign-in code, read from the login token, never from the app.
    new.phone := public.phone_from_auth(coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'phone', ''));
  else
    new.is_admin := old.is_admin; new.id := old.id; new.created_at := old.created_at;
    new.phone := old.phone; -- the number comes from sign-in, not from the app
  end if;
  -- Names are shown to makers and on reviews, so no contact details in them.
  new.name := left(btrim(public.mask_contact(coalesce(new.name, ''))), 60);
  new.area := left(btrim(coalesce(new.area, '')), 60);
  new.address := left(btrim(new.address), 300);
  new.email := nullif(lower(btrim(coalesce(new.email, ''))), '');
  if new.email is not null and (length(new.email) > 120 or new.email !~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$') then
    raise exception 'Email looks wrong';
  end if;
  return new;
end; $$;
