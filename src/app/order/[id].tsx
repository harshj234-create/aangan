import { router, useLocalSearchParams } from 'expo-router';
import { buzz } from '@/lib/haptics';
import * as Clipboard from 'expo-clipboard';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { OrderTimeline } from '@/components/OrderTimeline';
import { ThanksCard } from '@/components/ThanksCard';
import { Avatar, Badge, Button, Card, Divider, Field, NotFound, Notice, Row, Screen, Txt } from '@/components/ui';
import * as Linking from 'expo-linking';
import { AUTO_DECLINE_HOURS, buyerScore, canRate, canSeeOrder, dayKey, useMe, useStore, realId } from '@/data/store';
import { canPayNow, isUtr, PAYABLE, REFUNDS_URL, upiReady } from '@/lib/paySafety';
import { startOrderPayment } from '@/data/payments';
import type { OrderStatus } from '@/data/types';
import { useT, type Key } from '@/i18n';
import { isPhoneBrowser, useWide } from '@/lib/wide';
import { PAGE, Serif, W } from '@/components/web/look';
import { colors } from '@/theme';
import { useState } from 'react';

// Off until a payment partner and Harsh's go-ahead: Welcome promises Aangan never holds money.
const ONLINE_PAY = process.env.EXPO_PUBLIC_ONLINE_PAY === '1';


export default function OrderDetail() {
  const { id: linkId } = useLocalSearchParams<{ id: string }>();
  const id = realId(linkId);
  const { state, actions } = useStore();
  const { me } = useMe();
  const { t, L, money, dateLabel, ago } = useT();
  const [payBusy, setPayBusy] = useState(false);
  const [payNote, setPayNote] = useState('');
  const [upiCopied, setUpiCopied] = useState(false);
  const [utr, setUtr] = useState('');
  const [utrErr, setUtrErr] = useState('');
  const [utrBusy, setUtrBusy] = useState(false);
  const wide = useWide();
  const o = state.orders[id];
  if (!o || !me || !canSeeOrder(state, id, me.id)) {
    return <Screen title={t('tabOrders')}><NotFound icon="bag" /></Screen>;
  }
  const shop = state.shops[o.shopId];
  if (!shop) {
    return <Screen title={t('tabOrders')}><NotFound icon="store" /></Screen>;
  }
  const buyer = state.users[o.buyerId];
  const isMaker = shop.ownerId === me.id;
  const myReview = state.reviews.find((r) => r.orderId === o.id && r.fromId === me.id);
  const score = buyerScore(state, o.buyerId);
  const stopped = ['declined', 'cancelled', 'expired'].includes(o.status);
  const addressHidden = o.status === 'placed' || stopped;

  const reorder = () => {
    const cart: Record<string, number> = {};
    for (const i of o.items) if (i.productId && state.products[i.productId]?.available) cart[i.productId] = i.qty;
    router.push({ pathname: '/order/new', params: { shopId: o.shopId, cart: JSON.stringify(cart) } });
  };

  const makerAction: Partial<Record<OrderStatus, { label: Key; next: OrderStatus }>> = {
    accepted: { label: 'startMaking', next: 'making' },
    making: { label: 'markReady', next: 'ready' },
    ready: { label: 'markDelivered', next: 'delivered' },
  };
  const act = makerAction[o.status];
  // Payment safety (021): pay only through the Pay button, "Paid" only when the maker confirms.
  const payable = PAYABLE.includes(o.status);
  const payNowOk = canPayNow(o);
  const amt = o.total.toLocaleString('en-IN');
  const first = L(shop.ownerName).split(' ')[0];
  // Who the other side is, by first name: the maker for a buyer, the buyer for a maker.
  const otherFirst = isMaker ? (buyer?.name || '').split(' ')[0] : first;
  const paidLine = o.paidAt ? <Notice tone="green" icon="check" text={t('paidConfirmed', { date: dateLabel(dayKey(new Date(o.paidAt))) })} /> : null;
  const sendUtr = async () => {
    if (!isUtr(utr)) { setUtrErr(t('utrBad')); return; }
    setUtrBusy(true);
    const ok = await actions.setUtr(o.id, utr);
    setUtrBusy(false);
    if (!ok) setUtrErr(t('utrBad'));
  };
  const refundBlock = (
    <View style={{ gap: 4 }}>
      <Txt v="small" color={colors.inkMuted}>{t('refundNote')}</Txt>
      <Button label={t('refundLink')} kind="link" small onPress={() => void Linking.openURL(REFUNDS_URL)} style={{ alignSelf: 'flex-start' }} />
    </View>
  );

  const headline = isMaker ? (o.status === 'placed' ? t('makerNewOrder') : t(`st_${o.status}` as Key)) : t(`hero_${o.status}` as Key, { name: L(shop.ownerName).split(' ')[0] });
  const box = { borderWidth: 1, borderColor: W.line, borderRadius: 14, paddingVertical: 6, paddingHorizontal: 4 };
  const headBlock = (
    <>
      <View style={{ gap: 4 }}>
        {wide ? <Serif size={36}>{headline}</Serif> : <Txt v="h1">{headline}</Txt>}
        <Txt v="body" color={colors.inkMuted}>{t('orderFor', { date: dateLabel(o.date), slot: t(o.slot) })} · {t(o.mode === 'pickup' ? (isMaker ? 'modePickup' : 'pickup') : (isMaker ? 'modeDelivery' : 'delivery'))}</Txt>
      </View>

    </>
  );
  const timelineBlock = (
    <>
      <Card>
        {stopped ? (
          <Txt v="body">{t(`st_${o.status}` as Key)} · {ago(o.history[o.history.length - 1].at)}</Txt>
        ) : (
          <OrderTimeline order={o} />
        )}
      </Card>

    </>
  );
  const whoBlock = (
    <>
      <Card
        accessibilityLabel={isMaker ? buyer?.name : L(shop.name)}
        onPress={isMaker ? undefined : () => router.push(`/shop/${shop.id}`)}
      >
        <Row gap={12}>
          <Avatar name={isMaker ? buyer?.name || '' : L(shop.name)} photo={isMaker ? undefined : shop.photo} tint={isMaker ? colors.amberTint : shop.tint} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt v="h3">{isMaker ? buyer?.name : L(shop.name)}</Txt>
            {isMaker ? (
              <Row gap={6} wrap>
                <Badge label={score.count ? t('reliableBuyer', { avg: score.avg.toFixed(1) }) : t('newBuyer')} tone={score.count ? 'green' : 'grey'} />
                {score.askAdvance && <Badge label={t('askAdvance')} tone="red" />}
              </Row>
            ) : <Txt v="small" color={colors.inkMuted}>{L(shop.area)}</Txt>}
          </View>
        </Row>
      </Card>

    </>
  );
  const itemsBlock = (
    <>
      <Card>
        {o.items.map((i, k) => (
          <Row key={k} style={{ justifyContent: 'space-between' }}>
            <Txt v="body" style={{ flex: 1 }}>{i.qty > 1 ? `${i.qty} × ` : ''}{L(i.name)}</Txt>
            <Txt v="body">{money(i.price * i.qty)}</Txt>
          </Row>
        ))}
        {o.deliveryCharge > 0 && <Row style={{ justifyContent: 'space-between' }}><Txt v="body">{t('deliveryFee')}</Txt><Txt v="body">{money(o.deliveryCharge)}</Txt></Row>}
        <Divider />
        <Row style={{ justifyContent: 'space-between' }}><Txt v="h3">{t('total')}</Txt><Txt v="h3">{money(o.total)}</Txt></Row>
        {/* Declined, cancelled or expired: no pickup or delivery is happening, so no address. */}
        {stopped ? null : o.mode === 'delivery' ? (
          <View style={{ gap: 2 }}>
            <Txt v="smallBold" color={colors.inkMuted}>{t('buyerAddress')}</Txt>
            <Txt v="body">{addressHidden && isMaker ? t('addressAfterAccept') : o.address}</Txt>
          </View>
        ) : isMaker ? <Txt v="body" color={colors.inkMuted}>{t('buyerPicksUp')}</Txt> : (
          <View style={{ gap: 2 }}>
            <Txt v="smallBold" color={colors.inkMuted}>{t('pickupFrom')}</Txt>
            <Txt v="body">{addressHidden ? t('pickupAfterAccept', { name: first }) : shop.pickupAddress || t('pickupInChat', { area: L(shop.area), name: L(shop.ownerName).split(' ')[0] })}</Txt>
          </View>
        )}
        {!!o.note && (
          <View style={{ backgroundColor: colors.ivory, borderRadius: 12, padding: 10 }}>
            <Txt v="label" color={colors.inkMuted}>{t('noteForMaker')}</Txt>
            <Txt v="body">{o.note}</Txt>
          </View>
        )}
        {!stopped && <Button label={t('viewBill')} kind="secondary" small icon="receipt" onPress={() => router.push(`/bill/${o.id}`)} style={{ alignSelf: 'flex-start', marginTop: 4 }} />}
      </Card>

    </>
  );
  const nextBlock = (
    <>
      {/* What happens next */}
      {isMaker ? (
        <View style={{ gap: 10 }}>
          {o.status === 'placed' && (
            <>
              <Notice tone="amber" text={t('autoDeclineNote', { h: AUTO_DECLINE_HOURS })} />
              <Row gap={10}>
                <Button label={t('declineOrder')} kind="danger" onPress={() => actions.setOrderStatus(o.id, 'declined')} style={{ flex: 1 }} />
                <Button label={t('acceptOrder')} icon="check" onPress={() => actions.setOrderStatus(o.id, 'accepted')} style={{ flex: 1.4 }} />
              </Row>
            </>
          )}
          {o.mode === 'pickup' && !shop.pickupAddress && !stopped && o.status !== 'placed' && o.status !== 'completed' && (
            <>
              <Notice tone="amber" icon="store" text={t('addPickupAddress')} />
              <Button label={t('addPickupBtn')} kind="secondary" small onPress={() => router.push({ pathname: '/maker/settings', params: { focus: 'pickup' } })} style={{ alignSelf: 'flex-start' }} />
            </>
          )}
          {act?.next === 'delivered' && o.date > dayKey(new Date()) && <Notice tone="amber" icon="clock" text={t('earlyDeliver', { date: dateLabel(o.date) })} />}
          {act && <Button label={t(act.label)} onPress={() => actions.setOrderStatus(o.id, act.next)} />}
          {payable && (
            <>
              {o.payOnHandover && !payNowOk && <Notice tone="amber" text={t('payAtHandoverMaker')} />}
              {paidLine || (
                <>
                  {!!o.utr && <Notice text={t('utrFromBuyer', { utr: o.utr })} />}
                  <Button label={t('gotPayment', { amt })} icon="check" kind="secondary" onPress={() => actions.confirmPaid(o.id)} />
                  <Txt v="small" color={colors.inkMuted}>{t('gotPaymentNote')}</Txt>
                  {payNowOk && (shop.upiVpa ? (
                    <Button
                      label={t('askPayment')}
                      kind="ghost"
                      small
                      onPress={() => {
                        const pa = shop.upiVpa!;
                        actions.sendMessage(o.id, t('payMakerUpi'));
                        if (Platform.OS !== 'web' || isPhoneBrowser()) void Linking.openURL(`upi://pay?pa=${encodeURIComponent(pa)}&am=${o.total}&tn=${encodeURIComponent(o.no)}&cu=INR`);
                      }}
                    />
                  ) : (
                    <Button label={t('noUpi')} kind="ghost" small onPress={() => router.push('/maker/settings')} />
                  ))}
                </>
              )}
              <Notice tone="amber" icon="shield" text={t('makerPayWarn')} />
            </>
          )}
          {canRate(o) && !myReview && <Button label={t('rateBuyer')} kind="coral" icon="star" onPress={() => router.push(`/rate/${o.id}`)} />}
          {myReview && <Notice tone="green" icon="check" text={t('rated', { name: otherFirst })} />}
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {o.status === 'placed' && <Notice tone="amber" text={t('waitingNote', { h: AUTO_DECLINE_HOURS, name: first })} />}
          {o.status === 'placed' && <Notice text={t('payAfterAccept', { name: L(shop.ownerName).split(' ')[0] })} />}
          {o.status === 'delivered' && <Button label={t('confirmArrived')} icon="check" onPress={() => actions.setOrderStatus(o.id, 'completed')} />}
          {canRate(o) && !myReview && <Button label={t('rateOrder')} kind="coral" icon="star" onPress={() => router.push(`/rate/${o.id}`)} />}
          {myReview && <Notice tone="green" icon="check" text={t('rated', { name: otherFirst })} />}
          {['completed', 'declined', 'expired', 'cancelled'].includes(o.status) && !o.requestId && <Button label={t('reorder')} kind="secondary" icon="refresh" onPress={reorder} />}

          {shop.demo && ['placed', 'accepted', 'making', 'ready'].includes(o.status) && <Button label={t('demoNext')} kind="ghost" small onPress={() => actions.demoNext(o.id)} />}
          {payable && (paidLine || (!payNowOk ? <Notice tone="amber" text={t('payAtHandover', { name: first })} /> : (
            <>
              <Notice text={t('payDirect')} />
              {!upiReady(shop) ? <Notice tone="amber" text={t(shop.upiVpa ? 'upiBeingChecked' : 'upiNotAdded', { name: first })} /> : Platform.OS === 'web' && !isPhoneBrowser() ? (
                // Computers can't open UPI apps: show the ID to pay from a phone.
                <View style={{ gap: 8, padding: 14, borderRadius: 14, backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line }}>
                  <Txt v="body">{t('upiOnComputer', { amt: o.total })}</Txt>
                  <Row gap={10}>
                    <Txt v="bodyBold" style={{ flex: 1, userSelect: 'text' } as object}>{shop.upiVpa}</Txt>
                    <Button label={upiCopied ? t('upiCopied') : t('copyUpi')} small kind="secondary" icon={upiCopied ? 'check' : undefined} onPress={() => { void Clipboard.setStringAsync(shop.upiVpa!); setUpiCopied(true); buzz('tap'); setTimeout(() => setUpiCopied(false), 2000); }} />
                  </Row>
                </View>
              ) : (
                <Button
                  label={t('payNow', { amt })}
                  onPress={() => {
                    void Linking.openURL(`upi://pay?pa=${encodeURIComponent(shop.upiVpa!)}&am=${o.total}&tn=${encodeURIComponent(o.no)}&cu=INR`);
                  }}
                />
              )}
              <Notice tone="amber" icon="shield" text={t('payStepWarn')} />
              {o.utr ? <Notice icon="check" text={t('utrSent', { utr: o.utr, name: first })} /> : (
                <View style={{ gap: 8 }}>
                  <Field label={t('utrLabel')} value={utr} onChangeText={(v) => { setUtr(v.replace(/[^0-9 ]/g, '').slice(0, 15)); setUtrErr(''); }} keyboardType="number-pad" hint={t('utrHint')} error={utrErr} maxLength={15} />
                  <Button label={t('utrSave')} kind="secondary" small busy={utrBusy} disabled={!utr.trim()} onPress={() => void sendUtr()} style={{ alignSelf: 'flex-start' }} />
                </View>
              )}
              {ONLINE_PAY && (
                <Button
                  label={t('payOnline')}
                  kind="secondary"
                  busy={payBusy}
                  onPress={async () => {
                    setPayBusy(true);
                    setPayNote('');
                    const res = await startOrderPayment(o.id);
                    setPayBusy(false);
                    if (!res.ok) setPayNote(res.error === 'online_required' ? t('payOnlineNeedBackend') : t('payOnlineFail'));
                    else setPayNote(t('payOnlineOpened'));
                  }}
                />
              )}
              {!!payNote && <Txt v="small" color={colors.inkMuted}>{payNote}</Txt>}
            </>
          )))}
        </View>
      )}

    </>
  );
  const cancelBlock = (
    <>
      {!isMaker && o.status === 'placed' && <Button label={t('cancelOrder')} kind="link" onPress={() => actions.setOrderStatus(o.id, 'cancelled')} />}
    </>
  );
  const thanksBlock = (
    <>
      {/* A thank-you and a nudge to tell friends, once the order has arrived. */}
      {!isMaker && (o.status === 'delivered' || o.status === 'completed') && <ThanksCard order={o} shop={shop} title={t('checkoutThanks')} body={t('checkoutThanksSub', { name: L(shop.ownerName).split(' ')[0] })} />}

    </>
  );
  const footBlock = (
    <>
      {!isMaker && refundBlock}
      <Row gap={10}>
        <Button label={t('chat')} kind="secondary" icon="chat" onPress={() => router.push(`/chat/${o.id}`)} style={{ flex: 1 }} />
        <Button label={t('report')} kind="ghost" icon="flag" small onPress={() => router.push({ pathname: '/report', params: { type: isMaker ? 'buyer' : 'order', id: o.id } })} style={{ flex: 1 }} />
      </Row>
    </>
  );

  // Laptops: the order on the left, who it's with and what to do next on the right. Phones keep one column.
  if (wide) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: W.bg }} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={[PAGE, { paddingTop: 28, paddingBottom: 64, gap: 24 }]}>
          <Pressable accessibilityRole="link" onPress={() => router.push(isMaker ? '/sell/orders' : '/buy/orders')}>
            <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{`${t('tabOrders')} / ${t('orderNo', { no: o.no })}`}</Txt>
          </Pressable>
          <View style={{ paddingBottom: 20, borderBottomWidth: 1, borderColor: W.line }}>{headBlock}</View>
          <View style={{ flexDirection: 'row', gap: 40, alignItems: 'flex-start' }}>
            <View style={{ flex: 1, minWidth: 0, gap: 20 }}>
              <View style={box}>{timelineBlock}</View>
              <View style={box}>{itemsBlock}</View>
              {thanksBlock}
            </View>
            <View style={{ width: 360, gap: 16, position: 'sticky' as never, top: 24 }}>
              <View style={box}>{whoBlock}</View>
              {nextBlock}
              {cancelBlock}
              {footBlock}
            </View>
          </View>
        </View>
      </ScrollView>
    );
  }

  return (
    <Screen title={t('orderNo', { no: o.no })}>
      {headBlock}
      {timelineBlock}
      {whoBlock}
      {itemsBlock}
      {nextBlock}
      {cancelBlock}
      {thanksBlock}
      {footBlock}
    </Screen>
  );
}
