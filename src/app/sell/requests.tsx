import { router } from 'expo-router';
import { View } from 'react-native';
import { Badge, Button, Card, Empty, Grid, Notice, Row, Screen, Txt } from '@/components/ui';
import { canTakeOrders, orderBlock, useMe, useStore } from '@/data/store';
import { PlanNotice } from '@/components/PlanNotice';
import { requestFitsShop } from '@/data/cats';
import { useT, type Key } from '@/i18n';
import { colors } from '@/theme';

// Buyer requests in her category (plus ones marked Other).

export default function MakerRequests() {
  const { state } = useStore();
  const { me, myShop } = useMe();
  const { t, L, money, dateLabel, ago } = useT();
  if (!myShop || !me) return null;
  const ready = canTakeOrders(myShop);
  const list = Object.values(state.requests)
    .filter((r) => r.status === 'open' && r.buyerId !== me.id && requestFitsShop(r.category, myShop.category))
    .sort((a, b) => Number(b.category === myShop.category) - Number(a.category === myShop.category) || b.createdAt - a.createdAt);

  return (
    <Screen title={t('nearbyRequests')} back={false} layout="full">
      {!ready && orderBlock(myShop) === 'fssai' && (
        <View style={{ gap: 8 }}>
          <Notice tone="amber" icon="shield" text={t('fssaiBlocks')} />
          <Button label={t('shopSettings')} small kind="secondary" onPress={() => router.push('/maker/settings')} style={{ alignSelf: 'flex-start' }} />
        </View>
      )}
      {!ready && orderBlock(myShop) === 'verify' && (
        <View style={{ gap: 8 }}>
          <Notice tone="coral" icon="shield" text={t('verifyNow')} />
          <Button label={t('verification')} small onPress={() => router.push('/maker/verify')} style={{ alignSelf: 'flex-start' }} />
        </View>
      )}
      {!ready && orderBlock(myShop) === 'holiday' && <Notice tone="amber" icon="pause" text={t('holidayOn')} />}
      {!ready && orderBlock(myShop) === 'subscribe' && <PlanNotice shop={myShop} />}
      {!list.length && <Empty icon="bell" text={t('noNearbyRequests')} />}
      <Grid>
      {list.map((r) => {
        const mine = r.quotes.find((q) => q.shopId === myShop.id);
        return (
          <Card key={r.id}>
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
      </Grid>
    </Screen>
  );
}
