import { planLapsed } from '@/lib/plan';
import { goBack } from '@/lib/nav';
import { buzz } from '@/lib/haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CAT_LOOK } from '@/data/cats';
import { Glass } from '@/components/Glass';
import { Icon, type IconName } from '@/components/Icon';
import { clockLabel, QtyControl, RatingLine, ShopBadges, ShopCover } from '@/components/shop';
import { Avatar, Badge, Button, Card, Divider, NotFound, Notice, Row, Screen, SectionTitle, Stars, Thumb, Txt } from '@/components/ui';
import { canTakeOrders, foodAskOnly, reviewVisible, sellsFood, takesOrdersHere, threadIdFor, useMe, useStore } from '@/data/store';
import { useT, type Key } from '@/i18n';
import { WebShop } from '@/components/web/WebShop';
import { useWide } from '@/lib/wide';
import { colors, space } from '@/theme';

export default function ShopPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, actions } = useStore();
  const { me } = useMe();
  const { t, L, lang, money, ago } = useT();
  const [cart, setCart] = useState<Record<string, number>>({});
  const insets = useSafeAreaInsets();
  const wide = useWide();
  const shop = state.shops[id];
  if (!shop) return <Screen title=""><NotFound icon="store" /></Screen>;
  if (wide) return <WebShop shop={shop} />;

  const mine = shop.ownerId === me?.id;
  const products = Object.values(state.products).filter((p) => p.shopId === shop.id && (p.available || mine)).sort((a, b) => a.createdAt - b.createdAt);
  const reviews = state.reviews.filter((r) => r.by === 'buyer' && r.toId === shop.id && reviewVisible(state, r)).sort((a, b) => b.at - a.at);
  const following = !!me && shop.followers.includes(me.id);
  const signIn = () => router.push({ pathname: '/sign-in', params: { next: `/shop/${shop.id}` } });
  const open = takesOrdersHere(shop) && !mine;
  const askOnly = canTakeOrders(shop) && foodAskOnly(shop) && !mine;
  const count = Object.values(cart).reduce((a, n) => a + n, 0);
  const sum = products.reduce((a, p) => a + (cart[p.id] || 0) * p.price, 0);
  const dayNames = t('dayNames').split(',');
  const days = shop.days.length === 7 ? t('everyDay') : shop.days.map((d) => dayNames[d]).join(', ');
  const hour = (h: number) => clockLabel(h, lang === 'hi');
  const look = CAT_LOOK[shop.category];

  return (
    <Screen
      pad={false}
      footer={count > 0 ? <Button label={t('viewOrder', { total: sum.toLocaleString('en-IN') })} icon="bag" onPress={() => router.push({ pathname: '/order/new', params: { shopId: shop.id, cart: JSON.stringify(cart) } })} /> : undefined}
    >
      <View>
        <View style={{ height: 210 + insets.top, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, overflow: 'hidden' }}>
          <ShopCover shop={shop} height={210 + insets.top} />
        </View>
        <Row style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, justifyContent: 'space-between' }}>
          <RoundBtn icon="back" label={t('back')} onPress={() => (router.canGoBack() ? goBack() : router.replace('/'))} />
          {!mine && <RoundBtn icon="flag" label={t('report')} onPress={() => router.push({ pathname: '/report', params: { type: 'shop', id: shop.id } })} />}
        </Row>
        <View style={{ position: 'absolute', left: space.lg + 4, bottom: -40, borderRadius: 48, borderWidth: 4, borderColor: colors.ivory }}>
          <Avatar name={L(shop.name)} photo={shop.photo} tint={shop.tint} size={84} />
        </View>
      </View>

      <View style={{ paddingHorizontal: space.lg, paddingTop: 48, gap: space.lg }}>
      <View style={{ gap: 10 }}>
        <View style={{ gap: 4 }}>
          <Txt v="h1">{L(shop.name)}</Txt>
          <Txt v="small" color={colors.inkMuted}>{L(shop.ownerName)} · {L(shop.area)}{state.session.pincode && shop.pincode === state.session.pincode ? ' · ' + t('nearSamePin') : ''}</Txt>
        </View>
        <Row gap={10} wrap>
          <RatingLine shopId={shop.id} />
          {(shop.followerCount ?? shop.followers.length) >= 5 && <Txt v="small" color={colors.inkMuted}>· {t('followers', { n: shop.followerCount ?? shop.followers.length })}</Txt>}
        </Row>
        <Row gap={6} wrap>
          <Badge label={t('makesItHerself')} tone="coral" icon="home" />
          <ShopBadges shop={shop} inline />
        </Row>
        {!!L(shop.story) && <Txt v="body" style={{ marginTop: 4 }}>{L(shop.story)}</Txt>}
        {!mine && (
          <Row gap={10} style={{ marginTop: 6 }}>
            <Button label={following ? t('following') : t('follow')} kind={following ? 'secondary' : 'primary'} small icon={following ? 'check' : 'heart'} pop={following} onPress={() => { if (!me) return signIn(); if (!following) buzz('tap'); actions.toggleFollow(shop.id); }} style={{ flex: 1 }} />
            <Button label={t('askQuestion')} kind="secondary" small icon="chat" onPress={() => (me ? router.push(`/chat/${encodeURIComponent(threadIdFor(shop.id, me.id))}`) : signIn())} style={{ flex: 1 }} />
          </Row>
        )}
      </View>

      <Card style={{ gap: 14 }}>
        <Row gap={12}><IconLine icon="clock" text={`${t('orderDays')}: ${t('hoursLine', { days, from: hour(shop.fromHour), to: hour(shop.toHour) })}`} /></Row>
        <Divider />
        <Row gap={12}><IconLine icon="truck" text={shop.deliver ? t('pickupOrDelivery', { km: shop.radiusKm, fee: shop.deliveryCharge }) : t('pickupOnly')} /></Row>
      </Card>

      {askOnly && <Notice icon="info" text={t('foodAskOnly')} />}
      {!mine && !open && !askOnly && <Notice tone="amber" text={shop.holiday ? t('onHoliday') : sellsFood(shop) && !shop.fssai && shop.level === 'verified' ? t('foodNeedsFssai', { name: L(shop.ownerName).split(' ')[0] }) : planLapsed(shop) ? t('closedNow') : t('notSellingYet')} />}

      <SectionTitle title={t('whatSheMakes')} />
      <Card style={{ gap: 0, paddingVertical: 4 }}>
        {products.map((p, i) => (
          <View key={p.id}>
            {i > 0 && <Divider />}
            <Row gap={14} style={{ alignItems: 'flex-start', paddingVertical: 12 }}>
              <Thumb photo={p.photo} tint={look.bg} fg={look.fg} icon={look.icon} size={72} round={14} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt v="bodyBold">{L(p.name)}</Txt>
                {!!p.description && <Txt v="small" color={colors.inkMuted} numberOfLines={2}>{L(p.description)}</Txt>}
                <Txt v="small" color={colors.inkMuted}>{[p.unit && L(p.unit), p.noticeDays === 0 ? t('noticeNone') : t(p.noticeDays === 1 ? 'noticeDays' : 'noticeDaysMany', { n: p.noticeDays })].filter(Boolean).join(' · ')}</Txt>
                <Row gap={8} style={{ marginTop: 4, minHeight: 36 }}>
                  <Txt v="bodyBold" color={colors.saffronInk}>{money(p.price)}</Txt>
                  {p.isEggless && <Badge label={t('eggless')} tone="green" />}
                  <View style={{ flex: 1 }} />
                  {open && <QtyControl name={L(p.name)} n={cart[p.id] || 0} set={(n) => setCart({ ...cart, [p.id]: n })} />}
                </Row>
              </View>
            </Row>
          </View>
        ))}
      </Card>

      <SectionTitle title={t('reviews')} />
      {reviews.length ? (
        <Card>
          {reviews.map((r, i) => {
            const order = state.orders[r.orderId];
            return (
              <View key={r.id} style={{ gap: 6 }}>
                {i > 0 && <Divider />}
                <Row style={{ justifyContent: 'space-between', marginTop: i ? 10 : 0 }}>
                  <Txt v="bodyBold">{state.users[r.fromId]?.name || '—'}</Txt>
                  <Txt v="small" color={colors.inkMuted}>{ago(r.at)}</Txt>
                </Row>
                <Stars value={r.stars} size={14} />
                {!!r.tags.length && <Row gap={6} wrap>{r.tags.map((tg) => <Badge key={tg} label={t(`tag_${tg}` as Key)} tone="grey" />)}</Row>}
                {!!L(r.comment) && <Txt v="body">{L(r.comment)}</Txt>}
                {order && <Txt v="small" color={colors.inkMuted}>{order.items.map((x) => L(x.name)).join(', ')}</Txt>}
                {!!r.reply && (
                  <View style={{ backgroundColor: colors.ivory, borderRadius: 12, padding: 10 }}>
                    <Txt v="label" color={colors.inkMuted}>{t('makerReply', { name: L(shop.ownerName) })}</Txt>
                    <Txt v="small">{r.reply}</Txt>
                  </View>
                )}
              </View>
            );
          })}
        </Card>
      ) : <Txt v="body" color={colors.inkMuted}>{t('noReviews')}</Txt>}
      </View>
    </Screen>
  );
}

function RoundBtn({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={8} style={({ pressed }) => pressed && { transform: [{ scale: 0.94 }] }}>
      <Glass interactive style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={20} />
      </Glass>
    </Pressable>
  );
}

function IconLine({ icon, text }: { icon: IconName; text: string }) {
  return (
    <>
      <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: colors.successTint, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={18} color={colors.emerald} /></View>
      <Txt v="small" style={{ flex: 1 }}>{text}</Txt>
    </>
  );
}
