import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Platform } from 'react-native';
import { OrderCard } from '@/components/shop';
import { Avatar, Card, Chip, Empty, Row, Screen, Txt } from '@/components/ui';
import { useMe, useStore } from '@/data/store';
import { useT } from '@/i18n';
import { colors } from '@/theme';

type Seg = 'new' | 'progress' | 'done' | 'messages';

export default function MakerOrders() {
  const { state } = useStore();
  const { myShop } = useMe();
  const { t, ago } = useT();
  const [seg, setSeg] = useState<Seg>('new');
  if (!myShop) return null;

  const orders = Object.values(state.orders).filter((o) => o.shopId === myShop.id);
  const groups: Record<Exclude<Seg, 'messages'>, typeof orders> = {
    new: orders.filter((o) => o.status === 'placed').sort((a, b) => a.createdAt - b.createdAt),
    progress: orders.filter((o) => ['accepted', 'making', 'ready', 'delivered'].includes(o.status)).sort((a, b) => a.date.localeCompare(b.date)),
    done: orders.filter((o) => ['completed', 'declined', 'cancelled', 'expired'].includes(o.status)).sort((a, b) => b.createdAt - a.createdAt),
  };

  // Questions buyers asked before ordering, newest first.
  const threads = new Map<string, { last: number; text: string; buyerId: string }>();
  for (const m of state.messages) {
    if (!m.threadId.startsWith(`ask:${myShop.id}:`)) continue;
    const buyerId = m.threadId.split(':')[2];
    const cur = threads.get(m.threadId);
    if (!cur || m.at > cur.last) threads.set(m.threadId, { last: m.at, text: m.text, buyerId });
  }
  const list = [...threads.entries()].sort((a, b) => b[1].last - a[1].last);

  return (
    <Screen title={t('tabOrders')} back={false}>
      <ScrollView horizontal showsHorizontalScrollIndicator={Platform.OS === 'web'} contentContainerStyle={{ gap: 8 }}>
        <Chip label={`${t('incoming')} · ${groups.new.length}`} selected={seg === 'new'} onPress={() => setSeg('new')} />
        <Chip label={`${t('inProgress')} · ${groups.progress.length}`} selected={seg === 'progress'} onPress={() => setSeg('progress')} />
        <Chip label={t('doneOrders')} selected={seg === 'done'} onPress={() => setSeg('done')} />
        <Chip label={`${t('messages')} · ${list.length}`} selected={seg === 'messages'} onPress={() => setSeg('messages')} />
      </ScrollView>
      {seg === 'messages' ? (
        list.length ? list.map(([id, v]) => (
          <Card key={id} onPress={() => router.push(`/chat/${encodeURIComponent(id)}`)}>
            <Row gap={12}>
              <Avatar name={state.users[v.buyerId]?.name || '?'} tint={colors.amberTint} size={44} />
              <Row style={{ flex: 1, justifyContent: 'space-between' }}>
                <Txt v="bodyBold">{state.users[v.buyerId]?.name}</Txt>
                <Txt v="small" color={colors.inkMuted}>{ago(v.last)}</Txt>
              </Row>
            </Row>
            <Txt v="small" color={colors.inkMuted} numberOfLines={2}>{v.text}</Txt>
          </Card>
        )) : <Empty icon="chat" text={t('noMessages')} />
      ) : groups[seg].length ? groups[seg].map((o) => <OrderCard key={o.id} order={o} as="maker" />) : <Empty icon="bag" text={t('noMakerOrders')} />}
    </Screen>
  );
}
