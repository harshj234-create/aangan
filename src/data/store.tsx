import { fromAuthPhone } from '@/lib/phone';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { allowDemoAuth, foodOrdersOpen, testSite } from '@/config/launch';
import { PLAN, planDates, planLapsed } from '@/lib/plan';
import { canPayNow, isUtr, payOnHandoverFor } from '@/lib/paySafety';
import { staffSetKyc, type Kyc, type KycStatus } from './kyc';
import { isLang } from '@/i18n/languages';
import { CONSENT_VERSION } from './constants';
import {
  acceptQuoteOnline,
  shareMyNumberOnline,
  closeRequestOnline,
  createManualOrderOnline,
  feedbackOnline,
  placeFromSlipOnline,
  replyReviewOnline,
  reportOnline,
  confirmPaidOnline,
  setOrderUtrOnline,
  sendSlipOnline,
  staffResolveReport,
  staffUpdateShop,
  bootstrapAfterOtp,
  hydratePublic,
  loadShopsNear,
  createShopOnline,
  fetchMyBulk,
  placeOrderOnline,
  postBulkOnline,
  postRequestOnline,
  saveBasicOnline,
  saveProductOnline,
  sendMessageOnline,
  sendQuoteOnline,
  setOrderStatusOnline,
  submitReviewOnline,
  toggleFollowOnline,
  updateShopOnline,
  upsertProfile,
} from './online';
import { subscribeMarketplace } from './realtime';
import { buildSeed } from './seed';
import { getSession, invokeFunction, isOnline, signOutOnline } from './supabase';
import type {
  BuyerRequest, CategoryId, Feedback, Lang, LText, Message, Mode, Order, OrderItem, OrderSlip, OrderStatus, Product, Report, Review, Shop, State, User,
} from './types';

export { CONSENT_VERSION };

// Demo mode (no Supabase env): AsyncStorage. Online: hydrate from Mumbai + write-through.

const KEY = 'aangan-state-v1';

/**
 * Live app: a new order or request is shown at once under a temporary id, then swapped for the
 * id the server gives it. Screens already open on the temporary id follow it here instead of
 * showing "This isn't on Aangan any more".
 */
const idAlias = new Map<string, string>();
export function realId(id?: string | string[]) {
  let x = (Array.isArray(id) ? id[0] : id) || '';
  for (let i = 0; i < 5 && idAlias.has(x); i++) x = idAlias.get(x)!;
  return x;
}
/** Language is saved on its own so a language tap does not rewrite the whole demo store. */
const LANG_KEY = 'aangan-lang-v1';
const DAY = 86400000;
const HOUR = 3600000;
export const AUTO_DECLINE_HOURS = 4;
export const REVIEW_WINDOW_DAYS = 7;
export const FOOD: CategoryId[] = ['cakes', 'sweets', 'meals'];
/** Placeholder until the domain is confirmed and the shop web page is live. */
export const SHOP_LINK_BASE = 'https://aanganbazaar.in/s/';

export function uid(p: string) {
  return `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

const tints = ['#F1E3CF', '#E3E8DD', '#EFE0C4', '#E8DCCB', '#F3EBDB', '#E8C089', '#BFD3C6'];

function fresh(): State {
  return { ...buildSeed(), session: { mode: 'buyer', lang: 'en', introSeen: false, cluster: 'Indirapuram' }, typing: {}, bulkEnquiries: [], societies: [] };
}

function hydrate(s: State): State {
  s.typing = s.typing || {};
  s.bulkEnquiries = s.bulkEnquiries || [];
  s.societies = s.societies || [];
  if (!s.session.cluster) s.session.cluster = 'Indirapuram';
  return s;
}

export function tx(v: LText | undefined, lang: Lang): string {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  // Sample data only has en/hi; other app languages fall back to English.
  if (lang === 'hi') return v.hi || v.en;
  return v.en;
}

export function dayKey(d: Date) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}
export function addDays(n: number, from = new Date()) {
  const d = new Date(from);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return d;
}

/** A price is for the whole request, so the order has one line; keep the count the buyer asked for in its name. */
function withQty(text: LText, qty?: string): LText {
  if (!qty) return text;
  const en = typeof text === 'string' ? text : text.en, hi = typeof text === 'string' ? undefined : text.hi;
  return hi ? { en: `${en} (${qty} pcs)`, hi: `${hi} (${qty} पीस)` } : `${en} (${qty} pcs)`;
}

/** When each delivery slot starts (hour of the day). Same as public.slot_start_hour in migration 019. */
export const SLOT_START: Record<Order['slot'], number> = { morning: 9, afternoon: 12, evening: 16 };
/** A slot can't be ordered once it has started today, or on a day that's gone. */
export function slotPassed(date: string, slot: Order['slot'], now = new Date()) {
  const today = dayKey(now);
  return date < today || (date === today && now.getHours() >= SLOT_START[slot]);
}

export { maskContact } from '@/lib/mask';
import { maskContact } from '@/lib/mask';
import { formatAddress, isPincode, launchArea, pinState, placeOf } from '@/lib/pincode';

export const isEmail = (v?: string) => !!v && v.trim().length <= 120 && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim());

// Fail-safe limits. Every action checks these, not only the screens. The server must repeat them (Stage 3).
const MAX_TEXT = 2000, MAX_NOTE = 500, MAX_QTY = 99, MAX_PRICE = 100000;
/** Shop fields a maker may change. Level, checks, owner, followers and flags are set by staff or the system. */
const SHOP_EDITABLE = ['name', 'story', 'photo', 'days', 'fromHour', 'toHour', 'capacity', 'holiday', 'pickup', 'pickupAddress', 'deliver', 'radiusKm', 'deliveryCharge', 'fssai', 'upiVpa', 'pincode'] as const;
const okPrice = (n: unknown): n is number => Number.isInteger(n) && (n as number) > 0 && (n as number) <= MAX_PRICE;
const clean = (t: string | undefined, max: number) => (t ? maskContact(t.trim().slice(0, max)).text : t);
const notPast = (key: string) => { const d = parseDayKey(key); return !!d && dayKey(d) >= dayKey(new Date()); };

// ---------- read helpers ----------

export function reviewVisible(s: State, r: Review, now = Date.now()) {
  if (r.by !== 'buyer') return true;
  const other = s.reviews.some((x) => x.orderId === r.orderId && x.by === 'maker');
  return other || now - r.at > REVIEW_WINDOW_DAYS * DAY;
}

/** Recent ratings count more: last 90 days count fully, older ones half. */
export function shopRating(s: State, shopId: string) {
  const now = Date.now();
  const list = s.reviews.filter((r) => r.by === 'buyer' && r.toId === shopId && reviewVisible(s, r, now));
  if (!list.length) return { avg: 0, count: 0 };
  let w = 0, sum = 0;
  for (const r of list) {
    const k = now - r.at < 90 * DAY ? 1 : 0.5;
    w += k;
    sum += r.stars * k;
  }
  return { avg: Math.round((sum / w) * 10) / 10, count: list.length };
}

export function completedCount(s: State, shopId: string) {
  return Object.values(s.orders).filter((o) => o.shopId === shopId && o.status === 'completed').length;
}

export function trustedEligible(s: State, shopId: string) {
  const r = shopRating(s, shopId);
  return completedCount(s, shopId) >= 10 && r.avg >= 4;
}

/** "Reliable buyer" score, seen by makers only. */
export function buyerScore(s: State, buyerId: string) {
  const list = s.reviews.filter((r) => r.by === 'maker' && r.toId === buyerId);
  const cancels = Object.values(s.orders).filter((o) => o.buyerId === buyerId && o.status === 'cancelled').length;
  const avg = list.length ? Math.round((list.reduce((a, r) => a + r.stars, 0) / list.length) * 10) / 10 : 0;
  const askAdvance = cancels >= 3 || (list.length >= 3 && avg < 3.5);
  return { avg, count: list.length, cancels, askAdvance };
}

export function sellsFood(shop: Shop) {
  return FOOD.includes(shop.category);
}

export function canTakeOrders(shop: Shop) {
  // Same rule as the server's can_take_orders (005 + 017): a lapsed plan stops new orders and prices.
  return shop.level === 'verified' && !shop.holiday && !shop.suspended && (!sellsFood(shop) || !!shop.fssai || testSite) && !planLapsed(shop);
}

/** Food shops are ask-only until the FSSAI Central Licence (launch.ts foodOrdersOpen). */
export function foodAskOnly(shop: Shop) {
  return !foodOrdersOpen && sellsFood(shop);
}

/** Can a buyer place an order or accept a price from this shop in the app? Asking and chatting go by canTakeOrders. */
export function takesOrdersHere(shop: Shop) {
  return canTakeOrders(shop) && !foodAskOnly(shop);
}

/** Why a maker's shop can't take orders right now, so the app names the one thing to fix. */
/** What the sample first order asks for, in the new maker's own line of work. */
function welcomeItem(category: string): OrderItem {
  const by: Record<string, [string, string, number]> = {
    stitching: ['Blouse stitching, 2 pieces', 'ब्लाउज़ सिलाई, 2 पीस', 900],
    mehndi: ['Party mehndi, both hands', 'पार्टी मेहंदी, दोनों हाथ', 400],
    gifts: ['Festive gift hamper', 'त्योहार का गिफ़्ट हैम्पर', 600],
    art: ['Hand-painted diyas, set of 12', 'हाथ से रंगे दीये, 12 का सेट', 480],
    sweets: ['Besan laddoo, 1 kg', 'बेसन के लड्डू, 1 किलो', 640],
    meals: ['Veg tiffin for 5 days', '5 दिन का वेज टिफ़िन', 600],
  };
  const [en, hi, price] = by[category] || ['Eggless chocolate cake, 1 kg', 'बिना अंडे का चॉकलेट केक, 1 किलो', 700];
  return { name: { en, hi }, price, qty: 1 };
}

export function orderBlock(shop: Shop): 'suspended' | 'holiday' | 'verify' | 'fssai' | 'subscribe' | null {
  if (shop.suspended) return 'suspended';
  if (shop.holiday) return 'holiday';
  if (shop.level !== 'verified') return 'verify';
  if (sellsFood(shop) && !shop.fssai && !testSite) return 'fssai'; // the test site skips FSSAI
  if (!canTakeOrders(shop)) return 'subscribe';
  return null;
}

export function ordersOn(s: State, shopId: string, date: string) {
  return Object.values(s.orders).filter((o) => o.shopId === shopId && o.date === date && ['placed', 'accepted', 'making', 'ready'].includes(o.status)).length;
}

export function openOn(s: State, shop: Shop, date: Date) {
  return shop.days.includes(date.getDay()) && ordersOn(s, shop.id, dayKey(date)) < shop.capacity;
}

/** Parse a YYYY-MM-DD key as local noon (avoids UTC day-shift in India). */
export function parseDayKey(key: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +m[3], 12, 0, 0, 0);
}

export function threadIdFor(shopId: string, buyerId: string) {
  return `ask:${shopId}:${buyerId}`;
}

/** Own shop: demo uses `shop_<userId>`; online uses UUID rows keyed by owner. */
export function myShopOf(d: State, userId?: string): Shop | undefined {
  const me = userId || d.session.userId;
  if (!me) return undefined;
  const legacy = d.shops['shop_' + me];
  if (legacy) return legacy;
  return Object.values(d.shops).find((s) => s.ownerId === me);
}

export function canRate(o: Order) {
  return o.status === 'completed' && !!o.completedAt && Date.now() - o.completedAt < REVIEW_WINDOW_DAYS * DAY;
}

/** Demo-only staff phone. Ignored when demo auth is disabled (production / online). */
export const ADMIN_PHONES = ['9999999999'];

export function isAdminUser(u?: { phone: string; isAdmin?: boolean } | null) {
  if (!u) return false;
  if (u.isAdmin) return true;
  if (!allowDemoAuth) return false;
  return ADMIN_PHONES.includes(u.phone);
}

export function canSeeOrder(s: State, orderId: string, userId?: string) {
  const o = s.orders[orderId];
  if (!o || !userId) return false;
  if (o.buyerId === userId) return true;
  return s.shops[o.shopId]?.ownerId === userId;
}

export function canSeeThread(s: State, threadId: string, userId?: string) {
  if (!userId) return false;
  if (s.orders[threadId]) return canSeeOrder(s, threadId, userId);
  if (!threadId.startsWith('ask:')) return false;
  const [, shopId, buyerId] = threadId.split(':');
  if (buyerId === userId) return true;
  return s.shops[shopId]?.ownerId === userId;
}

/** Same checks used by placeOrder and “Review and order” from a chat slip. */
function insertCheckedOrder(d: State, p: {
  buyerId: string;
  shopId: string;
  items: OrderItem[];
  date: string;
  slot: Order['slot'];
  mode: Order['mode'];
  address?: string;
  note?: string;
  noticeDays: number;
  fromSlipId?: string;
  guestName?: string;
}): string | null {
  const shop = d.shops[p.shopId];
  if (!shop || !takesOrdersHere(shop) || shop.ownerId === p.buyerId) return null;
  if (p.mode === 'delivery' && !shop.deliver) return null;
  if (p.mode === 'pickup' && !shop.pickup) return null;
  const when = parseDayKey(p.date);
  if (!when || !openOn(d, shop, when)) return null;
  if (dayKey(when) < dayKey(addDays(p.noticeDays))) return null;
  if (slotPassed(p.date, p.slot)) return null;
  const fee = p.mode === 'delivery' ? shop.deliveryCharge : 0;
  const sum = p.items.reduce((a, i) => a + i.price * i.qty, 0);
  d.counter++;
  const newId = uid('o');
  d.orders[newId] = {
    id: newId, no: 'AG-' + (d.counter + 1000), buyerId: p.buyerId, shopId: p.shopId, items: p.items,
    date: p.date, slot: p.slot, mode: p.mode, address: p.mode === 'delivery' ? p.address : undefined,
    note: p.note, deliveryCharge: fee, total: sum + fee, status: 'placed',
    history: [{ status: 'placed', at: Date.now() }], createdAt: Date.now(),
    fromSlipId: p.fromSlipId, guestName: p.guestName,
    payOnHandover: payOnHandoverFor(d, shop, sum + fee),
  };
  return newId;
}

function catalogItems(d: State, shop: Shop, raw: OrderItem[]): { items: OrderItem[]; notice: number } | null {
  const items: OrderItem[] = [];
  let notice = 0;
  for (const row of raw) {
    if (!row.productId || !Number.isInteger(row.qty) || row.qty < 1 || row.qty > MAX_QTY) return null;
    const prod = d.products[row.productId];
    if (!prod || prod.shopId !== shop.id || !prod.available) return null;
    notice = Math.max(notice, prod.noticeDays, prod.leadTimeHours != null ? Math.ceil(prod.leadTimeHours / 24) : 0);
    items.push({ productId: prod.id, name: prod.name, price: prod.price, qty: row.qty });
  }
  if (!items.length) return null;
  return { items, notice };
}

/** Allowed next statuses for a person on an order (not including demo/sweep). */
function allowedStatus(o: Order, shop: Shop | undefined, me: string, next: OrderStatus): boolean {
  const isMaker = shop?.ownerId === me;
  const isBuyer = o.buyerId === me;
  if (isMaker) {
    const map: Partial<Record<OrderStatus, OrderStatus[]>> = {
      placed: ['accepted', 'declined'],
      accepted: ['making'],
      making: ['ready'],
      ready: ['delivered'],
    };
    return !!map[o.status]?.includes(next);
  }
  if (isBuyer) {
    if (o.status === 'placed' && next === 'cancelled') return true;
    if (o.status === 'delivered' && next === 'completed') return true;
  }
  return false;
}

// ---------- the store ----------

type StoreCtxValue = { state: State | null; actions: ReturnType<typeof useStoreValue>['actions'] };
const StoreCtx = createContext<StoreCtxValue | null>(null);

type LangCtxValue = { lang: Lang; setLang: (lang: Lang) => void };
const LangCtx = createContext<LangCtxValue | null>(null);

function useStoreValue() {
  const [state, setState] = useState<State | null>(null);
  // Language lives in its own React state so changing it does NOT deep-copy shops/orders
  // and does NOT notify every useStore() subscriber (measured: that path was the jank).
  const [lang, setLangState] = useState<Lang>('en');
  const ref = useRef<State | null>(null);
  // langRef is the source of truth while a language tap is in flight.
  // Do NOT assign langRef from `lang` during render — that wiped optimistic updates
  // when a store re-render ran before setLangState committed (felt like “tap does nothing”).
  const langRef = useRef<Lang>('en');
  ref.current = state;

  useEffect(() => {
    (async () => {
      let s: State | null = null;
      let savedLang: Lang | null = null;
      try {
        const [raw, langRaw] = await Promise.all([AsyncStorage.getItem(KEY), AsyncStorage.getItem(LANG_KEY)]);
        if (raw) s = JSON.parse(raw);
        if (isLang(langRaw)) savedLang = langRaw;
      } catch {}
      const next = sweep(hydrate(s && s.version === 1 ? s : fresh()));
      const fromSession = isLang(next.session.lang) ? next.session.lang : 'en';
      const lang = savedLang ?? fromSession;
      next.session.lang = lang;
      langRef.current = lang;
      setLangState(lang);

      if (isOnline) {
        const session = await getSession();
        if (session?.user?.id) {
          try {
            const snap = await bootstrapAfterOtp(
              fromAuthPhone(session.user.phone),
              next.session.mode,
              lang,
              next.session.consentVersion || CONSENT_VERSION,
            );
            if (snap) {
              const onlineState: State = {
                version: 1,
                users: snap.users || {},
                shops: snap.shops || {},
                products: snap.products || {},
                orders: snap.orders || {},
                requests: snap.requests || {},
                messages: snap.messages || [],
                reviews: snap.reviews || [],
                reports: [],
                feedback: [],
                session: snap.session || { ...next.session, userId: snap.sessionUserId },
                counter: 1000,
                typing: {},
                bulkEnquiries: snap.bulkEnquiries || [],
                societies: snap._societies || [],
                online: true,
              };
              langRef.current = onlineState.session.lang;
              setLangState(onlineState.session.lang);
              const savedPin = next.session.pincode;
              if (savedPin && savedPin !== onlineState.session.pincode) {
                onlineState.session.pincode = savedPin;
                void loadShopsNear(savedPin).then((r) => r && mutate((d) => { Object.assign(d.shops, r.shops); Object.assign(d.products, r.products); }));
              }
              setState(onlineState);
              return;
            }
          } catch {
            // Fall through to a signed-out start below.
          }
        }
        // Live app, not signed in: never show the demo makers or a saved demo user,
        // but do show the real shops so visitors can browse before signing up.
        const empty = { users: {}, shops: {}, products: {}, orders: {}, requests: {}, messages: [], reviews: [], reports: [], feedback: [] };
        setState({ ...next, ...empty, bulkEnquiries: [], societies: [], session: { ...next.session, userId: undefined }, online: true });
        void hydratePublic(next.session.pincode).then((pub) => {
          if (!pub) return;
          mutate((d) => {
            if (d.session.userId) return; // signed in meanwhile; the full load wins
            d.shops = pub.shops; d.products = pub.products; d.reviews = pub.reviews; d.societies = pub._societies;
          });
        }).catch(() => {});
        return;
      }

      setState(next);
    })();
  }, []);


  // Full store writes only when shop/order data changes — not on every language tap.
  useEffect(() => {
    if (!state) return;
    const t = setTimeout(() => {
      const snap = ref.current;
      if (!snap) return;
      const raw = JSON.stringify({ ...snap, session: { ...snap.session, lang: langRef.current } });
      AsyncStorage.setItem(KEY, raw).catch(() => {});
    }, 250);
    return () => clearTimeout(t);
  }, [state]);

  useEffect(() => {
    AsyncStorage.setItem(LANG_KEY, lang).catch(() => {});
  }, [lang]);

  // Save at once when the app goes to the background, so a quick close never loses the last change.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      const snap = ref.current;
      if (st !== 'active' && snap) AsyncStorage.setItem(KEY, JSON.stringify({ ...snap, session: { ...snap.session, lang: langRef.current } })).catch(() => {});
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      const s = ref.current;
      if (!s) return;
      const next = sweep(s);
      if (next !== s) { ref.current = next; setState(next); }
    }, 60000);
    return () => clearInterval(t);
  }, []);

  // Applies the change at once, so an action can read its own result (a new order id) straight away.
  // Before, React ran the change later whenever another update was waiting, and the id came back empty.
  // Swap the whole store at once. The ref moves first, so a tap right after never acts on the old store.
  const replaceState = useCallback((next: State) => { ref.current = next; setState(next); }, []);
  const mutate = useCallback((fn: (d: State) => void) => {
    const s = ref.current;
    if (!s) return;
    const d: State = JSON.parse(JSON.stringify(s));
    // Keep the draft's lang in sync with the separate lang state.
    d.session.lang = langRef.current;
    fn(d);
    ref.current = d;
    setState(d);
  }, []);

  // Realtime marketplace sync when online.
  useEffect(() => {
    if (!state?.online || !state.session.userId || !isOnline) return;
    // Same path as app actions, so a live update and a tap never overwrite each other.
    return subscribeMarketplace(state.session.userId, (fn) => mutate(fn));
  }, [state?.online, state?.session.userId, mutate]);

  const later = useCallback((ms: number, fn: (d: State) => void) => {
    setTimeout(() => mutate(fn), ms);
  }, [mutate]);

  const setLang = useCallback((next: Lang) => {
    langRef.current = next;
    // Patch the in-memory snapshot for persistence / mutate without setState on the big store.
    if (ref.current) ref.current = { ...ref.current, session: { ...ref.current.session, lang: next } };
    setLangState((prev) => (prev === next ? prev : next));
    if (isOnline) void upsertProfile({ lang: next });
  }, []);

  const actions = useMemo(() => {
    const id = (d: State, p: string) => { d.counter++; return uid(p); };
    const setStatus = (o: Order, status: OrderStatus) => {
      o.status = status;
      o.history.push({ status, at: Date.now() });
      if (status === 'completed') o.completedAt = Date.now();
    };
    /** Demo only: work out the maker's free period like the server (017). Online, the server does it. */
    const refreshPlan = (d: State, shopId: string) => {
      const shop = d.shops[shopId];
      if (shop?.plan === 'new') Object.assign(shop, { freeUntil: undefined, graceUntil: undefined }, planDates(shop, Object.values(d.orders)));
    };
    /** Online: swap the on-screen order for the server's copy, or remove it if the server refused. */
    const settle = (localId: string, remote: Promise<string | Order | null>, after?: (d: State, newId: string | null) => void) => {
      void remote.then((r) => mutate((d) => {
        const local = d.orders[localId];
        delete d.orders[localId];
        const newId = !r ? null : typeof r === 'string' ? r : r.id;
        if (newId && newId !== localId) idAlias.set(localId, newId);
        if (r && local) d.orders[newId!] = typeof r === 'string' ? { ...local, id: r } : r;
        after?.(d, newId);
      }), () => mutate((d) => { delete d.orders[localId]; after?.(d, null); }));
    };
    const say = (d: State, threadId: string, fromId: string, text: string) => {
      d.messages.push({ id: id(d, 'm'), threadId, fromId, text, hidden: false, at: Date.now() });
    };

    /** A sample first order from a sample buyer, so a newly approved maker can try accepting and completing one. Demo only. */
    const welcomeOrder = (d: State, shopId: string) => {
      const s = d.shops[shopId];
      if (!s) return;
        if (!s.demo && !Object.values(d.orders).some((o) => o.shopId === shopId)) {
          const oid = uid('o');
          d.counter++;
          d.orders[oid] = {
            id: oid, no: 'AG-' + (d.counter + 1000), buyerId: 'u_meera', shopId, items: [welcomeItem(s.category)],
            date: dayKey(addDays(1)), slot: 'evening', mode: 'delivery', address: 'B-204, Shipra Suncity, Indirapuram', note: 'Please write “Happy Birthday Aarav”',
            deliveryCharge: s.deliver ? s.deliveryCharge : 0, total: welcomeItem(s.category).price + (s.deliver ? s.deliveryCharge : 0), status: 'placed', history: [{ status: 'placed', at: Date.now() }], createdAt: Date.now(),
          };
        }
    };

    return {
      setLang,
      setMode: (mode: Mode) => mutate((d) => { d.session.mode = mode; }),
      setCluster: (cluster: string) => {
        mutate((d) => { d.session.cluster = cluster; });
        if (isOnline) void upsertProfile({ cluster, area: cluster });
      },
      /** Where the buyer browses from. Online, fetch the makers near it (same state, closest first). */
      setPincode: (pin: string) => {
        if (!isPincode(pin)) return;
        mutate((d) => { d.session.pincode = pin; });
        const s0 = ref.current;
        const me = s0?.session.userId ? s0.users[s0.session.userId] : undefined;
        if (isOnline && s0?.online) {
          // Saved to the profile only when there's no delivery address yet, so the address stays as typed.
          if (me && !me.addressParts) void upsertProfile({ pincode: pin });
          void loadShopsNear(pin).then((r) => r && mutate((d) => { Object.assign(d.shops, r.shops); Object.assign(d.products, r.products); }));
        }
      },
      finishIntro: () => mutate((d) => { d.session.introSeen = true; }),
      startBrowsing: () => mutate((d) => { d.session.browsing = true; }),
      /** Testing helper: show the full launch animation again. */
      replayIntro: () => mutate((d) => { d.session.introSeen = false; }),

      signIn: (phone: string, mode: Mode) => mutate((d) => {
        let u = Object.values(d.users).find((x) => x.phone === phone && !x.demo);
        if (!u) {
          u = { id: id(d, 'u'), phone, name: '', area: '', isMaker: false, createdAt: Date.now() };
          d.users[u.id] = u;
        }
        d.session.userId = u.id;
        d.session.mode = mode;
      }),
      /** Online: OTP already verified — upsert profile and replace state from Supabase. */
      signInOnline: async (phone: string, mode: Mode) => {
        if (!isOnline) {
          mutate((d) => {
            let u = Object.values(d.users).find((x) => x.phone === phone && !x.demo);
            if (!u) {
              u = { id: id(d, 'u'), phone, name: '', area: '', isMaker: false, createdAt: Date.now() };
              d.users[u.id] = u;
            }
            d.session.userId = u.id;
            d.session.mode = mode;
          });
          return true;
        }
        try {
          const snap = await bootstrapAfterOtp(phone, mode, langRef.current);
          if (!snap) return false;
          replaceState({
            version: 1,
            users: snap.users || {},
            shops: snap.shops || {},
            products: snap.products || {},
            orders: snap.orders || {},
            requests: snap.requests || {},
            messages: snap.messages || [],
            reviews: snap.reviews || [],
            reports: [],
            feedback: [],
            session: { ...(snap.session!), mode },
            counter: 1000,
            typing: {},
            bulkEnquiries: snap.bulkEnquiries || [],
            societies: snap._societies || [],
            online: true,
          });
          return true;
        } catch {
          return false;
        }
      },
      acceptConsent: () => mutate((d) => {
        d.session.consentVersion = CONSENT_VERSION;
        d.session.consentAt = Date.now();
      }),
      updateUser: (patch: Partial<User>) => {
        mutate((d) => {
          const u = d.session.userId && d.users[d.session.userId];
          // Only profile fields. Admin and sample flags never come from the app.
          if (!u) return;
          if (patch.name !== undefined) u.name = maskContact(patch.name.trim()).text.slice(0, 60);
          if (patch.area !== undefined) u.area = patch.area.trim().slice(0, 60);
          if (patch.address !== undefined) u.address = patch.address.trim().slice(0, 300) || undefined;
          if (patch.email !== undefined) u.email = isEmail(patch.email) ? patch.email.trim().toLowerCase() : undefined;
          if (patch.marketingOptIn !== undefined) u.marketingOptIn = !!patch.marketingOptIn;
          if (patch.addressParts && isPincode(patch.addressParts.pincode)) {
            const a = patch.addressParts;
            u.addressParts = { ...a, house: a.house.trim().slice(0, 80), building: a.building.trim().slice(0, 120), street: a.street?.trim().slice(0, 120) || undefined, area: a.area.trim().slice(0, 60) };
            u.pincode = a.pincode;
            u.area = u.addressParts.area;
            u.address = formatAddress(u.addressParts);
            const cluster = launchArea(a.pincode);
            if (cluster) { d.session.cluster = cluster; if (isOnline) void upsertProfile({ cluster }); }
            if (!d.session.pincode) d.session.pincode = a.pincode;
          }
        });
        if (isOnline) {
          void upsertProfile({
            name: patch.name,
            area: patch.area,
            address: patch.address,
            pincode: patch.addressParts?.pincode,
            addressParts: patch.addressParts,
            ...(patch.addressParts ? { area: patch.addressParts.area, address: formatAddress(patch.addressParts) } : {}),
            email: patch.email === undefined ? undefined : isEmail(patch.email) ? patch.email.trim().toLowerCase() : '',
            isMaker: patch.isMaker,
            marketingOptIn: patch.marketingOptIn,
          });
        }
      },
      /** Demo / local: mark the signed-in maker's shop as subscribed after checkout succeeds. */
      markMyShopSubscribed: (active = true, period: 'month' | 'year' = 'month') => mutate((d) => {
        const shop = myShopOf(d);
        if (!shop) return;
        shop.subscriptionActive = active;
        shop.paidUntil = active ? Date.now() + (period === 'year' ? 365 : 30) * DAY : undefined;
      }),
      /** Demo only (dev tools): put my shop on a plan state to see the screens. */
      demoPlan: (p: { plan?: 'legacy' | 'new'; freeUntil?: number; graceUntil?: number; paidUntil?: number; createdAt?: number }) => mutate((d) => {
        if (isOnline) return;
        const shop = myShopOf(d);
        if (shop) Object.assign(shop, p);
      }),
      exportMyData: () => {
        const s = ref.current;
        if (!s?.session.userId) return null;
        const me = s.session.userId;
        return {
          exportedAt: new Date().toISOString(),
          consentVersion: s.session.consentVersion,
          user: s.users[me],
          shop: myShopOf(s, me) || null,
          orders: Object.values(s.orders).filter((o) => o.buyerId === me || s.shops[o.shopId]?.ownerId === me),
          messages: s.messages.filter((m) => m.fromId === me || m.threadId.includes(me)),
          reviews: s.reviews.filter((r) => r.fromId === me),
        };
      },
      deleteMyAccount: async () => {
        // Online: Edge Function erases profile + auth user. Always wipe local demo state.
        await invokeFunction('delete-account');
        await signOutOnline();
        const keep = langRef.current;
        replaceState({ ...fresh(), session: { mode: 'buyer', lang: keep, introSeen: true } });
        setLangState(keep);
        return true;
      },
      signOut: () => {
        void signOutOnline();
        mutate((d) => {
          d.session.userId = undefined;
          if (!d.online) return;
          // Live app: drop the last person's private data from this phone. Shops and public reviews stay.
          d.users = {}; d.orders = {}; d.requests = {}; d.messages = []; d.bulkEnquiries = []; d.reports = []; d.feedback = [];
          d.reviews = d.reviews.filter((r) => r.by === 'buyer');
          d.session.mode = 'buyer';
        });
      },
      resetDemo: () => {
        const keep = langRef.current;
        replaceState({ ...fresh(), session: { mode: 'buyer', lang: keep, introSeen: true } });
      },

      // ----- maker shop -----
      createShop: (p: { shopName: string; ownerName: string; area: string; category: CategoryId; story: string; pincode?: string; city?: string }) => {
        // Same limits as the server: names and story have contact details hidden.
        p = { ...p, shopName: clean(p.shopName, 80) || '', ownerName: clean(p.ownerName, 60) || '', story: clean(p.story, 500) || '', area: p.area.trim().slice(0, 60) };
        const me0 = ref.current?.session.userId;
        if (!me0 || !ref.current?.users[me0] || !p.ownerName) return;
        if (myShopOf(ref.current, me0)) return; // one shop per maker; settings change it
        if (isOnline && ref.current?.online) {
          void createShopOnline(p).then((shop) => {
            if (!shop) return;
            mutate((d) => {
              const me = d.session.userId!;
              const u = d.users[me];
              if (u) { u.isMaker = true; if (!u.name) u.name = p.ownerName; if (!u.area) u.area = p.area; }
              d.shops[shop.id] = shop;
              d.session.mode = 'maker';
            });
          });
          return;
        }
        mutate((d) => {
          const me = d.session.userId;
          const u = me ? d.users[me] : undefined;
          if (!me || !u || myShopOf(d, me)) return;
          u.isMaker = true;
          if (!u.name) u.name = p.ownerName;
          if (!u.area) u.area = p.area;
          const shopId = 'shop_' + me;
          d.shops[shopId] = {
            id: shopId, ownerId: me, name: p.shopName || p.ownerName, ownerName: p.ownerName, story: p.story, area: p.area,
            pincode: p.pincode, city: p.city, state: pinState(p.pincode),
            km: 0, category: p.category, tint: tints[d.counter % tints.length], level: 'none', trusted: false, idChecked: false, bankChecked: false,
            days: [0, 1, 2, 3, 4, 5, 6], fromHour: 9, toHour: 20, capacity: 5, holiday: false, pickup: true, deliver: false,
            radiusKm: 3, deliveryCharge: 40, followers: [], createdAt: Date.now(),
            plan: Date.now() >= PLAN.cutoff ? 'new' : 'legacy',
          };
          const today = new Date();
          const r1 = uid('rq'), r2 = uid('rq');
          d.requests[r1] = {
            id: r1, buyerId: 'u_kiran', text: { en: '30 gift boxes for a baby shower', hi: 'गोद भराई के लिए 30 गिफ़्ट बॉक्स' },
            qty: '30', date: dayKey(addDays(4, today)), budget: 8000, category: 'gifts', area: { en: 'Indirapuram', hi: 'इंदिरापुरम' },
            createdAt: Date.now() - 2 * HOUR, status: 'open', quotes: [],
          };
          d.requests[r2] = {
            id: r2, buyerId: 'u_neha', text: { en: 'Birthday cake, 2 kg, jungle theme', hi: 'बर्थडे केक, 2 किलो, जंगल थीम' },
            qty: '1', date: dayKey(addDays(3, today)), category: 'cakes', area: { en: 'Vaishali', hi: 'वैशाली' },
            createdAt: Date.now() - 5 * HOUR, status: 'open', quotes: [],
          };
        });
      },
      updateShop: (patch: Partial<Shop>) => mutate((d) => {
        const shop = myShopOf(d);
        if (!shop) return;
        const safe: Partial<Shop> = {};
        for (const k of SHOP_EDITABLE) if (k in patch) (safe as any)[k] = patch[k];
        // Same ranges as the server (005): anything outside is left as it was.
        const whole = (n: unknown, lo: number, hi: number) => Number.isInteger(n) && (n as number) >= lo && (n as number) <= hi;
        if ('capacity' in safe && !whole(safe.capacity, 1, 50)) delete safe.capacity;
        if ('deliveryCharge' in safe && !whole(safe.deliveryCharge, 0, 500)) delete safe.deliveryCharge;
        if ('radiusKm' in safe && !whole(safe.radiusKm, 1, 20)) delete safe.radiusKm;
        if ('fromHour' in safe && !whole(safe.fromHour, 0, 23)) delete safe.fromHour;
        if ('toHour' in safe && !whole(safe.toHour, 1, 24)) delete safe.toHour;
        if ('days' in safe) {
          const days = Array.isArray(safe.days) ? [...new Set(safe.days.filter((x) => whole(x, 0, 6)))].sort() : [];
          if (days.length) safe.days = days; else delete safe.days;
        }
        if ('name' in safe) { const nm = clean(safe.name as string, 80); if (nm) safe.name = nm; else delete safe.name; }
        // A new FSSAI number has to be checked again (same as the server, 020).
        if ('fssai' in safe && safe.fssai !== shop.fssai) shop.fssaiChecked = false;
        if ('story' in safe) safe.story = clean(safe.story as string, 500) || '';
        if ('pickupAddress' in safe) safe.pickupAddress = (safe.pickupAddress as string | undefined)?.trim().slice(0, 300) || undefined;
        if ('fssai' in safe && safe.fssai && !/^\d{14}$/.test(safe.fssai)) delete safe.fssai;
        if ('upiVpa' in safe && safe.upiVpa && !/^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(safe.upiVpa)) delete safe.upiVpa;
        if ('pincode' in safe) {
          if (safe.pincode && isPincode(safe.pincode)) { safe.city = placeOf(safe.pincode); safe.state = pinState(safe.pincode); } else delete safe.pincode;
        }
        // A new UPI ID has to be checked again (021).
        if ('upiVpa' in safe && safe.upiVpa !== shop.upiVpa) shop.upiChecked = false;
        Object.assign(shop, safe);
        if (d.online) void updateShopOnline(shop.id, safe);
      }),
      saveBasic: (selfie: string, workspace: string) => mutate((d) => {
        const shop = myShopOf(d);
        if (!shop) return;
        shop.selfie = selfie;
        shop.workspace = workspace;
        if (shop.level === 'none') shop.level = 'basic';
        if (d.online) void saveBasicOnline(shop.id, selfie, workspace);
      }),
      /** Demo stand-in for the DigiLocker / KYC provider check. Online: flags stay admin/provider-owned. */
      checkId: () => mutate((d) => {
        if (d.online) return;
        const shop = myShopOf(d);
        if (!shop) return;
        shop.idChecked = true;
        if (shop.bankChecked && shop.level === 'basic') shop.level = 'pending';
      }),
      /** Mirror of the server's kyc_to_shop (018) on this device's copy of the shop. */
      kycSync: (shopId: string, k: Kyc) => mutate((d) => {
        const shop = d.shops[shopId];
        if (!shop) return;
        const inn = (x: KycStatus) => x === 'submitted' || x === 'verified';
        const allIn = inn(k.aadhaarStatus) && inn(k.panStatus) && inn(k.bankStatus);
        shop.idChecked = k.aadhaarStatus === 'verified';
        shop.panChecked = k.panStatus === 'verified';
        shop.bankChecked = k.bankStatus === 'verified';
        // Test version: photos are optional, so testers aren't asked for a selfie.
        if ((shop.level === 'basic' || (testSite && !d.online && shop.level === 'none')) && allIn) {
          shop.level = 'pending';
          // Test version: nobody from Aangan is there to check, so the sample team approves after a moment.
          if (testSite && !d.online) {
            const all = { aadhaarStatus: 'verified', panStatus: 'verified', bankStatus: 'verified' } as const;
            setTimeout(() => {
              void staffSetKyc(shopId, all).then(() => mutate((x) => {
                const sh = x.shops[shopId];
                if (!sh || sh.level !== 'pending') return;
                sh.idChecked = true; sh.panChecked = true; sh.bankChecked = true; sh.level = 'verified';
                welcomeOrder(x, shopId);
              }));
            }, 5000);
          }
        } else if (shop.level === 'pending' && !allIn) shop.level = 'basic';
      }),
      /** Demo stand-in for the ₹1 bank account check. */
      checkBank: () => mutate((d) => {
        if (d.online) return;
        const shop = myShopOf(d);
        if (!shop) return;
        shop.bankChecked = true;
        if (shop.idChecked && shop.level === 'basic') shop.level = 'pending';
      }),

      saveProduct: (p: {
        id?: string; name: string; price: number; unit?: string; description?: string; noticeDays: number; photo?: string;
        titleEn?: string; titleHi?: string; descriptionEn?: string; descriptionHi?: string; isEggless?: boolean; leadTimeHours?: number;
      }) => {
        if (!(p.titleEn ?? p.name).trim() || !okPrice(p.price)) return;
        if (!Number.isInteger(p.noticeDays) || p.noticeDays < 0 || p.noticeDays > 30) return;
        if (p.leadTimeHours != null && (!Number.isInteger(p.leadTimeHours) || p.leadTimeHours < 0 || p.leadTimeHours > 720)) return;
        p = { ...p, name: clean(p.name, 120) || '', titleEn: p.titleEn === undefined ? undefined : clean(p.titleEn, 120), titleHi: p.titleHi === undefined ? undefined : clean(p.titleHi, 120) };
        if (!(p.titleEn ?? p.name).trim()) return;
        const applyLocal = (d: State, shopId: string, pid: string) => {
          const titleEn = (p.titleEn ?? p.name).trim();
          const titleHi = (p.titleHi ?? '').trim();
          const name: LText = titleHi ? { en: titleEn, hi: titleHi } : titleEn;
          const dEn = (p.descriptionEn ?? p.description ?? '').trim();
          const dHi = (p.descriptionHi ?? '').trim();
          const description: LText | undefined = dEn || dHi ? (dHi ? { en: dEn, hi: dHi } : dEn) : undefined;
          const leadTimeHours = p.leadTimeHours ?? p.noticeDays * 24;
          const noticeDays = p.leadTimeHours != null ? Math.max(0, Math.ceil(p.leadTimeHours / 24)) : p.noticeDays;
          const extra = { name, price: p.price, unit: p.unit, description, noticeDays, photo: p.photo, titleEn, titleHi: titleHi || undefined, descriptionEn: dEn || undefined, descriptionHi: dHi || undefined, isEggless: !!p.isEggless, leadTimeHours };
          if (p.id && d.products[p.id]) Object.assign(d.products[p.id], extra);
          else d.products[pid] = { id: pid, shopId, tint: tints[d.counter % tints.length], available: true, createdAt: Date.now(), ...extra };
        };
        if (isOnline && ref.current?.online) {
          const shop = myShopOf(ref.current);
          if (!shop) return;
          void saveProductOnline(shop.id, p).then((prod) => {
            if (!prod) return;
            mutate((d) => { d.products[prod.id] = prod; });
          });
          return;
        }
        mutate((d) => {
          const shop = myShopOf(d);
          if (!shop) return;
          if (p.id && d.products[p.id] && d.products[p.id].shopId !== shop.id) return;
          const pid = p.id || id(d, 'p');
          applyLocal(d, shop.id, pid);
        });
      },
      toggleProduct: (pid: string) => mutate((d) => {
        const p = d.products[pid];
        if (!p || p.shopId !== myShopOf(d)?.id) return;
        p.available = !p.available;
        if (d.online) {
          void import('./supabase').then(({ supabase }) => {
            void supabase?.from('products').update({ available: p.available }).eq('id', pid);
          });
        }
      }),
      deleteProduct: (pid: string) => mutate((d) => {
        if (d.products[pid]?.shopId !== myShopOf(d)?.id) return;
        delete d.products[pid];
        if (d.online) {
          void import('./supabase').then(({ supabase }) => {
            void supabase?.from('products').delete().eq('id', pid);
          });
        }
      }),

      // ----- orders -----
      placeOrder: (p: { shopId: string; items: OrderItem[]; date: string; slot: Order['slot']; mode: Order['mode']; address?: string; note?: string }) => {
        if (p.note) p = { ...p, note: clean(p.note, MAX_NOTE) };
        const snap = ref.current;
        if (!snap) return null;
        const me = snap.session.userId;
        const shop = snap.shops[p.shopId];
        if (!me || !shop) return null;
        const priced = catalogItems(snap, shop, p.items);
        if (!priced) return null;
        const fee = p.mode === 'delivery' ? shop.deliveryCharge : 0;
        const sum = priced.items.reduce((a, i) => a + i.price * i.qty, 0);

        if (snap.online && isOnline) {
          let provisional: string | null = null;
          mutate((d) => {
            provisional = insertCheckedOrder(d, {
              buyerId: me, shopId: p.shopId, items: priced.items, date: p.date, slot: p.slot, mode: p.mode,
              address: p.address, note: p.note, noticeDays: priced.notice,
            });
          });
          if (!provisional) return null;
          settle(provisional, placeOrderOnline({
            shopId: p.shopId, items: priced.items, date: p.date, slot: p.slot, mode: p.mode,
            address: p.address, note: p.note, deliveryCharge: fee, total: sum + fee,
          }));
          return provisional;
        }

        let newId: string | null = null;
        mutate((d) => {
          newId = insertCheckedOrder(d, {
            buyerId: me, shopId: p.shopId, items: priced.items, date: p.date, slot: p.slot, mode: p.mode,
            address: p.address, note: p.note, noticeDays: priced.notice,
          });
        });
        if (!newId) return null;
        const placedId = newId;
        later(3500, (d) => {
          const o = d.orders[placedId];
          if (o && o.status === 'placed' && d.shops[o.shopId]?.demo) {
            setStatus(o, 'accepted');
            say(d, o.id, d.shops[o.shopId].ownerId, langRef.current === 'hi' ? 'धन्यवाद! आपका ऑर्डर पक्का है।' : 'Thank you! Your order is confirmed.');
          }
        });
        return newId;
      },
      placeFromSlip: (p: { threadId: string; messageId: string; date?: string; slot: Order['slot']; mode: Order['mode']; address?: string; note?: string }) => {
        let newId: string | null = null;
        mutate((d) => {
          const me = d.session.userId;
          const msg = d.messages.find((m) => m.id === p.messageId && m.threadId === p.threadId);
          if (!me || !msg?.slip || !canSeeThread(d, p.threadId, me)) return;
          const order = d.orders[p.threadId];
          const shopId = order ? order.shopId : p.threadId.split(':')[1];
          const shop = shopId ? d.shops[shopId] : undefined;
          if (!shop || msg.fromId !== shop.ownerId || !okPrice(msg.slip.price)) return;
          const slip = msg.slip;
          // The maker's price is for their ready-by date; an earlier day would skip their preparation time.
          if (p.date && p.date !== slip.readyBy) return;
          const items: OrderItem[] = [{ name: slip.item, price: slip.price, qty: 1 }];
          const note = [p.note, slip.eggless ? 'Eggless' : ''].filter(Boolean).join(' · ') || undefined;
          newId = insertCheckedOrder(d, {
            buyerId: me, shopId: shop.id, items, date: p.date || slip.readyBy, slot: p.slot, mode: p.mode,
            address: p.address, note, noticeDays: 0, fromSlipId: msg.id,
          });
        });
        if (newId && ref.current?.online && isOnline) settle(newId, placeFromSlipOnline(p.messageId, p));
        return newId;
      },
      createManualOrder: (p: { guestName: string; items: OrderItem[]; date: string; slot: Order['slot']; mode: Order['mode']; note?: string }) => {
        let newId: string | null = null;
        mutate((d) => {
          const me = d.session.userId;
          const shop = myShopOf(d, me);
          const guest = clean(p.guestName, 60) || '';
          // Same checks as the server (005): 1–20 items, whole-rupee prices, 1–99 each, a date from yesterday on.
          const okItems = p.items.length >= 1 && p.items.length <= 20 && p.items.every((i) => okPrice(i.price) && Number.isInteger(i.qty) && i.qty >= 1 && i.qty <= MAX_QTY);
          const when = parseDayKey(p.date);
          if (!me || !shop || !guest || !okItems || !when || dayKey(when) < dayKey(addDays(-1))) return;
          p = { ...p, guestName: guest, note: clean(p.note, MAX_NOTE), items: p.items.map((i) => ({ name: typeof i.name === 'string' ? clean(i.name, 120) || 'Item' : i.name, price: i.price, qty: i.qty })) };
          const guestId = id(d, 'u');
          d.users[guestId] = { id: guestId, phone: '', name: p.guestName.trim(), area: tx(shop.area, 'en'), isMaker: false, createdAt: Date.now() };
          newId = insertCheckedOrder(d, {
            buyerId: guestId, shopId: shop.id, items: p.items, date: p.date, slot: p.slot, mode: p.mode,
            note: p.note, noticeDays: 0, guestName: p.guestName.trim(),
          });
          if (newId) {
            d.orders[newId].status = 'accepted';
            d.orders[newId].history.push({ status: 'accepted', at: Date.now() });
          }
        });
        if (newId && ref.current?.online && isOnline) settle(newId, createManualOrderOnline(p));
        return newId;
      },
      postBulkEnquiry: (p: { org: string; qty: string; date: string; note: string }) => {
        const me = ref.current?.session.userId;
        if (!me || !p.org.trim()) return;
        const area = ref.current?.session.cluster || ref.current?.users[me]?.area || '';
        if (ref.current?.online && isOnline) {
          void postBulkOnline({ org: p.org.trim(), qty: p.qty.trim(), date: p.date, note: p.note.trim(), area }).then((row) => {
            if (!row) return;
            mutate((d) => {
              if (!d.bulkEnquiries.some((b) => b.id === row.id)) d.bulkEnquiries.unshift(row);
            });
          });
          return;
        }
        mutate((d) => {
          d.bulkEnquiries.push({
            id: id(d, 'be'), fromId: me, org: p.org.trim(), qty: p.qty.trim(), date: p.date,
            note: p.note.trim(), area, status: 'new', createdAt: Date.now(),
          });
        });
      },
      refreshMyBulk: async () => {
        if (!isOnline || !ref.current?.online) return;
        const rows = await fetchMyBulk();
        mutate((d) => { d.bulkEnquiries = rows; });
      },
      setOrderStatus: (orderId: string, status: OrderStatus) => mutate((d) => {
        const o = d.orders[orderId];
        const me = d.session.userId;
        if (!o || !me) return;
        const shop = d.shops[o.shopId];
        if (!allowedStatus(o, shop, me, status)) return;
        setStatus(o, status);
        if (!d.online) refreshPlan(d, o.shopId);
        if (d.online) void setOrderStatusOnline(orderId, status);
        if (status === 'delivered' && d.users[o.buyerId]?.demo) {
          setTimeout(() => mutate((x) => {
            const oo = x.orders[orderId];
            if (oo && oo.status === 'delivered') {
              setStatus(oo, 'completed');
              refreshPlan(x, oo.shopId);
              x.reviews.push({ id: id(x, 'r'), orderId, fromId: oo.buyerId, toId: oo.shopId, by: 'buyer', stars: 5, tags: ['taste', 'onTime'], comment: { en: 'Lovely, thank you!', hi: 'बहुत बढ़िया, धन्यवाद!' }, at: Date.now() });
            }
          }), 3000);
        }
      }),
      /** Demo only: move a sample maker's order to the next step. */
      demoNext: (orderId: string) => mutate((d) => {
        const o = d.orders[orderId];
        if (!o || !d.shops[o.shopId]?.demo) return;
        const next: Partial<Record<OrderStatus, OrderStatus>> = { placed: 'accepted', accepted: 'making', making: 'ready', ready: 'delivered' };
        const n = next[o.status];
        if (n) setStatus(o, n);
      }),

      // ----- requests and quotes -----
      postRequest: (p: { text: string; qty?: string; date: string; budget?: number; category: CategoryId }) => {
        p = { ...p, text: clean(p.text, MAX_NOTE) || '', qty: p.qty?.replace(/\D/g, '').slice(0, 5) || undefined };
        if (!p.text || !notPast(p.date) || (p.budget !== undefined && !okPrice(p.budget))) return null;
        const u = ref.current?.session.userId ? ref.current.users[ref.current.session.userId] : undefined;
        if (!u) return null;
        if (ref.current?.online && isOnline) {
          const tempId = uid('rq');
          mutate((d) => {
            d.requests[tempId] = { id: tempId, buyerId: u.id, text: p.text, qty: p.qty, date: p.date, budget: p.budget, category: p.category, area: u.area || '', createdAt: Date.now(), status: 'open', quotes: [] };
          });
          void postRequestOnline({ ...p, area: u.area || ref.current.session.cluster || '' }).then((rid) => {
            if (!rid) return;
            mutate((d) => {
              const local = d.requests[tempId];
              if (local) {
                idAlias.set(tempId, rid);
                delete d.requests[tempId];
                d.requests[rid] = { ...local, id: rid };
              }
            });
          });
          return tempId;
        }
        const rid = uid('rq');
        mutate((d) => {
          d.counter++;
          d.requests[rid] = { id: rid, buyerId: u.id, text: p.text, qty: p.qty, date: p.date, budget: p.budget, category: p.category, area: u.area || '', createdAt: Date.now(), status: 'open', quotes: [] };
        });
        const sample = (shopId: string, factor: number, en: string, hi: string, ms: number) => later(ms, (d) => {
          const r = d.requests[rid];
          if (!r || r.status !== 'open') return;
          const base = r.budget || 1000;
          r.quotes.push({ id: id(d, 'q'), shopId, price: Math.round((base * factor) / 10) * 10, note: { en, hi }, readyBy: r.date, createdAt: Date.now() });
        });
        // Sample prices come from sample makers of the same type, so a meal request never gets cake prices.
        const snapNow = ref.current;
        const open = snapNow ? Object.values(snapNow.shops).filter((x) => x.demo && canTakeOrders(x)) : [];
        const food = FOOD.includes(p.category);
        // Same type first; for food, other home cooks next (a tiffin maker can quote for rajma chawal).
        const fits = [...open.filter((x) => x.category === p.category), ...(food ? open.filter((x) => x.category !== p.category && FOOD.includes(x.category) && !(p.category === 'meals' && x.category === 'cakes')) : [])].slice(0, 2);
        fits.forEach((x, i) => sample(x.id, i ? 1.0 : 0.9, 'Happy to make this. I’ll send photos before it’s ready.', 'ख़ुशी से बनाऊँगी। तैयार होने से पहले फ़ोटो भेजूँगी।', 2500 + i * 2000));
        return rid;
      },
      sendQuote: (requestId: string, q: { price: number; note: string; readyBy: string }) => mutate((d) => {
        q = { ...q, note: clean(q.note, MAX_NOTE) || '' };
        const r = d.requests[requestId];
        const shop = myShopOf(d);
        if (!r || !shop || !canTakeOrders(shop) || r.status !== 'open' || r.buyerId === shop.ownerId || !okPrice(q.price) || !notPast(q.readyBy)) return;
        // Keep the old price when it changes, so the buyer is told it moved.
        const before = r.quotes.find((x) => x.shopId === shop.id);
        const prevPrice = before && before.price !== q.price ? before.price : before?.prevPrice;
        r.quotes = r.quotes.filter((x) => x.shopId !== shop.id);
        const local = { id: id(d, 'q'), shopId: shop.id, price: q.price, note: q.note, readyBy: q.readyBy, createdAt: Date.now(), prevPrice };
        r.quotes.push(local);
        if (d.online) {
          // TODO: the server quotes table has no prev_price column yet, so online only this device
          // keeps the old price; the buyer's phone won't see "Price changed" until it does.
          void sendQuoteOnline(requestId, shop.id, q).then((remote) => {
            mutate((x) => {
              const rr = x.requests[requestId];
              if (!rr) return;
              rr.quotes = rr.quotes.filter((qq) => qq.shopId !== shop.id);
              if (remote) rr.quotes.push({ ...remote, prevPrice });
            });
          });
        }
      }),
      acceptQuote: (requestId: string, quoteId: string, how?: { slot: Order['slot']; mode: Order['mode']; address?: string }) => {
        const oid = uid('o');
        let created = false;
        mutate((d) => {
          const me = d.session.userId;
          const r = d.requests[requestId];
          const q = r?.quotes.find((x) => x.id === quoteId);
          if (!me || !r || !q || r.status !== 'open' || r.buyerId !== me) return;
          const shop = d.shops[q.shopId];
          if (!shop || !takesOrdersHere(shop)) return;
          const when = parseDayKey(q.readyBy);
          if (!when || !openOn(d, shop, when)) return;
          // The buyer's choice of time and pickup or delivery, within what the shop offers.
          const slot = how?.slot ?? 'evening';
          const mode = how?.mode ?? (shop.pickup === false ? 'delivery' : 'pickup');
          if (slotPassed(q.readyBy, slot)) return;
          if (mode === 'delivery' && (!shop.deliver || !how?.address?.trim())) return;
          if (mode === 'pickup' && shop.pickup === false) return;
          const fee = mode === 'delivery' ? shop.deliveryCharge : 0;
          d.counter++;
          d.orders[oid] = {
            id: oid, no: 'AG-' + (d.counter + 1000), buyerId: r.buyerId, shopId: q.shopId, items: [{ name: withQty(r.text, r.qty), price: q.price, qty: 1 }],
            date: q.readyBy, slot, mode, address: mode === 'delivery' ? clean(how?.address, 300) : undefined, deliveryCharge: fee, total: q.price + fee, status: 'accepted',
            history: [{ status: 'placed', at: Date.now() }, { status: 'accepted', at: Date.now() }], createdAt: Date.now(), requestId,
            payOnHandover: payOnHandoverFor(d, shop, q.price + fee),
          };
          r.status = 'accepted';
          r.acceptedQuoteId = quoteId;
          r.orderId = oid;
          created = true;
        });
        if (created && ref.current?.online && isOnline) {
          const o = ref.current?.orders[oid];
          settle(oid, acceptQuoteOnline(requestId, quoteId, o ? { slot: o.slot, mode: o.mode, address: o.address } : how), (d, newId) => {
            const r = d.requests[requestId];
            if (!r) return;
            if (newId) r.orderId = newId;
            else { r.status = 'open'; r.acceptedQuoteId = undefined; r.orderId = undefined; }
          });
        }
        return created ? oid : null;
      },
      closeRequest: (requestId: string) => mutate((d) => {
        const r = d.requests[requestId];
        if (!r || r.buyerId !== d.session.userId || r.status !== 'open') return;
        r.status = 'closed';
        if (d.online) void closeRequestOnline(requestId);
      }),

      // ----- chat -----
      /** Food is ask-only: the buyer can hand their own number to the food maker to arrange it directly. */
      shareMyNumber: (threadId: string) => {
        const st = ref.current;
        const me = st?.session.userId;
        if (!st || !me || !threadId.startsWith('ask:')) return false;
        const [, shopId, buyerId] = threadId.split(':');
        const shop = st.shops[shopId];
        const phone = st.users[me]?.phone;
        if (buyerId !== me || !shop || !foodAskOnly(shop) || !phone) return false;
        if (st.messages.some((m) => m.threadId === threadId && m.sharedNumber && m.fromId === me)) return true;
        const localId = uid('m');
        mutate((d) => {
          d.messages.push({ id: localId, threadId, fromId: me, text: '+91 ' + phone.replace(/^\+?91/, ''), hidden: false, at: Date.now(), sharedNumber: true });
        });
        if (st.online && isOnline) {
          void shareMyNumberOnline(threadId).then((remote) => {
            mutate((d) => {
              const i = d.messages.findIndex((x) => x.id === localId);
              if (i < 0) return;
              if (remote) d.messages[i] = { ...remote, sharedNumber: true };
              else d.messages.splice(i, 1);
            });
          });
        }
        return true;
      },
      sendMessage: (threadId: string, text: string) => {
        const m = maskContact(text.trim().slice(0, MAX_TEXT));
        if (!m.text) return false;
        const me = ref.current?.session.userId;
        if (!me || !ref.current || !canSeeThread(ref.current, threadId, me)) return false;
        const localId = uid('m');
        mutate((d) => {
          if (!d.session.userId || !canSeeThread(d, threadId, d.session.userId)) return;
          d.messages.push({ id: localId, threadId, fromId: d.session.userId, text: m.text, hidden: m.hidden, at: Date.now() });
        });
        if (ref.current.online && isOnline) {
          void sendMessageOnline(threadId, m.text, m.hidden).then((remote) => {
            if (!remote) return;
            mutate((d) => {
              const i = d.messages.findIndex((x) => x.id === localId);
              if (i >= 0) d.messages[i] = remote;
              else if (!d.messages.some((x) => x.id === remote.id)) d.messages.push(remote);
            });
          });
          return m.hidden;
        }
        later(2500, (d) => {
          const shopId = threadId.startsWith('ask:') ? threadId.split(':')[1] : d.orders[threadId]?.shopId;
          const shop = shopId ? d.shops[shopId] : undefined;
          if (!shop?.demo) return;
          const thread = d.messages.filter((x) => x.threadId === threadId);
          const last = thread[thread.length - 1];
          if (!last || last.fromId === shop.ownerId) return;
          // A sample maker answers a first question with a price, so testers can carry the ask through to an order.
          if (threadId.startsWith('ask:') && !thread.some((x) => x.slip)) {
            const asked = (thread.find((x) => x.fromId !== shop.ownerId)?.text || '').toLowerCase();
            const mine = Object.values(d.products).filter((x) => x.shopId === shop.id);
            const nm = (x: { name: string | { en: string; hi: string } }) => (typeof x.name === 'string' ? { en: x.name, hi: x.name } : x.name);
            const p = mine.find((x) => asked.includes(nm(x).en.toLowerCase()) || (!!nm(x).hi && asked.includes(nm(x).hi))) || mine[0];
            if (p) {
              const pn = nm(p);
              const ready = new Date(); ready.setDate(ready.getDate() + Math.max(1, p.noticeDays));
              const hi = langRef.current === 'hi';
              say(d, threadId, shop.ownerId, hi ? 'जी, बन जाएगा। मेरा दाम नीचे है, ठीक लगे तो ऑर्डर कर दीजिए।' : 'Yes, I can make this. Here’s my price; order it if it suits you.');
              d.messages.push({ id: id(d, 'm'), threadId, fromId: shop.ownerId, text: hi ? (pn.hi || pn.en) : pn.en, hidden: false, at: Date.now(),
                slip: { item: hi ? (pn.hi || pn.en) : pn.en, price: p.price, eggless: p.isEggless, readyBy: dayKey(ready) } });
              return;
            }
          }
          say(d, threadId, shop.ownerId, langRef.current === 'hi' ? 'जी, ज़रूर। बताइए और क्या चाहिए?' : 'Yes, of course. Anything else you need?');
        });
        return m.hidden;
      },
      sendSlip: (threadId: string, slip: OrderSlip) => {
        const me = ref.current?.session.userId;
        if (!me || !ref.current || !canSeeThread(ref.current, threadId, me)) return false;
        if (!slip.item.trim() || !okPrice(slip.price) || !notPast(slip.readyBy)) return false;
        const sid = threadId.startsWith('ask:') ? threadId.split(':')[1] : ref.current.orders[threadId]?.shopId;
        if (!sid || ref.current.shops[sid]?.ownerId !== me) return false;
        mutate((d) => {
          if (!d.session.userId || !canSeeThread(d, threadId, d.session.userId)) return;
          d.messages.push({
            id: id(d, 'm'), threadId, fromId: d.session.userId,
            text: clean(slip.item, 200)!, hidden: false, at: Date.now(), slip: { ...slip, item: clean(slip.item, 200)! },
          });
          delete d.typing[threadId];
        });
        if (ref.current.online && isOnline) {
          void sendSlipOnline(threadId, { ...slip, item: slip.item.trim() }).then((remote) => mutate((d) => {
            const i = d.messages.findIndex((x) => x.threadId === threadId && x.slip && x.fromId === me && !x.id.includes('-'));
            if (i >= 0) d.messages.splice(i, 1);
            if (remote) d.messages.push(remote);
          }));
        }
        return true;
      },
      setTyping: (threadId: string, on: boolean) => {
        const me = ref.current?.session.userId;
        if (!me || !ref.current || !canSeeThread(ref.current, threadId, me)) return;
        mutate((d) => {
          if (on) d.typing[threadId] = { fromId: me, until: Date.now() + 4000 };
          else if (d.typing[threadId]?.fromId === me) delete d.typing[threadId];
        });
      },
      setRemoteTyping: (threadId: string, fromId: string, on: boolean) => mutate((d) => {
        if (on) d.typing[threadId] = { fromId, until: Date.now() + 4000 };
        else if (d.typing[threadId]?.fromId === fromId) delete d.typing[threadId];
      }),

      // ----- reviews, reports, feedback -----
      submitReview: (orderId: string, p: { stars: number; tags: string[]; comment?: string }) => mutate((d) => {
        const o = d.orders[orderId];
        const me = d.session.userId;
        if (!o || !me || !canRate(o) || !Number.isInteger(p.stars) || p.stars < 1 || p.stars > 5) return;
        p = { ...p, comment: clean(p.comment, MAX_NOTE), tags: p.tags.slice(0, 6) };
        const byMaker = d.shops[o.shopId]?.ownerId === me;
        const byBuyer = o.buyerId === me;
        if (!byMaker && !byBuyer) return;
        if (d.reviews.some((r) => r.orderId === orderId && r.fromId === me)) return;
        const toId = byMaker ? o.buyerId : o.shopId;
        const by = byMaker ? 'maker' as const : 'buyer' as const;
        d.reviews.push({ id: id(d, 'r'), orderId, fromId: me, toId, by, stars: p.stars, tags: p.tags, comment: p.comment, at: Date.now() });
        if (d.online) void submitReviewOnline(orderId, { toId, by, stars: p.stars, tags: p.tags, comment: p.comment });
        if (!byMaker && d.shops[o.shopId]?.demo) {
          d.reviews.push({ id: id(d, 'r'), orderId, fromId: d.shops[o.shopId].ownerId, toId: o.buyerId, by: 'maker', stars: 5, tags: ['onTime', 'polite'], at: Date.now() });
        }
      }),
      replyReview: (reviewId: string, text: string) => mutate((d) => {
        const r = d.reviews.find((x) => x.id === reviewId);
        const shop = myShopOf(d);
        if (!r || !shop || r.by !== 'buyer' || r.toId !== shop.id || !text.trim()) return;
        r.reply = clean(text, MAX_NOTE);
        if (d.online) void replyReviewOnline(reviewId, r.reply!);
      }),
      /** Files a complaint and gives back its number, e.g. AG-C-1042 (null if it couldn't be sent). */
      report: async (p: Omit<Report, 'id' | 'byId' | 'at' | 'status' | 'no'>): Promise<string | null> => {
        const online = !!ref.current?.online;
        let rid = '';
        let no: number | null = null;
        mutate((d) => {
          rid = id(d, 'rp');
          no = online ? null : 1001 + d.reports.length;
          d.reports.push({ ...p, id: rid, byId: d.session.userId || 'guest', at: Date.now(), status: 'open', no: no ?? undefined });
        });
        if (online) {
          no = await reportOnline(p);
          if (no != null) { const n = no; mutate((d) => { const r = d.reports.find((x) => x.id === rid); if (r) r.no = n; }); }
        }
        return no != null ? `AG-C-${no}` : null;
      },
      /** Buyer: the 12-digit UPI reference (UTR) after paying. The order is "Paid" only when the maker confirms. */
      setUtr: async (orderId: string, utr: string): Promise<boolean> => {
        const st = ref.current;
        const o = st?.orders[orderId];
        const v = utr.replace(/\s/g, '');
        if (!st || !o || o.buyerId !== st.session.userId || !isUtr(v) || !canPayNow(o) || o.paidAt) return false;
        if (st.online) { if (!(await setOrderUtrOnline(orderId, v))) return false; }
        mutate((d) => { const x = d.orders[orderId]; if (x) x.utr = v; });
        return true;
      },
      /** Maker: "I've received ₹X". Only the shop owner. */
      confirmPaid: (orderId: string) => mutate((d) => {
        const o = d.orders[orderId];
        const shop = o ? d.shops[o.shopId] : undefined;
        if (!o || !shop || shop.ownerId !== d.session.userId || o.paidAt) return;
        if (!['accepted', 'making', 'ready', 'delivered', 'completed'].includes(o.status)) return;
        o.paidAt = Date.now();
        if (d.online) void confirmPaidOnline(orderId);
      }),
      sendFeedback: (p: Omit<Feedback, 'id' | 'byId' | 'at'>) => mutate((d) => {
        d.feedback.push({ ...p, id: id(d, 'f'), byId: d.session.userId || 'guest', at: Date.now() });
        if (d.online) void feedbackOnline(p);
        if (p.kind === 'checkin') d.session.checkinDone = true;
      }),
      skipCheckin: () => mutate((d) => { d.session.checkinDone = true; }),
      toggleFollow: (shopId: string) => mutate((d) => {
        const s = d.shops[shopId];
        const me = d.session.userId;
        if (!s || !me) return;
        const following = !s.followers.includes(me);
        s.followers = following ? [...s.followers, me] : s.followers.filter((x) => x !== me);
        s.followerCount = Math.max(0, (s.followerCount ?? s.followers.length - (following ? 1 : -1)) + (following ? 1 : -1));
        if (d.online) void toggleFollowOnline(shopId, me, following);
      }),

      // ----- admin -----
      approveShop: (shopId: string) => mutate((d) => {
        const me = d.session.userId ? d.users[d.session.userId] : null;
        if (!isAdminUser(me)) return;
        const s = d.shops[shopId];
        if (!s) return;
        s.level = 'verified';
        if (d.online) { void staffUpdateShop(shopId, { level: 'verified' }); return; }
        welcomeOrder(d, shopId);
      }),
      sendBack: (shopId: string) => mutate((d) => {
        const me = d.session.userId ? d.users[d.session.userId] : null;
        if (!isAdminUser(me)) return;
        const s = d.shops[shopId];
        if (s) { s.level = 'basic'; s.idChecked = false; s.bankChecked = false; s.panChecked = false; }
        if (d.online) void staffUpdateShop(shopId, { level: 'basic', id_checked: false, bank_checked: false, pan_checked: false });
      }),
      /** Staff: the FSSAI number was checked on FoSCoS and matches the maker. */
      setFssaiChecked: (shopId: string, v: boolean) => mutate((d) => {
        const me = d.session.userId ? d.users[d.session.userId] : null;
        if (!isAdminUser(me)) return;
        const s = d.shops[shopId]; if (!s || !s.fssai) return;
        s.fssaiChecked = v;
        if (d.online) void staffUpdateShop(shopId, { fssai_checked: v });
      }),
      /** Staff: the name on the UPI ID matches the maker's checked bank account. */
      setUpiChecked: (shopId: string, v: boolean) => mutate((d) => {
        const me = d.session.userId ? d.users[d.session.userId] : null;
        if (!isAdminUser(me)) return;
        const s = d.shops[shopId]; if (!s || !s.upiVpa) return;
        s.upiChecked = v;
        if (d.online) void staffUpdateShop(shopId, { upi_checked: v });
      }),
      setTrusted: (shopId: string, v: boolean) => mutate((d) => {
        const me = d.session.userId ? d.users[d.session.userId] : null;
        if (!isAdminUser(me)) return;
        const s = d.shops[shopId]; if (s) s.trusted = v;
        if (d.online) void staffUpdateShop(shopId, { trusted: v });
      }),
      setSuspended: (shopId: string, v: boolean) => mutate((d) => {
        const me = d.session.userId ? d.users[d.session.userId] : null;
        if (!isAdminUser(me)) return;
        const s = d.shops[shopId]; if (s) s.suspended = v;
        if (d.online) void staffUpdateShop(shopId, { suspended: v });
      }),
      resolveReport: (reportId: string) => mutate((d) => {
        const me = d.session.userId ? d.users[d.session.userId] : null;
        if (!isAdminUser(me)) return;
        const r = d.reports.find((x) => x.id === reportId); if (r) r.status = 'resolved';
        if (d.online) void staffResolveReport(reportId);
      }),
    };
  }, [mutate, later, setLang, replaceState]);

  const langValue = useMemo(() => ({ lang, setLang }), [lang, setLang]);

  // Dev web only: lets the fake-user tests (e2e/fake-users.spec.ts) act as many people on one store.
  useEffect(() => {
    if (__DEV__ && typeof window !== 'undefined') (window as any).__aangan = { state: () => ref.current, actions };
  }, [actions]);

  return { state, actions, langValue };
}

/** Orders nobody answered within a few hours are closed, so buyers aren't left waiting. */
function sweep(s: State): State {
  const now = Date.now();
  let changed = false;
  for (const o of Object.values(s.orders)) {
    if (o.status === 'placed' && now - o.createdAt > AUTO_DECLINE_HOURS * HOUR) {
      o.status = 'expired';
      o.history.push({ status: 'expired', at: now });
      changed = true;
    }
  }
  for (const [k, v] of Object.entries(s.typing || {})) {
    if (!v || v.until < now) {
      delete s.typing[k];
      changed = true;
    }
  }
  return changed ? { ...s } : s;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const v = useStoreValue();
  // Store and language are separate contexts: a language tap must not rebuild the whole app state tree.
  const store = useMemo(() => ({ state: v.state, actions: v.actions }), [v.state, v.actions]);
  return (
    <StoreCtx.Provider value={store}>
      <LangCtx.Provider value={v.langValue}>{children}</LangCtx.Provider>
    </StoreCtx.Provider>
  );
}

export function useStore() {
  const v = useContext(StoreCtx);
  if (!v || !v.state) throw new Error('Store not ready');
  return { state: v.state, actions: v.actions };
}

export function useLang() {
  const v = useContext(LangCtx);
  if (!v) throw new Error('Store not ready');
  return v;
}

export function useStoreReady() {
  const v = useContext(StoreCtx);
  return !!v?.state;
}

export function useMe() {
  const { state } = useStore();
  const me = state.session.userId ? state.users[state.session.userId] : undefined;
  const myShop = me ? myShopOf(state, me.id) : undefined;
  return { me, myShop };
}

export type { BuyerRequest, Message, Order, Product, Review, Shop };
