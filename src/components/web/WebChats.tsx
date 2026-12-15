import { router } from 'expo-router';
import { priceTyping, rupeesInput } from '@/lib/money';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Image, Pressable, ScrollView, TextInput, View } from 'react-native';
import { addDays, canSeeThread, dayKey, foodAskOnly, useMe, useStore } from '@/data/store';
import type { Message } from '@/data/types';
import { useT, type Key } from '@/i18n';
import { fonts } from '@/theme';
import { Icon } from '../Icon';
import { Avatar, Txt } from '../ui';
import { Btn, FieldLabel, Hairline, Label, Note, PAGE, Pill, Serif, W, inputStyle } from './look';
import { useW } from './words';

type Item = { id: string; shopId: string; buyerId: string; last?: Message; group: string };

/** Laptop chats: conversations grouped by request on the left, the chat in the middle, the current offer on the right. */
export function WebChats({ threadId }: { threadId?: string }) {
  const { state } = useStore();
  const { me, myShop } = useMe();
  const { t, L } = useT();
  const w = useW();

  const items = useMemo(() => {
    if (!me) return [] as Item[];
    const map = new Map<string, Item>();
    const add = (id: string, last?: Message) => {
      if (!canSeeThread(state, id, me.id)) return;
      const order = state.orders[id];
      const shopId = order ? order.shopId : id.split(':')[1];
      const buyerId = order ? order.buyerId : id.split(':')[2];
      if (!state.shops[shopId]) return;
      const req = Object.values(state.requests).find((r) => r.buyerId === buyerId && r.status === 'open' && r.quotes.some((q) => q.shopId === shopId));
      const group = order ? t('tabOrders') : req ? L(req.text) : w('questions');
      const prev = map.get(id);
      if (!prev || (last && (!prev.last || last.at > prev.last.at))) map.set(id, { id, shopId, buyerId, last: last ?? prev?.last, group });
    };
    for (const m of state.messages) add(m.threadId, m);
    // Makers who sent a price on my open requests, even before anyone wrote.
    for (const r of Object.values(state.requests)) if (r.buyerId === me.id && r.status === 'open') for (const q of r.quotes) add(`ask:${q.shopId}:${me.id}`);
    if (threadId) add(threadId);
    return [...map.values()].sort((a, b) => (b.last?.at ?? 0) - (a.last?.at ?? 0));
  }, [state, me, threadId, t, L, w]);

  const current = threadId && items.find((i) => i.id === threadId) ? threadId : items[0]?.id;
  const groups = [...new Set(items.map((i) => i.group))];
  const iAmMakerOf = (i: Item) => state.shops[i.shopId]?.ownerId === me?.id;

  return (
    // Laptops: the chat sits inside the page width, as one framed box, like the rest of the site.
    <View style={{ flex: 1, backgroundColor: W.bg, paddingTop: 24, paddingBottom: 28 }}>
    <View style={[PAGE, { flex: 1 }]}>
    <View style={{ flex: 1, flexDirection: 'row', borderWidth: 1, borderColor: W.line, borderRadius: 14, overflow: 'hidden' }}>
      <View style={{ width: 300, borderRightWidth: 1, borderColor: W.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, padding: 20, paddingBottom: 14 }}>
          <Serif size={21}>{w('chats')}</Serif>
          <Txt v="small" color={W.muted}>बातचीत</Txt>
        </View>
        <ScrollView style={{ flex: 1 }}>
          {!items.length && <Txt v="small" color={W.muted} style={{ padding: 20 }}>{t('chatEmpty')}</Txt>}
          {groups.map((g) => (
            <View key={g}>
              <View style={{ borderTopWidth: 1, borderColor: W.line, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 6 }}>
                <Txt v="label" color={W.gold} numberOfLines={1} style={{ fontSize: 12, letterSpacing: 1, textTransform: 'uppercase' }}>{`${g} · ${items.filter((i) => i.group === g).length}`}</Txt>
              </View>
              {items.filter((i) => i.group === g).map((i) => {
                const s = state.shops[i.shopId];
                const on = i.id === current;
                const name = iAmMakerOf(i) ? state.users[i.buyerId]?.name || '—' : L(s.name);
                return (
                  <Pressable key={i.id} accessibilityRole="link" accessibilityState={{ selected: on }} onPress={() => router.replace(`/chat/${encodeURIComponent(i.id)}`)} style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({ flexDirection: 'row', gap: 10, alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, backgroundColor: on ? W.tint : hovered ? W.soft : W.bg, borderLeftWidth: 3, borderColor: on ? W.green : 'transparent' })}>
                    <Avatar name={name} photo={iAmMakerOf(i) ? undefined : s.photo} tint={s.tint} size={40} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Txt v="smallBold" numberOfLines={1}>{name}</Txt>
                      <Txt v="small" color={W.muted} numberOfLines={1} style={{ fontSize: 13 }}>{i.last ? (i.last.slip ? `₹${i.last.slip.price.toLocaleString('en-IN')} · ${i.last.slip.item}` : i.last.text) : w('sentAPrice')}</Txt>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </ScrollView>
      </View>
      {current ? <Conversation key={current} item={items.find((i) => i.id === current)!} maker={!!myShop && iAmMakerOf(items.find((i) => i.id === current)!)} /> : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <Icon name="chat" size={32} color={W.muted} />
          <Txt v="body" color={W.muted}>{w('noChatsYet')}</Txt>
          <Btn kind="ghost" small label={t('sendRequest')} onPress={() => router.push('/request/new')} />
        </View>
      )}
    </View>
    </View>
    </View>
  );
}

function Conversation({ item, maker }: { item: Item; maker: boolean }) {
  const { state, actions } = useStore();
  const { me } = useMe();
  const { t, L, lang, locale, money, dateLabel } = useT();
  const w = useW();
  const [text, setText] = useState('');
  const [warn, setWarn] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const shop = state.shops[item.shopId];
  const order = state.orders[item.id];
  const msgs = state.messages.filter((m) => m.threadId === item.id);
  const name = maker ? state.users[item.buyerId]?.name || '—' : L(shop.name);
  useEffect(() => { const tm = setTimeout(() => scroll.current?.scrollToEnd({ animated: false }), 30); return () => clearTimeout(tm); }, [msgs.length]);

  const send = () => {
    if (!text.trim()) return;
    if (actions.sendMessage(item.id, text)) setWarn(true);
    setText('');
  };

  return (
    <>
      <View style={{ flex: 1, backgroundColor: W.soft }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 26, paddingVertical: 14, backgroundColor: W.bg, borderBottomWidth: 1, borderColor: W.line }}>
          <Avatar name={name} photo={maker ? undefined : shop.photo} tint={shop.tint} size={42} />
          <View style={{ flex: 1 }}>
            <Txt v="bodyBold">{name}</Txt>
            {!maker && <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{[L(shop.ownerName), L(shop.area)].filter(Boolean).join(' · ')}</Txt>}
          </View>
          {!maker && <Btn kind="link" small label={w('herShop')} onPress={() => router.push(`/shop/${shop.id}`)} />}
        </View>
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', padding: 9, backgroundColor: W.tint }}>
          <Icon name="shield" size={14} color={W.green} />
          <Txt v="small" color={W.muted} style={{ fontSize: 12.5 }}>{w('numbersHiddenBar')}</Txt>
        </View>
        {/* Fixed safety line (021). */}
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 8, paddingHorizontal: 16, backgroundColor: '#FDF6EB', borderBottomWidth: 1, borderColor: W.line }}>
          <Icon name="shield" size={14} color={W.gold} />
          <Txt v="small" color={W.ink} style={{ fontSize: 12.5 }}>{t('payOnlyHere')}</Txt>
        </View>
        <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 40, paddingVertical: 24, gap: 12 }}>
          {!msgs.length && <Txt v="small" color={W.muted} center>{t('chatEmpty')}</Txt>}
          {msgs.map((m) => {
            const mine = m.fromId === me?.id;
            const time = new Date(m.at).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
            if (m.slip) {
              return (
                <View key={m.id} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', width: 300, backgroundColor: W.bg, borderWidth: 1.5, borderColor: W.green, borderRadius: 14, padding: 14, gap: 6 }}>
                  <Label color={W.green}>{w('priceOffer')}</Label>
                  {!!m.slip.photo && <Image source={{ uri: m.slip.photo }} style={{ width: '100%', height: 150, borderRadius: 10 }} />}
                  <Txt v="bodyBold">{m.slip.item}</Txt>
                  <Serif size={26}>{money(m.slip.price)}</Serif>
                  <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{[`${t('slipReadyBy')} ${dateLabel(m.slip.readyBy)}`, m.slip.eggless ? t('eggless') : ''].filter(Boolean).join(' · ')}</Txt>
                  {!mine && !maker && !foodAskOnly(shop) && <Btn small full label={w('acceptOffer')} onPress={() => router.push({ pathname: '/order/new', params: { shopId: shop.id, fromSlip: m.id, threadId: item.id } })} />}
                  <Txt v="small" color={W.muted} style={{ fontSize: 11, textAlign: 'right' }}>{time}</Txt>
                </View>
              );
            }
            return (
              <View key={m.id} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '64%', backgroundColor: mine ? W.green : W.bg, borderWidth: mine ? 0 : 1, borderColor: W.line, borderRadius: 14, borderBottomRightRadius: mine ? 4 : 14, borderBottomLeftRadius: mine ? 14 : 4, paddingHorizontal: 15, paddingVertical: 10 }}>
                {m.sharedNumber && <Txt v="smallBold" color={mine ? W.mist : W.green} style={{ fontSize: 12 }}>{t('sharedNumberTag')}</Txt>}
                <Txt v="body" color={mine ? '#FFFFFF' : W.ink} style={{ fontSize: 15, lineHeight: 22, userSelect: m.sharedNumber ? 'text' : undefined } as object}>{m.text}</Txt>
                <Txt v="small" color={mine ? W.mist : W.muted} style={{ fontSize: 11, lineHeight: 14, textAlign: 'right', marginTop: 3 }}>{time}</Txt>
              </View>
            );
          })}
          {warn && <Txt v="small" color={W.gold} center>{t('chatHidden')}</Txt>}
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', paddingHorizontal: 26, paddingVertical: 14, backgroundColor: W.bg, borderTopWidth: 1, borderColor: W.line }}>
          <TextInput
            accessibilityLabel={t('chatPh')}
            value={text}
            onChangeText={setText}
            onKeyPress={(e) => { const ne = e.nativeEvent as unknown as { key: string; shiftKey?: boolean; preventDefault?: () => void }; if (ne.key === 'Enter' && !ne.shiftKey) { ne.preventDefault?.(); send(); } }}
            placeholder={w('writeMessage')}
            placeholderTextColor="#8A938D"
            multiline
            style={[inputStyle, { flex: 1, minHeight: 44, maxHeight: 120, fontFamily: lang === 'hi' ? fonts.hindi : fonts.body }] as never}
          />
          <Btn kind="green" label={t('send')} disabled={!text.trim()} onPress={send} />
        </View>
      </View>
      <View style={{ width: 340, borderLeftWidth: 1, borderColor: W.line, padding: 22, gap: 16 }}>
        {order ? <OrderSide orderId={order.id} /> : maker ? <MakerOffer threadId={item.id} /> : <BuyerSide item={item} />}
      </View>
    </>
  );
}

/** Buyer's right panel: the maker's latest offer (from chat or from a request), with the one button that matters. */
function BuyerSide({ item }: { item: Item }) {
  const { state, actions } = useStore();
  const { t, L, money, dateLabel } = useT();
  const w = useW();
  const shop = state.shops[item.shopId];
  const first = L(shop.ownerName).split(' ')[0] || L(shop.name);
  const slip = [...state.messages].reverse().find((m) => m.threadId === item.id && m.slip && m.fromId === shop.ownerId);
  const req = Object.values(state.requests).find((r) => r.buyerId === item.buyerId && r.status === 'open' && r.quotes.some((q) => q.shopId === shop.id));
  const quote = req?.quotes.find((q) => q.shopId === shop.id);
  // Food is ask-only (launch.ts): no order in the app; the buyer can share their number to arrange it.
  const askOnly = foodAskOnly(shop) && item.id.startsWith('ask:');
  const shared = state.messages.some((m) => m.threadId === item.id && m.sharedNumber && m.fromId === item.buyerId);
  if (askOnly) {
    const offer = slip?.slip ? { title: slip.slip.item, price: slip.slip.price, ready: slip.slip.readyBy } : quote && req ? { title: L(req.text), price: quote.price, ready: quote.readyBy } : null;
    return (
      <>
        <Label>{w('herOffer', { name: first })}</Label>
        {offer
          ? <OfferCard title={offer.title} price={money(offer.price)} ready={dateLabel(offer.ready)} cta={shared ? t('sharedNumberTag') : t('shareMyNumber', { name: first })} onPress={() => { if (!shared) actions.shareMyNumber(item.id); }} />
          : <Txt v="small" color={W.muted} style={{ fontSize: 14, lineHeight: 21 }}>{w('noOfferYet', { name: first })}</Txt>}
        {!offer && !shared && <Btn small label={t('shareMyNumber', { name: first })} onPress={() => actions.shareMyNumber(item.id)} />}
        <Note icon="info" text={shared ? t('numberShared', { name: first }) : t('foodAskOnly')} />
        <Hairline />
        <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/report', params: { type: 'chat', id: item.id } })}><Txt v="small" color={W.muted}>{w('reportChat')}</Txt></Pressable>
      </>
    );
  }
  return (
    <>
      <Label>{w('herOffer', { name: first })}</Label>
      {slip?.slip ? (
        <OfferCard title={slip.slip.item} price={money(slip.slip.price)} ready={dateLabel(slip.slip.readyBy)} cta={w('chooseFor', { name: first, price: money(slip.slip.price) })} onPress={() => router.push({ pathname: '/order/new', params: { shopId: shop.id, fromSlip: slip.id, threadId: item.id } })} />
      ) : quote && req ? (
        <OfferCard title={L(req.text)} price={money(quote.price)} ready={dateLabel(quote.readyBy)} cta={w('chooseFor', { name: first, price: money(quote.price) })} onPress={() => { const oid = actions.acceptQuote(req.id, quote.id); if (oid) router.push(`/order/${oid}`); }} />
      ) : (
        <Txt v="small" color={W.muted} style={{ fontSize: 14, lineHeight: 21 }}>{w('noOfferYet', { name: first })}</Txt>
      )}
      <Note icon="check" text={w('afterChoose')} />
      <Hairline />
      {req && (
        <>
          <Label color={W.muted}>{w('yourRequest')}</Label>
          <Txt v="small" style={{ fontSize: 14 }}>{L(req.text)}</Txt>
          <Btn kind="link" small label={w('compareAll', { n: req.quotes.length })} onPress={() => router.push(`/request/${req.id}`)} />
          <Hairline />
        </>
      )}
      <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/report', params: { type: 'chat', id: item.id } })}><Txt v="small" color={W.muted}>{w('reportChat')}</Txt></Pressable>
    </>
  );
}

function OfferCard({ title, price, ready, cta, onPress }: { title: string; price: string; ready: string; cta: string; onPress: () => void }) {
  const { t } = useT();
  return (
    <View style={{ borderWidth: 1.5, borderColor: W.green, borderRadius: 12, padding: 18, gap: 6 }}>
      <Txt v="bodyBold">{title}</Txt>
      <Serif size={34}>{price}</Serif>
      <Txt v="small" color={W.muted} style={{ fontSize: 13.5 }}>{t('readyBy', { date: ready })}</Txt>
      <Btn full label={cta} onPress={onPress} style={{ marginTop: 10 }} />
    </View>
  );
}

/** Maker's right panel: send a price offer into the chat (the existing order slip). */
function MakerOffer({ threadId }: { threadId: string }) {
  const { actions } = useStore();
  const { t, dateLabel } = useT();
  const w = useW();
  const days = useMemo(() => Array.from({ length: 8 }, (_, i) => dayKey(addDays(i + 1))), []);
  const [item, setItem] = useState('');
  const [price, setPrice] = useState('');
  const [ready, setReady] = useState(days[0]);
  const [eggless, setEggless] = useState(false);
  const [sent, setSent] = useState(false);
  const send = () => {
    const p = parseInt(rupeesInput(price), 10);
    if (!item.trim() || !p) return;
    if (actions.sendSlip(threadId, { item: item.trim(), price: p, readyBy: ready, eggless })) { setSent(true); setItem(''); setPrice(''); }
  };
  return (
    <>
      <Label>{w('sendOffer')}</Label>
      <Txt v="small" color={W.muted} style={{ fontSize: 13.5 }}>{w('sendOfferSub')}</Txt>
      <View><FieldLabel>{t('slipItem')}</FieldLabel><TextInput value={item} onChangeText={setItem} style={inputStyle as never} /></View>
      <View><FieldLabel>{t('slipPrice')}</FieldLabel><TextInput value={price} onChangeText={(v) => setPrice(priceTyping(v))} keyboardType="number-pad" placeholder="₹" style={inputStyle as never} /></View>
      <View>
        <FieldLabel>{t('slipReadyBy')}</FieldLabel>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{days.slice(0, 6).map((d) => <Pill key={d} label={dateLabel(d)} on={ready === d} onPress={() => setReady(d)} />)}</View>
      </View>
      <Pill label={t('eggless')} on={eggless} onPress={() => setEggless(!eggless)} />
      <Btn full label={t('sendSlip')} onPress={send} />
      {sent && <Txt v="small" color={W.green}>{w('offerSent')}</Txt>}
      <Note icon="receipt" text={w('makerPaidDirect')} />
    </>
  );
}

function OrderSide({ orderId }: { orderId: string }) {
  const { state } = useStore();
  const { t, L, money, dateLabel } = useT();
  const w = useW();
  const o = state.orders[orderId];
  return (
    <>
      <Label>{t('orderNo', { no: o.no })}</Label>
      <Txt v="bodyBold">{o.items.map((x) => `${x.qty} × ${L(x.name)}`).join(', ')}</Txt>
      <Serif size={30}>{money(o.total)}</Serif>
      <Txt v="small" color={W.muted}>{`${t(`st_${o.status}` as Key)} · ${dateLabel(o.date)}`}</Txt>
      <Btn full kind="ghost" label={w('openOrder')} onPress={() => router.push(`/order/${o.id}`)} />
      <Note icon="receipt" text={t('payDirect')} />
    </>
  );
}
