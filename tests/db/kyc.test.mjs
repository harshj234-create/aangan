// Maker ID and bank checks (018) against the real rules in an in-process Postgres. Run: node tests/db/kyc.test.mjs
import { boot } from './load.mjs';
const db = await boot();
const q = async (sql, p) => (await db.query(sql, p)).rows;
const M = '11111111-1111-1111-1111-111111111111', X = '22222222-2222-2222-2222-222222222222', S = '33333333-3333-3333-3333-333333333333';
await db.exec(`grant usage on schema public, auth to anon, authenticated; grant all on all tables in schema public to anon, authenticated; grant all on all sequences in schema public to anon, authenticated; grant execute on all functions in schema public, auth to anon, authenticated;`);
for (const u of [M, X, S]) { await q(`insert into auth.users (id) values ($1)`, [u]); await q(`insert into public.profiles (id, name, area) values ($1, 'x', 'Indirapuram') on conflict (id) do nothing`, [u]); }
await q(`update public.profiles set is_admin = true where id = $1`, [S]);
let fail = 0; const check = (name, ok, extra = '') => { console.log(ok ? 'PASS' : 'FAIL', name, extra); if (!ok) fail++; };
const as = async (uid, fn) => { await db.exec(`select set_config('test.uid', '${uid}', false); set role authenticated;`); try { return await fn(); } finally { await db.exec(`reset role; select set_config('test.uid', '', false);`); } };
const err = async (fn) => { try { await fn(); return ''; } catch (e) { return e.message; } };

const [shop] = await q(`insert into public.shops (owner_id, name, owner_name, area, category, level) values ($1, 'Kavita', 'Kavita', 'Indirapuram', 'gifts', 'basic') returning id`, [M]);
await q(`insert into public.shops (owner_id, name, owner_name, area, category) values ($1, 'Other', 'Other', 'Indirapuram', 'gifts')`, [X]);
const kyc = () => q(`select * from public.shop_kyc where shop_id = $1`, [shop.id]).then((r) => r[0]);
const shopRow = () => q(`select level, id_checked, pan_checked, bank_checked from public.shops where id = $1`, [shop.id]).then((r) => r[0]);

check('full Aadhaar refused', /last 4/.test(await err(() => as(M, () => q(`insert into public.shop_kyc (shop_id, aadhaar_name, aadhaar_last4) values ($1, 'Kavita Joshi', '123456789012')`, [shop.id])))));
check('Aadhaar number in a name refused', /Aadhaar number/.test(await err(() => as(M, () => q(`insert into public.shop_kyc (shop_id, aadhaar_name, aadhaar_last4) values ($1, 'Kavita 1234 5678 9012', '9012')`, [shop.id])))));
check('bad PAN refused', /PAN/.test(await err(() => as(M, () => q(`insert into public.shop_kyc (shop_id, pan, pan_name) values ($1, 'ABC123', 'Kavita')`, [shop.id])))));
check('bad IFSC refused', /IFSC/.test(await err(() => as(M, () => q(`insert into public.shop_kyc (shop_id, bank_holder, bank_account, bank_ifsc) values ($1, 'K', '123456789', 'SBIN123')`, [shop.id])))));
check('someone else\'s shop refused', (await err(() => as(X, () => q(`insert into public.shop_kyc (shop_id, pan, pan_name) values ($1, 'ABCDE1234F', 'X')`, [shop.id])))) !== '');

await as(M, () => q(`insert into public.shop_kyc (shop_id, aadhaar_name, aadhaar_last4, pan, pan_name, aadhaar_status, note) values ($1, 'Kavita Joshi', '9012', 'abcpe1234f', 'Kavita Joshi', 'verified', 'hi')`, [shop.id]));
let k = await kyc();
check('maker cannot set a status or note', k.aadhaar_status === 'submitted' && k.pan_status === 'submitted' && k.bank_status === 'none' && k.note === null);
check('PAN tidied to capitals', k.pan === 'ABCPE1234F');
check('2 of 3 sent: not waiting yet', (await shopRow()).level === 'basic');
await as(M, () => q(`update public.shop_kyc set bank_holder = 'Kavita Joshi', bank_account = '1234 5678 9012', bank_ifsc = 'sbin0001234' where shop_id = $1`, [shop.id]));
check('all 3 sent: waiting for approval', (await shopRow()).level === 'pending');

const other = await as(X, () => q(`select * from public.shop_kyc`));
check('another maker cannot read it', other.length === 0);
let anonRows = [];
try { await db.exec(`set role anon`); anonRows = await q(`select * from public.shop_kyc`); } catch { anonRows = []; } finally { await db.exec(`reset role`); }
check('signed-out visitor cannot read it', anonRows.length === 0);

await as(S, () => q(`update public.shop_kyc set aadhaar_status = 'verified', pan_status = 'verified', bank_status = 'rejected', note = 'Name on account does not match' where shop_id = $1`, [shop.id]));
let s = await shopRow();
check('staff verify: badges follow', s.id_checked && s.pan_checked && !s.bank_checked);
check('staff asks for a fix: back to basic', s.level === 'basic');
await as(M, () => q(`update public.shops set pan_checked = false, id_checked = false where id = $1`, [shop.id]));
s = await shopRow();
check('maker cannot clear or set badges', s.id_checked && s.pan_checked);
await as(M, () => q(`update public.shop_kyc set bank_account = '99887766554' where shop_id = $1`, [shop.id]));
k = await kyc(); s = await shopRow();
check('fixed bank: sent again, others stay verified', k.bank_status === 'submitted' && k.aadhaar_status === 'verified' && k.pan_status === 'verified' && s.level === 'pending');
await as(M, () => q(`update public.shop_kyc set pan_name = 'Kavita J' where shop_id = $1`, [shop.id]));
k = await kyc(); s = await shopRow();
check('changing PAN after a check: checked again', k.pan_status === 'submitted' && !s.pan_checked);
console.log(fail ? `${fail} FAILED` : 'ALL PASS');
