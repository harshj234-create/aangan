import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { slotPassed, useMe, useStore } from '@/data/store';
import type { BuyerRequest, Order, Quote } from '@/data/types';
import { useT } from '@/i18n';
import { colors } from '@/theme';
import { Button, Chip, Divider, Field, Notice, Row, Sheet, Txt } from './ui';

const SLOTS = ['morning', 'afternoon', 'evening'] as const;

/**
 * Accepting a maker's price: the buyer picks the time and pickup or delivery the shop offers, on the
 * maker's ready-by day. Before 15 Dec 2026 every accepted quote became "Evening, pickup" without asking.
 */
export function AcceptQuoteSheet({ r, q, onClose }: { r: BuyerRequest; q: Quote | null; onClose: () => void }) {
  const { state, actions } = useStore();
  const { me } = useMe();
  const { t, L, money, dateLabel } = useT();
  const shop = q ? state.shops[q.shopId] : undefined;
  const [slot, setSlot] = useState<Order['slot'] | null>(null);
  const [mode, setMode] = useState<Order['mode'] | null>(null);
  const [address, setAddress] = useState(me?.address ?? '');
  const [err, setErr] = useState('');
  if (!q || !shop) return null;
  const slotNow = slot && !slotPassed(q.readyBy, slot) ? slot : SLOTS.find((s) => !slotPassed(q.readyBy, s)) ?? 'evening';
  const modeNow: Order['mode'] = mode ?? (shop.pickup === false ? 'delivery' : 'pickup');
  const fee = modeNow === 'delivery' ? shop.deliveryCharge : 0;
  const late = q.readyBy > r.date;

  const confirm = () => {
    if (slotPassed(q.readyBy, slotNow)) return setErr(t('errSlotPassed'));
    if (modeNow === 'delivery' && !address.trim()) return setErr(t('errAddress'));
    if (modeNow === 'delivery') actions.updateUser({ address: address.trim() });
    const oid = actions.acceptQuote(r.id, q.id, { slot: slotNow, mode: modeNow, address: modeNow === 'delivery' ? address.trim() : undefined });
    if (!oid) return setErr(t('notSellingYet'));
    onClose();
    router.push(`/order/${oid}`);
  };

  return (
    <Sheet visible onClose={onClose} title={t('acceptWhenHow')}>
      <View style={{ gap: 14 }}>
        <Txt v="body">{L(shop.name)} · {money(q.price)} · {t('readyBy', { date: dateLabel(q.readyBy) })}</Txt>
        {late && <Notice tone="amber" icon="clock" text={t('readyAfterNeed', { date: dateLabel(r.date) })} />}
        <View style={{ gap: 8 }}>
          <Txt v="smallBold">{t('slot')}</Txt>
          <Row gap={8} wrap>
            {SLOTS.map((s) => <Chip key={s} label={t(s)} selected={slotNow === s} disabled={slotPassed(q.readyBy, s)} onPress={() => { setSlot(s); setErr(''); }} />)}
          </Row>
        </View>
        <View style={{ gap: 8 }}>
          <Txt v="smallBold">{t('howGet')}</Txt>
          <Row gap={8} wrap>
            {shop.pickup !== false && <Chip label={t('pickup')} icon="store" selected={modeNow === 'pickup'} onPress={() => setMode('pickup')} />}
            {shop.deliver && <Chip label={`${t('delivery')} · ${money(shop.deliveryCharge)}`} icon="truck" selected={modeNow === 'delivery'} onPress={() => setMode('delivery')} />}
          </Row>
          {modeNow === 'delivery' && <Field label={t('address')} value={address} onChangeText={(v) => { setAddress(v); setErr(''); }} placeholder={t('addressPh')} multiline />}
        </View>
        <Divider />
        <Row style={{ justifyContent: 'space-between' }}><Txt v="h3">{t('total')}</Txt><Txt v="h3">{money(q.price + fee)}</Txt></Row>
        {!!err && <Txt v="small" color={colors.danger}>{err}</Txt>}
        <Button label={`${t('accept')} · ${money(q.price + fee)}`} icon="check" onPress={confirm} />
      </View>
    </Sheet>
  );
}
