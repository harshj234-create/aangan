/** Only in-app paths: blocks "//evil.com" and full URLs passed as ?next=. */
export const safeNext = (n?: string) => (n && n.startsWith('/') && !n.startsWith('//') ? n : '/');

/** Screens that need an account. Everything else (home, shops, legal) is open to visitors. */
export const PRIVATE = new Set(['order', 'request', 'chat', 'quote', 'rate', 'report', 'feedback', 'maker', 'sell', 'admin', 'subscribe', 'bulk', 'society', 'about-you']);
export const MAKER = new Set(['maker', 'sell']);
