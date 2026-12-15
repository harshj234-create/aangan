import { testSite } from '@/config/launch';
import type { Order, Shop, State } from '@/data/types';

/*
 * Payment safety (Harsh, 15 Dec 2026; same rules on the server in migration 021).
 * - Pay button only for a UPI ID staff have checked against the maker's bank name.
 * - New makers: until 5 completed orders and 30 days (whichever ends later), orders over ₹1,500 are paid at handover.
 * - An order is "Paid" only when the maker confirms the money arrived.
 */

const DAY = 86_400_000;
export const NEW_SHOP_CAP = 1500;
export const NEW_SHOP_ORDERS = 5;
export const NEW_SHOP_DAYS = 30;
export const PAYABLE = ['accepted', 'making', 'ready', 'delivered', 'completed'];
export const REFUNDS_URL = 'https://aanganbazaar.in/trust/#refunds';

/** Staff checked the UPI name. On the test site the sample shops count as checked. */
export function upiReady(shop: Shop): boolean {
  return !!shop.upiVpa && (!!shop.upiChecked || (testSite && !!shop.demo));
}

/** "Nayi dukaan": the new-maker limits still apply. */
export function isNewShop(s: State, shop: Shop, now = Date.now()): boolean {
  if (shop.limitsEnd !== undefined) return shop.limitsEnd === null || shop.limitsEnd > now;
  const done = Object.values(s.orders).filter((o) => o.shopId === shop.id && o.status === 'completed').length;
  return done < NEW_SHOP_ORDERS || shop.createdAt > now - NEW_SHOP_DAYS * DAY;
}

/** Same as orders.pay_on_handover in 021. */
export function payOnHandoverFor(s: State, shop: Shop, total: number): boolean {
  return total > NEW_SHOP_CAP && isNewShop(s, shop);
}

/** The buyer may pay now (021 order_can_pay). */
export function canPayNow(o: Order): boolean {
  return PAYABLE.includes(o.status) && (!o.payOnHandover || o.status === 'delivered' || o.status === 'completed');
}

export const isUtr = (v: string) => /^[0-9]{12}$/.test(v.replace(/\s/g, ''));
