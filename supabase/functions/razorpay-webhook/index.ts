// Verify Razorpay webhooks and update subscriptions / payments. Service role only.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  try {
    const secret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET');
    if (!secret) return new Response('not configured', { status: 503 });

    const raw = await req.text();
    const sig = req.headers.get('x-razorpay-signature') || '';
    const ok = await verifyHmac(raw, secret, sig);
    if (!ok) return new Response('bad signature', { status: 401 });

    const event = JSON.parse(raw);
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const type = event.event as string;

    if (type === 'subscription.activated' || type === 'subscription.charged') {
      const sub = event.payload?.subscription?.entity;
      if (sub?.id) {
        await admin.from('subscriptions').update({
          status: 'active',
          current_period_end: sub.current_end ? new Date(sub.current_end * 1000).toISOString() : null,
          updated_at: new Date().toISOString(),
        }).eq('razorpay_subscription_id', sub.id);
      }
    }

    if (type === 'subscription.cancelled' || type === 'subscription.completed') {
      const sub = event.payload?.subscription?.entity;
      if (sub?.id) {
        await admin.from('subscriptions').update({
          status: type === 'subscription.cancelled' ? 'cancelled' : 'expired',
          updated_at: new Date().toISOString(),
        }).eq('razorpay_subscription_id', sub.id);
      }
    }

    if (type === 'payment.captured') {
      const pay = event.payload?.payment?.entity;
      if (pay?.id) {
        await admin.from('payments').update({
          status: 'captured',
          razorpay_payment_id: pay.id,
          updated_at: new Date().toISOString(),
          raw: pay,
        }).eq('razorpay_order_id', pay.order_id);
        const orderId = pay.notes?.order_id;
        if (orderId) {
          await admin.from('orders').update({ paid_at: new Date().toISOString(), pay_mode: 'online' }).eq('id', orderId);
        }
      }
    }

    return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } });
  } catch (e) {
    console.error(e);
    return new Response("error", { status: 500 });
  }
});

async function verifyHmac(body: string, secret: string, signature: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode(body));
  const hex = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('');
  // Constant-time compare, so the signature can't be guessed byte by byte from response times.
  if (hex.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0;
}
