import { goBack } from '@/lib/nav';
import { priceTyping, rupeesInput } from '@/lib/money';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Badge, Button, Card, Chip, ChipRow, Field, Notice, Screen, Txt } from '@/components/ui';
import { addDays, dayKey, tx, useMe, useStore, realId } from '@/data/store';
import { useT, type Key } from '@/i18n';
import { useWide } from '@/lib/wide';
import { colors } from '@/theme';

export default function SendQuote() {
  const { id: linkId } = useLocalSearchParams<{ id: string }>();
  const id = realId(linkId);
  const { state, actions } = useStore();
  const { myShop } = useMe();
  const { t, L, money, dateLabel, ago, lang } = useT();
  const r = state.requests[id];
  const mine = r?.quotes.find((q) => q.shopId === myShop?.id);
  const [price, setPrice] = useState(mine ? String(mine.price) : '');
  const [note, setNote] = useState(mine ? tx(mine.note, lang) : '');
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => dayKey(addDays(i + 1))), []);
  const [ready, setReady] = useState(mine?.readyBy ?? r?.date ?? days[0]);
  const [err, setErr] = useState('');
  const wide = useWide();
  if (!r || !myShop) return null;

  const send = () => {
    const p = parseInt(rupeesInput(price), 10);
    if (!p || p > 100000) return setErr(t('errPrice'));
    actions.sendQuote(r.id, { price: p, note: note.trim(), readyBy: ready });
    goBack();
  };

  const request = (
    <Card>
      <Badge label={t(`cat_${r.category}` as Key)} tone="grey" />
      <Txt v="h2">{L(r.text)}</Txt>
      <Txt v="small" color={colors.inkMuted}>
        {[state.users[r.buyerId]?.name, L(r.area), `${t('reqBy')}: ${dateLabel(r.date)}`, r.qty ? `${t('reqQty')} ${r.qty}` : '', r.budget ? `${t('budgetLabel')} ${money(r.budget)}` : ''].filter(Boolean).join(' · ')}
      </Txt>
      <Txt v="small" color={colors.inkMuted}>{ago(r.createdAt)}</Txt>
    </Card>
  );

  return (
    <Screen title={mine ? t('updateYourPrice') : t('sendPrice')} footer={r.status === 'open' ? <Button label={mine ? t('updatePrice') : t('sendPrice')} icon="send" onPress={send} /> : undefined}
      // Laptops: the buyer's request sits on the right with the Send button; the price form is on the left.
      aside={wide ? <>{request}{r.status === 'open' && <Notice text={t('chatHidden')} icon="shield" />}</> : undefined}>
      {!wide && request}
      {r.status !== 'open' ? <Notice tone="amber" text={t(`reqStatus_${r.status}` as Key)} /> : (
        <>
          <Field label={r.qty ? t('yourPriceAll', { n: r.qty }) : t('yourPrice')} value={price} onChangeText={(v) => { setPrice(priceTyping(v)); setErr(''); }} keyboardType="number-pad" error={err} />
          <View style={{ gap: 10 }}>
            <Txt v="smallBold">{t('readyByLabel')}</Txt>
            <ChipRow>
              {days.map((d) => <Chip key={d} label={dateLabel(d)} selected={ready === d} onPress={() => setReady(d)} />)}
            </ChipRow>
            {ready > r.date && <Notice tone="amber" icon="clock" text={t('quoteAfterNeed', { date: dateLabel(r.date) })} />}
          </View>
          <Field label={t('quoteNote')} value={note} onChangeText={setNote} placeholder={t('quoteNotePh')} multiline />
          {!wide && <Notice text={t('chatHidden')} icon="shield" />}
        </>
      )}
    </Screen>
  );
}
