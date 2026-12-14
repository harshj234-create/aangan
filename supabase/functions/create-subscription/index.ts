// Supabase Edge Function: create a Razorpay subscription for a maker.
// Secrets: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_PLAN_MONTHLY (₹199 a month) and
// RAZORPAY_PLAN_YEARLY (₹1,999 a year), set in project secrets. RAZORPAY_PLAN_ID still works as the monthly plan.
// Never expose the key secret to the mobile app.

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

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return json({ error: 'Unauthorized' }, 401);

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: shop } = await admin.from('shops').select('id, owner_id').eq('owner_id', user.id).maybeSingle();
    if (!shop) return json({ error: 'No shop' }, 400);

    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');
    let period = 'month';
    try { const body = await req.json(); if (body?.period === 'year') period = 'year'; } catch { /* no body: monthly */ }
    const planId = period === 'year'
      ? Deno.env.get('RAZORPAY_PLAN_YEARLY')
      : Deno.env.get('RAZORPAY_PLAN_MONTHLY') || Deno.env.get('RAZORPAY_PLAN_ID');
    if (!keyId || !keySecret || !planId) return json({ error: 'Payments not configured' }, 503);

    const basic = btoa(`${keyId}:${keySecret}`);
    const rz = await fetch('https://api.razorpay.com/v1/subscriptions', {
      method: 'POST',
      headers: { Authorization: `Basic ${basic}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        plan_id: planId,
        total_count: period === 'year' ? 5 : 60,
        customer_notify: 1,
        notes: { shop_id: shop.id, owner_id: user.id },
      }),
    });
    const sub = await rz.json();
    if (!rz.ok) return json({ error: sub.error?.description || 'Razorpay error' }, 502);

    await admin.from('subscriptions').upsert({
      shop_id: shop.id,
      owner_id: user.id,
      status: 'created',
      plan_id: planId,
      razorpay_subscription_id: sub.id,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'shop_id' });

    return json({
      subscriptionId: sub.id,
      shortUrl: sub.short_url,
      keyId,
    });
  } catch (e) {
    console.error(e);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}
