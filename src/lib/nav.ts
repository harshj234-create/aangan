import { router } from 'expo-router';
/** Only in-app paths: blocks "//evil.com" and full URLs passed as ?next=. */
export const safeNext = (n?: string) => (n && n.startsWith('/') && !n.startsWith('//') ? n : '/');

/** Screens that need an account. Everything else (home, shops, legal) is open to visitors. */
export const PRIVATE = new Set(['order', 'chats', 'bill', 'request', 'chat', 'quote', 'rate', 'report', 'feedback', 'maker', 'sell', 'admin', 'subscribe', 'bulk', 'society', 'about-you']);
export const MAKER = new Set(['maker', 'sell']);

/** Back, or home when the screen was opened straight from a link and there is nothing to go back to. */
export const goBack = () => {
  if (router.canGoBack()) router.back();
  else router.replace('/');
};
