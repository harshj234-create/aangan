import * as WebBrowser from 'expo-web-browser';
import { invokeFunction, isOnline } from './supabase';

type SubResult = { subscriptionId?: string; shortUrl?: string; keyId?: string; error?: string };
type PayResult = { orderId?: string; checkoutUrl?: string; keyId?: string; amountPaise?: number; error?: string };

/** Open Razorpay hosted subscription checkout (maker). */
export async function startMakerSubscription(period: 'month' | 'year' = 'month') {
  if (!isOnline) return { ok: false as const, error: 'online_required' };
  const { data, error } = await invokeFunction<SubResult>('create-subscription', { period });
  if (error || data?.error || !data?.shortUrl) {
    return { ok: false as const, error: data?.error || error?.message || 'failed' };
  }
  await WebBrowser.openBrowserAsync(data.shortUrl);
  return { ok: true as const, subscriptionId: data.subscriptionId };
}

/** Optional buyer pay for an order — amount comes from the server. */
export async function startOrderPayment(orderId: string) {
  if (!isOnline) return { ok: false as const, error: 'online_required' };
  const { data, error } = await invokeFunction<PayResult>('create-order-payment', { orderId });
  if (error || data?.error || !data?.checkoutUrl) {
    return { ok: false as const, error: data?.error || error?.message || 'failed' };
  }
  await WebBrowser.openBrowserAsync(data.checkoutUrl);
  return { ok: true as const, razorpayOrderId: data.orderId };
}
