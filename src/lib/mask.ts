/**
 * Hide phone numbers, UPI IDs and WhatsApp links typed into chat. UX only: the server must run
 * the same check before storing a message (Stage 3), since a modified app can skip this.
 */
export function maskContact(text: string): { text: string; hidden: boolean } {
  const digits = text.replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x966)); // Devanagari digits
  const phone = /(?:\+?\s*91|\b0)?[\s.\-()]*[6-9](?:[\s.\-()]*\d){9}/g;
  const upi = /[a-zA-Z0-9._-]{2,}\s*@\s*[a-zA-Z]{2,}/g;
  const wa = /\b(?:wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\/\S*/gi;
  const out = digits.replace(wa, '••••••').replace(phone, (m) => (/^\s/.test(m) ? ' ' : '') + '••••••').replace(upi, '••••••');
  return { text: out === digits ? text : out, hidden: out !== digits };
}
