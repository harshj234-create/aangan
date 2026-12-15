import { AREA_PIN, placeOf } from '@/lib/pincode';
import type { CategoryId, Order, Product, Review, Shop, State, User } from './types';

// Sample makers, products and reviews so the app can be tried before real makers join.
// Everything here is marked demo: true and is clearly labelled as sample data in the app.

const DAY = 86400000;
const allDays = [0, 1, 2, 3, 4, 5, 6];

type SeedShop = {
  id: string;
  name: [string, string];
  owner: [string, string];
  story: [string, string];
  area: [string, string];
  km: number;
  category: CategoryId;
  tint: string;
  fssai?: string;
  trusted?: boolean;
  deliver?: boolean;
  products: { id: string; name: [string, string]; price: number; unit?: [string, string]; notice: number; desc?: [string, string]; tint: string }[];
  reviews: { by: string; stars: number; tags: string[]; comment: [string, string]; item: number; daysAgo: number }[];
};

const S: SeedShop[] = [
  {
    id: 'shop_anita', name: ["Anita's Kitchen", 'अनीता की रसोई'], owner: ['Anita Sharma', 'अनीता शर्मा'],
    story: ['Baking from home in Indirapuram since 2019. Eggless on request.', '2019 से इंदिरापुरम में घर पर बेकिंग। कहने पर बिना अंडे के।'],
    area: ['Indirapuram', 'इंदिरापुरम'], km: 1.2, category: 'cakes', tint: '#F6E4C8', fssai: '22719000001234', trusted: true, deliver: true,
    products: [
      { id: 'p_cake', name: ['Chocolate truffle cake', 'चॉकलेट ट्रफ़ल केक'], price: 650, unit: ['1 kg', '1 किलो'], notice: 1, desc: ['Rich, moist, made fresh on the day.', 'उसी दिन ताज़ा बना, नरम और भरपूर।'], tint: '#F3C9B8' },
      { id: 'p_bday', name: ['Custom birthday cake', 'पसंद का बर्थडे केक'], price: 1200, unit: ['1.5 kg', '1.5 किलो'], notice: 2, desc: ['Your theme and name on the cake.', 'आपकी थीम और केक पर नाम।'], tint: '#FFD8C7' },
      { id: 'p_cup', name: ['Cupcakes', 'कपकेक'], price: 300, unit: ['box of 6', '6 का डिब्बा'], notice: 1, tint: '#FCE1D4' },
    ],
    reviews: [
      { by: 'u_meera', stars: 5, tags: ['taste', 'onTime'], comment: ['Soft, fresh and ready on time. The kids loved it.', 'नरम, ताज़ा और समय पर तैयार। बच्चों को बहुत पसंद आया।'], item: 0, daysAgo: 3 },
      { by: 'u_arjun', stars: 5, tags: ['asShown', 'packing'], comment: ['Exactly like the photo. Neatly packed.', 'बिल्कुल फ़ोटो जैसा। अच्छी पैकिंग।'], item: 1, daysAgo: 9 },
      { by: 'u_ritu', stars: 4, tags: ['taste'], comment: ['Lovely cupcakes, a little sweet for me.', 'अच्छे कपकेक, मेरे लिए थोड़े ज़्यादा मीठे।'], item: 2, daysAgo: 20 },
      { by: 'u_neha', stars: 5, tags: ['taste', 'onTime'], comment: ['Third order from Anita. Always perfect.', 'अनीता से तीसरा ऑर्डर। हमेशा बढ़िया।'], item: 0, daysAgo: 30 },
      { by: 'u_kavita', stars: 5, tags: ['packing'], comment: ['Beautiful cake for my mother’s birthday.', 'माँ के जन्मदिन के लिए सुंदर केक।'], item: 1, daysAgo: 41 },
    ],
  },
  {
    id: 'shop_rekha', name: ['Rekha Ghar ka Khana', 'रेखा घर का खाना'], owner: ['Rekha Verma', 'रेखा वर्मा'],
    story: ['Vegetarian tiffins and festival sweets, cooked fresh every morning.', 'शाकाहारी टिफ़िन और त्योहार की मिठाइयाँ, हर सुबह ताज़ा।'],
    area: ['Vaishali', 'वैशाली'], km: 2.1, category: 'sweets', tint: '#E3F4EA', fssai: '22719000005678',
    products: [
      { id: 'p_laddoo', name: ['Besan laddoo', 'बेसन के लड्डू'], price: 320, unit: ['500 g', '500 ग्राम'], notice: 1, tint: '#F6E2B3' },
      { id: 'p_mathri', name: ['Mathri', 'मठरी'], price: 180, unit: ['500 g', '500 ग्राम'], notice: 1, tint: '#EFD9A7' },
      { id: 'p_thali', name: ['Veg tiffin', 'वेज टिफ़िन'], price: 120, unit: ['one meal', 'एक समय'], notice: 0, desc: ['Dal, sabzi, 4 rotis, rice and salad.', 'दाल, सब्ज़ी, 4 रोटी, चावल और सलाद।'], tint: '#D7EBD9' },
    ],
    reviews: [
      { by: 'u_arjun', stars: 5, tags: ['taste'], comment: ['Tastes like home. I order every week.', 'घर जैसा स्वाद। हर हफ़्ते मँगवाता हूँ।'], item: 2, daysAgo: 2 },
      { by: 'u_meera', stars: 4, tags: ['onTime'], comment: ['Laddoos were fresh. Pickup was easy.', 'लड्डू ताज़ा थे। लेना आसान था।'], item: 0, daysAgo: 12 },
    ],
  },
  {
    id: 'shop_shabnam', name: ['Shabnam Stitches', 'शबनम सिलाई'], owner: ['Shabnam Khan', 'शबनम ख़ान'],
    story: ['Blouses, kurtis and alterations, with fittings at my home.', 'ब्लाउज़, कुर्ती और अल्टरेशन, नाप मेरे घर पर।'],
    area: ['Indirapuram', 'इंदिरापुरम'], km: 1.6, category: 'stitching', tint: '#E4E9FB',
    products: [
      { id: 'p_blouse', name: ['Blouse stitching', 'ब्लाउज़ सिलाई'], price: 450, notice: 4, tint: '#D6DDF6' },
      { id: 'p_kurti', name: ['Kurti stitching', 'कुर्ती सिलाई'], price: 600, notice: 5, tint: '#E2E6F7' },
      { id: 'p_alter', name: ['Alterations', 'अल्टरेशन'], price: 150, unit: ['per piece', 'प्रति कपड़ा'], notice: 2, tint: '#EDF0FA' },
    ],
    reviews: [
      { by: 'u_kavita', stars: 5, tags: ['asShown', 'onTime'], comment: ['Perfect fit the first time.', 'पहली बार में ही सही फ़िटिंग।'], item: 0, daysAgo: 6 },
    ],
  },
  {
    id: 'shop_farah', name: ['Farah Mehndi', 'फ़राह मेहंदी'], owner: ['Farah Ali', 'फ़राह अली'],
    story: ['Bridal and party mehndi. I come to your home.', 'दुल्हन और पार्टी की मेहंदी। मैं आपके घर आती हूँ।'],
    area: ['Greater Noida West', 'ग्रेटर नोएडा वेस्ट'], km: 3.0, category: 'mehndi', tint: '#F6E9D6', deliver: true,
    products: [
      { id: 'p_party', name: ['Party mehndi, both hands', 'पार्टी मेहंदी, दोनों हाथ'], price: 300, notice: 1, tint: '#EBD3B0' },
      { id: 'p_bridal', name: ['Bridal mehndi', 'दुल्हन की मेहंदी'], price: 2500, notice: 7, tint: '#E3C496' },
    ],
    reviews: [
      { by: 'u_neha', stars: 5, tags: ['onTime'], comment: ['Beautiful, fine work and a deep colour.', 'सुंदर, बारीक काम और गहरा रंग।'], item: 0, daysAgo: 5 },
    ],
  },
  {
    id: 'shop_pooja', name: ['Pooja Gift Studio', 'पूजा गिफ़्ट स्टूडियो'], owner: ['Pooja Gupta', 'पूजा गुप्ता'],
    story: ['Hand-packed gift boxes and hampers for every occasion.', 'हर मौक़े के लिए हाथ से सजे गिफ़्ट बॉक्स और हैम्पर।'],
    area: ['Indirapuram', 'इंदिरापुरम'], km: 2.4, category: 'gifts', tint: '#EDE3F6', deliver: true,
    products: [
      { id: 'p_box', name: ['Gift box', 'गिफ़्ट बॉक्स'], price: 250, notice: 2, tint: '#DCCBEE' },
      { id: 'p_hamper', name: ['Festive hamper', 'त्योहार का हैम्पर'], price: 400, notice: 2, tint: '#E6D9F2' },
    ],
    reviews: [],
  },
  {
    id: 'shop_lata', name: ['Lata Art', 'लता आर्ट'], owner: ['Lata Singh', 'लता सिंह'],
    story: ['Hand-painted diyas, torans and name plates.', 'हाथ से रंगे दीये, तोरण और नेम प्लेट।'],
    area: ['Noida', 'नोएडा'], km: 3.4, category: 'art', tint: '#FFF3D6',
    products: [
      { id: 'p_diya', name: ['Painted diyas', 'रंगे हुए दीये'], price: 240, unit: ['set of 12', '12 का सेट'], notice: 2, tint: '#F7DFA2' },
      { id: 'p_toran', name: ['Door toran', 'दरवाज़े का तोरण'], price: 350, notice: 3, tint: '#F2D58F' },
    ],
    reviews: [
      { by: 'u_ritu', stars: 4, tags: ['asShown'], comment: ['Bright colours and careful work.', 'चटक रंग और सफ़ाई से किया काम।'], item: 0, daysAgo: 15 },
    ],
  },
];

const demoBuyers: [string, string][] = [
  ['u_meera', 'Meera'], ['u_arjun', 'Arjun'], ['u_ritu', 'Ritu'], ['u_neha', 'Neha'], ['u_kavita', 'Kavita'], ['u_kiran', 'Kiran'],
];

export function buildSeed(now = Date.now()): Omit<State, 'session'> {
  const users: Record<string, User> = {};
  for (const [id, name] of demoBuyers) {
    users[id] = { id, phone: '', name, area: 'Indirapuram', isMaker: false, createdAt: now - 60 * DAY, demo: true };
  }
  const shops: Record<string, Shop> = {};
  const products: Record<string, Product> = {};
  const orders: Record<string, Order> = {};
  const reviews: Review[] = [];
  let n = 900;
  for (const s of S) {
    const ownerId = 'owner_' + s.id;
    users[ownerId] = { id: ownerId, phone: '', name: s.owner[0], area: s.area[0], isMaker: true, createdAt: now - 200 * DAY, demo: true };
    shops[s.id] = {
      id: s.id, ownerId, name: { en: s.name[0], hi: s.name[1] }, ownerName: { en: s.owner[0], hi: s.owner[1] },
      story: { en: s.story[0], hi: s.story[1] }, area: { en: s.area[0], hi: s.area[1] }, km: s.km, category: s.category,
      pincode: AREA_PIN[s.area[0]], city: placeOf(AREA_PIN[s.area[0]]), state: 'Uttar Pradesh',
      tint: s.tint, fssai: s.fssai, level: 'verified', trusted: !!s.trusted, idChecked: true, bankChecked: true,
      days: allDays, fromHour: 9, toHour: 20, capacity: 6, holiday: false, pickup: true, deliver: !!s.deliver,
      radiusKm: 4, deliveryCharge: 40, followers: [], createdAt: now - 200 * DAY, demo: true,
      upiVpa: s.id === 'shop_anita' ? 'anita@okaxis' : s.id === 'shop_lata' ? 'lata@okicici' : undefined,
      // Lata's Art is the sample "Nayi dukaan" (new-maker limits on); the others are long past them.
      limitsEnd: s.id === 'shop_lata' ? null : now - 150 * DAY,
    };
    for (const p of s.products) {
      products[p.id] = {
        id: p.id, shopId: s.id, name: { en: p.name[0], hi: p.name[1] }, price: p.price,
        unit: p.unit ? { en: p.unit[0], hi: p.unit[1] } : undefined, description: p.desc ? { en: p.desc[0], hi: p.desc[1] } : undefined,
        noticeDays: p.notice, tint: p.tint, available: true, createdAt: now - 100 * DAY,
        titleEn: p.name[0], titleHi: p.name[1],
        descriptionEn: p.desc?.[0], descriptionHi: p.desc?.[1],
        isEggless: s.category === 'cakes' || s.category === 'sweets',
        leadTimeHours: p.notice * 24,
      };
    }
    for (const r of s.reviews) {
      const p = s.products[r.item];
      const at = now - r.daysAgo * DAY;
      const id = 'o_seed_' + n++;
      orders[id] = {
        id, no: 'AG-' + n, buyerId: r.by, shopId: s.id, items: [{ productId: p.id, name: { en: p.name[0], hi: p.name[1] }, price: p.price, qty: 1 }],
        date: new Date(at).toISOString().slice(0, 10), slot: 'evening', mode: 'pickup', deliveryCharge: 0, total: p.price,
        status: 'completed', history: [{ status: 'completed', at }], createdAt: at - DAY, completedAt: at,
      };
      reviews.push({ id: 'r_' + id, orderId: id, fromId: r.by, toId: s.id, by: 'buyer', stars: r.stars, tags: r.tags, comment: { en: r.comment[0], hi: r.comment[1] }, at });
      reviews.push({ id: 'rb_' + id, orderId: id, fromId: ownerId, toId: r.by, by: 'maker', stars: 5, tags: ['onTime', 'polite'], at });
    }
  }
  // A few more completed orders so Anita qualifies as a Trusted maker (10 orders, rating 4+).
  for (let i = 0; i < 6; i++) {
    const at = now - (50 + i * 7) * DAY;
    const id = 'o_seed_x' + i;
    orders[id] = {
      id, no: 'AG-' + (800 + i), buyerId: 'u_kiran', shopId: 'shop_anita', items: [{ productId: 'p_cup', name: { en: 'Cupcakes', hi: 'कपकेक' }, price: 300, qty: 1 }],
      date: new Date(at).toISOString().slice(0, 10), slot: 'morning', mode: 'pickup', deliveryCharge: 0, total: 300,
      status: 'completed', history: [{ status: 'completed', at }], createdAt: at - DAY, completedAt: at,
    };
  }
  return { version: 1, users, shops, products, orders, requests: {}, messages: [], reviews, reports: [], feedback: [], counter: 1000, typing: {}, bulkEnquiries: [], societies: [] };
}
