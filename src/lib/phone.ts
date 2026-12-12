/**
 * Phone numbers inside the app: an Indian mobile is its 10 digits ("9876543210").
 * A UAE test number keeps its country code ("971501234567"); it is only accepted
 * when the build turns on EXPO_PUBLIC_TEST_UAE, for testing from the UAE before launch.
 */
export const uaeTesting = process.env.EXPO_PUBLIC_TEST_UAE === '1';

export type Country = 'in' | 'ae';

/** Digits typed into the field → the app's stored form, or '' when it isn't a valid mobile. */
export function parsePhone(typed: string, country: Country): string {
  const d = typed.replace(/\D/g, '');
  if (country === 'ae') {
    const local = d.replace(/^971/, '').replace(/^0/, '');
    return uaeTesting && /^5\d{8}$/.test(local) ? '971' + local : '';
  }
  const local = d.replace(/^91(?=\d{10}$)/, '');
  return /^[6-9]\d{9}$/.test(local) ? local : '';
}

/** Stored form → what Supabase and Twilio need (+91… or +971…). */
export function toE164(p: string) {
  return p.length === 10 ? '+91' + p : '+' + p;
}

/** Login-token phone ("919876543210" or "971501234567") → stored form. */
export function fromAuthPhone(raw?: string | null) {
  const d = (raw || '').replace(/\D/g, '');
  return d.length === 12 && d.startsWith('91') ? d.slice(2) : d.startsWith('971') ? d : d.slice(-10);
}

/** For showing: "+91 98765 43210" or "+971 50 123 4567". */
export function phoneText(p?: string) {
  if (!p) return '';
  if (p.length === 10) return `+91 ${p.slice(0, 5)} ${p.slice(5)}`;
  if (p.startsWith('971')) return `+971 ${p.slice(3, 5)} ${p.slice(5, 8)} ${p.slice(8)}`;
  return '+' + p;
}
