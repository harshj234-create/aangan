import { Redirect } from 'expo-router';
import { WebChats } from '@/components/web/WebChats';
import { useWide } from '@/lib/wide';

/** Laptops: all chats in one page. Phones reach chats from their orders and requests, as before. */
export default function Chats() {
  const wide = useWide();
  if (!wide) return <Redirect href="/buy/orders" />;
  return <WebChats />;
}
