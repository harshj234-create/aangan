import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { QtyControl } from '@/components/shop';
import { CAT_LOOK } from '@/data/cats';
import { Button, Card, Chip, ChipRow, Divider, NotFound, Field, Notice, Row, Screen, SidePanel, Thumb, Txt } from '@/components/ui';
import { addDays, dayKey, foodAskOnly, openOn, slotPassed, takesOrdersHere, useMe, useStore } from '@/data/store';
import type { CategoryId, Order } from '@/data/types';
import { useT, type Key } from '@/i18n';
import { buzz } from '@/lib/haptics';
import { useWide } from '@/lib/wide';
import { colors } from '@/theme';

export default function NewOrder() {
  const params = useLocalSearchParams<{ shopId: string; cart?: string; fromSlip?: string; threadId?: string }>();
  const { state, actions } = useStore();
  const { me } = useMe();
  const { t, L, money, dateLabel } = useT();
  const shop = state.shops[params.shopId];
  const slip = params.fromSlip ? state.messages.find((m) => m.id === params.fromSlip)?.slip : undefined;
  const [cart, setCart] = useState<Record<string, number>>(() => {
    // A shop link can carry any numbers: keep whole quantities from 1 to 99 only.
    try {
      const raw = JSON.parse(params.cart || '{}') as Record<string, unknown>;
      return Object.fromEntries(Object.entries(raw).filter(([, n]) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 99)) as Record<string, number>;
    } catch { return {}; }
  });
  const [pick, setPick] = useState<string>(slip?.readyBy ?? '');
  const [slot, setSlot] = useState<Order['slot']>('evening');
  const [mode, setMode] = useState<Order['mode']>(state.shops[params.shopId]?.pickup === false ? 'delivery' : 'pickup');
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [address, setAddress] = useState(me?.address ?? '');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const wide = useWide();

  const items = Object.entries(cart).filter(([, n]) => n > 0).map(([pid, qty]) => ({ p: state.products[pid], qty })).filter((x) => x.p);
  const notice = slip ? 0 : items.reduce((m, x) => Math.max(m, x.p!.noticeDays), 0);
  const days = useMemo(() => Array.from({ length: 12 }, (_, i) => addDays(i)), []);
  if (!shop) return <Screen title={t('yourOrder')}><NotFound icon="store" /></Screen>;
  if (foodAskOnly(shop)) return <Screen title={t('yourOrder')}><Notice icon="info" text={t('foodAskOnly')} /></Screen>;

  const sum = slip ? slip.price : items.reduce((a, x) => a + x.p.price * x.qty, 0);
  const fee = mode === 'delivery' ? shop.deliveryCharge : 0;
  const SLOTS = ['morning', 'afternoon', 'evening'] as const;
  // A price from a maker is for their ready-by day only. Today counts only while a slot is still ahead.
  const dayOk = (d: Date, i: number) => (slip ? dayKey(d) === slip.readyBy : i >= notice && shop.days.includes(d.getDay()) && openOn(state, shop, d)) && SLOTS.some((s) => !slotPassed(dayKey(d), s));
  const firstOk = days.find(dayOk);
  // Earliest day that works is picked for the buyer; one tap to change it.
  const date = pick || (firstOk ? dayKey(firstOk) : '');
  // If the chosen slot has already started today, move to the next one that hasn't.
  const slotNow = date && slotPassed(date, slot) ? SLOTS.find((s) => !slotPassed(date, s)) ?? slot : slot;

  const place = () => {
    if (busy) return;
    if (!slip && !items.length) return setErr(t('emptyCart'));
    if (!date) return setErr(t('errDate'));
    if (slotPassed(date, slotNow)) return setErr(t('errSlotPassed'));
    if (mode === 'delivery' && !address.trim()) return setErr(t('errAddress'));
    if (mode === 'delivery') actions.updateUser({ address: address.trim() });
    const id = slip && params.fromSlip && params.threadId
      ? actions.placeFromSlip({
        threadId: params.threadId, messageId: params.fromSlip, date, slot: slotNow, mode,
        address: mode === 'delivery' ? address.trim() : undefined, note: note.trim() || undefined,
      })
      : actions.placeOrder({
        shopId: shop.id, date, slot: slotNow, mode, address: mode === 'delivery' ? address.trim() : undefined, note: note.trim() || undefined,
        items: items.map((x) => ({ productId: x.p.id, name: x.p.name, price: x.p.price, qty: x.qty })),
      });
    if (!id) return setErr(t(takesOrdersHere(shop) ? 'orderFailed' : 'notSellingYet'));
    setBusy(true);
    // Show the tick for a beat so people see it went through, then open the order.
    setPlaced(true);
    buzz('success');
    setTimeout(() => router.replace(`/order/${id}`), 700);
  };

  const totals = (
    <>
      <Row style={{ justifyContent: 'space-between' }}><Txt v="body">{t('subtotal')}</Txt><Txt v="body">{money(sum)}</Txt></Row>
      {fee > 0 && <Row style={{ justifyContent: 'space-between' }}><Txt v="body">{t('deliveryFee')}</Txt><Txt v="body">{money(fee)}</Txt></Row>}
      <Divider />
      <Row style={{ justifyContent: 'space-between' }}><Txt v="h3">{t('total')}</Txt><Txt v="h3">{money(sum + fee)}</Txt></Row>
    </>
  );

  return (
    <Screen
      title={t('yourOrder')}
      // Laptops: the bill and the Place order button stay in view on the right, like a checkout.
      aside={wide ? (
        <>
          <SidePanel title={L(shop.name)}>
            {date ? <Txt v="small" color={colors.inkMuted} style={{ fontSize: 13 }}>{`${dateLabel(date)} · ${t(slotNow)} · ${mode === 'delivery' ? t('delivery') : t('pickup')}`}</Txt> : null}
            {totals}
          </SidePanel>
          <Notice text={t('payDirect')} />
        </>
      ) : undefined}
      footer={
        <>
          {!!err && <Txt v="small" color={colors.danger}>{err}</Txt>}
          <Button label={placed ? t('orderPlaced') : `${t('placeOrder')} · ${money(sum + fee)}`} onPress={place} busy={busy} done={placed} />
        </>
      }
    >
      {!wide && <Txt v="h2">{L(shop.name)}</Txt>}
      <Card>
        {slip ? (
          <View style={{ gap: 6 }}>
            <Txt v="bodyBold">{slip.item}</Txt>
            <Txt v="small" color={colors.inkMuted}>{money(slip.price)}{slip.eggless ? ` · ${t('eggless')}` : ''} · {t('slipReadyBy')} {dateLabel(slip.readyBy)}</Txt>
          </View>
        ) : (
          <>
            {items.map((x, i) => (
              <View key={x.p.id} style={{ gap: 10 }}>
                {i > 0 && <Divider />}
                <Row gap={12}>
                  <Thumb photo={x.p.photo} tint={CAT_LOOK[shop.category].bg} fg={CAT_LOOK[shop.category].fg} icon={CAT_LOOK[shop.category].icon} size={52} round={12} />
                  <View style={{ flex: 1 }}>
                    <Txt v="bodyBold">{L(x.p.name)}</Txt>
                    <Txt v="small" color={colors.inkMuted}>{money(x.p.price)}{x.p.unit ? ' · ' + L(x.p.unit) : ''}</Txt>
                  </View>
                  <QtyControl name={L(x.p.name)} n={x.qty} set={(n) => setCart({ ...cart, [x.p.id]: n })} />
                </Row>
              </View>
            ))}
            {!items.length && <Txt v="body" color={colors.inkMuted}>{t('emptyCart')}</Txt>}
          </>
        )}
      </Card>

      <View style={{ gap: 10 }}>
        <Txt v="h3">{t('when')}</Txt>
        {notice > 0 && firstOk && <Txt v="small" color={colors.inkMuted}>{t('noticeWarn', { date: dateLabel(dayKey(firstOk)) })}</Txt>}
        <ChipRow>
          {days.map((d, i) => {
            const key = dayKey(d);
            const works = shop.days.includes(d.getDay());
            const full = works && !openOn(state, shop, d);
            const ok = dayOk(d, i);
            return <Chip key={key} label={full ? `${dateLabel(key)} · ${t('fullDay')}` : dateLabel(key)} selected={date === key} disabled={!ok} onPress={() => { setPick(key); setErr(''); }} />;
          })}
        </ChipRow>
      </View>

      <View style={{ gap: 10 }}>
        <Txt v="h3">{t('slot')}</Txt>
        <Row gap={8} wrap>
          {SLOTS.map((s) => <Chip key={s} label={t(s)} selected={slotNow === s} disabled={!!date && slotPassed(date, s)} onPress={() => { setSlot(s); setErr(''); }} />)}
        </Row>
      </View>

      <View style={{ gap: 10 }}>
        <Txt v="h3">{t('howGet')}</Txt>
        <Row gap={8} wrap>
          {shop.pickup && <Chip label={t('pickup')} icon="store" selected={mode === 'pickup'} onPress={() => setMode('pickup')} />}
          {shop.deliver && <Chip label={`${t('delivery')} · ${money(shop.deliveryCharge)}`} icon="truck" selected={mode === 'delivery'} onPress={() => setMode('delivery')} />}
        </Row>
        {mode === 'delivery' && <Field label={t('address')} value={address} onChangeText={(v) => { setAddress(v); setErr(''); }} placeholder={t('addressPh')} multiline />}
      </View>

      <Field label={`${t('noteForMaker')} (${t('optional')})`} value={note} onChangeText={setNote} placeholder={t(NOTE_PH[shop.category] ?? 'notePh')} multiline />

      {!wide && <Card>{totals}</Card>}
      {!wide && <Notice text={t('payDirect')} />}
    </Screen>
  );
}

/** Note box example that fits what the shop makes; a plain one for anything else. */
const NOTE_PH: Partial<Record<CategoryId, Key>> = {
  cakes: 'notePh_cakes', sweets: 'notePh_sweets', meals: 'notePh_meals', stitching: 'notePh_stitching',
  mehndi: 'notePh_mehndi', gifts: 'notePh_gifts', art: 'notePh_art',
};
