/**
 * Hide phone numbers, UPI IDs, emails, social handles and chat links typed into the app. UX only: the
 * server must run the same check before storing text (Stage 3), since a modified app can skip this.
 */
const WORDS: Record<string, string> = {
  zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9',
  shunya: '0', ek: '1', do: '2', teen: '3', char: '4', paanch: '5', panch: '5', chhe: '6', che: '6', saat: '7', aath: '8', nau: '9',
  शून्य: '0', एक: '1', दो: '2', तीन: '3', चार: '4', पांच: '5', पाँच: '5', छह: '6', छः: '6', सात: '7', आठ: '8', नौ: '9',
};
const wordRe = new RegExp(`(?<![\\p{L}\\p{M}])(?:${Object.keys(WORDS).join('|')})(?![\\p{L}\\p{M}])`, 'giu');

/**
 * Spelled-out and emoji digits count as digits: "nine eight seven…", "९८७…", "9️⃣8️⃣…". Keeps, for each
 * character of the digit form, where it came from in the typed text, so only the hidden part changes and
 * words like "do" or "one" elsewhere stay as typed.
 */
function asDigits(text: string): { s: string; from: number[]; to: number[] } {
  let s = '';
  const from: number[] = [];
  const to: number[] = [];
  const re = new RegExp(`[०-९]|(\\d)️?⃣|${wordRe.source}`, 'giu');
  let last = 0;
  for (const m of text.matchAll(re)) {
    const at = m.index ?? 0;
    for (let i = last; i < at; i++) { s += text[i]; from.push(i); to.push(i + 1); }
    const w = m[0];
    const d = /[०-९]/.test(w) ? String(w.charCodeAt(0) - 0x966) : m[1] ?? WORDS[w.toLowerCase()] ?? w;
    for (const c of d) { s += c; from.push(at); to.push(at + w.length); }
    last = at + w.length;
  }
  for (let i = last; i < text.length; i++) { s += text[i]; from.push(i); to.push(i + 1); }
  return { s, from, to };
}

export function maskContact(text: string): { text: string; hidden: boolean } {
  const { s, from, to } = asDigits(text);
  const phone = /(?:\+?\s*91|\b0)?[\s.\-()]*[6-9](?:[\s.,\-()]*\d){9}/g;
  const upi = /[a-zA-Z0-9._-]{2,}\s*@\s*[a-zA-Z][a-zA-Z0-9.]*[a-zA-Z]/g;
  const spelled = /\b[\w.]{2,}\s+(?:at|@)\s+\w+\s+(?:dot|\.)\s+\w+/gi;
  const handle = /(?:^|\s)@[\w.]{3,}/g;
  const links = /\b(?:wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|t\.me|telegram\.me|instagram\.com|instagr\.am|fb\.me|facebook\.com)\/\S*/gi;
  const spans: [number, number][] = [];
  for (const re of [links, phone, spelled, upi, handle]) {
    for (const m of s.matchAll(re)) {
      let a = m.index ?? 0;
      const b = a + m[0].length;
      while (a < b && /\s/.test(s[a])) a++; // keep the space before a number or handle
      if (a < b) spans.push([a, b]);
    }
  }
  if (!spans.length) return { text, hidden: false };
  // Once something was hidden, also hide leftover digit runs so a number can't be split across the mask.
  for (const m of s.matchAll(/\d(?:[\s.,\-()]*\d){4,}/g)) spans.push([m.index ?? 0, (m.index ?? 0) + m[0].length]);
  // Back to the typed text: each span covers whole typed words, merged where they touch.
  const typed = spans
    .map(([a, b]) => [from[a], to[b - 1]] as [number, number])
    .sort((x, y) => x[0] - y[0]);
  const merged: [number, number][] = [];
  for (const [a, b] of typed) {
    const top = merged[merged.length - 1];
    if (top && a <= top[1]) top[1] = Math.max(top[1], b);
    else merged.push([a, b]);
  }
  let out = '';
  let at = 0;
  for (const [a, b] of merged) { out += text.slice(at, a) + '••••••'; at = b; }
  return { text: out + text.slice(at), hidden: true };
}
