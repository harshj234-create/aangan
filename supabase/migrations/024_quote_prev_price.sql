-- 024: buyers see when a maker changes a price they've already seen ("Price changed from ₹1,620").
-- The server keeps the old price itself; nobody can write prev_price directly. Safe to run more than once.

alter table public.quotes add column if not exists prev_price int;

create or replace function public.quote_prev_price() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.prev_price := null;
  elsif new.price is distinct from old.price then
    new.prev_price := old.price;
  else
    new.prev_price := old.prev_price;
  end if;
  return new;
end;
$$;

drop trigger if exists quotes_prev_price on public.quotes;
create trigger quotes_prev_price before insert or update on public.quotes
  for each row execute function public.quote_prev_price();
