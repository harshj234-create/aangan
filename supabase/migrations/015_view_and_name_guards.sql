-- 015: two fixes from the "20 ways a stranger hacks your app" check (13 Dec 2026).
--
-- 1. Signed-out visitors could read each published review's order_id and the buyer's account id (from_id).
--    A public review only needs the stars, tags, words, the maker's reply and the date.
--    The old public_reviews view (select r.*, run as its owner, so row security didn't apply) is unused: drop it.
-- 2. Shop names could use lookalike letters (a Cyrillic "a" (U+0430) in "Sharma Sweets") or invisible characters,
--    so a copy of a trusted shop's name looked identical. Hindi, other Indian scripts and English still work,
--    and the joiners Indian scripts need for conjuncts (U+200C, U+200D) are kept.

-- ---------- 1. reviews: what a signed-out visitor may read ----------
drop view if exists public.public_reviews;

-- Row security still decides which reviews (published buyer reviews only); this decides which columns.
revoke select on public.reviews from anon;
grant select (id, to_id, by, stars, tags, comment, reply, at) on public.reviews to anon;

-- ---------- 2. shop names: no lookalike scripts, no invisible characters ----------
create or replace function public.guard_shop_name() returns trigger language plpgsql as $$
declare
  hidden constant text := '[\u00AD\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]';
  lookalike constant text := '[\u0370-\u03FF\u0400-\u052F\uFF01-\uFF5E]';  -- Greek, Cyrillic, full-width Latin
begin
  new.name := btrim(regexp_replace(new.name, hidden, '', 'g'));
  new.owner_name := btrim(regexp_replace(new.owner_name, hidden, '', 'g'));
  if new.name ~ lookalike or new.owner_name ~ lookalike then
    raise exception 'Shop name mein sirf Hindi ya English letters chalenge (use Hindi or English letters only)' using errcode = '22023';
  end if;
  if new.name = '' then raise exception 'Shop name is empty' using errcode = '22023'; end if;
  return new;
end $$;

drop trigger if exists shops_guard_name on public.shops;
create trigger shops_guard_name before insert or update of name, owner_name on public.shops
  for each row execute function public.guard_shop_name();
