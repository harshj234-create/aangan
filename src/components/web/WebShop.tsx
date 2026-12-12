import { goBack } from '@/lib/nav';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { CAT_LOOK } from '@/data/cats';
import { canTakeOrders, reviewVisible, sellsFood, threadIdFor, useMe, useStore } from '@/data/store';
import type { Product, Shop } from '@/data/types';
import { useT, type Key } from '@/i18n';
import { colors } from '@/theme';
import { CourtyardWatermark } from '../CourtyardWatermark';
import { Icon, type IconName } from '../Icon';
import { clockLabel, QtyControl, RatingLine, ShopBadges } from '../shop';
import { Avatar, Badge, Button, Divider, Notice, Row, Stars, Txt } from '../ui';
import { Footer, PAGE } from './Footer';

/** Laptop shop page: the shop and its products on the left, the order box beside them as you scroll. */
export function WebShop({ shop }: { shop: Shop }) {
  const { state, actions } = useStore();
  const { me } = useMe();
  const { t, L, lang, money, ago } = useT();
  const { width } = useWindowDimensions();
  const [cart, setCart] = useState<Record<string, number>>({});
  const mine = shop.ownerId === me?.id;
  const products = Object.values(state.products).filter((p) => p.shopId === shop.id && (p.available || mine)).sort((a, b) => a.createdAt - b.createdAt);
  const reviews = state.reviews.filter((r) => r.by === 'buyer' && r.toId === shop.id && reviewVisible(state, r)).sort((a, b) => b.at - a.at);
  const following = !!me && shop.followers.includes(me.id);
  const signIn = () => router.push({ pathname: '/sign-in', params: { next: `/shop/${shop.id}` } });
  const open = canTakeOrders(shop) && !mine;
  const chosen = products.filter((p) => cart[p.id]);
  const sum = chosen.reduce((a, p) => a + cart[p.id] * p.price, 0);
  const dayNames = t('dayNames').split(',');
  const days = shop.days.length === 7 ? t('everyDay') : shop.days.map((d) => dayNames[d]).join(', ');
  const hour = (h: number) => clockLabel(h, lang === 'hi');
  const look = CAT_LOOK[shop.category];
  const cover = shop.photo || products.find((p) => p.photo)?.photo;
  const twoUp = width >= 1100;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.ivory }} contentContainerStyle={{ flexGrow: 1 }}>
      <View style={[PAGE, { paddingTop: 20 }]}>
        {/* Breadcrumb */}
        <Row gap={8} style={{ alignItems: 'center', marginBottom: 16 }}>
          <Crumb label={t('tabHome')} onPress={() => (router.canGoBack() ? goBack() : router.replace('/buy'))} />
          <Icon name="chevron" size={14} color={colors.inkMuted} />
          <Crumb label={t(`cat_${shop.category}` as Key)} onPress={() => router.push({ pathname: '/buy', params: { cat: shop.category } })} />
          <Icon name="chevron" size={14} color={colors.inkMuted} />
          <Txt v="small" color={colors.ink} numberOfLines={1}>{L(shop.name)}</Txt>
          <View style={{ flex: 1 }} />
          {!mine && <Crumb label={t('report')} icon="flag" onPress={() => router.push({ pathname: '/report', params: { type: 'shop', id: shop.id } })} />}
        </Row>

        {/* Cover */}
        <View style={{ height: 260, borderRadius: 24, overflow: 'hidden', backgroundColor: look.bg }}>
          {cover ? <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : (
            <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
              <CourtyardWatermark variant="pattern" tone="onIvory" />
              <Icon name={look.icon} size={64} color={look.fg} strokeWidth={1.3} />
            </View>
          )}
        </View>

        {/* Name, trust and the two actions */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 24, marginTop: -52, paddingLeft: 28 }}>
          <View style={{ borderRadius: 60, borderWidth: 5, borderColor: colors.ivory }}>
            <Avatar name={L(shop.name)} photo={shop.photo} tint={shop.tint} size={104} />
          </View>
          <View style={{ flex: 1, gap: 4, paddingTop: 64 }}>
            <Txt v="display" style={{ fontSize: 38, lineHeight: 44, letterSpacing: -0.8 }}>{L(shop.name)}</Txt>
            <Txt v="body" color={colors.inkMuted}>{L(shop.ownerName)} · {L(shop.area)}{shop.km ? ' · ' + t('kmAway', { km: shop.km }) : ''}</Txt>
          </View>
          {!mine && (
            <Row gap={10} style={{ paddingTop: 72, width: 360 }}>
              <Button label={following ? t('following') : t('follow')} kind={following ? 'secondary' : 'primary'} small icon={following ? 'check' : 'heart'} onPress={() => (me ? actions.toggleFollow(shop.id) : signIn())} style={{ flex: 1 }} />
              <Button label={t('askQuestion')} kind="secondary" small icon="chat" onPress={() => (me ? router.push(`/chat/${encodeURIComponent(threadIdFor(shop.id, me.id))}`) : signIn())} style={{ flex: 1 }} />
            </Row>
          )}
        </View>

        <View style={{ flexDirection: 'row', gap: 48, marginTop: 36, alignItems: 'flex-start' }}>
          {/* Left: about, products, reviews */}
          <View style={{ flex: 1, minWidth: 0, gap: 40, paddingBottom: 64 }}>
            <View style={{ gap: 12 }}>
              <Row gap={10} wrap>
                <RatingLine shopId={shop.id} />
                {shop.followers.length >= 5 && <Txt v="small" color={colors.inkMuted}>· {t('followers', { n: shop.followers.length })}</Txt>}
              </Row>
              <Row gap={6} wrap>
                <Badge label={t('makesItHerself')} tone="coral" icon="home" />
                <ShopBadges shop={shop} inline />
              </Row>
              {!!L(shop.story) && <Txt v="body" style={{ fontSize: 17, lineHeight: 27, maxWidth: 680 }}>{L(shop.story)}</Txt>}
            </View>

            <View style={{ gap: 18 }}>
              <Txt v="h1">{t('whatSheMakes')}</Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -10 }}>
                {products.map((p) => (
                  <View key={p.id} style={{ width: twoUp ? '50%' : '100%', paddingHorizontal: 10, paddingBottom: 20 }}>
                    <ProductCard p={p} shop={shop} n={cart[p.id] || 0} set={open ? (n) => setCart({ ...cart, [p.id]: n }) : undefined} />
                  </View>
                ))}
              </View>
            </View>

            <View style={{ gap: 18 }}>
              <Txt v="h1">{t('reviews')}</Txt>
              {reviews.length ? reviews.map((r, i) => {
                const order = state.orders[r.orderId];
                return (
                  <View key={r.id} style={{ gap: 6 }}>
                    {i > 0 && <Divider />}
                    <Row style={{ justifyContent: 'space-between', marginTop: i ? 14 : 0 }}>
                      <Txt v="bodyBold">{state.users[r.fromId]?.name || '—'}</Txt>
                      <Txt v="small" color={colors.inkMuted}>{ago(r.at)}</Txt>
                    </Row>
                    <Stars value={r.stars} size={14} />
                    {!!r.tags.length && <Row gap={6} wrap>{r.tags.map((tg) => <Badge key={tg} label={t(`tag_${tg}` as Key)} tone="grey" />)}</Row>}
                    {!!L(r.comment) && <Txt v="body" style={{ maxWidth: 680 }}>{L(r.comment)}</Txt>}
                    {order && <Txt v="small" color={colors.inkMuted}>{order.items.map((x) => L(x.name)).join(', ')}</Txt>}
                    {!!r.reply && (
                      <View style={{ backgroundColor: colors.ivory2, borderRadius: 12, padding: 12, maxWidth: 680 }}>
                        <Txt v="label" color={colors.inkMuted}>{t('makerReply', { name: L(shop.ownerName) })}</Txt>
                        <Txt v="small">{r.reply}</Txt>
                      </View>
                    )}
                  </View>
                );
              }) : <Txt v="body" color={colors.inkMuted}>{t('noReviews')}</Txt>}
            </View>
          </View>

          {/* Right: the order box stays in view */}
          <View style={{ width: 360, position: 'sticky', top: 24, gap: 16, paddingBottom: 64 } as object}>
            <View style={{ backgroundColor: colors.panel, borderRadius: 20, borderWidth: 1, borderColor: colors.line, padding: 22, gap: 14, shadowColor: '#14261F', shadowOpacity: 0.06, shadowRadius: 24, shadowOffset: { width: 0, height: 8 } }}>
              <Txt v="h2">{t('yourOrder')}</Txt>
              {!mine && !open ? (
                <Notice tone="amber" text={shop.holiday ? t('onHoliday') : sellsFood(shop) && !shop.fssai && shop.level === 'verified' ? t('foodNeedsFssai') : t('notSellingYet')} />
              ) : chosen.length ? (
                <View style={{ gap: 10 }}>
                  {chosen.map((p) => (
                    <Row key={p.id} gap={10}>
                      <Txt v="small" style={{ flex: 1 }} numberOfLines={2}>{cart[p.id]} × {L(p.name)}</Txt>
                      <Txt v="smallBold">{money(cart[p.id] * p.price)}</Txt>
                    </Row>
                  ))}
                  <Divider />
                  <Row><Txt v="bodyBold" style={{ flex: 1 }}>{t('subtotal')}</Txt><Txt v="bodyBold">{money(sum)}</Txt></Row>
                </View>
              ) : (
                <Txt v="small" color={colors.inkMuted}>{mine ? t('notSellingYet') : t('emptyCart')}</Txt>
              )}
              {open && (
                <Button
                  label={chosen.length ? t('viewOrder', { total: sum.toLocaleString('en-IN') }) : t('yourOrder')}
                  icon="bag"
                  disabled={!chosen.length}
                  onPress={() => router.push({ pathname: '/order/new', params: { shopId: shop.id, cart: JSON.stringify(cart) } })}
                />
              )}
            </View>
            <View style={{ gap: 14, paddingHorizontal: 6 }}>
              <InfoLine icon="clock" text={`${t('orderDays')}: ${t('hoursLine', { days, from: hour(shop.fromHour), to: hour(shop.toHour) })}`} />
              <InfoLine icon="truck" text={shop.deliver ? t('pickupOrDelivery', { km: shop.radiusKm, fee: shop.deliveryCharge }) : t('pickupOnly')} />
              <InfoLine icon="shield" text={t('payDirect')} />
            </View>
          </View>
        </View>
      </View>
      <Footer />
    </ScrollView>
  );
}

function ProductCard({ p, shop, n, set }: { p: Product; shop: Shop; n: number; set?: (n: number) => void }) {
  const { t, L, money } = useT();
  const look = CAT_LOOK[shop.category];
  return (
    <View style={{ backgroundColor: colors.panel, borderRadius: 18, borderWidth: 1, borderColor: n ? colors.emerald : colors.line, overflow: 'hidden' }}>
      <View style={{ aspectRatio: 16 / 10, backgroundColor: look.bg }}>
        {p.photo ? <Image source={{ uri: p.photo }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : (
          <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
            <CourtyardWatermark variant="pattern" tone="onIvory" />
            <Icon name={look.icon} size={40} color={look.fg} strokeWidth={1.4} />
          </View>
        )}
      </View>
      <View style={{ padding: 16, gap: 4 }}>
        <Txt v="bodyBold" numberOfLines={1}>{L(p.name)}</Txt>
        {!!p.description && <Txt v="small" color={colors.inkMuted} numberOfLines={2} style={{ minHeight: 40 }}>{L(p.description)}</Txt>}
        <Txt v="small" color={colors.inkMuted}>{[p.unit && L(p.unit), p.noticeDays === 0 ? t('noticeNone') : t(p.noticeDays === 1 ? 'noticeDays' : 'noticeDaysMany', { n: p.noticeDays })].filter(Boolean).join(' · ')}</Txt>
        <Row gap={8} style={{ marginTop: 8, minHeight: 36 }}>
          <Txt v="h3" color={colors.saffronInk}>{money(p.price)}</Txt>
          {p.isEggless && <Badge label={t('eggless')} tone="green" />}
          <View style={{ flex: 1 }} />
          {set && <QtyControl name={L(p.name)} n={n} set={set} />}
        </Row>
      </View>
    </View>
  );
}

function Crumb({ label, onPress, icon }: { label: string; onPress: () => void; icon?: IconName }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {({ hovered }: { pressed: boolean; hovered?: boolean }) => (
        <>
          {icon && <Icon name={icon} size={14} color={colors.inkMuted} />}
          <Txt v="small" color={colors.inkMuted} style={{ textDecorationLine: hovered ? 'underline' : 'none' }}>{label}</Txt>
        </>
      )}
    </Pressable>
  );
}

function InfoLine({ icon, text }: { icon: IconName; text: string }) {
  return (
    <Row gap={12} style={{ alignItems: 'flex-start' }}>
      <Icon name={icon} size={18} color={colors.emerald} />
      <Txt v="small" style={{ flex: 1 }}>{text}</Txt>
    </Row>
  );
}
