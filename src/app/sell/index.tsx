import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { OrderCard, StatGrid } from '@/components/shop';
import { Button, Empty, Hero, Notice, Row, SectionTitle, Txt } from '@/components/ui';
import { dayKey, sellsFood, tx, useMe, useStore } from '@/data/store';
import { useT } from '@/i18n';
import { PlanNotice } from '@/components/PlanNotice';
import { ShopChecklist, shopSteps } from '@/components/ShopChecklist';
import { AppHeader } from '@/components/header';
import { pinLabel } from '@/components/PinSheet';
import { WebMakerDesk } from '@/components/web/WebMakerDesk';
import { useWide } from '@/lib/wide';
import { colors, space } from '@/theme';

// Her home screen: today's orders, this week's earnings and new reviews. Nothing more.

export default function MakerToday() {
  const { state, actions } = useStore();
  const { me, myShop } = useMe();
  const { t, L, money, lang } = useT();
  const wide = useWide();
  if (!myShop || !me) return null;

  const orders = Object.values(state.orders).filter((o) => o.shopId === myShop.id);
  const fresh = orders.filter((o) => o.status === 'placed').sort((a, b) => a.createdAt - b.createdAt);
  const today = dayKey(new Date());
  const todays = orders.filter((o) => o.date === today && ['accepted', 'making', 'ready'].includes(o.status));
  const week = Date.now() - 7 * 86400000;
  const earned = orders.filter((o) => ['delivered', 'completed'].includes(o.status) && (o.history[o.history.length - 1]?.at ?? 0) > week).reduce((a, o) => a + o.total, 0);
  const reviews = state.reviews.filter((r) => r.by === 'buyer' && r.toId === myShop.id && r.at > week).length;
  const everCompleted = orders.some((o) => o.status === 'completed');
  const productCount = Object.values(state.products).filter((p) => p.shopId === myShop.id).length;
  // While the shop is still getting ready, one checklist replaces the separate verify / pending / FSSAI notices.
  const setup = shopSteps(myShop, productCount, orders.length).some((s) => !s.done);

  if (wide) {
    // Laptops: a dashboard lined up with the top bar. Notices and orders on the left, numbers on the right.
    const notices = (
      <>
        {myShop.holiday && <Notice tone="amber" icon="pause" text={t('holidayOn')} />}
        {myShop.suspended && <Notice tone="red" icon="flag" text={t('suspended')} />}
        <PlanNotice shop={myShop} />
        {setup ? <ShopChecklist shop={myShop} /> : (<>
        {(myShop.level === 'none' || myShop.level === 'basic') && (
          <Row gap={12}><View style={{ flex: 1 }}><Notice tone="coral" icon="shield" text={t('verifyNow')} /></View><Button label={t('verification')} small onPress={() => router.push('/maker/verify')} /></Row>
        )}
        {myShop.level === 'pending' && <Notice icon="clock" text={t('pendingNote')} />}
        {myShop.level === 'verified' && sellsFood(myShop) && !myShop.fssai && (
          <Row gap={12}><View style={{ flex: 1 }}><Notice tone="amber" icon="shield" text={t('fssaiBlocks')} /></View><Button label={t('shopSettings')} small kind="secondary" onPress={() => router.push('/maker/settings')} /></Row>
        )}
        {!everCompleted && myShop.level === 'verified' && <Notice tone="green" icon="star" text={t('firstOrderFree')} />}
        </>)}
      </>
    );
    return <WebMakerDesk notices={notices} fresh={fresh} todays={todays} earned={earned} />;
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.ivory }} contentContainerStyle={{ paddingBottom: 150 }} showsVerticalScrollIndicator={false}>
      <Hero style={{ paddingBottom: 24, gap: 12 }}>
        <AppHeader
          onEmerald
          cluster={myShop.pincode ? pinLabel(myShop.pincode, lang, tx(myShop.area, 'en')) : tx(myShop.area, 'en')}
          onClusterPress={() => router.push('/maker/settings')}
        />
        <View style={{ paddingHorizontal: space.lg, gap: 20 }}>
        <View style={{ gap: 8 }}>
          <Txt v="small" color={colors.mistOnEmerald} numberOfLines={1}>{L(myShop.name)}</Txt>
          <Txt v="display" color={colors.ivory}>{t('tabToday')}</Txt>
        </View>
        <Row gap={12}>
          <HeroStat label={t('newOrders')} value={String(fresh.length)} hot={fresh.length > 0} />
          <HeroStat label={t('thisWeek')} value={money(earned)} />
        </Row>
        </View>
      </Hero>

      <View style={{ padding: space.lg, gap: space.lg }}>
      {myShop.holiday && <Notice tone="amber" icon="pause" text={t('holidayOn')} />}
      {myShop.suspended && <Notice tone="red" icon="flag" text={t('suspended')} />}
      <PlanNotice shop={myShop} />
      {setup && <ShopChecklist shop={myShop} />}
      {!setup && (myShop.level === 'none' || myShop.level === 'basic') && (
        <View style={{ gap: 8 }}>
          <Notice tone="coral" icon="shield" text={t('verifyNow')} />
          <Button label={t('verification')} small onPress={() => router.push('/maker/verify')} style={{ alignSelf: 'flex-start' }} />
        </View>
      )}
      {!setup && myShop.level === 'pending' && <Notice icon="clock" text={t('pendingNote')} />}
      {!setup && myShop.level === 'verified' && sellsFood(myShop) && !myShop.fssai && (
        <View style={{ gap: 8 }}>
          <Notice tone="amber" icon="shield" text={t('fssaiBlocks')} />
          <Button label={t('shopSettings')} small kind="secondary" onPress={() => router.push('/maker/settings')} style={{ alignSelf: 'flex-start' }} />
        </View>
      )}
      {!setup && !everCompleted && myShop.level === 'verified' && <Notice tone="green" icon="star" text={t('firstOrderFree')} />}

      <StatGrid items={[
        { label: t('todaysOrders'), value: String(todays.length) },
        { label: t('newReviews'), value: String(reviews) },
      ]} />

      {!!fresh.length && <SectionTitle title={t('newOrders')} />}
      {fresh.map((o) => <OrderCard key={o.id} order={o} as="maker" />)}

      <SectionTitle title={t('todaysOrders')} />
      {todays.length ? todays.map((o) => <OrderCard key={o.id} order={o} as="maker" />) : (
        <Empty icon="today" text={t('nothingToday')} action={<Button label={t('shareShop')} small kind="secondary" icon="share" onPress={() => router.push('/maker/share')} />} />
      )}
      </View>
    </ScrollView>
  );
}

function HeroStat({ label, value, hot }: { label: string; value: string; hot?: boolean }) {
  return (
    <View style={{ flex: 1, gap: 2, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.lineOnEmerald }}>
      <Txt v="h1" color={hot ? colors.saffronSoft : colors.ivory}>{value}</Txt>
      <Txt v="small" color={colors.mistOnEmerald}>{label}</Txt>
    </View>
  );
}
