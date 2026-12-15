import { isOnline, supabase } from './supabase';
import {
  asLang,
  mapBulk,
  mapMessage,
  mapOrder,
  mapProduct,
  mapProfile,
  mapQuote,
  mapRequest,
  mapReview,
  mapShop,
  shopToRow,
  type BulkRow,
  type MessageRow,
  type OrderEventRow,
  type OrderRow,
  type ProductRow,
  type ProfileRow,
  type QuoteRow,
  type RequestRow,
  type ReviewRow,
  type ShopRow,
  type SocietyRow,
} from './mappers';
import { CONSENT_VERSION } from './constants';
import type {
  BulkEnquiry, CategoryId, Lang, Message, Mode, Order, OrderItem, OrderStatus, Product, Shop, SocietyInfo, State, User,
} from './types';

function db() {
  if (!supabase) throw new Error('Offline');
  return supabase;
}

/**
 * Shops a person needs (012): the ones near their PIN code (same state, closest first), plus any shop they
 * own, ordered from or follow. Products only for those shops. Without a PIN code: the newest shops.
 * Keeps each load small, instead of reading every shop in the country.
 */
async function shopsFor(pin: string | undefined | null, alsoIds: string[] = [], ownerId?: string) {
  const client = db();
  const near = pin && /^[1-9]\d{5}$/.test(pin)
    ? await client.rpc('shops_near', { p_pin: pin, p_limit: 120 })
    : await client.from('shops').select('*').eq('suspended', false).order('created_at', { ascending: false }).limit(60);
  const rows = ((near.data || []) as ShopRow[]).slice();
  const have = new Set(rows.map((r) => r.id));
  const [{ data: own }, extra] = await Promise.all([
    ownerId ? client.from('shops').select('*').eq('owner_id', ownerId) : Promise.resolve({ data: [] as ShopRow[] }),
    (async () => {
      const missing = [...new Set(alsoIds)].filter((id) => id && !have.has(id)).slice(0, 200);
      return missing.length ? (await client.from('shops').select('*').in('id', missing)).data || [] : [];
    })(),
  ]);
  for (const r of [...((own || []) as ShopRow[]), ...(extra as ShopRow[])]) if (!have.has(r.id)) { have.add(r.id); rows.push(r); }
  const ids = [...have];
  const products = ids.length ? await allRows('products', '*', (q) => q.in('shop_id', ids)) : { data: [], error: null };
  return { shops: rows, products: (products.data || []) as ProductRow[], error: near.error };
}

/** Follower numbers per shop. Who follows whom stays private (013); only counts are public. */
async function followCounts(): Promise<Record<string, number>> {
  const { data } = await db().from('shop_follow_counts').select('shop_id, n').limit(50_000);
  const out: Record<string, number> = {};
  for (const r of (data || []) as { shop_id: string; n: number }[]) out[r.shop_id] = r.n;
  return out;
}

/** Shops near a new PIN code, for when a buyer changes where they are. */
export async function loadShopsNear(pin: string) {
  if (!isOnline || !supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  const [{ data: follows }, counts, r] = await Promise.all([
    supabase.from('follows').select('shop_id, user_id'),
    followCounts(),
    shopsFor(pin),
  ]);
  if (r.error) return null;
  const followersByShop: Record<string, string[]> = {};
  for (const f of follows || []) if (f.user_id === user?.id) (followersByShop[f.shop_id] ||= []).push(f.user_id);
  const shops: Record<string, Shop> = {};
  for (const s of r.shops) shops[s.id] = mapShop(s, followersByShop[s.id] || [], false, counts[s.id] || 0);
  const products: Record<string, Product> = {};
  for (const p of r.products) products[p.id] = mapProduct(p);
  return { shops, products };
}

/** The server sends at most 1,000 rows per request, so read whole tables page by page. */
async function allRows(table: string, columns = '*', filter?: (q: any) => any): Promise<{ data: any[] | null; error: unknown }> {
  const PAGE = 1000;
  const out: any[] = [];
  for (let from = 0; from < 50_000; from += PAGE) {
    // A stable order so pages don't overlap or skip rows.
    let q = table === 'follows'
      ? db().from(table).select(columns).order('shop_id').order('user_id')
      : db().from(table).select(columns).order('id');
    if (filter) q = filter(q);
    const { data, error } = await q.range(from, from + PAGE - 1);
    if (error) return { data: from ? out : null, error };
    out.push(...(data || []));
    if (!data || data.length < PAGE) break;
  }
  return { data: out, error: null };
}

export async function bootstrapAfterOtp(phone10: string, mode: Mode, lang: Lang, consentVersion = CONSENT_VERSION) {
  if (!isOnline || !supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const cluster = 'Indirapuram';
  const { data: existing } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (!existing) {
    await supabase.from('profiles').insert({
      id: user.id,
      phone: phone10,
      name: '',
      area: cluster,
      cluster,
      lang,
      is_maker: mode === 'maker',
      consent_at: new Date().toISOString(),
      consent_version: consentVersion,
    });
  } else {
    await supabase.from('profiles').update({
      phone: phone10 || existing.phone,
      lang,
      consent_at: existing.consent_at || new Date().toISOString(),
      consent_version: existing.consent_version || consentVersion,
      is_maker: existing.is_maker || mode === 'maker',
    }).eq('id', user.id);
  }

  return hydrateMarketplace(user.id, mode, lang);
}

export type HydratedSnap = {
  sessionUserId: string;
  users: State['users'];
  shops: State['shops'];
  products: State['products'];
  orders: State['orders'];
  requests: State['requests'];
  messages: State['messages'];
  reviews: State['reviews'];
  bulkEnquiries: State['bulkEnquiries'];
  session: State['session'];
  _societies: SocietyInfo[];
};

export async function hydrateMarketplace(userId: string, mode: Mode, lang: Lang): Promise<HydratedSnap> {
  const client = db();
  const [
    { data: profiles },
    { data: orders },
    { data: events },
    { data: requests },
    { data: quotes },
    { data: messages },
    { data: reviews },
    { data: follows },
    { data: subs },
    { data: bulk },
    { data: societies },
    { data: meProfile },
    counts,
    { data: feed },
  ] = await Promise.all([
    // Others' names only; phone numbers stay private (005).
    allRows('people'),
    client.from('orders').select('*').order('created_at', { ascending: false }).limit(200),
    client.from('order_events').select('*').order('at', { ascending: true }),
    client.from('requests').select('*').order('created_at', { ascending: false }).limit(100),
    client.from('quotes').select('*'),
    // Newest 500, so a busy maker still sees today's chats (oldest-first cut them off).
    client.from('messages').select('*').order('at', { ascending: false }).limit(500),
    allRows('reviews'),
    allRows('follows', 'shop_id, user_id'),
    client.from('subscriptions').select('shop_id, status, current_period_end'),
    client.from('bulk_enquiries').select('*').order('created_at', { ascending: false }).limit(50),
    client.from('societies').select('*'),
    client.from('profiles').select('*').eq('id', userId).maybeSingle(),
    followCounts(),
    // Others' open requests, without who asked (013). Makers also read the full rows above.
    client.from('open_requests_feed').select('*'),
  ]);
  // Shops near me, plus the ones I own, ordered from or follow (012).
  const myPin = (meProfile as ProfileRow | null)?.pincode;
  const { shops, products } = await shopsFor(myPin, [
    ...((orders || []) as OrderRow[]).map((o) => o.shop_id),
    ...(follows || []).filter((f) => f.user_id === userId).map((f) => f.shop_id),
  ], userId);
  // Private shop details (011): my own shop's, and the pickup address + UPI ID of shops that accepted my orders.
  const [{ data: mine }, { data: contacts }] = await Promise.all([
    client.from('shop_private').select('*'),
    client.rpc('order_shop_contacts'),
  ]);
  const privateByShop: Record<string, Partial<ShopRow>> = {};
  for (const c of (contacts || []) as { shop_id: string; pickup_address: string | null; upi_vpa: string | null }[]) privateByShop[c.shop_id] = { pickup_address: c.pickup_address, upi_vpa: c.upi_vpa };
  for (const m of (mine || []) as (Partial<ShopRow> & { shop_id: string })[]) privateByShop[m.shop_id] = { ...privateByShop[m.shop_id], ...m };

  const followersByShop: Record<string, string[]> = {};
  for (const f of follows || []) {
    if (f.user_id === userId) (followersByShop[f.shop_id] ||= []).push(f.user_id);
  }
  const activeSub = new Set(
    (subs || [])
      .filter((s) => s.status === 'active' && (!s.current_period_end || Date.parse(s.current_period_end) > Date.now()))
      .map((s) => s.shop_id),
  );

  const users: Record<string, User> = {};
  for (const p of (profiles || []) as ProfileRow[]) users[p.id] = mapProfile(p);
  // The people list has no phone or email; your own full row does.
  if (meProfile) users[userId] = mapProfile(meProfile as ProfileRow);

  const shopMap: Record<string, Shop> = {};
  for (const s of (shops || []) as ShopRow[]) {
    shopMap[s.id] = mapShop({ ...s, ...privateByShop[s.id] }, followersByShop[s.id] || [], activeSub.has(s.id), counts[s.id] || 0);
  }

  const productMap: Record<string, Product> = {};
  for (const p of (products || []) as ProductRow[]) productMap[p.id] = mapProduct(p);

  const eventsByOrder: Record<string, OrderEventRow[]> = {};
  for (const e of (events || []) as OrderEventRow[]) {
    (eventsByOrder[e.order_id] ||= []).push(e);
  }
  const orderMap: Record<string, Order> = {};
  for (const o of (orders || []) as OrderRow[]) {
    orderMap[o.id] = mapOrder(o, eventsByOrder[o.id] || []);
  }

  const quotesByReq: Record<string, ReturnType<typeof mapQuote>[]> = {};
  for (const q of (quotes || []) as QuoteRow[]) {
    (quotesByReq[q.request_id] ||= []).push(mapQuote(q));
  }
  const requestMap: Record<string, ReturnType<typeof mapRequest>> = {};
  for (const r of (requests || []) as RequestRow[]) {
    requestMap[r.id] = mapRequest(r, quotesByReq[r.id] || []);
  }
  for (const f of (feed || []) as (Omit<RequestRow, 'buyer_id' | 'needed_by' | 'status'> & { n_quotes: number })[]) {
    if (!requestMap[f.id]) requestMap[f.id] = { ...mapRequest({ ...f, buyer_id: '', needed_by: '', status: 'open' }), quoteCount: f.n_quotes };
  }

  const msgs = ((messages || []) as MessageRow[]).slice().reverse().map(mapMessage);
  const revs = ((reviews || []) as ReviewRow[]).map(mapReview);
  const bulkEnquiries = ((bulk || []) as BulkRow[]).map(mapBulk);

  const me = meProfile as ProfileRow | null;
  const cluster = me?.cluster || me?.area || 'Indirapuram';

  return {
    sessionUserId: userId,
    users,
    shops: shopMap,
    products: productMap,
    orders: orderMap,
    requests: requestMap,
    messages: msgs,
    reviews: revs,
    bulkEnquiries,
    session: {
      userId,
      mode: mode === 'maker' || me?.is_maker ? 'maker' : 'buyer',
      lang: asLang(me?.lang) || lang,
      introSeen: true,
      cluster,
      pincode: myPin || undefined,
      consentVersion: me?.consent_version || CONSENT_VERSION,
      consentAt: me?.consent_at ? Date.parse(me.consent_at) : Date.now(),
    },
    _societies: ((societies || []) as SocietyRow[]).map((s) => ({
      id: s.id,
      name: s.name,
      cluster: s.cluster,
      towers: s.towers || '',
      members: s.members || 0,
      ambassador: s.ambassador || undefined,
      featuredShopIds: s.featured_shop_ids || [],
    })),
  };
}

/** What a signed-out visitor may see: shops, products, published reviews and societies. Nothing personal. */
export async function hydratePublic(pin?: string): Promise<Pick<HydratedSnap, 'shops' | 'products' | 'reviews' | '_societies'> | null> {
  const client = db();
  const [{ shops, products, error }, { data: reviews }, counts, { data: societies }] = await Promise.all([
    shopsFor(pin),
    // Signed-out visitors may read only these columns (migration 015): no order or buyer ids.
    allRows('reviews', 'id,to_id,by,stars,tags,comment,reply,at', (q) => q.eq('by', 'buyer')),
    followCounts(),
    client.from('societies').select('*'),
  ]);
  if (error) return null;
  const shopMap: Record<string, Shop> = {};
  for (const s of (shops || []) as ShopRow[]) shopMap[s.id] = mapShop(s, [], false, counts[s.id] || 0);
  const productMap: Record<string, Product> = {};
  for (const p of (products || []) as ProductRow[]) productMap[p.id] = mapProduct(p);
  return {
    shops: shopMap,
    products: productMap,
    reviews: ((reviews || []) as ReviewRow[]).map(mapReview),
    _societies: ((societies || []) as SocietyRow[]).map((s) => ({
      id: s.id, name: s.name, cluster: s.cluster, towers: s.towers || '', members: s.members || 0,
      ambassador: s.ambassador || undefined, featuredShopIds: s.featured_shop_ids || [],
    })),
  };
}

export async function upsertProfile(patch: {
  name?: string; area?: string; address?: string; email?: string; pincode?: string; addressParts?: unknown; cluster?: string; lang?: Lang; isMaker?: boolean; marketingOptIn?: boolean;
}) {
  if (!isOnline || !supabase) return;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  const row: Record<string, unknown> = {};
  if (patch.name != null) row.name = patch.name;
  if (patch.area != null) row.area = patch.area;
  if (patch.address != null) row.address = patch.address;
  if (patch.email != null) row.email = patch.email;
  if (patch.pincode != null) row.pincode = patch.pincode;
  if (patch.addressParts != null) row.address_parts = patch.addressParts;
  if (patch.cluster != null) row.cluster = patch.cluster;
  if (patch.lang != null) row.lang = patch.lang;
  if (patch.isMaker != null) row.is_maker = patch.isMaker;
  if (patch.marketingOptIn != null) row.marketing_opt_in = patch.marketingOptIn;
  if (Object.keys(row).length) await supabase.from('profiles').update(row).eq('id', user.id);
}

export async function createShopOnline(p: {
  shopName: string; ownerName: string; area: string; category: CategoryId; story: string; pincode?: string; city?: string;
}): Promise<Shop | null> {
  if (!isOnline || !supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  await supabase.from('profiles').update({ is_maker: true, name: p.ownerName, area: p.area, cluster: p.area }).eq('id', user.id);
  const { data, error } = await supabase.from('shops').insert(shopToRow({
    ownerId: user.id,
    name: p.shopName || p.ownerName,
    ownerName: p.ownerName,
    area: p.area,
    category: p.category,
    story: p.story,
    pincode: p.pincode,
    city: p.city,
  })).select('*').single();
  if (error || !data) return null;
  return mapShop(data as ShopRow);
}

export async function updateShopOnline(shopId: string, patch: Partial<Shop>) {
  if (!isOnline || !supabase) return;
  const row: Record<string, unknown> = {};
  if (patch.name != null) row.name = typeof patch.name === 'string' ? patch.name : patch.name.en;
  if (patch.ownerName != null) row.owner_name = typeof patch.ownerName === 'string' ? patch.ownerName : patch.ownerName.en;
  if (patch.story != null) row.story = typeof patch.story === 'string' ? patch.story : patch.story.en;
  if (patch.area != null) row.area = typeof patch.area === 'string' ? patch.area : patch.area.en;
  if (patch.pincode != null) row.pincode = patch.pincode;
  if (patch.city != null) row.city = patch.city;
  const priv: Record<string, unknown> = {};
  if (patch.pickupAddress !== undefined) priv.pickup_address = patch.pickupAddress ?? null;
  if (patch.category != null) row.category = patch.category;
  if (patch.photo !== undefined) row.photo_path = (await uploadPhoto(patch.photo)) ?? null;
  if (patch.fssai !== undefined) row.fssai = patch.fssai ?? null;
  if (patch.days) row.days = patch.days;
  if (patch.fromHour != null) row.from_hour = patch.fromHour;
  if (patch.toHour != null) row.to_hour = patch.toHour;
  if (patch.capacity != null) row.capacity = patch.capacity;
  if (patch.holiday != null) row.holiday = patch.holiday;
  if (patch.pickup != null) row.pickup = patch.pickup;
  if (patch.deliver != null) row.deliver = patch.deliver;
  if (patch.radiusKm != null) row.radius_km = patch.radiusKm;
  if (patch.deliveryCharge != null) row.delivery_charge = patch.deliveryCharge;
  if (patch.upiVpa !== undefined) priv.upi_vpa = patch.upiVpa ?? null;
  // Home address and UPI ID live in their own table that only the owner can read (011).
  if (Object.keys(priv).length) await supabase.from('shop_private').upsert({ shop_id: shopId, ...priv }, { onConflict: 'shop_id' });
  // level / idChecked / bankChecked are admin-locked online; makers may only set selfie/workspace.
  // When saving basic verification photos, request pending via a separate path if already basic+.
  if (Object.keys(row).length) await supabase.from('shops').update(row).eq('id', shopId);
}

/** Maker uploaded selfie+workspace: move none → basic locally; online update paths only (trigger locks level). */
export async function saveBasicOnline(shopId: string, selfie: string, workspace: string) {
  if (!isOnline || !supabase) return;
  const [selfiePath, workspacePath] = await Promise.all([uploadPhoto(selfie, 'verification'), uploadPhoto(workspace, 'verification')]);
  if (!selfiePath || !workspacePath) return;
  await supabase.from('shop_private').upsert({ shop_id: shopId, selfie_path: selfiePath, workspace_path: workspacePath }, { onConflict: 'shop_id' });
  // Attempt level upgrade; trigger reverts if not admin — Edge/admin will set basic later.
  // For makers without admin, we rely on a DB function callable by owner for basic only.
  await supabase.rpc('maker_set_basic', { p_shop: shopId }).then(() => {}, () => {});
}

export async function saveProductOnline(shopId: string, p: {
  id?: string; name: string; price: number; unit?: string; description?: string; noticeDays: number; photo?: string;
  titleEn?: string; titleHi?: string; descriptionEn?: string; descriptionHi?: string; isEggless?: boolean; leadTimeHours?: number;
}): Promise<Product | null> {
  if (!isOnline || !supabase) return null;
  const titleEn = (p.titleEn ?? p.name).trim();
  const titleHi = (p.titleHi ?? '').trim();
  const lead = p.leadTimeHours ?? p.noticeDays * 24;
  const noticeDays = p.leadTimeHours != null ? Math.max(0, Math.ceil(p.leadTimeHours / 24)) : p.noticeDays;
  const row = {
    shop_id: shopId,
    name: titleEn,
    price: p.price,
    unit: p.unit ?? null,
    description: p.descriptionEn ?? p.description ?? null,
    notice_days: noticeDays,
    photo_path: (await uploadPhoto(p.photo)) ?? null,
    title_en: titleEn,
    title_hi: titleHi || null,
    description_en: (p.descriptionEn ?? p.description ?? '') || null,
    description_hi: (p.descriptionHi ?? '') || null,
    is_eggless: !!p.isEggless,
    lead_time_hours: lead,
    available: true,
  };
  if (p.id) {
    const { data } = await supabase.from('products').update(row).eq('id', p.id).select('*').single();
    return data ? mapProduct(data as ProductRow) : null;
  }
  const { data } = await supabase.from('products').insert(row).select('*').single();
  return data ? mapProduct(data as ProductRow) : null;
}

export async function placeOrderOnline(p: {
  shopId: string; items: OrderItem[]; date: string; slot: Order['slot']; mode: Order['mode'];
  address?: string; note?: string; deliveryCharge: number; total: number; requestId?: string;
}): Promise<Order | null> {
  if (!isOnline || !supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase.from('orders').insert({
    buyer_id: user.id,
    shop_id: p.shopId,
    items: p.items,
    needed_on: p.date,
    slot: p.slot,
    mode: p.mode,
    address: p.address ?? null,
    note: p.note ?? null,
    delivery_charge: p.deliveryCharge,
    total: p.total,
    status: 'placed',
    request_id: p.requestId ?? null,
  }).select('*').single();
  if (error || !data) return null;
  return mapOrder(data as OrderRow, [{ order_id: data.id, status: 'placed', at: data.created_at }]);
}

export async function setOrderStatusOnline(orderId: string, status: OrderStatus) {
  if (!isOnline || !supabase) return;
  await supabase.from('orders').update({ status }).eq('id', orderId);
}

export async function postRequestOnline(p: {
  text: string; qty?: string; date: string; budget?: number; category: CategoryId; area: string;
}): Promise<string | null> {
  if (!isOnline || !supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase.from('requests').insert({
    buyer_id: user.id,
    text: p.text,
    qty: p.qty ?? null,
    needed_by: p.date,
    budget: p.budget ?? null,
    category: p.category,
    area: p.area,
    status: 'open',
  }).select('id').single();
  if (error || !data) return null;
  return data.id;
}

export async function sendQuoteOnline(requestId: string, shopId: string, q: { price: number; note: string; readyBy: string }) {
  if (!isOnline || !supabase) return null;
  const { data, error } = await supabase.from('quotes').upsert({
    request_id: requestId,
    shop_id: shopId,
    price: q.price,
    note: q.note,
    ready_by: q.readyBy,
  }, { onConflict: 'request_id,shop_id' }).select('*').single();
  if (error || !data) return null;
  return mapQuote(data as QuoteRow);
}

export async function sendMessageOnline(threadId: string, text: string, hidden: boolean): Promise<Message | null> {
  if (!isOnline || !supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase.from('messages').insert({
    thread: threadId,
    from_id: user.id,
    text,
    hidden,
  }).select('*').single();
  if (error || !data) return null;
  return mapMessage(data as MessageRow);
}

/** Buyer shares their own signed-in number in an ask thread with a food maker (migration 020). */
export async function shareMyNumberOnline(threadId: string): Promise<Message | null> {
  if (!isOnline || !supabase) return null;
  const { data, error } = await supabase.rpc('share_my_number', { p_thread: threadId });
  if (error || !data) return null;
  return mapMessage(data as MessageRow);
}

export async function postBulkOnline(p: {
  org: string; qty: string; date: string; note: string; area: string;
}): Promise<BulkEnquiry | null> {
  if (!isOnline || !supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase.from('bulk_enquiries').insert({
    from_id: user.id,
    org: p.org,
    qty: p.qty,
    needed_by: p.date || null,
    note: p.note,
    area: p.area,
    status: 'new',
  }).select('*').single();
  if (error || !data) return null;
  return mapBulk(data as BulkRow);
}

export async function submitReviewOnline(orderId: string, p: {
  toId: string; by: 'buyer' | 'maker'; stars: number; tags: string[]; comment?: string;
}) {
  if (!isOnline || !supabase) return;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from('reviews').insert({
    order_id: orderId,
    from_id: user.id,
    to_id: p.toId,
    by: p.by,
    stars: p.stars,
    tags: p.tags,
    comment: p.comment ?? null,
  });
}

export async function toggleFollowOnline(shopId: string, userId: string, following: boolean) {
  if (!isOnline || !supabase) return;
  if (following) await supabase.from('follows').insert({ shop_id: shopId, user_id: userId });
  else await supabase.from('follows').delete().eq('shop_id', shopId).eq('user_id', userId);
}

export async function fetchSocieties(): Promise<SocietyInfo[]> {
  if (!isOnline || !supabase) return [];
  const { data } = await supabase.from('societies').select('*');
  return ((data || []) as SocietyRow[]).map((s) => ({
    id: s.id,
    name: s.name,
    cluster: s.cluster,
    towers: s.towers || '',
    members: s.members || 0,
    ambassador: s.ambassador || undefined,
    featuredShopIds: s.featured_shop_ids || [],
  }));
}

export async function fetchMyBulk(): Promise<BulkEnquiry[]> {
  if (!isOnline || !supabase) return [];
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase.from('bulk_enquiries').select('*').eq('from_id', user.id).order('created_at', { ascending: false });
  return ((data || []) as BulkRow[]).map(mapBulk);
}

// ---------- photos ----------

/** Phone photos are local files. Upload them so other people can see them; keep web links as they are. */
export async function uploadPhoto(uri: string | undefined, bucket: 'photos' | 'verification' = 'photos'): Promise<string | undefined> {
  if (!uri || !isOnline || !supabase || /^https?:/.test(uri)) return uri;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return undefined;
  const body = await (await fetch(uri)).arrayBuffer();
  const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await supabase.storage.from(bucket).upload(path, body, { contentType: 'image/jpeg' });
  if (error) return undefined;
  // Verification photos stay private: store the path, staff open it with a short-lived link.
  return bucket === 'photos' ? supabase.storage.from('photos').getPublicUrl(path).data.publicUrl : path;
}

// ---------- actions that the database checks as a whole (005) ----------

export async function acceptQuoteOnline(
  requestId: string, quoteId: string, how?: { slot: Order['slot']; mode: Order['mode']; address?: string },
): Promise<string | null> {
  if (!isOnline || !supabase) return null;
  const { data, error } = await supabase.rpc('accept_quote', {
    p_request: requestId, p_quote: quoteId,
    p_slot: how?.slot ?? 'evening', p_mode: how?.mode ?? 'pickup', p_address: how?.address ?? null,
  });
  return error ? null : (data as string);
}

export async function placeFromSlipOnline(messageId: string, p: { slot: Order['slot']; mode: Order['mode']; address?: string; note?: string }) {
  if (!isOnline || !supabase) return null;
  const { data, error } = await supabase.rpc('place_from_slip', {
    p_message: messageId, p_slot: p.slot, p_mode: p.mode, p_address: p.address ?? null, p_note: p.note ?? null,
  });
  return error ? null : (data as string);
}

export async function createManualOrderOnline(p: { guestName: string; items: OrderItem[]; date: string; slot: Order['slot']; mode: Order['mode']; note?: string }) {
  if (!isOnline || !supabase) return null;
  const items = p.items.map((i) => ({ name: typeof i.name === 'string' ? i.name : i.name.en, price: i.price, qty: i.qty }));
  const { data, error } = await supabase.rpc('create_manual_order', {
    p_guest: p.guestName, p_items: items, p_day: p.date, p_slot: p.slot, p_mode: p.mode, p_note: p.note ?? null,
  });
  return error ? null : (data as string);
}

export async function sendSlipOnline(threadId: string, slip: { item: string; price: number; readyBy: string; eggless?: boolean; photo?: string }) {
  if (!isOnline || !supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const photo = await uploadPhoto(slip.photo);
  const { data, error } = await supabase.from('messages').insert({
    thread: threadId, from_id: user.id, text: slip.item, slip: { ...slip, photo: photo ?? null },
  }).select('*').single();
  return error || !data ? null : mapMessage(data as MessageRow);
}

export async function closeRequestOnline(requestId: string) {
  if (!isOnline || !supabase) return;
  await supabase.from('requests').update({ status: 'closed' }).eq('id', requestId);
}

export async function replyReviewOnline(reviewId: string, text: string) {
  if (!isOnline || !supabase) return;
  await supabase.from('reviews').update({ reply: text }).eq('id', reviewId);
}

/** Returns the complaint number (021) the reporter is shown as AG-C-<no>. */
export async function reportOnline(p: { type: string; targetId: string; reason: string; note?: string }): Promise<number | null> {
  if (!isOnline || !supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase.from('reports').insert({ by_id: user.id, type: p.type, target_id: p.targetId, reason: p.reason, note: p.note ?? null }).select('no').single();
  return error || !data ? null : Number((data as { no: number }).no);
}

/** Buyer: the 12-digit UPI reference after paying (021). */
export async function setOrderUtrOnline(orderId: string, utr: string): Promise<boolean> {
  if (!isOnline || !supabase) return false;
  const { error } = await supabase.rpc('set_order_utr', { p_order: orderId, p_utr: utr });
  return !error;
}

/** Maker: "I've received ₹X" (021). Returns when it was marked paid. */
export async function confirmPaidOnline(orderId: string): Promise<string | null> {
  if (!isOnline || !supabase) return null;
  const { data, error } = await supabase.rpc('confirm_order_paid', { p_order: orderId });
  return error ? null : (data as string);
}

export async function feedbackOnline(p: { kind: string; stars?: number; text: string }) {
  if (!isOnline || !supabase) return;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from('feedback').insert({ by_id: user.id, kind: p.kind, stars: p.stars ?? null, text: p.text });
}

/** Staff only; the database refuses anyone else (005). */
export async function staffUpdateShop(shopId: string, row: Record<string, unknown>) {
  if (!isOnline || !supabase) return;
  await supabase.from('shops').update(row).eq('id', shopId);
}

export async function staffResolveReport(reportId: string) {
  if (!isOnline || !supabase) return;
  await supabase.from('reports').update({ status: 'resolved' }).eq('id', reportId);
}
