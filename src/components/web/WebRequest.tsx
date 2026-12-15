import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { completedCount, foodAskOnly, shopRating, threadIdFor, useMe, useStore } from '@/data/store';
import type { BuyerRequest } from '@/data/types';
import { useT, type Key } from '@/i18n';
import { nearRank } from '@/lib/pincode';
import { Icon } from '../Icon';
import { useNear } from '../shop';
import { AcceptQuoteSheet } from '../AcceptQuote';
import { Avatar, Txt } from '../ui';
import { Btn, PAGE, Pill, Quote, Serif, W } from './look';
import { useW } from './words';

/** Laptop request page: every price for one request side by side. Choose one; pay that maker directly after. */
export function WebRequest({ r }: { r: BuyerRequest }) {
  const { state, actions } = useStore();
  const { me } = useMe();
  const { t, L, money, dateLabel, ago } = useT();
  const w = useW();
  const near = useNear();
  const [accepting, setAccepting] = useState<string | null>(null);
  const pin = state.session.pincode;
  const [sort, setSort] = useState<'price' | 'near' | 'rated'>('price');
  const quotes = [...r.quotes].filter((q) => state.shops[q.shopId]).sort((a, b) => {
    if (sort === 'near') return nearRank(pin || '', state.shops[a.shopId].pincode) - nearRank(pin || '', state.shops[b.shopId].pincode);
    if (sort === 'rated') return shopRating(state, b.shopId).avg - shopRating(state, a.shopId).avg;
    return a.price - b.price;
  });
  const ord = r.orderId ? state.orders[r.orderId] : undefined;
  // Once a price is chosen the next step is paying; after payment or completion, received.
  const step = r.status === 'open' ? (quotes.length ? 1 : 0) : r.status === 'accepted' ? (ord?.paidAt || ord?.status === 'completed' ? 4 : 3) : 0;
  const steps = [w('stPosted'), quotes.length ? w('stPricesIn', { n: quotes.length }) : w('stWaiting'), w('stChoose'), w('stPaid'), w('stReceived')];
  const chat = (shopId: string) => me && router.push(`/chat/${encodeURIComponent(threadIdFor(shopId, me.id))}`);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: W.bg }}>
      <View style={[PAGE, { paddingTop: 26, paddingBottom: 70 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 30, paddingBottom: 24, borderBottomWidth: 1, borderColor: W.line }}>
          <View style={{ flex: 1, gap: 10 }}>
            <Pressable accessibilityRole="link" onPress={() => router.push('/buy/requests')}><Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{t('myRequests')} / {t(`cat_${r.category}` as Key)}</Txt></Pressable>
            <Serif size={34}>{L(r.text)}</Serif>
            <View style={{ flexDirection: 'row', gap: 18, flexWrap: 'wrap' }}>
              <Txt v="small" color={W.muted}>{`${t('reqBy')}: ${dateLabel(r.date)}`}</Txt>
              {!!r.qty && <Txt v="small" color={W.muted}>{`${t('reqQty')} ${r.qty}`}</Txt>}
              {!!r.budget && <Txt v="small" color={W.muted}>{`${t('budgetLabel')} ${money(r.budget)}`}</Txt>}
              <Txt v="small" color={W.muted}>{w('postedAgo', { ago: ago(r.createdAt) })}</Txt>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, flexWrap: 'wrap' }}>
              {steps.map((s, i) => (
                <View key={i} style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: i < step ? W.green : i === step ? W.saffron : W.field, backgroundColor: i < step ? W.green : i === step ? W.saffron : 'transparent' }} />
                  <Txt v={i === step ? 'smallBold' : 'small'} color={i <= step ? W.ink : W.muted} style={{ fontSize: 13, marginLeft: 7 }}>{s}</Txt>
                  {i < steps.length - 1 && <View style={{ width: 30, height: 1, backgroundColor: W.line, marginHorizontal: 10 }} />}
                </View>
              ))}
            </View>
          </View>
          {r.status === 'open' && <Btn kind="ghost" small label={t('closeRequest')} onPress={() => actions.closeRequest(r.id)} />}
          {r.status === 'accepted' && r.orderId && <Btn small label={t('viewTheOrder')} onPress={() => router.push(`/order/${r.orderId}`)} />}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 20, marginBottom: 6 }}>
          <Serif size={22}>{quotes.length ? w('nPricesSoFar', { n: quotes.length }) : w('noPricesTitle')}</Serif>
          <View style={{ flex: 1 }} />
          {quotes.length > 1 && (
            <>
              <Txt v="small" color={W.muted}>{w('sort')}</Txt>
              <Pill label={w('sortPriceLow')} on={sort === 'price'} onPress={() => setSort('price')} />
              <Pill label={w('sortNear')} on={sort === 'near'} onPress={() => setSort('near')} />
              <Pill label={w('sortRated')} on={sort === 'rated'} onPress={() => setSort('rated')} />
            </>
          )}
        </View>

        {quotes.length ? (
          <View>
            <View style={{ flexDirection: 'row', paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: 1, borderColor: W.line }}>
              {[w('colMaker'), w('colPrice'), w('colReady'), w('colNote'), ''].map((h, i) => (
                <Txt key={i} v="label" color={W.muted} style={[{ fontSize: 12, letterSpacing: 1, textTransform: 'uppercase' }, COLS[i]]}>{h}</Txt>
              ))}
            </View>
            {quotes.map((q) => {
              const s = state.shops[q.shopId];
              const rt = shopRating(state, s.id);
              const n = completedCount(state, s.id);
              const chosen = r.acceptedQuoteId === q.id;
              return (
                <View key={q.id} style={{ flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 20, paddingHorizontal: 14, borderBottomWidth: 1, borderColor: W.line, backgroundColor: chosen ? W.tint : W.bg }}>
                  <Pressable accessibilityRole="link" onPress={() => router.push(`/shop/${s.id}`)} style={[COLS[0], { flexDirection: 'row', gap: 12, alignItems: 'center' }]}>
                    <Avatar name={L(s.name)} photo={s.photo} tint={s.tint} size={50} />
                    <View style={{ flex: 1 }}>
                      <Txt v="bodyBold" numberOfLines={1}>{L(s.name)}</Txt>
                      <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
                        <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{near(s)} ·</Txt>
                        {rt.count ? <><Icon name="star" size={12} color={W.gold} fill={W.gold} /><Txt v="small" color={W.gold} style={{ fontSize: 13 }}>{rt.avg.toFixed(1)}</Txt></> : <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{t('newOnAangan')}</Txt>}
                        {n > 0 && <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>· {t(n === 1 ? 'ordersCountOne' : 'ordersCount', { n })}</Txt>}
                      </View>
                    </View>
                  </Pressable>
                  <View style={[COLS[1], { gap: 2 }]}>
                    <Serif size={24}>{money(q.price)}</Serif>
                    {!!r.qty && <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{t('priceForAll', { n: r.qty })}</Txt>}
                    {q.prevPrice != null && q.prevPrice !== q.price && <Txt v="small" color={W.muted} style={{ fontSize: 12.5 }}>{t('priceChangedFrom', { p: money(q.prevPrice) })}</Txt>}
                  </View>
                  <Txt v="small" color={q.readyBy > r.date ? W.gold : undefined} style={COLS[2]}>{dateLabel(q.readyBy)}{q.readyBy > r.date ? `\n${t('afterYourDate')}` : ''}</Txt>
                  <View style={COLS[3]}>{L(q.note) ? <Quote text={L(q.note)} size={15} /> : <Txt v="small" color={W.muted}>—</Txt>}</View>
                  <View style={[COLS[4], { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end' }]}>
                    {chosen && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'center' }}>
                        <Icon name="check" size={14} color={W.green} />
                        <Txt v="smallBold" color={W.green}>{w('chosen')}</Txt>
                      </View>
                    )}
                    <Btn kind="ghost" small icon="chat" label={w('chat')} onPress={() => chat(s.id)} />
                    {r.status === 'open' && !foodAskOnly(s) && <Btn small label={w('choose')} onPress={() => setAccepting(q.id)} />}
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <Txt v="body" color={W.muted} style={{ marginTop: 10 }}>{t('quotesWaiting')}</Txt>
        )}

        {/* How choosing works: only while prices are still coming in. */}
        {r.status === 'open' && <View style={{ flexDirection: 'row', gap: 20, marginTop: 30 }}>
          {[['waitTitle', 'waitSub'], ['chooseTitle', 'chooseSub'], ['payTitle', 'paySub']].map(([a, b]) => (
            <View key={a} style={{ flex: 1, padding: 18, borderRadius: 10, backgroundColor: W.tint, gap: 6 }}>
              <Serif size={17}>{w(a as never)}</Serif>
              <Txt v="small" style={{ fontSize: 14, lineHeight: 21 }}>{w(b as never)}</Txt>
            </View>
          ))}
        </View>}
      </View>
      {accepting && <AcceptQuoteSheet r={r} q={r.quotes.find((x) => x.id === accepting) ?? null} onClose={() => setAccepting(null)} />}
    </ScrollView>
  );
}

const COLS = [{ flex: 2.2, paddingRight: 12 }, { flex: 1, paddingRight: 12 }, { flex: 0.9, paddingRight: 12 }, { flex: 2.4, paddingRight: 16 }, { flex: 1.6 }] as const;
