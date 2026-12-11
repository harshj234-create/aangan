import { supabase, isOnline } from './supabase';
import {
  mapBulk,
  mapMessage,
  mapOrder,
  mapQuote,
  type BulkRow,
  type MessageRow,
  type OrderRow,
  type QuoteRow,
} from './mappers';
import type { BulkEnquiry, Message, Order, Quote, State } from './types';

type Apply = (fn: (d: State) => void) => void;

/** Subscribe to marketplace postgres_changes. Returns an unsubscribe fn. */
export function subscribeMarketplace(userId: string, apply: Apply): () => void {
  if (!isOnline || !supabase) return () => {};

  const channel = supabase
    .channel(`aangan-market-${userId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (payload) => {
      apply((d) => {
        if (payload.eventType === 'DELETE' && payload.old && 'id' in payload.old) {
          delete d.orders[(payload.old as { id: string }).id];
          return;
        }
        const row = payload.new as OrderRow;
        if (!row?.id) return;
        const prev = d.orders[row.id];
        const mapped = mapOrder(row, prev?.history.map((h) => ({
          order_id: row.id,
          status: h.status,
          at: new Date(h.at).toISOString(),
        })) || []);
        if (prev && prev.status !== mapped.status) {
          mapped.history = [...prev.history, { status: mapped.status, at: Date.now() }];
        }
        d.orders[row.id] = mapped;
      });
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
      apply((d) => {
        const msg = mapMessage(payload.new as MessageRow);
        if (d.messages.some((m) => m.id === msg.id)) return;
        d.messages.push(msg);
      });
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'quotes' }, (payload) => {
      apply((d) => {
        const row = payload.new as QuoteRow;
        if (!row?.request_id) return;
        const r = d.requests[row.request_id];
        if (!r) return;
        const q = mapQuote(row);
        r.quotes = r.quotes.filter((x) => x.id !== q.id && x.shopId !== q.shopId);
        r.quotes.push(q);
      });
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'bulk_enquiries' }, (payload) => {
      apply((d) => {
        if (payload.eventType === 'DELETE' && payload.old && 'id' in payload.old) {
          d.bulkEnquiries = d.bulkEnquiries.filter((b) => b.id !== (payload.old as { id: string }).id);
          return;
        }
        const b = mapBulk(payload.new as BulkRow);
        const i = d.bulkEnquiries.findIndex((x) => x.id === b.id);
        if (i >= 0) d.bulkEnquiries[i] = b;
        else d.bulkEnquiries.unshift(b);
      });
    })
    .subscribe();

  return () => {
    void supabase?.removeChannel(channel);
  };
}

export type { Apply, Order, Message, Quote, BulkEnquiry };
