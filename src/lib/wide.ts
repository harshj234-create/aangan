import { Platform, useWindowDimensions } from 'react-native';

/** Laptop and desktop browsers. Phones, tablets in portrait and the native apps keep the phone layout. */
export const WIDE_MIN = 900;
/** Reading width for a single screen (shop, order, chat, forms). */
export const COLUMN = 760;
/** The one page grid on laptops: every page, the top bar and the footer line up to this. */
export const PAGE_MAX = 1280;
export const PAGE_PAD = 40;
/** Width of the side panel (summary, help) next to a form or list. */
export const ASIDE = 340;
export const PAGE = { width: '100%' as const, maxWidth: PAGE_MAX, alignSelf: 'center' as const, paddingHorizontal: PAGE_PAD };
/** Room for the side menu plus a screen. */
export const SHELL = 1120;

export function useWide() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= WIDE_MIN;
}

/** A browser on a phone, where upi:// links open the UPI apps. */
export function isPhoneBrowser() {
  return Platform.OS === 'web' && typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}
