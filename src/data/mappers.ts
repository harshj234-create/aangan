import type {
  BuyerRequest, CategoryId, Lang, LText, Message, Order, OrderStatus, Product, Quote, Review, Shop, User, VerifyLevel,
} from './types';
import type { BulkEnquiry } from './types';

export function asText(v: unknown): string {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  return String(v);
}

export function ltextFromPair(en?: string | null, hi?: string | null, fallback = ''): LText {
  const e = (en ?? fallback).trim();
  const h = (hi ?? '').trim();
  if (h) return { en: e || h, hi: h };
  return e;
}

export function ts(v: string | null | undefined): number {
  if (!v) return Date.now();
  const n = Date.parse(v);
  return Number.isFinite(n) ? n : Date.now();
}

export type ProfileRow = {
  id: string;
  name: string;
  area: string;
  address?: string | null;
  is_maker: boolean;
  is_admin: boolean;
  phone?: string | null;
  email?: string | null;
  pincode?: string | null;
  address_parts?: import('@/lib/pincode').AddressParts | null;
  lang?: string | null;
  cluster?: string | null;
  consent_at?: string | null;
  consent_version?: string | null;
  marketing_opt_in?: boolean | null;
  created_at: string;
};

export type ShopRow = {
  id: string;
  owner_id: string;
  name: string;
  owner_name: string;
  story: string;
  area: string;
  pincode?: string | null;
  city?: string | null;
  state?: string | null;
  pickup_address?: string | null;
  lat?: number | null;
  lng?: number | null;
  category: CategoryId;
  photo_path?: string | null;
  fssai?: string | null;
  fssai_checked?: boolean | null;
  upi_checked?: boolean | null;
  limits_end?: string | null;
  level: VerifyLevel;
  trusted: boolean;
  selfie_path?: string | null;
  workspace_path?: string | null;
  id_checked: boolean;
  bank_checked: boolean;
  days: number[];
  from_hour: number;
  to_hour: number;
  capacity: number;
  holiday: boolean;
  pickup: boolean;
  deliver: boolean;
  radius_km: number;
  delivery_charge: number;
  suspended: boolean;
  bank_name?: string | null;
  upi_vpa?: string | null;
  pan_checked?: boolean;
  plan?: 'legacy' | 'new' | null;
  free_until?: string | null;
  grace_until?: string | null;
  paid_until?: string | null;
  created_at: string;
};

export type ProductRow = {
  id: string;
  shop_id: string;
  name: string;
  price: number;
  unit?: string | null;
  description?: string | null;
  notice_days: number;
  photo_path?: string | null;
  available: boolean;
  title_en?: string | null;
  title_hi?: string | null;
  description_en?: string | null;
  description_hi?: string | null;
  is_eggless?: boolean;
  lead_time_hours?: number | null;
  created_at: string;
};

export type OrderRow = {
  id: string;
  no: number;
  buyer_id: string;
  shop_id: string;
  items: Order['items'];
  needed_on: string;
  slot: Order['slot'];
  mode: Order['mode'];
  address?: string | null;
  note?: string | null;
  delivery_charge: number;
  total: number;
  status: OrderStatus;
  request_id?: string | null;
  created_at: string;
  completed_at?: string | null;
  pay_mode?: 'direct' | 'online';
  paid_at?: string | null;
  utr?: string | null;
  pay_on_handover?: boolean | null;
  guest_name?: string | null;
};

export type OrderEventRow = { order_id: string; status: OrderStatus; at: string };

export type MessageRow = {
  id: string;
  thread: string;
  from_id: string;
  text: string;
  hidden: boolean;
  at: string;
  slip?: { item: string; price: number; readyBy: string; eggless?: boolean; photo?: string | null } | null;
  shared_number?: boolean | null;
};

export type RequestRow = {
  id: string;
  buyer_id: string;
  text: string;
  qty?: string | null;
  needed_by: string;
  budget?: number | null;
  category: CategoryId;
  area: string;
  status: 'open' | 'accepted' | 'closed';
  accepted_quote_id?: string | null;
  created_at: string;
};

export type QuoteRow = {
  id: string;
  request_id: string;
  shop_id: string;
  price: number;
  note: string;
  ready_by: string;
  created_at: string;
  /** The price before the maker's last change (migration 024); null if never changed. */
  prev_price?: number | null;
};

export type ReviewRow = {
  id: string;
  order_id: string;
  from_id: string;
  to_id: string;
  by: 'buyer' | 'maker';
  stars: number;
  tags: string[];
  comment?: string | null;
  reply?: string | null;
  at: string;
};

export type BulkRow = {
  id: string;
  from_id: string | null;
  org: string;
  qty: string;
  needed_by?: string | null;
  note: string;
  area: string;
  status: string;
  makers?: { shop_id: string; name: string; qty: string }[];
  created_at: string;
};

export type SocietyRow = {
  id: string;
  name: string;
  cluster: string;
  towers: string;
  members: number;
  ambassador?: string | null;
  featured_shop_ids: string[];
};

export function mapProfile(r: ProfileRow): User {
  return {
    id: r.id,
    phone: r.phone || '',
    name: r.name || '',
    area: r.area || r.cluster || '',
    address: r.address || undefined,
    email: r.email || undefined,
    pincode: r.pincode || undefined,
    addressParts: r.address_parts || undefined,
    isMaker: !!r.is_maker,
    isAdmin: !!r.is_admin,
    marketingOptIn: !!r.marketing_opt_in,
    createdAt: ts(r.created_at),
  };
}

export function mapShop(r: ShopRow, followers: string[] = [], subscriptionActive = false, followerCount = followers.length): Shop {
  const km = r.lat != null && r.lng != null ? 0.5 : 1.2;
  return {
    id: r.id,
    ownerId: r.owner_id,
    name: r.name,
    ownerName: r.owner_name,
    story: r.story || '',
    area: r.area,
    pincode: r.pincode || undefined,
    city: r.city || undefined,
    state: r.state || undefined,
    pickupAddress: r.pickup_address || undefined,
    km,
    category: r.category,
    tint: '#F1E3CF',
    photo: r.photo_path || undefined,
    fssai: r.fssai || undefined,
    fssaiChecked: !!r.fssai_checked,
    upiChecked: !!r.upi_checked,
    limitsEnd: r.limits_end === undefined ? undefined : r.limits_end ? ts(r.limits_end) : null,
    level: r.level,
    trusted: !!r.trusted,
    selfie: r.selfie_path || undefined,
    workspace: r.workspace_path || undefined,
    idChecked: !!r.id_checked,
    bankChecked: !!r.bank_checked,
    panChecked: !!r.pan_checked,
    days: r.days?.length ? r.days : [0, 1, 2, 3, 4, 5, 6],
    fromHour: r.from_hour ?? 9,
    toHour: r.to_hour ?? 20,
    capacity: r.capacity ?? 5,
    holiday: !!r.holiday,
    pickup: r.pickup !== false,
    deliver: !!r.deliver,
    radiusKm: r.radius_km ?? 3,
    deliveryCharge: r.delivery_charge ?? 0,
    followers,
    followerCount,
    suspended: !!r.suspended,
    upiVpa: r.upi_vpa || undefined,
    subscriptionActive,
    plan: r.plan === 'new' ? 'new' : 'legacy',
    freeUntil: r.free_until ? ts(r.free_until) : undefined,
    graceUntil: r.grace_until ? ts(r.grace_until) : undefined,
    // 'infinity' from Postgres (active with no end date yet) reads as far in the future.
    paidUntil: r.paid_until ? (r.paid_until === 'infinity' ? Number.MAX_SAFE_INTEGER : ts(r.paid_until)) : undefined,
    createdAt: ts(r.created_at),
  };
}

export function mapProduct(r: ProductRow): Product {
  const name = ltextFromPair(r.title_en || r.name, r.title_hi, r.name);
  const description = r.description_en || r.description_hi || r.description
    ? ltextFromPair(r.description_en || r.description, r.description_hi)
    : undefined;
  return {
    id: r.id,
    shopId: r.shop_id,
    name,
    price: r.price,
    unit: r.unit || undefined,
    description,
    titleEn: r.title_en || undefined,
    titleHi: r.title_hi || undefined,
    descriptionEn: r.description_en || undefined,
    descriptionHi: r.description_hi || undefined,
    isEggless: !!r.is_eggless,
    leadTimeHours: r.lead_time_hours ?? undefined,
    noticeDays: r.notice_days ?? 1,
    photo: r.photo_path || undefined,
    tint: '#E3E8DD',
    available: r.available !== false,
    createdAt: ts(r.created_at),
  };
}

export function mapOrder(r: OrderRow, events: OrderEventRow[] = []): Order {
  const history = events.length
    ? events.map((e) => ({ status: e.status, at: ts(e.at) }))
    : [{ status: r.status, at: ts(r.created_at) }];
  return {
    id: r.id,
    no: 'AG-' + r.no,
    buyerId: r.buyer_id,
    shopId: r.shop_id,
    items: Array.isArray(r.items) ? r.items : [],
    date: r.needed_on,
    slot: r.slot,
    mode: r.mode,
    address: r.address || undefined,
    note: r.note || undefined,
    deliveryCharge: r.delivery_charge || 0,
    total: r.total,
    status: r.status,
    history,
    createdAt: ts(r.created_at),
    requestId: r.request_id || undefined,
    completedAt: r.completed_at ? ts(r.completed_at) : undefined,
    payMode: r.pay_mode,
    paidAt: r.paid_at ? ts(r.paid_at) : undefined,
    utr: r.utr || undefined,
    payOnHandover: !!r.pay_on_handover,
    guestName: r.guest_name || undefined,
  };
}

export function mapMessage(r: MessageRow): Message {
  return {
    id: r.id,
    threadId: r.thread,
    fromId: r.from_id,
    text: r.text,
    hidden: !!r.hidden,
    at: ts(r.at),
    slip: r.slip ? { item: r.slip.item, price: r.slip.price, readyBy: r.slip.readyBy, eggless: !!r.slip.eggless, photo: r.slip.photo || undefined } : undefined,
    sharedNumber: r.shared_number ? true : undefined,
  };
}

export function mapQuote(r: QuoteRow): Quote {
  return {
    id: r.id,
    shopId: r.shop_id,
    price: r.price,
    note: r.note || '',
    readyBy: r.ready_by,
    createdAt: ts(r.created_at),
    prevPrice: r.prev_price ?? undefined,
  };
}

export function mapRequest(r: RequestRow, quotes: Quote[] = []): BuyerRequest {
  return {
    id: r.id,
    buyerId: r.buyer_id,
    text: r.text,
    qty: r.qty || undefined,
    date: r.needed_by,
    budget: r.budget ?? undefined,
    category: r.category,
    area: r.area,
    createdAt: ts(r.created_at),
    status: r.status,
    quotes,
    acceptedQuoteId: r.accepted_quote_id || undefined,
  };
}

export function mapReview(r: ReviewRow): Review {
  return {
    id: r.id,
    orderId: r.order_id,
    fromId: r.from_id,
    toId: r.to_id,
    by: r.by,
    stars: r.stars,
    tags: r.tags || [],
    comment: r.comment || undefined,
    reply: r.reply || undefined,
    at: ts(r.at),
  };
}

const BULK_STATUSES = new Set(['new', 'proposal', 'approved', 'production', 'delivered', 'invoiced']);

export function mapBulk(r: BulkRow): BulkEnquiry {
  const status = (BULK_STATUSES.has(r.status) ? r.status : 'new') as BulkEnquiry['status'];
  return {
    id: r.id,
    fromId: r.from_id || '',
    org: r.org,
    qty: r.qty || '',
    date: r.needed_by || '',
    note: r.note || '',
    area: r.area || '',
    status,
    makers: (r.makers || []).map((m) => ({ shopId: m.shop_id, name: m.name, qty: m.qty })),
    createdAt: ts(r.created_at),
  };
}

export function shopToRow(shop: Partial<Shop> & { ownerId: string; name: LText | string; ownerName: LText | string; area: LText | string; category: CategoryId }) {
  const name = typeof shop.name === 'string' ? shop.name : shop.name.en;
  const ownerName = typeof shop.ownerName === 'string' ? shop.ownerName : shop.ownerName.en;
  const area = typeof shop.area === 'string' ? shop.area : shop.area.en;
  return {
    owner_id: shop.ownerId,
    name,
    owner_name: ownerName,
    story: typeof shop.story === 'string' ? shop.story : shop.story?.en || '',
    area,
    pincode: shop.pincode ?? null,
    city: shop.city ?? null,
    category: shop.category,
    photo_path: shop.photo ?? null,
    fssai: shop.fssai ?? null,
    days: shop.days ?? [0, 1, 2, 3, 4, 5, 6],
    from_hour: shop.fromHour ?? 9,
    to_hour: shop.toHour ?? 20,
    capacity: shop.capacity ?? 5,
    holiday: !!shop.holiday,
    pickup: shop.pickup !== false,
    deliver: !!shop.deliver,
    radius_km: shop.radiusKm ?? 3,
    delivery_charge: shop.deliveryCharge ?? 0,
  };
}

export function asLang(v?: string | null): Lang {
  return v === 'hi' ? 'hi' : 'en';
}
