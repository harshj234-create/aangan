import { Platform } from 'react-native';

/** Pincodes we serve at launch, mapped to the app's areas. Others can still browse. */
const LAUNCH: Record<string, string> = {
  '201014': 'Indirapuram',
  '201010': 'Vaishali', '201012': 'Vaishali',
  '201301': 'Noida', '201303': 'Noida', '201304': 'Noida', '201305': 'Noida', '201307': 'Noida', '201309': 'Noida', '201313': 'Noida',
  '201306': 'Greater Noida West',
};
/** City from the first 4 digits, for the places we start in. India Post fills in the rest on phones. */
const DISTRICT: Record<string, string> = {
  '2010': 'Ghaziabad', '2013': 'Gautam Buddha Nagar', '1210': 'Faridabad', '1220': 'Gurugram',
  '2260': 'Lucknow', '2080': 'Kanpur', '2820': 'Agra', '2500': 'Meerut', '2110': 'Prayagraj', '2210': 'Varanasi',
  '2020': 'Aligarh', '2430': 'Bareilly', '2440': 'Moradabad', '2730': 'Gorakhpur', '2470': 'Saharanpur', '2810': 'Mathura',
};

/** State from the first two digits of a pincode (India Post's postal circles). Used when India Post can't be reached. */
const CIRCLE: [number, number, string][] = [
  [11, 11, 'Delhi'], [12, 13, 'Haryana'], [14, 16, 'Punjab'], [17, 17, 'Himachal Pradesh'], [18, 19, 'Jammu and Kashmir'],
  [20, 28, 'Uttar Pradesh'], [30, 34, 'Rajasthan'], [36, 39, 'Gujarat'], [40, 44, 'Maharashtra'], [45, 48, 'Madhya Pradesh'],
  [49, 49, 'Chhattisgarh'], [50, 50, 'Telangana'], [51, 53, 'Andhra Pradesh'], [56, 59, 'Karnataka'], [60, 64, 'Tamil Nadu'],
  [67, 69, 'Kerala'], [70, 74, 'West Bengal'], [75, 77, 'Odisha'], [78, 78, 'Assam'], [79, 79, 'North East'], [80, 85, 'Bihar and Jharkhand'],
];
const UTTARAKHAND = ['244', '246', '247', '248', '249', '262', '263'];
const circle = (pin: string) =>
  UTTARAKHAND.includes(pin.slice(0, 3)) ? 'Uttarakhand' : CIRCLE.find(([a, b]) => +pin.slice(0, 2) >= a && +pin.slice(0, 2) <= b)?.[2];

/** State of a PIN code, the same rule as the database's pin_state(). */
export const pinState = (pin?: string) => (pin && /^[1-9]\d{5}$/.test(pin) ? circle(pin) : undefined);

/** Where Aangan has started: Delhi NCR (Delhi and Haryana's NCR towns) and Uttar Pradesh. */
const NCR_HARYANA = ['121', '122', '123', '124', '131', '132'];
export const inLaunchRegion = (pin?: string) => {
  const st = pinState(pin);
  return st === 'Delhi' || st === 'Uttar Pradesh' || (st === 'Haryana' && NCR_HARYANA.includes(pin!.slice(0, 3)));
};

/** Main PIN code of the four areas shops were first set up with. */
export const AREA_PIN: Record<string, string> = { Indirapuram: '201014', Vaishali: '201010', Noida: '201301', 'Greater Noida West': '201306' };

/** How near a shop's PIN code is to the buyer's: 0 same PIN, 1 same sorting area, 2 same district, 3 same state, 9 not shown. */
export function nearRank(buyerPin: string, shopPin?: string): number {
  if (!shopPin || pinState(shopPin) !== pinState(buyerPin)) return 9;
  if (shopPin === buyerPin) return 0;
  if (shopPin.slice(0, 4) === buyerPin.slice(0, 4)) return 1;
  if (shopPin.slice(0, 3) === buyerPin.slice(0, 3)) return 2;
  return 3;
}

/** "Ghaziabad" or "Delhi" or "Uttar Pradesh" for a PIN code, without asking India Post. */
export const placeOf = (pin?: string) => (pin ? DISTRICT[pin.slice(0, 4)] ?? (pinState(pin) === 'Delhi' ? 'Delhi' : pinState(pin)) : undefined);

export const isPincode = (p: string) => /^[1-9]\d{5}$/.test(p);
export const launchArea = (p: string): string | undefined => LAUNCH[p];

export type PinInfo = { area?: string; city?: string; state?: string; places: string[]; served: boolean };

/** Looks the pincode up with India Post; falls back to our own table when offline. */
export async function lookupPincode(pin: string): Promise<PinInfo | null> {
  if (!isPincode(pin)) return null;
  const area = LAUNCH[pin];
  const st = circle(pin);
  const fallback: PinInfo = { area, city: DISTRICT[pin.slice(0, 4)] ?? (st === 'Delhi' ? 'Delhi' : undefined), state: st, places: [], served: inLaunchRegion(pin) };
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
    if (d?.Status !== 'Success' || !po.length) return st ? fallback : { places: [], served: false };
    return { area, city: po[0].District, state: po[0].State, places: po.map((p) => p.Name).slice(0, 8), served: inLaunchRegion(pin) };
  } catch {
    return fallback;
  }
}

export type AddressParts = { house: string; building: string; street?: string; area: string; city: string; state: string; pincode: string };

export const formatAddress = (a: AddressParts) =>
  [a.house, a.building, a.street, a.area, a.city, [a.state, a.pincode].map((x) => x?.trim()).filter(Boolean).join(' ')]
    .map((x) => x?.trim()).filter(Boolean).join(', ');
