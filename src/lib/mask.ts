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

export function maskContact(text: string): { text: string; hidden: boolean } {
  // Spelled-out and emoji digits count as digits: "nine eight seven…", "९८७…", "9️⃣8️⃣…".
  const digits = text
    .replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x966))
    .replace(/(\d)️?⃣/g, '$1')
    .replace(wordRe, (w) => WORDS[w.toLowerCase()] ?? w);
  const phone = /(?:\+?\s*91|\b0)?[\s.\-()]*[6-9](?:[\s.,\-()]*\d){9}/g;
  const upi = /[a-zA-Z0-9._-]{2,}\s*@\s*[a-zA-Z][a-zA-Z0-9.]*[a-zA-Z]/g;
  const spelled = /\b[\w.]{2,}\s+(?:at|@)\s+\w+\s+(?:dot|\.)\s+\w+/gi;
  const handle = /(^|\s)@[\w.]{3,}/g;
  const links = /\b(?:wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|t\.me|telegram\.me|instagram\.com|instagr\.am|fb\.me|facebook\.com)\/\S*/gi;
  const out = digits
    .replace(links, '••••••')
    .replace(phone, (m) => (/^\s/.test(m) ? ' ' : '') + '••••••')
    .replace(spelled, '••••••')
    .replace(upi, '••••••')
    .replace(handle, '$1••••••');
  if (out === digits) return { text, hidden: false };
  // Once something was hidden, also hide leftover digit runs so a number can't be split across the mask.
  return { text: out.replace(/\d(?:[\s.,\-()]*\d){4,}/g, '••••••'), hidden: true };
}
