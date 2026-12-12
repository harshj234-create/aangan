-- 008: visitors and buyers can read published buyer reviews.
-- Before this, a buyer's review was readable only by its author and staff, so shop ratings
-- were empty for everyone else in the live app. A buyer review is published once the maker
-- has rated the same order, or 7 days after it was written (same rule as the app).

create or replace function public.review_published(p_order uuid, p_at timestamptz)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  -- security definer: reading reviews inside a reviews policy would otherwise loop.
  select p_at < now() - interval '7 days'
      or exists (select 1 from public.reviews m where m.order_id = p_order and m.by = 'maker');
$$;

revoke all on function public.review_published(uuid, timestamptz) from public;
grant execute on function public.review_published(uuid, timestamptz) to anon, authenticated;

drop policy if exists "published buyer reviews" on public.reviews;
create policy "published buyer reviews" on public.reviews
  for select using (by = 'buyer' and public.review_published(order_id, at));
