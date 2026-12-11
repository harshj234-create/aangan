import { supabase } from '@/data/supabase';

/** Supabase Realtime broadcast — no custom WebSocket server. Offline: local store only. */
export function subscribeTyping(
  threadId: string,
  me: string,
  onPeer: (fromId: string, on: boolean) => void,
) {
  if (!supabase) return () => {};
  const ch = supabase.channel(`aangan-typing:${threadId}`, { config: { broadcast: { self: false } } });
  ch.on('broadcast', { event: 'typing' }, (msg) => {
    const fromId = (msg.payload as { fromId?: string })?.fromId;
    const on = !!(msg.payload as { on?: boolean })?.on;
    if (fromId && fromId !== me) onPeer(fromId, on);
  });
  ch.subscribe();
  const client = supabase;
  return () => { void client.removeChannel(ch); };
}

export function broadcastTyping(threadId: string, fromId: string, on: boolean) {
  if (!supabase) return;
  const ch = supabase.channel(`aangan-typing:${threadId}`);
  void ch.subscribe((status) => {
    if (status === 'SUBSCRIBED') {
      void ch.send({ type: 'broadcast', event: 'typing', payload: { fromId, on } });
    }
  });
}
