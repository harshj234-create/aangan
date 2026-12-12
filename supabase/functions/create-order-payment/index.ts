// Create a Razorpay order for optional buyer checkout. Amount is taken from DB, never from the client.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'Unauthorized' }, 401);

    const { orderId } = await req.json();
    if (!orderId) return json({ error: 'orderId required' }, 400);

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return json({ error: 'Unauthorized' }, 401);

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: order } = await admin.from('orders').select('*').eq('id', orderId).maybeSingle();
    if (!order || order.buyer_id !== user.id) return json({ error: 'Order not found' }, 404);
    if (order.paid_at) return json({ error: 'Already paid' }, 400);
    if (['declined', 'cancelled', 'expired'].includes(order.status)) return json({ error: 'This order is closed' }, 400);

    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');
    if (!keyId || !keySecret) return json({ error: 'Payments not configured' }, 503);

    const amountPaise = Math.round(Number(order.total) * 100);
    const basic = btoa(`${keyId}:${keySecret}`);
    const rz = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { Authorization: `Basic ${basic}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: order.id.slice(0, 40),
        notes: { order_id: order.id, buyer_id: user.id },
      }),
    });
    const rzOrder = await rz.json();
    if (!rz.ok) return json({ error: rzOrder.error?.description || 'Razorpay error' }, 502);

    await admin.from('payments').insert({
      kind: 'order',
      status: 'created',
      amount_paise: amountPaise,
      buyer_id: user.id,
      shop_id: order.shop_id,
      order_id: order.id,
      razorpay_order_id: rzOrder.id,
    });
    await admin.from('orders').update({ pay_mode: 'online' }).eq('id', order.id);

    // Hosted checkout page (PCI stays with Razorpay)
    const checkoutUrl = `https://api.razorpay.com/v1/checkout/embedded?order_id=${rzOrder.id}&key_id=${keyId}`;
    return json({ orderId: rzOrder.id, amountPaise, keyId, checkoutUrl });
  } catch (e) {
    console.error(e);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}
