import type { Order, Shop } from '@/data/types';

/**
 * Maker plan (Harsh, 14 Dec 2026). The server enforces it (migration 017); this mirrors it for the screens.
 * Shops opened from the cutoff are free until the later of 3 completed orders or 30 days after joining,
 * then get 7 days' grace, then need the subscription. Shops opened before keep the old terms.
 */
export const PLAN = {
  month: 199,
  year: 1999,
  freeOrders: 3,
  freeDays: 30,
  graceDays: 7,
  cutoff: Date.parse('2026-12-15T00:00:00+05:30'),
} as const;

const DAY = 86_400_000;

export type PlanState = 'legacy' | 'free' | 'grace' | 'lapsed' | 'paid';

export function planState(s: Shop, now = Date.now()): PlanState {
  if (s.plan !== 'new') return 'legacy';
  if (s.paidUntil && s.paidUntil > now) return 'paid';
  if (!s.freeUntil || !s.graceUntil || now < s.freeUntil) return 'free';
  return now < s.graceUntil ? 'grace' : 'lapsed';
}

/** Out of search and not taking new orders; the page still opens by link. */
export const planLapsed = (s: Shop) => planState(s) === 'lapsed';

/** Demo store only: the same dates the server works out. */
export function planDates(s: Shop, orders: Order[]): { freeUntil?: number; graceUntil?: number } {
  const done = orders.filter((o) => o.shopId === s.id && o.status === 'completed').map((o) => o.completedAt || o.createdAt).sort((a, b) => a - b);
  if (done.length < PLAN.freeOrders) return {};
  const freeUntil = Math.max(s.createdAt + PLAN.freeDays * DAY, done[PLAN.freeOrders - 1]);
  return { freeUntil, graceUntil: freeUntil + PLAN.graceDays * DAY };
}
