import { isOnline } from '@/data/supabase';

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
export const allowDemoAuth = __DEV__ && !isOnline;

/** Plans / maker fees stay hidden until the owner turns this on. */
export const plansEnabled = false;

/**
 * Require an active maker subscription before taking orders.
 * While plans are disabled, this stays off so online makers are not soft-locked.
 */
export const requireMakerSubscription = plansEnabled && (isProdBuild || isOnline);

/** GST: unregistered makers stay in UP. No Gurugram. */
export const LAUNCH_AREAS = [
  { en: 'Indirapuram', hi: 'इंदिरापुरम' },
  { en: 'Vaishali', hi: 'वैशाली' },
  { en: 'Noida', hi: 'नोएडा' },
  { en: 'Greater Noida West', hi: 'ग्रेटर नोएडा वेस्ट' },
] as const;
