import { isNewShop } from '@/lib/paySafety';
import { router } from 'expo-router';
import { Fragment } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { buyerScore, canTakeOrders, completedCount, shopRating, useStore } from '@/data/store';
import type { Order, OrderStatus, Shop } from '@/data/types';
import { useT, type Key } from '@/i18n';
import { colors, radius } from '@/theme';
import { Icon, LogoMark, type IconName } from './Icon';
import { Avatar, Badge, Card, Row, Stars, Thumb, Txt } from './ui';
import { CAT_LOOK } from '@/data/cats';
import { nearRank, placeOf } from '@/lib/pincode';

/**
 * How near a shop is, from the buyer's PIN code: "Your PIN code" or "In Ghaziabad". Distances in km are
 * not shown, because the app doesn't know them for the buyer. Falls back to the shop's area.
 */
export function useNear() {
  const { state } = useStore();
  const { t, L } = useT();
  const pin = state.session.pincode;
  return (shop: Shop): string => {
    if (pin && shop.pincode) {
      const r = nearRank(pin, shop.pincode);
      if (r === 0) return t('nearSamePin');
      const place = placeOf(shop.pincode);
      if (r <= 2 && place) return t('nearIn', { place });
    }
    return L(shop.area);
  };
}

const FOOD: Shop['category'][] = ['cakes', 'sweets', 'meals'];

export function clockLabel(hour: number, hi: boolean) {
  const h12 = hour % 12 || 12;
  if (hi) return `${h12} बजे`;
  return `${h12} ${hour < 12 ? 'am' : 'pm'}`;
}

export function ShopBadges({ shop, inline }: { shop: Shop; inline?: boolean }) {
  const { t } = useT();
  const W = inline ? Fragment : Row;
  return (
    <W {...(inline ? {} : { gap: 6, wrap: true })}>
      {shop.trusted ? <Badge label={t('trustedMaker')} tone="teal" icon="shield" /> : shop.level === 'verified' ? <Badge label={t('verifiedMaker')} tone="teal" icon="check" /> : null}
      {FOOD.includes(shop.category) && !!shop.fssai && <Badge label={shop.fssaiChecked ? t('fssaiChecked', { n: shop.fssai }) : t('fssaiUnchecked')} tone={shop.fssaiChecked ? 'green' : 'grey'} icon={shop.fssaiChecked ? 'check' : undefined} />}
      {shop.holiday && <Badge label={t('onHoliday')} tone="amber" icon="pause" />}
    </W>
  );
}

export function RatingLine({ shopId }: { shopId: string }) {
  const { state } = useStore();
  const { t } = useT();
  const r = shopRating(state, shopId);
  const shop = state.shops[shopId];
  // New-maker limits (021) on: "Nayi dukaan" says it, in place of "New on Aangan".
  if (shop && shop.level === 'verified' && isNewShop(state, shop)) return <Badge label={t('newShop')} tone="coral" />;
  if (r.count < 5) return <Badge label={t('newOnAangan')} tone="coral" />;
  return (
    <Row gap={6}>
      <Stars value={r.avg} size={14} />
      <Txt v="small" color={colors.inkMuted}>{t('ratingLine', { avg: r.avg.toFixed(1), count: r.count })}</Txt>
    </Row>
  );
}

/** The cover of a shop: the first product photo, or the category's colour and icon. */
export function ShopCover({ shop, height = 120, round = 0 }: { shop: Shop; height?: number; round?: number }) {
  const { state } = useStore();
  const look = CAT_LOOK[shop.category];
  const photo = Object.values(state.products).find((p) => p.shopId === shop.id && p.photo)?.photo;
  return <Thumb photo={photo} tint={look.bg} fg={look.fg} icon={look.icon} size={height} width="100%" round={round} />;
}

function priceFrom(state: ReturnType<typeof useStore>['state'], shopId: string) {
  const items = Object.values(state.products).filter((p) => p.shopId === shopId && p.available);
  return { items, min: items.length ? Math.min(...items.map((p) => p.price)) : 0 };
}

/** Stitch B1.4 feed card: photo left, name/rating/distance/price right. */
export function MakerFeedCard({ shop }: { shop: Shop }) {
  const { state } = useStore();
  const { t, L } = useT();
  const { min } = priceFrom(state, shop.id);
  const r = shopRating(state, shop.id);
  const done = completedCount(state, shop.id);
  const look = CAT_LOOK[shop.category];
  const near = useNear();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/shop/${shop.id}`)}
      style={({ pressed }) => [{
        flexDirection: 'row', gap: 14, padding: 12,
        backgroundColor: colors.panel, borderRadius: radius.card,
        borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
        opacity: pressed ? 0.92 : 1,
      }]}
    >
      <View style={{ width: 96, height: 96, borderRadius: radius.md, overflow: 'hidden' }}>
        <ShopCover shop={shop} height={96} round={0} />
      </View>
      <View style={{ flex: 1, minWidth: 0, justifyContent: 'center', gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Txt v="h3" numberOfLines={1} style={{ flexShrink: 1 }}>{L(shop.name)}</Txt>
          {(shop.trusted || shop.level === 'verified') && (
            <Badge label={shop.trusted ? t('trustedMaker') : t('verifiedMaker')} tone="teal" icon="check" />
          )}
        </View>
        <Txt v="small" color={colors.inkMuted} numberOfLines={2}>
          {t(`cat_${shop.category}` as Key)} · {near(shop)}
          {done > 0 ? ` · ${t(done === 1 ? 'ordersCountOne' : 'ordersCount', { n: done })}` : ''}
        </Txt>
        <Row gap={8}>
          {r.count >= 5 ? (
            <Row gap={4}>
              <Icon name="star" size={14} color={colors.saffron} />
              <Txt v="smallBold">{r.avg.toFixed(1)}</Txt>
            </Row>
          ) : (
            <Txt v="small" color={colors.saffronInk}>{t('newOnAangan')}</Txt>
          )}
          {min > 0 && <Txt v="smallBold" color={colors.emerald}>{t('from', { n: min.toLocaleString('en-IN') })}</Txt>}
        </Row>
        <View style={{ width: 36, height: 3, borderRadius: 2, backgroundColor: look.bg, marginTop: 2 }} />
      </View>
    </Pressable>
  );
}

/** Stitch maker row: 72px tile + courtyard mark, hairline, no photo card. */
export function ShopRow({ shop }: { shop: Shop }) {
  const { state } = useStore();
  const { t, L } = useT();
  const { min } = priceFrom(state, shop.id);
  const near = useNear();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/shop/${shop.id}`)}
      style={({ pressed }) => [{ opacity: pressed ? 0.75 : 1 }]}
    >
      <View style={{ flexDirection: 'row', gap: 16, paddingVertical: 16 }}>
        <View style={{
          width: 72,
          height: 72,
          borderRadius: radius.md,
          backgroundColor: shop.tint || CAT_LOOK[shop.category].bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <View style={{ opacity: 0.4 }}>
            <LogoMark size={32} wall={colors.emerald} dot={colors.saffron} />
          </View>
        </View>
        <View style={{ flex: 1, minWidth: 0, justifyContent: 'center', gap: 2 }}>
          <Txt v="h3" numberOfLines={1}>{L(shop.name)}</Txt>
          <Txt v="small" color={colors.inkMuted} numberOfLines={1}>
            {t(`cat_${shop.category}` as Key)} · {near(shop)}
          </Txt>
          {min > 0 && <Txt v="small" color={colors.saffronInk} style={{ marginTop: 4 }}>{t('fromPrice', { n: min.toLocaleString('en-IN') })}</Txt>}
        </View>
      </View>
      <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.line }} />
    </Pressable>
  );
}

export function ShopCard({ shop }: { shop: Shop }) {
  const { state } = useStore();
  const { t, L, lang } = useT();
  const { items, min } = priceFrom(state, shop.id);
  const open = canTakeOrders(shop);
  const done = completedCount(state, shop.id);
  const near = useNear();
  return (
    <Card onPress={() => router.push(`/shop/${shop.id}`)} style={{ padding: 0, overflow: 'hidden', gap: 0 }}>
      <View>
        <ShopCover shop={shop} height={112} />
        <Row gap={6} style={{ position: 'absolute', top: 12, right: 12 }}>
          {!open && !shop.holiday && <Pill label={t('closedNow')} />}
          {min > 0 && <Pill label={t('from', { n: min.toLocaleString('en-IN') })} strong />}
        </Row>
        <View style={{ position: 'absolute', left: 16, bottom: -26, borderRadius: 32, borderWidth: 3, borderColor: colors.panel }}>
          <Avatar name={L(shop.name)} photo={shop.photo} tint={shop.tint} size={56} />
        </View>
      </View>
      <View style={{ padding: 16, paddingTop: 34, gap: 8 }}>
        <View style={{ gap: 2 }}>
          <Txt v="h3" numberOfLines={1}>{L(shop.name)}</Txt>
          <Txt v="small" color={colors.inkMuted} numberOfLines={1}>
            {t(`cat_${shop.category}` as Key)} · {near(shop)}
          </Txt>
        </View>
        <RatingLine shopId={shop.id} />
        <ShopBadges shop={shop} />
        <Txt v="small" color={colors.inkMuted}>{t('orderCutoff', { time: clockLabel(shop.toHour, lang === 'hi') })}</Txt>
        {done > 0 && <Txt v="small" color={colors.inkMuted}>{t(done === 1 ? 'ordersCountOne' : 'ordersCount', { n: done })}</Txt>}
        {!!items.length && (
          <Txt v="small" color={colors.inkMuted} numberOfLines={1}>{items.slice(0, 3).map((p) => L(p.name)).join('  ·  ')}</Txt>
        )}
      </View>
    </Card>
  );
}

/** A smaller card for the "loved nearby" carousel. */
export function ShopTile({ shop }: { shop: Shop }) {
  const { state } = useStore();
  const { t, L } = useT();
  const r = shopRating(state, shop.id);
  const { min } = priceFrom(state, shop.id);
  const near = useNear();
  return (
    <Card onPress={() => router.push(`/shop/${shop.id}`)} style={{ width: 210, padding: 0, overflow: 'hidden', gap: 0 }}>
      <ShopCover shop={shop} height={128} />
      <View style={{ padding: 14, gap: 4 }}>
        <Txt v="bodyBold" numberOfLines={1}>{L(shop.name)}</Txt>
        <Row gap={6}>
          {r.count >= 5 ? (
            <>
              <Icon name="star" size={14} color={colors.amber} />
              <Txt v="small" color={colors.ink}>{r.avg.toFixed(1)}</Txt>
            </>
          ) : <Txt v="small" color={colors.saffronInk} numberOfLines={1}>{t('newOnAangan')}</Txt>}
        </Row>
        <Txt v="small" color={colors.inkMuted} numberOfLines={1}>{near(shop)}</Txt>
        {min > 0 && <Txt v="smallBold" color={colors.emerald}>{t('from', { n: min.toLocaleString('en-IN') })}</Txt>}
      </View>
    </Card>
  );
}

function Pill({ label, strong }: { label: string; strong?: boolean }) {
  return (
    <View style={{ backgroundColor: strong ? colors.panel : 'rgba(7,42,32,0.72)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
      <Txt v="label" color={strong ? colors.ink : colors.ivory}>{label}</Txt>
    </View>
  );
}

const tone: Record<OrderStatus, 'teal' | 'coral' | 'green' | 'amber' | 'grey' | 'red'> = {
  placed: 'amber', accepted: 'teal', making: 'teal', ready: 'coral', delivered: 'green', completed: 'green', declined: 'red', cancelled: 'grey', expired: 'grey',
};

export function StatusBadge({ status, maker }: { status: OrderStatus; maker?: boolean }) {
  const { t } = useT();
  // The maker is the one being waited for, so a new order reads as theirs to answer.
  return <Badge label={maker && status === 'placed' ? t('needsAnswer') : t(`st_${status}` as Key)} tone={tone[status]} />;
}

export function OrderCard({ order, as }: { order: Order; as: 'buyer' | 'maker' }) {
  const { state } = useStore();
  const { t, L, money, dateLabel } = useT();
  const shop = state.shops[order.shopId];
  const buyer = state.users[order.buyerId];
  const title = as === 'buyer' ? L(shop?.name) : buyer?.name || '';
  const items = order.items.map((i) => (i.qty > 1 ? `${i.qty} × ` : '') + L(i.name)).join(', ');
  const score = as === 'maker' ? buyerScore(state, order.buyerId) : null;
  return (
    <Card onPress={() => router.push(`/order/${order.id}`)} accessibilityLabel={`${title}, ${items}`}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Txt v="small" color={colors.inkMuted}>{t('orderNo', { no: order.no })}</Txt>
        <StatusBadge status={order.status} maker={as === 'maker'} />
      </Row>
      <View style={{ gap: 2 }}>
        <Txt v="h3" numberOfLines={1}>{title}</Txt>
        <Txt v="body" numberOfLines={2}>{items}</Txt>
      </View>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap={6}>
          <Icon name="clock" size={16} color={colors.inkMuted} />
          <Txt v="small" color={colors.inkMuted}>{dateLabel(order.date)} · {t(`slotShort_${order.slot}` as Key)} · {t(order.mode === 'pickup' ? (as === 'maker' ? 'modePickup' : 'pickup') : (as === 'maker' ? 'modeDelivery' : 'delivery'))}</Txt>
        </Row>
        <Txt v="bodyBold">{money(order.total)}</Txt>
      </Row>
      {score?.askAdvance && <Badge label={t('askAdvance')} tone="red" />}
    </Card>
  );
}

export function StatGrid({ items }: { items: { label: string; value: string; tone?: 'coral' | 'teal' }[] }) {
  return (
    <Row gap={12} wrap>
      {items.map((it) => (
        <View key={it.label} style={{ flexGrow: 1, flexBasis: '45%', backgroundColor: it.tone === 'coral' ? colors.amberTint : colors.panel, borderRadius: 20, padding: 16, gap: 2, borderWidth: 1, borderColor: colors.line }}>
          <Txt v="h1" color={it.tone === 'coral' ? colors.saffronInk : colors.ink}>{it.value}</Txt>
          <Txt v="small" color={colors.inkMuted}>{it.label}</Txt>
        </View>
      ))}
    </Row>
  );
}

/** "+" until added, then − n + in one pill. Buttons are 36pt with 4pt hit slop (44pt targets). */
export function QtyControl({ name, n, set }: { name: string; n: number; set: (n: number) => void }) {
  const { t, lang } = useT();
  const btn = (d: number, icon: IconName, label: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={4} onPress={() => set(Math.max(0, Math.min(20, n + d)))}
      style={({ pressed }) => ({ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: n ? 'transparent' : colors.emerald, opacity: pressed ? 0.6 : 1 })}>
      <Icon name={icon} size={18} color={n ? colors.emerald : colors.white} />
    </Pressable>
  );
  if (!n) return btn(1, 'plus', `${t('add')} ${name}`);
  return (
    <View accessibilityLabel={`${name}: ${n}`} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.ivory2, borderRadius: 18 }}>
      {btn(-1, n === 1 ? 'trash' : 'minus', lang === 'hi' ? 'एक कम' : 'One less')}
      <Txt v="bodyBold" style={{ minWidth: 20, textAlign: 'center' }}>{n}</Txt>
      {btn(1, 'plus', lang === 'hi' ? 'एक और' : 'One more')}
    </View>
  );
}

