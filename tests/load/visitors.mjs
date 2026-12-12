// Load check: N signed-out visitors open the live app at once and load what Home loads.
// Reads only (shops, products, published reviews, follows, societies). Writes nothing.
// node tests/load/visitors.mjs 1000 30   → 1,000 visitors arriving over 30 seconds
import { readFileSync } from 'node:fs';

const env = Object.fromEntries(readFileSync(new URL('../../.env', import.meta.url), 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
const URL_ = env.EXPO_PUBLIC_SUPABASE_URL, KEY = env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const N = Number(process.argv[2] || 1000), SPREAD = Number(process.argv[3] || 30);
const H = { apikey: KEY, Authorization: `Bearer ${KEY}` };
const PATHS = ['shops?select=*', 'products?select=*', 'reviews?select=*&by=eq.buyer', 'follows?select=shop_id,user_id', 'societies?select=*'];

const lat = [], visit = [], codes = {};
let errors = 0, bytes = 0;
// One laptop can't open thousands of sockets at once (real visitors each bring their own phone),
// so at most MAX requests are in flight; the rest queue, and their wait counts in the timings.
const MAX = Number(process.argv[4] || 150);
let inFlight = 0; const queue = [];
const slot = () => (inFlight < MAX ? (inFlight++, Promise.resolve()) : new Promise((r) => queue.push(r)));
const free = () => { const n = queue.shift(); if (n) n(); else inFlight--; };
async function get(p) {
  const t = performance.now();
  await slot();
  try {
    const r = await fetch(`${URL_}/rest/v1/${p}`, { headers: H, signal: AbortSignal.timeout(15000) });
    const b = await r.arrayBuffer(); bytes += b.byteLength;
    codes[r.status] = (codes[r.status] || 0) + 1;
    if (!r.ok) errors++;
  } catch (e) { errors++; const c = e.name === 'TimeoutError' ? 'timeout >15s' : e.cause?.code || e.name || 'network'; codes[c] = (codes[c] || 0) + 1; }
  free();
  lat.push(performance.now() - t);
}
async function visitor() {
  const t = performance.now();
  await Promise.all(PATHS.map(get)); // same as the app: five reads in parallel
  visit.push(performance.now() - t);
}
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return Math.round(s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]); };

const start = performance.now();
const jobs = [];
for (let i = 0; i < N; i++) {
  jobs.push(new Promise((res) => setTimeout(() => visitor().then(res), (i / N) * SPREAD * 1000)));
}
await Promise.all(jobs);
const secs = (performance.now() - start) / 1000;
console.log(JSON.stringify({
  visitors: N, overSeconds: SPREAD, requests: lat.length, errors, statusCodes: codes, totalSeconds: +secs.toFixed(1),
  requestsPerSecond: +(lat.length / secs).toFixed(1), MB: +(bytes / 1e6).toFixed(2),
  request_ms: { p50: pct(lat, 50), p95: pct(lat, 95), p99: pct(lat, 99), max: Math.round(Math.max(...lat)) },
  homeLoad_ms: { p50: pct(visit, 50), p95: pct(visit, 95), p99: pct(visit, 99), max: Math.round(Math.max(...visit)) },
}, null, 1));
