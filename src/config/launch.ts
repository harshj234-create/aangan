import { isOnline, testSite } from '@/data/supabase';

/**
 * Launch / security flags.
 * Demo mode (local AsyncStorage + OTP 123456) is allowed only in development
 * when Supabase is not configured. Production builds must use Mumbai Supabase.
 */
export const isProdBuild = !__DEV__;

/** True when the app talks to Supabase (EXPO_PUBLIC_SUPABASE_* set). */
export const useOnlineBackend = isOnline;

/**
 * Demo phone OTP and hard-coded admin phones are blocked in production builds
 * and whenever the online backend is connected.
 */
export const allowDemoAuth = (__DEV__ || testSite) && !isOnline;

/** The public test version for outside testers (see TestBanner). Never talks to the live database. */
export { testSite };

/*
 * Maker plan (Harsh, 14 Dec 2026): see src/lib/plan.ts and migration 017. Shops opened from
 * 15 Dec 2026 need the subscription after their free period; older shops keep the old terms.
 * Bulk orders Aangan brings carry a flat 6% commission taken from the maker's price.
 */

/** Turn on once the ₹199 monthly and ₹1,999 yearly Razorpay plans exist and their IDs are set as
 * RAZORPAY_PLAN_MONTHLY / RAZORPAY_PLAN_YEARLY. Must be on before any new maker's grace ends (~21 Jan 2027). */
export const subscriptionsLive = false;

/** GST: unregistered makers stay in UP. No Gurugram. */
export const LAUNCH_AREAS = [
  { en: 'Indirapuram', hi: 'इंदिरापुरम' },
  { en: 'Vaishali', hi: 'वैशाली' },
  { en: 'Noida', hi: 'नोएडा' },
  { en: 'Greater Noida West', hi: 'ग्रेटर नोएडा वेस्ट' },
] as const;
