import { Platform, useWindowDimensions } from 'react-native';

/** Laptop and desktop browsers. Phones, tablets in portrait and the native apps keep the phone layout. */
export const WIDE_MIN = 900;
/** Reading width for a single screen (shop, order, chat, forms). */
export const COLUMN = 760;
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
