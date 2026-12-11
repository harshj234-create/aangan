import { router } from 'expo-router';
import { Badge, Button, Card, Empty, Notice, Row, Screen, Txt } from '@/components/ui';
import { canTakeOrders, useMe, useStore } from '@/data/store';
import { useT, type Key } from '@/i18n';
import { colors } from '@/theme';

// Buyer requests near her. Her own category first, then the rest.

export default function MakerRequests() {
  const { state } = useStore();
  const { me, myShop } = useMe();
  const { t, L, money, dateLabel, ago } = useT();
  if (!myShop || !me) return null;
  const ready = canTakeOrders(myShop);
  const list = Object.values(state.requests)
    .filter((r) => r.status === 'open' && r.buyerId !== me.id)
    .sort((a, b) => Number(b.category === myShop.category) - Number(a.category === myShop.category) || b.createdAt - a.createdAt);

  return (
    <Screen title={t('nearbyRequests')} back={false}>
      {!ready && <Notice tone="coral" icon="shield" text={t('verifyNow')} />}
      {!list.length && <Empty icon="bell" text={t('noNearbyRequests')} />}
      {list.map((r) => {
        const mine = r.quotes.find((q) => q.shopId === myShop.id);
        return (
          <Card key={r.id} onPress={ready ? () => router.push(`/quote/${r.id}`) : undefined}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Badge label={t(`cat_${r.category}` as Key)} tone={r.category === myShop.category ? 'teal' : 'grey'} />
              <Txt v="small" color={colors.inkMuted}>{ago(r.createdAt)}</Txt>
            </Row>
            <Txt v="h3">{L(r.text)}</Txt>
            <Txt v="small" color={colors.inkMuted}>
              {[L(r.area), `${t('reqBy')}: ${dateLabel(r.date)}`, r.budget ? `${t('budgetLabel')} ${money(r.budget)}` : ''].filter(Boolean).join(' · ')}
            </Txt>
            {!ready ? null : mine ? <Badge label={t('priceSent', { n: mine.price.toLocaleString('en-IN') })} tone="green" icon="check" /> : (
              <Button label={t('sendPrice')} small icon="send" onPress={() => router.push(`/quote/${r.id}`)} style={{ alignSelf: 'flex-start' }} />
            )}
          </Card>
        );
      })}
    </Screen>
  );
}
