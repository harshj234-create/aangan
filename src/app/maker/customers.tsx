import { router } from 'expo-router';
import { priceTyping, rupeesInput } from '@/lib/money';
import { useMemo, useState } from 'react';
import { Button, Card, Empty, Field, Grid, Screen, SectionTitle, Txt } from '@/components/ui';
import { addDays, dayKey, tx, useMe, useStore } from '@/data/store';
import { useT } from '@/i18n';
import { useWide } from '@/lib/wide';
import { colors } from '@/theme';

export default function Customers() {
  const { state, actions } = useStore();
  const { myShop } = useMe();
  const { t, money } = useT();
  const [guest, setGuest] = useState('');
  const [item, setItem] = useState('');
  const [price, setPrice] = useState('');
  const [err, setErr] = useState('');
  const wide = useWide();
  const shopId = myShop?.id;
  const buyers = useMemo(() => {
    const map = new Map<string, { name: string; n: number; spend: number }>();
    for (const o of Object.values(state.orders)) {
      if (o.shopId !== shopId) continue;
      const u = state.users[o.buyerId];
      const name = o.guestName || u?.name || '—';
      const cur = map.get(o.buyerId) || { name, n: 0, spend: 0 };
      cur.n += 1;
      cur.spend += o.total;
      map.set(o.buyerId, cur);
    }
    return [...map.values()].sort((a, b) => b.n - a.n);
  }, [state.orders, state.users, shopId]);
  if (!myShop) return null;

  const addManual = () => {
    const p = parseInt(rupeesInput(price), 10);
    if (!guest.trim() || !item.trim() || !p) return setErr(t('errProduct'));
    const id = actions.createManualOrder({
      guestName: guest.trim(),
      items: [{ name: item.trim(), price: p, qty: 1 }],
      date: dayKey(addDays(1)),
      slot: 'evening',
      mode: 'pickup',
    });
    if (!id) return setErr(t('notSellingYet'));
    setGuest(''); setItem(''); setPrice(''); setErr('');
    router.push(`/order/${id}`);
  };

  const manual = (
    <>
      <SectionTitle title={t('manualOrder')} />
      <Card>
        <Field label={t('guestName')} value={guest} onChangeText={setGuest} />
        <Field label={t('itemName')} value={item} onChangeText={setItem} />
        <Field label={t('price')} value={price} onChangeText={(v) => setPrice(priceTyping(v))} keyboardType="number-pad" />
        {!!err && <Txt v="small" color={colors.danger}>{err}</Txt>}
        <Button label={t('save')} small onPress={addManual} />
      </Card>
    </>
  );

  return (
    // Laptops: customers in a grid, the manual order form on the right.
    <Screen title={t('customersTitle')} aside={wide ? manual : undefined}>
      {!wide && manual}
      {!buyers.length && <Empty icon="user" text={t('noCustomers')} />}
      <Grid cols={2}>
      {buyers.map((b) => (
        <Card key={b.name + b.n}>
          <Txt v="h3">{b.name}</Txt>
          <Txt v="small" color={colors.inkMuted}>{t('ordersCount', { n: b.n })} · {money(b.spend)}</Txt>
        </Card>
      ))}
      </Grid>
      {!wide && <Button label={t('tabShop')} kind="secondary" icon="store" onPress={() => router.push('/sell/shop')} />}
    </Screen>
  );
}
