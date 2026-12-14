import { toE164 } from '@/lib/phone';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Online database (Mumbai project). Empty until EXPO_PUBLIC_SUPABASE_URL and
// EXPO_PUBLIC_SUPABASE_ANON_KEY are set. Never put the service-role key in the app.

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();

export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        auth: {
          storage: AsyncStorage,
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
        },
      })
    : null;

export const isOnline = !!supabase;

/** The public test version (test build, no Supabase): everything stays in the tester's browser. */
export const testSite = process.env.EXPO_PUBLIC_TEST_SITE === '1' && !supabase;
const demoAllowed = __DEV__ || testSite;

/** Phone OTP via Supabase Auth (MSG91 / Twilio). Demo mode: no-op success. */
export async function sendOtp(phone10: string) {
  if (!supabase) {
    if (!demoAllowed) return { error: new Error('Online sign-in is required') };
    return { error: null };
  }
  return supabase.auth.signInWithOtp({ phone: toE164(phone10) });
}

export async function verifyOtp(phone10: string, token: string) {
  if (!supabase) {
    if (!demoAllowed) return { data: null, error: new Error('Online sign-in is required') };
    if (token !== '123456') return { data: null, error: new Error('bad code') };
    return { data: { user: { id: 'demo' } }, error: null };
  }
  return supabase.auth.verifyOtp({ phone: toE164(phone10), token, type: 'sms' });
}

export async function getSession() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function signOutOnline() {
  if (!supabase) return;
  await supabase.auth.signOut();
}

/** Call a Supabase Edge Function with the user JWT. Secrets stay on the server. */
export async function invokeFunction<T = unknown>(name: string, body?: Record<string, unknown>) {
  if (!supabase) return { data: null as T | null, error: new Error('Offline') };
  const { data, error } = await supabase.functions.invoke(name, { body: body ?? {} });
  return { data: data as T | null, error };
}
