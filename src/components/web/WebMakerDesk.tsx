import { router } from 'expo-router';
import { priceTyping, rupeesInput } from '@/lib/money';
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { QuoteBlocked } from '@/components/QuoteBlocked';
import { addDays, canTakeOrders, dayKey, ordersOn, tx, useMe, useStore } from '@/data/store';
import { requestFitsShop } from '@/data/cats';
import type { Order } from '@/data/types';
import { useT, type Key } from '@/i18n';
import { fonts } from '@/theme';
import { OrderCard } from '../shop';
import { Txt } from '../ui';
import { Footer } from './Footer';
import { Btn, FieldLabel, Label, Note, PAGE, Pill, Serif, Tag, W, inputStyle } from './look';
import { useW } from './words';

/** Laptop maker desk: requests near her with a "send your price" box beside them, new and today's orders below. */
export function WebMakerDesk({ notices, fresh, todays, earned }: { notices: ReactNode; fresh: Order[]; todays: Order[]; earned: number }) {
  const { state } = useStore();
  const { me, myShop } = useMe();
  const { t, L, money, dateLabel, ago } = useT();
  const w = useW();
  const [pick, setPick] = useState<string | undefined>();
  if (!myShop || !me) return null;
  const ready = canTakeOrders(myShop);
  const reqs = Object.values(state.requests)
    .filter((r) => r.status === 'open' && r.buyerId !== me.id && requestFitsShop(r.category, myShop.category))
    .sort((a, b) => Number(b.category === myShop.category) - Number(a.category === myShop.category) || b.createdAt - a.createdAt);
  const waiting = reqs.filter((r) => !r.quotes.some((q) => q.shopId === myShop.id));
  const chosen = reqs.find((r) => r.id === pick) ?? waiting[0] ?? reqs[0];
  const taken = ordersOn(state, myShop.id, dayKey(new Date()));
  const first = L(myShop.ownerName).split(' ')[0] || me.name;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: W.bg }} contentContainerStyle={{ flexGrow: 1 }}>
      <View style={[PAGE, { paddingTop: 30, paddingBottom: 64, gap: 24 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 16 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Serif size={34}>{w('namaste', { name: first })}</Serif>
            <Txt v="small" color={W.muted}>{L(myShop.name)} · {w('slotsToday', { n: taken, cap: myShop.capacity })}</Txt>
          </View>
          <Btn small kind="ghost" icon="share" label={t('shareShop')} onPress={() => router.push('/maker/share')} />
          <Btn small kind="ghost" icon="plus" label={t('addProduct')} onPress={() => router.push('/maker/product')} />
        </View>

        <View style={{ flexDirection: 'row', gap: 40, paddingVertical: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: W.line }}>
          <Stat n={String(fresh.length)} label={t('newOrders')} hot={fresh.length > 0} />
          <Stat n={String(todays.length)} label={t('todaysOrders')} />
          <Stat n={String(reqs.length)} label={w('requestsNear')} />
          <Stat n={String(waiting.length)} label={w('waitingYourPrice')} hot={waiting.length > 0} />
          <Stat n={money(earned)} label={t('thisWeek')} />
        </View>

        <View style={{ gap: 12 }}>{notices}</View>

        <View style={{ flexDirection: 'row', gap: 28, alignItems: 'flex-start' }}>
          <View style={{ flex: 1, minWidth: 0, gap: 24 }}>
            {!!fresh.length && (
              <Box title={t('newOrders')}>
                <View style={{ padding: 16, gap: 12 }}>{fresh.map((o) => <OrderCard key={o.id} order={o} as="maker" />)}</View>
              </Box>
            )}
            <Box title={t('nearbyRequests')} right={<Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{t(`cat_${myShop.category}` as Key)}</Txt>}>
              {reqs.length ? reqs.map((r) => {
                const on = chosen?.id === r.id;
                const mine = r.quotes.find((q) => q.shopId === myShop.id);
                return (
                  <Pressable key={r.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setPick(r.id)} style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({ flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderColor: W.line, backgroundColor: on ? W.tint : hovered ? W.soft : W.bg, borderLeftWidth: 3, borderLeftColor: on ? W.green : 'transparent' })}>
                    <View style={{ flex: 1, gap: 4 }}>
                      <Txt v="bodyBold" style={{ fontSize: 15 }}>{L(r.text)}</Txt>
                      <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{[L(r.area), `${t('reqBy')}: ${dateLabel(r.date)}`, r.qty ? `${t('reqQty')} ${r.qty}` : '', r.budget ? `${t('budgetLabel')} ${money(r.budget)}` : w('noBudget')].filter(Boolean).join(' · ')}</Txt>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      <Txt v="small" color={W.muted} style={{ fontSize: 12.5 }}>{ago(r.createdAt)}</Txt>
                      {mine ? <Tag label={t('priceSent', { n: mine.price.toLocaleString('en-IN') })} icon="check" /> : <Txt v="small" color={W.muted} style={{ fontSize: 12.5 }}>{r.quotes.length ? w('othersQuoted', { n: r.quotes.length }) : w('nobodyYet')}</Txt>}
                    </View>
                  </Pressable>
                );
              }) : <Txt v="body" color={W.muted} style={{ padding: 20 }}>{t('noNearbyRequests')}</Txt>}
            </Box>
            <Box title={`${t('todaysOrders')} · आज के ऑर्डर`} right={<Btn kind="link" small label={w('allOrders')} onPress={() => router.push('/sell/orders')} />}>
              <View style={{ padding: 16, gap: 12 }}>
                {todays.length ? todays.map((o) => <OrderCard key={o.id} order={o} as="maker" />) : <Txt v="body" color={W.muted}>{t('nothingToday')}</Txt>}
              </View>
            </Box>
          </View>

          <View style={{ width: 400, position: 'sticky', top: 20 } as object}>
            {chosen ? <QuoteBox key={chosen.id} requestId={chosen.id} canQuote={ready} /> : (
              <View style={{ borderWidth: 1, borderColor: W.line, borderRadius: 12, padding: 22, gap: 8 }}>
                <Label>{t('sendPrice')}</Label>
                {ready ? <Txt v="small" color={W.muted}>{w('pickARequest')}</Txt> : <QuoteBlocked shop={myShop} />}
              </View>
            )}
          </View>
        </View>
      </View>
      <Footer />
    </ScrollView>
  );
}

function QuoteBox({ requestId, canQuote }: { requestId: string; canQuote: boolean }) {
  const { state, actions } = useStore();
  const { myShop } = useMe();
  const { t, L, lang, money, dateLabel } = useT();
  const w = useW();
  const r = state.requests[requestId];
  const mine = r.quotes.find((q) => q.shopId === myShop?.id);
  const days = useMemo(() => Array.from({ length: 10 }, (_, i) => dayKey(addDays(i + 1))), []);
  const [price, setPrice] = useState(mine ? String(mine.price) : '');
  const [ready, setReady] = useState(mine?.readyBy ?? r.date);
  const [note, setNote] = useState(mine ? tx(mine.note, lang) : '');
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);
  const send = () => {
    const p = parseInt(rupeesInput(price), 10);
    if (!p || p > 100000) return setErr(t('errPrice'));
    actions.sendQuote(r.id, { price: p, note: note.trim(), readyBy: ready });
    setSent(true);
  };
  const priceLabel = r.qty ? t('yourPriceAll', { n: r.qty }) : t('yourPrice');
  const dayList = days.includes(r.date) ? days : [r.date, ...days];
  return (
    <View style={{ borderWidth: 1, borderColor: W.line, borderRadius: 12, padding: 22, gap: 14 }}>
      <Label>{mine ? t('updateYourPrice') : t('sendPrice')}</Label>
      <Serif size={20}>{L(r.text)}</Serif>
      <Txt v="small" color={W.muted} style={{ fontSize: 13, marginTop: -6 }}>{[L(r.area), `${t('reqBy')}: ${dateLabel(r.date)}`, r.qty ? `${t('reqQty')} ${r.qty}` : '', r.budget ? `${t('budgetLabel')} ${money(r.budget)}` : ''].filter(Boolean).join(' · ')}</Txt>
      {!canQuote ? (myShop ? <QuoteBlocked shop={myShop} /> : null) : (
        <>
          <View>
            <FieldLabel>{priceLabel}</FieldLabel>
            <TextInput accessibilityLabel={priceLabel} value={price} onChangeText={(v) => { setPrice(priceTyping(v)); setErr(''); setSent(false); }} keyboardType="number-pad" placeholder="₹" placeholderTextColor="#8A938D" style={[inputStyle, { fontWeight: '600' }] as never} />
            {!!err && <Txt v="small" color="#B42318" style={{ marginTop: 4 }}>{err}</Txt>}
          </View>
          <View>
            <FieldLabel>{t('readyByLabel')}</FieldLabel>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{dayList.slice(0, 6).map((d) => <Pill key={d} label={dateLabel(d)} on={ready === d} onPress={() => setReady(d)} />)}</View>
            {ready > r.date && <Txt v="small" color={W.gold} style={{ marginTop: 6 }}>{t('quoteAfterNeed', { date: dateLabel(r.date) })}</Txt>}
          </View>
          <View>
            <FieldLabel>{t('quoteNote')}</FieldLabel>
            <TextInput accessibilityLabel={t('quoteNote')} value={note} onChangeText={setNote} multiline placeholder={t('quoteNotePh')} placeholderTextColor="#8A938D" style={[inputStyle, { minHeight: 72, fontFamily: lang === 'hi' ? fonts.hindi : fonts.body }] as never} />
          </View>
          <Btn full label={mine ? t('updatePrice') : t('sendPrice')} icon="send" onPress={send} />
          {sent && <Txt v="small" color={W.green}>{w('priceSentNote')}</Txt>}
          <Note icon="receipt" text={w('makerPaidDirect')} />
        </>
      )}
    </View>
  );
}

function Stat({ n, label, hot }: { n: string; label: string; hot?: boolean }) {
  return (
    <View style={{ gap: 2 }}>
      <Serif size={26} color={hot ? W.gold : W.ink}>{n}</Serif>
      <Txt v="small" color={W.muted} style={{ fontSize: 13.5 }}>{label}</Txt>
    </View>
  );
}

function Box({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ borderWidth: 1, borderColor: W.line, borderRadius: 12, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderColor: W.line }}>
        <View style={{ flex: 1 }}><Serif size={19}>{title}</Serif></View>
        {right}
      </View>
      {children}
    </View>
  );
}
