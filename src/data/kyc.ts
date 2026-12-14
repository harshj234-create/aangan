import AsyncStorage from '@react-native-async-storage/async-storage';
import { isOnline, supabase } from './supabase';

/**
 * Maker ID and bank details for verification (migration 018). Never kept in the app's saved state:
 * online they live in shop_kyc (maker + staff only); in demo mode, on this device.
 * Aadhaar: only the name on the card and the last 4 digits, never the full number or a photo.
 */
export type KycStatus = 'none' | 'submitted' | 'verified' | 'rejected';
export type KycFields = {
  aadhaarName?: string;
  aadhaarLast4?: string;
  pan?: string;
  panName?: string;
  bankHolder?: string;
  bankAccount?: string;
  bankIfsc?: string;
  bankBranch?: string;
};
export type Kyc = KycFields & { aadhaarStatus: KycStatus; panStatus: KycStatus; bankStatus: KycStatus; note?: string };
export type StaffKyc = Partial<Pick<Kyc, 'aadhaarStatus' | 'panStatus' | 'bankStatus' | 'note'>>;

export const EMPTY_KYC: Kyc = { aadhaarStatus: 'none', panStatus: 'none', bankStatus: 'none' };

// Same rules as the server (018).
export const RX = {
  last4: /^[0-9]{4}$/,
  pan: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
  account: /^[0-9]{9,18}$/,
  ifsc: /^[A-Z]{4}0[A-Z0-9]{6}$/,
  fullAadhaar: /[0-9]{4}\s?[0-9]{4}\s?[0-9]{4}/,
};

export const maskPan = (p?: string) => (p && p.length === 10 ? `${p.slice(0, 3)}•••••${p.slice(8)}` : '');
export const maskAccount = (a?: string) => (a ? `•••• ${a.slice(-4)}` : '');

type Row = {
  shop_id: string; aadhaar_name: string | null; aadhaar_last4: string | null; pan: string | null; pan_name: string | null;
  bank_holder: string | null; bank_account: string | null; bank_ifsc: string | null; bank_branch: string | null;
  aadhaar_status: KycStatus; pan_status: KycStatus; bank_status: KycStatus; note: string | null;
};
const fromRow = (r: Row): Kyc => ({
  aadhaarName: r.aadhaar_name || undefined, aadhaarLast4: r.aadhaar_last4 || undefined, pan: r.pan || undefined, panName: r.pan_name || undefined,
  bankHolder: r.bank_holder || undefined, bankAccount: r.bank_account || undefined, bankIfsc: r.bank_ifsc || undefined, bankBranch: r.bank_branch || undefined,
  aadhaarStatus: r.aadhaar_status, panStatus: r.pan_status, bankStatus: r.bank_status, note: r.note || undefined,
});
const toRow = (f: KycFields) => ({
  aadhaar_name: f.aadhaarName ?? null, aadhaar_last4: f.aadhaarLast4 ?? null, pan: f.pan ?? null, pan_name: f.panName ?? null,
  bank_holder: f.bankHolder ?? null, bank_account: f.bankAccount ?? null, bank_ifsc: f.bankIfsc ?? null, bank_branch: f.bankBranch ?? null,
});

// ---------- demo: same status rules as the server, kept on this device ----------

const DEMO_KEY = 'aangan.demo.kyc';
async function demoAll(): Promise<Record<string, Kyc>> {
  try { return JSON.parse((await AsyncStorage.getItem(DEMO_KEY)) || '{}'); } catch { return {}; }
}
async function demoPut(shopId: string, k: Kyc) {
  const all = await demoAll();
  all[shopId] = k;
  await AsyncStorage.setItem(DEMO_KEY, JSON.stringify(all));
}

/** What a maker's save does to each check's status (mirrors guard_shop_kyc). */
export function applyMakerSave(old: Kyc, f: KycFields): Kyc {
  const next: Kyc = { ...old, ...f };
  const changed = (keys: (keyof KycFields)[]) => keys.some((k) => (old[k] || '') !== (next[k] || ''));
  const st = (keys: (keyof KycFields)[]): KycStatus => (keys.every((k) => !!next[k]) ? 'submitted' : 'none');
  if (changed(['aadhaarName', 'aadhaarLast4'])) next.aadhaarStatus = st(['aadhaarName', 'aadhaarLast4']);
  if (changed(['pan', 'panName'])) next.panStatus = st(['pan', 'panName']);
  if (changed(['bankHolder', 'bankAccount', 'bankIfsc'])) next.bankStatus = st(['bankHolder', 'bankAccount', 'bankIfsc']);
  return next;
}

// ---------- reads and writes ----------

export async function loadKyc(shopId: string): Promise<Kyc> {
  if (!isOnline || !supabase) return (await demoAll())[shopId] || EMPTY_KYC;
  const { data } = await supabase.from('shop_kyc').select('*').eq('shop_id', shopId).maybeSingle();
  return data ? fromRow(data as Row) : EMPTY_KYC;
}

/** Staff: details for the makers waiting for approval. */
export async function loadKycFor(shopIds: string[]): Promise<Record<string, Kyc>> {
  if (!shopIds.length) return {};
  if (!isOnline || !supabase) {
    const all = await demoAll();
    return Object.fromEntries(shopIds.filter((id) => all[id]).map((id) => [id, all[id]]));
  }
  const { data } = await supabase.from('shop_kyc').select('*').in('shop_id', shopIds);
  return Object.fromEntries(((data || []) as Row[]).map((r) => [r.shop_id, fromRow(r)]));
}

export async function saveKyc(shopId: string, f: KycFields): Promise<{ ok: true; kyc: Kyc } | { ok: false; error: string }> {
  if (!isOnline || !supabase) {
    const kyc = applyMakerSave((await demoAll())[shopId] || EMPTY_KYC, f);
    await demoPut(shopId, kyc);
    return { ok: true, kyc };
  }
  const { data, error } = await supabase.from('shop_kyc').upsert({ shop_id: shopId, ...toRow(f) }, { onConflict: 'shop_id' }).select('*').single();
  if (error || !data) return { ok: false, error: error?.message || 'failed' };
  return { ok: true, kyc: fromRow(data as Row) };
}

export async function staffSetKyc(shopId: string, p: StaffKyc): Promise<Kyc | null> {
  if (!isOnline || !supabase) {
    const old = (await demoAll())[shopId];
    if (!old) return null;
    const kyc = { ...old, ...p };
    await demoPut(shopId, kyc);
    return kyc;
  }
  const row: Record<string, unknown> = { checked_at: new Date().toISOString() };
  if (p.aadhaarStatus) row.aadhaar_status = p.aadhaarStatus;
  if (p.panStatus) row.pan_status = p.panStatus;
  if (p.bankStatus) row.bank_status = p.bankStatus;
  if (p.note !== undefined) row.note = p.note || null;
  const { data } = await supabase.from('shop_kyc').update(row).eq('shop_id', shopId).select('*').single();
  return data ? fromRow(data as Row) : null;
}

/** Bank and branch for an IFSC, from Razorpay's free public IFSC list. Only the IFSC is sent. */
export async function ifscLookup(ifsc: string): Promise<string | null> {
  if (!RX.ifsc.test(ifsc)) return null;
  try {
    const r = await fetch(`https://ifsc.razorpay.com/${ifsc}`);
    if (!r.ok) return null;
    const j = (await r.json()) as { BANK?: string; BRANCH?: string; CITY?: string };
    return [j.BANK, j.BRANCH, j.CITY].filter(Boolean).join(', ') || null;
  } catch {
    return null;
  }
}
