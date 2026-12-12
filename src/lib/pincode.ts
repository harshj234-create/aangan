import { Platform } from 'react-native';

/** Pincodes we serve at launch, mapped to the app's areas. Others can still browse. */
const LAUNCH: Record<string, string> = {
  '201014': 'Indirapuram',
  '201010': 'Vaishali', '201012': 'Vaishali',
  '201301': 'Noida', '201303': 'Noida', '201304': 'Noida', '201305': 'Noida', '201307': 'Noida', '201309': 'Noida', '201313': 'Noida',
  '201306': 'Greater Noida West',
};
const DISTRICT: Record<string, string> = { '2010': 'Ghaziabad', '2013': 'Gautam Buddha Nagar' };

/** State from the first two digits of a pincode (India Post's postal circles). Used when India Post can't be reached. */
const CIRCLE: [number, number, string][] = [
  [11, 11, 'Delhi'], [12, 13, 'Haryana'], [14, 16, 'Punjab'], [17, 17, 'Himachal Pradesh'], [18, 19, 'Jammu and Kashmir'],
  [20, 28, 'Uttar Pradesh'], [30, 34, 'Rajasthan'], [36, 39, 'Gujarat'], [40, 44, 'Maharashtra'], [45, 48, 'Madhya Pradesh'],
  [49, 49, 'Chhattisgarh'], [50, 50, 'Telangana'], [51, 53, 'Andhra Pradesh'], [56, 59, 'Karnataka'], [60, 64, 'Tamil Nadu'],
  [67, 69, 'Kerala'], [70, 74, 'West Bengal'], [75, 77, 'Odisha'], [78, 78, 'Assam'], [79, 79, 'North East'], [80, 85, 'Bihar and Jharkhand'],
];
const circle = (pin: string) => CIRCLE.find(([a, b]) => +pin.slice(0, 2) >= a && +pin.slice(0, 2) <= b)?.[2];

export const isPincode = (p: string) => /^[1-9]\d{5}$/.test(p);
export const launchArea = (p: string): string | undefined => LAUNCH[p];

export type PinInfo = { area?: string; city?: string; state?: string; places: string[]; served: boolean };

/** Looks the pincode up with India Post; falls back to our own table when offline. */
export async function lookupPincode(pin: string): Promise<PinInfo | null> {
  if (!isPincode(pin)) return null;
  const area = LAUNCH[pin];
  const st = circle(pin);
  const fallback: PinInfo = { area, city: DISTRICT[pin.slice(0, 4)] ?? (st === 'Delhi' ? 'Delhi' : undefined), state: st, places: [], served: !!area };
  // India Post doesn't allow browsers to call it (no CORS), and the web app's security policy only talks
  // to Supabase, so browsers use our own table. shortcut: proxy it through a server function for full city names.
  if (Platform.OS === 'web') return fallback;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, { signal: ctrl.signal });
    clearTimeout(timer);
    const [d] = await res.json();
    const po: { Name: string; District: string; State: string }[] = d?.PostOffice || [];
    if (d?.Status !== 'Success' || !po.length) return area ? fallback : { places: [], served: false };
    return { area, city: po[0].District, state: po[0].State, places: po.map((p) => p.Name).slice(0, 8), served: !!area };
  } catch {
    return fallback;
  }
}

export type AddressParts = { house: string; building: string; street?: string; area: string; city: string; state: string; pincode: string };

export const formatAddress = (a: AddressParts) =>
  [a.house, a.building, a.street, a.area, a.city, [a.state, a.pincode].map((x) => x?.trim()).filter(Boolean).join(' ')]
    .map((x) => x?.trim()).filter(Boolean).join(', ');
