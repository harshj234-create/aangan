import { Redirect } from 'expo-router';
import { WebChats } from '@/components/web/WebChats';
import { useWide } from '@/lib/wide';
import { WebGate } from '@/components/web/WebAccount';
import { useMe } from '@/data/store';
import { useW } from '@/components/web/words';

/** Laptops: all chats in one page. Phones reach chats from their orders and requests, as before. */
export default function Chats() {
  const wide = useWide();
  const { me } = useMe();
  const w = useW();
  if (!wide) return <Redirect href="/buy/orders" />;
  if (!me) return <WebGate title={w('chats')} text={w('chatsGate')} />;
  return <WebChats />;
}
