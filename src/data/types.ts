export type Lang = 'en' | 'hi';
export type Mode = 'buyer' | 'maker';

/** Text that comes in both languages (sample data), or as typed by a person. */
export type LText = string | { en: string; hi: string };

export type CategoryId = 'cakes' | 'sweets' | 'meals' | 'stitching' | 'mehndi' | 'gifts' | 'art' | 'other';

/** Basic: phone, selfie and workspace photo. Pending: ID and bank checks done, waiting for Aangan. Verified: can take orders. */
export type VerifyLevel = 'none' | 'basic' | 'pending' | 'verified';

export interface User {
  id: string;
  phone: string;
  name: string;
  area: string;
  address?: string;
  /** Private: only you and Aangan staff see it. */
  email?: string;
  pincode?: string;
  addressParts?: import('@/lib/pincode').AddressParts;
  isMaker: boolean;
  /** Said yes to offers on WhatsApp/SMS. Off unless the person turns it on. */
  marketingOptIn?: boolean;
  /** Set from Supabase profiles.is_admin in online mode. */
  isAdmin?: boolean;
  createdAt: number;
  demo?: boolean;
}

export interface Shop {
  id: string;
  ownerId: string;
  name: LText;
  ownerName: LText;
  story: LText;
  area: LText;
  /** Shop's PIN code, city and state (012). The state always comes from the PIN code. */
  pincode?: string;
  city?: string;
  state?: string;
  pickupAddress?: string;
  km: number;
  category: CategoryId;
  tint: string;
  photo?: string;
  fssai?: string;
  /** Staff checked the FSSAI number on FoSCoS (migration 020). The app says "FSSAI checked" only then. */
  fssaiChecked?: boolean;
  /** Staff checked that the name on the UPI ID matches the maker's bank (021). Only then a Pay button. */
  upiChecked?: boolean;
  /** When the new-maker limits ended (021): null = still on; undefined = not from the server, count locally. */
  limitsEnd?: number | null;
  level: VerifyLevel;
  trusted: boolean;
  selfie?: string;
  workspace?: string;
  idChecked: boolean;
  bankChecked: boolean;
  /** PAN checked by staff (018). */
  panChecked?: boolean;
  days: number[]; // 0 = Sunday
  fromHour: number;
  toHour: number;
  capacity: number;
  holiday: boolean;
  pickup: boolean;
  deliver: boolean;
  radiusKm: number;
  deliveryCharge: number;
  /** Followers this device may see: only yourself (013). Use followerCount for the number. */
  followers: string[];
  /** How many people follow the shop (from shop_follow_counts). */
  followerCount?: number;
  suspended?: boolean;
  /** Maker's own UPI VPA for “ask for payment”. Never shown as Aangan's account. */
  upiVpa?: string;
  /** Active Razorpay maker subscription (required online / production). */
  subscriptionActive?: boolean;
  /** 'new' for shops opened from 15 Dec 2026 (subscription after the free period); else old terms. */
  plan?: 'legacy' | 'new';
  /** Set once the shop has 3 completed orders (migration 017). */
  freeUntil?: number;
  graceUntil?: number;
  paidUntil?: number;
  createdAt: number;
  demo?: boolean;
}

export interface Product {
  id: string;
  shopId: string;
  name: LText;
  price: number;
  unit?: LText;
  description?: LText;
  /** Explicit bilingual fields (Hindi optional). `name` / `description` stay in sync. */
  titleEn?: string;
  titleHi?: string;
  descriptionEn?: string;
  descriptionHi?: string;
  isEggless?: boolean;
  leadTimeHours?: number;
  noticeDays: number;
  photo?: string;
  tint: string;
  available: boolean;
  createdAt: number;
}

export type OrderStatus = 'placed' | 'accepted' | 'making' | 'ready' | 'delivered' | 'completed' | 'declined' | 'cancelled' | 'expired';

export interface OrderItem {
  productId?: string;
  name: LText;
  price: number;
  qty: number;
}

export interface Order {
  id: string;
  no: string;
  buyerId: string;
  shopId: string;
  items: OrderItem[];
  date: string; // YYYY-MM-DD
  slot: 'morning' | 'afternoon' | 'evening';
  mode: 'pickup' | 'delivery';
  address?: string;
  note?: string;
  deliveryCharge: number;
  total: number;
  status: OrderStatus;
  history: { status: OrderStatus; at: number }[];
  createdAt: number;
  requestId?: string;
  completedAt?: number;
  /** direct = pay maker outside app; online = Razorpay optional checkout */
  payMode?: 'direct' | 'online';
  /** Set only by the maker's "I've received" (021). */
  paidAt?: number;
  /** Optional 12-digit UPI reference the buyer adds after paying. */
  utr?: string;
  /** New maker and over ₹1,500: paid at handover, not before (021). */
  payOnHandover?: boolean;
  guestName?: string;
  fromSlipId?: string;
}

export interface Quote {
  id: string;
  shopId: string;
  price: number;
  note: LText;
  readyBy: string; // YYYY-MM-DD
  createdAt: number;
  /** The price before the maker's last change, so the buyer sees it moved. */
  prevPrice?: number;
}

export interface BuyerRequest {
  id: string;
  buyerId: string;
  text: LText;
  qty?: string;
  date: string;
  budget?: number;
  category: CategoryId;
  area: LText;
  createdAt: number;
  status: 'open' | 'accepted' | 'closed';
  quotes: Quote[];
  /** For requests shown in the anonymous feed (013): the number of prices, without the prices. */
  quoteCount?: number;
  acceptedQuoteId?: string;
  orderId?: string;
}

export interface OrderSlip {
  item: string;
  photo?: string;
  price: number;
  eggless?: boolean;
  readyBy: string;
}

export interface Message {
  id: string;
  threadId: string; // an order id, or "ask:<shopId>:<buyerId>"
  fromId: string;
  text: string;
  hidden: boolean;
  at: number;
  slip?: OrderSlip;
  /** A buyer chose to share their own number with a food maker (food is ask-only, launch.ts). */
  sharedNumber?: boolean;
}

export interface Review {
  id: string;
  orderId: string;
  fromId: string;
  /** shop id when a buyer rates a maker; buyer's user id when a maker rates a buyer */
  toId: string;
  by: 'buyer' | 'maker';
  stars: number;
  tags: string[];
  comment?: LText;
  reply?: string;
  at: number;
}

export interface Report {
  id: string;
  byId: string;
  type: 'shop' | 'product' | 'chat' | 'review' | 'order' | 'buyer';
  targetId: string;
  reason: string;
  note?: string;
  at: number;
  status: 'open' | 'resolved';
  /** Complaint number shown as AG-C-<no> (021). */
  no?: number;
}

export interface Feedback {
  id: string;
  byId: string;
  kind: 'app' | 'checkin';
  stars?: number;
  text: string;
  at: number;
}

export interface Session {
  userId?: string;
  mode: Mode;
  lang: Lang;
  introSeen: boolean;
  /** Saw the welcome and chose to look around without signing in. */
  browsing?: boolean;
  /** Old launch area (Indirapuram | Vaishali | Noida | Greater Noida West); still used by societies. */
  cluster?: string;
  /** PIN code the buyer browses from: makers near it, in the same state, closest first. */
  pincode?: string;
  checkinDone?: boolean;
  /** DPDP: user accepted Privacy Policy + Terms (version string). */
  consentVersion?: string;
  consentAt?: number;
}

export interface State {
  version: number;
  users: Record<string, User>;
  shops: Record<string, Shop>;
  products: Record<string, Product>;
  orders: Record<string, Order>;
  requests: Record<string, BuyerRequest>;
  messages: Message[];
  reviews: Review[];
  reports: Report[];
  feedback: Feedback[];
  session: Session;
  counter: number;
  typing: Record<string, { fromId: string; until: number }>;
  bulkEnquiries: BulkEnquiry[];
  /** Online: societies for featured makers. Empty in demo. */
  societies: SocietyInfo[];
  /** True when the in-memory state was hydrated from Supabase. */
  online?: boolean;
}

export type BulkStatus = 'new' | 'proposal' | 'approved' | 'production' | 'delivered' | 'invoiced';

export interface BulkMakerAlloc {
  shopId: string;
  name: string;
  qty: string;
}

export interface BulkEnquiry {
  id: string;
  fromId: string;
  org: string;
  qty: string;
  date: string;
  note: string;
  area: string;
  status: BulkStatus;
  makers?: BulkMakerAlloc[];
  createdAt: number;
}

export interface SocietyInfo {
  id: string;
  name: string;
  cluster: string;
  towers: string;
  members: number;
  ambassador?: string;
  featuredShopIds: string[];
}
