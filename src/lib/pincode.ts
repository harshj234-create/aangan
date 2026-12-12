/** Pincodes we serve at launch, mapped to the app's areas. Others can still browse. */
const LAUNCH: Record<string, string> = {
  '201014': 'Indirapuram',
  '201010': 'Vaishali', '201012': 'Vaishali',
  '201301': 'Noida', '201303': 'Noida', '201304': 'Noida', '201305': 'Noida', '201307': 'Noida', '201309': 'Noida', '201313': 'Noida',
  '201306': 'Greater Noida West',
};
const DISTRICT: Record<string, string> = { '2010': 'Ghaziabad', '2013': 'Gautam Buddha Nagar' };

export const isPincode = (p: string) => /^[1-9]\d{5}$/.test(p);
export const launchArea = (p: string): string | undefined => LAUNCH[p];

export type PinInfo = { area?: string; city?: string; state?: string; places: string[]; served: boolean };

/** Looks the pincode up with India Post; falls back to our own table when offline. */
export async function lookupPincode(pin: string): Promise<PinInfo | null> {
  if (!isPincode(pin)) return null;
  const area = LAUNCH[pin];
  const fallback: PinInfo = { area, city: DISTRICT[pin.slice(0, 4)], state: DISTRICT[pin.slice(0, 4)] ? 'Uttar Pradesh' : undefined, places: [], served: !!area };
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
