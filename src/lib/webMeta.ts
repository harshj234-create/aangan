import { useEffect } from 'react';
import { Platform } from 'react-native';

// Web only. The app is one HTML page, so without this every screen has the title "Aangan", the page language
// stays "en" in Hindi, and screen readers get no page heading. Nothing here changes how a screen looks.
const TITLES: [RegExp, string, string][] = [
  [/^\/sign-in/, 'Sign in', 'साइन इन'],
  [/^\/legal\/privacy/, 'Privacy Policy', 'गोपनीयता नीति'],
  [/^\/legal\/terms/, 'Terms of Use', 'उपयोग की शर्तें'],
  [/^\/buy\/orders/, 'My orders', 'मेरे ऑर्डर'],
  [/^\/buy\/requests/, 'My requests', 'मेरी रिक्वेस्ट'],
  [/^\/buy\/account/, 'My account', 'मेरा अकाउंट'],
  [/^\/buy/, 'Makers near you', 'आपके पास के मेकर्स'],
  [/^\/request/, 'Ask makers for a price', 'मेकर्स से कीमत पूछिए'],
  [/^\/shop\//, 'Maker shop', 'मेकर की दुकान'],
  [/^\/order\//, 'Order', 'ऑर्डर'],
  [/^\/bill\//, 'Bill', 'बिल'],
  [/^\/chats?/, 'Chats', 'चैट'],
  [/^\/maker|^\/sell/, 'Maker home', 'मेकर होम'],
  [/^\/bulk/, 'Office and wedding orders', 'ऑफिस और शादी के ऑर्डर'],
  [/^\/feedback/, 'Send feedback', 'फीडबैक भेजिए'],
  [/^\/report/, 'Report a problem', 'समस्या बताइए'],
  [/^\/subscribe/, 'Maker plan', 'मेकर प्लान'],
];
const DESC_EN = 'Order home-made cakes, sweets, stitching, mehndi and gifts from verified home makers near you in Delhi NCR and UP.';
const DESC_HI = 'अपने पास के जाँचे हुए होम मेकर्स से घर के बने केक, मिठाई, सिलाई, मेहंदी और गिफ्ट मँगाइए।';

export function useWebMeta(path: string, lang: string) {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const hi = lang === 'hi';
    const hit = TITLES.find(([re]) => re.test(path));
    const page = hit ? (hi ? hit[2] : hit[1]) : '';
    document.title = page ? `${page} · Aangan` : 'Aangan · Home makers near you';
    document.documentElement.lang = hi ? 'hi' : 'en-IN';
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', hi ? DESC_HI : DESC_EN);
    // Give each screen one page heading for screen readers: the first big title text, if none is marked yet.
    const mark = () => {
      const main = document.querySelector('[role="main"]') ?? document.body;
      if (main.querySelector('h1, [role="heading"][aria-level="1"]')) return;
      const first = Array.from(main.querySelectorAll<HTMLElement>('div, span')).find((el) => {
        if (el.children.length > 0 || !el.textContent?.trim()) return false;
        const cs = getComputedStyle(el);
        return parseFloat(cs.fontSize) >= 24 && cs.visibility !== 'hidden' && el.getBoundingClientRect().height > 0;
      });
      if (first) {
        first.setAttribute('role', 'heading');
        first.setAttribute('aria-level', '1');
      }
    };
    const t1 = setTimeout(mark, 400);
    const t2 = setTimeout(mark, 1500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [path, lang]);
}
