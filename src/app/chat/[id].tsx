import { router, useLocalSearchParams } from 'expo-router';
import { priceTyping, rupeesInput } from '@/lib/money';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { pickPhoto } from '@/components/photo';
import { Button, Chip, NotFound, Field, Notice, Screen, Txt, ChipRow } from '@/components/ui';
import { addDays, canSeeThread, dayKey, foodAskOnly, useMe, useStore, realId } from '@/data/store';
import { broadcastTyping, subscribeTyping } from '@/lib/typingChannel';
import { useT, type Key } from '@/i18n';
import { colors, fonts, radius } from '@/theme';
import { WebChats } from '@/components/web/WebChats';
import { useWide } from '@/lib/wide';

// Chat stays inside Aangan. Phone numbers and UPI IDs are hidden as they are sent.
// The thread id is an order id, or "ask:<shopId>:<buyerId>" for questions before ordering.

export default function Chat() {
  const { id: linkId } = useLocalSearchParams<{ id: string }>();
  const id = realId(linkId);
  const threadId = decodeURIComponent(id);
  const { state, actions } = useStore();
  const { me } = useMe();
  const { t, L, lang, locale, dateLabel } = useT();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [warn, setWarn] = useState(false);
  const [slipOpen, setSlipOpen] = useState(false);
  const [slipItem, setSlipItem] = useState('');
  const [slipPrice, setSlipPrice] = useState('');
  const [slipEggless, setSlipEggless] = useState(false);
  const [slipReady, setSlipReady] = useState(dayKey(addDays(1)));
  const [slipPhoto, setSlipPhoto] = useState<string | undefined>();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const allowed = !!me && canSeeThread(state, threadId, me.id);
  const order = state.orders[threadId];
  const shopId = order ? order.shopId : threadId.split(':')[1];
  const buyerId = order ? order.buyerId : threadId.split(':')[2];
  const shop = state.shops[shopId];
  const iAmMaker = shop?.ownerId === me?.id;
  const otherName = iAmMaker ? state.users[buyerId]?.name : L(shop?.name);
  const msgs = state.messages.filter((m) => m.threadId === threadId);
  const askOnly = !order && !!shop && foodAskOnly(shop);
  const sharedAlready = msgs.some((m) => m.sharedNumber && m.fromId === me?.id);

  useEffect(() => {
    const tm = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(tm);
  }, [msgs.length]);

  useEffect(() => {
    if (!me) return;
    return subscribeTyping(threadId, me.id, (fromId, on) => actions.setRemoteTyping(threadId, fromId, on));
  }, [threadId, me?.id, actions]);

  // Laptops: the three-pane chats page, opened on this conversation.
  const wide = useWide();
  if (wide && me) return <WebChats threadId={threadId} />;

  const peerTyping = state.typing[threadId] && state.typing[threadId].fromId !== me?.id && state.typing[threadId].until > Date.now();

  if (!allowed) {
    return <Screen title={t('chat')}><NotFound icon="chat" /></Screen>;
  }

  const send = () => {
    if (!text.trim()) return;
    const hidden = actions.sendMessage(threadId, text);
    if (hidden) setWarn(true);
    setText('');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen title={otherName || t('chat')} scroll={false} pad={false} right={<Pressable accessibilityRole="button" accessibilityLabel={t('report')} onPress={() => router.push({ pathname: '/report', params: { type: 'chat', id: threadId } })} style={{ padding: 10 }}><Icon name="flag" size={20} color={colors.inkMuted} /></Pressable>}>
        {order && (
          <Pressable accessibilityRole="button" onPress={() => router.push(`/order/${order.id}`)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, marginBottom: 4, padding: 12, borderRadius: 14, backgroundColor: colors.panel, opacity: pressed ? 0.7 : 1 })}>
            <Icon name="bag" size={18} color={colors.emerald} />
            <Txt v="small" style={{ flex: 1 }} numberOfLines={1}>{t('orderNo', { no: order.no })} · {t(`st_${order.status}` as Key)}</Txt>
            <Icon name="chevron" size={16} color={colors.inkMuted} />
          </Pressable>
        )}
        {/* Fixed safety line (021): always visible above the messages. */}
        <View style={{ marginHorizontal: 16, marginBottom: 4, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.amberTint, flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Icon name="shield" size={16} color={colors.saffronInk} />
          <Txt v="small" color={colors.saffronInk} style={{ flex: 1 }}>{t('payOnlyHere')}</Txt>
        </View>
        <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 8 }}>
          {!msgs.length && <Notice text={t('chatEmpty')} icon="chat" />}
          {msgs.map((m) => {
            const mine = m.fromId === me?.id;
            return (
              <View key={m.id} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '82%', backgroundColor: mine ? colors.emerald : colors.panel, borderRadius: 20, borderBottomRightRadius: mine ? 6 : 20, borderBottomLeftRadius: mine ? 20 : 6, paddingHorizontal: 14, paddingVertical: 9, gap: 6 }}>
                {!!m.slip?.photo && <Image source={{ uri: m.slip.photo }} style={{ width: 160, height: 120, borderRadius: 12 }} />}
                {m.sharedNumber && <Txt v="smallBold" color={mine ? colors.mistOnEmerald : colors.emerald}>{t('sharedNumberTag')}</Txt>}
                <Txt v="body" color={mine ? colors.white : colors.ink}>{m.slip ? m.slip.item : m.text}</Txt>
                {m.slip && (
                  <>
                    <Txt v="small" color={mine ? colors.mistOnEmerald : colors.inkMuted}>₹{m.slip.price.toLocaleString('en-IN')}{m.slip.eggless ? ` · ${t('eggless')}` : ''} · {t('slipReadyBy')} {dateLabel(m.slip.readyBy)}</Txt>
                    {!mine && !iAmMaker && !foodAskOnly(shop) && (
                      <Button
                        label={t('reviewAndOrder')}
                        small
                        onPress={() => router.push({ pathname: '/order/new', params: { shopId, fromSlip: m.id, threadId } })}
                      />
                    )}
                  </>
                )}
                <Txt v="small" color={mine ? colors.mistOnEmerald : colors.inkMuted} style={{ fontSize: 11, lineHeight: 14 }}>
                  {new Date(m.at).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' })}
                </Txt>
              </View>
            );
          })}
          {peerTyping && <Txt v="small" color={colors.inkMuted}>{t('typing')}</Txt>}
          {warn && <Notice tone="amber" icon="shield" text={t('chatHidden')} />}
          {askOnly && !iAmMaker && (
            <View style={{ gap: 8, marginTop: 4 }}>
              <Notice icon="info" text={sharedAlready ? t('numberShared', { name: otherName || '' }) : t('foodAskOnly')} />
              {!sharedAlready && <Button label={t('shareMyNumber', { name: otherName || '' })} kind="secondary" small icon="send" onPress={() => actions.shareMyNumber(threadId)} style={{ alignSelf: 'flex-start' }} />}
            </View>
          )}
          {askOnly && iAmMaker && !msgs.some((m) => m.sharedNumber) && <Notice icon="info" text={t('foodAskOnlyMaker')} />}
        </ScrollView>
        {iAmMaker && slipOpen && (
          <View style={{ padding: 12, gap: 8, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.ivory }}>
            <Field label={t('slipItem')} value={slipItem} onChangeText={setSlipItem} />
            <Field label={t('slipPrice')} value={slipPrice} onChangeText={(v) => setSlipPrice(priceTyping(v))} keyboardType="number-pad" />
            <Txt v="smallBold" color={colors.inkMuted}>{t('slipReadyBy')}</Txt>
            <ChipRow>
              {Array.from({ length: 10 }, (_, i) => dayKey(addDays(i + 1))).map((k) => <Chip key={k} label={dateLabel(k)} selected={slipReady === k} onPress={() => setSlipReady(k)} />)}
            </ChipRow>
            <Chip label={t('eggless')} selected={slipEggless} onPress={() => setSlipEggless(!slipEggless)} />
            <Button label={t('slipPhoto')} kind="ghost" small onPress={async () => { const u = await pickPhoto(false); if (u) setSlipPhoto(u); }} />
            <Button label={t('sendSlip')} small onPress={() => {
              const p = parseInt(rupeesInput(slipPrice), 10);
              if (!actions.sendSlip(threadId, { item: slipItem, price: p, readyBy: slipReady, eggless: slipEggless, photo: slipPhoto })) return;
              setSlipOpen(false); setSlipItem(''); setSlipPrice('');
            }} />
          </View>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 8, paddingBottom: insets.bottom + 8, backgroundColor: colors.ivory }}>
          {iAmMaker && (
            <Pressable accessibilityRole="button" accessibilityLabel={t('sendSlip')} onPress={() => setSlipOpen((v) => !v)} hitSlop={4} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.ivory2, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={slipOpen ? 'x' : 'plus'} size={20} color={colors.emerald} />
            </Pressable>
          )}
          <TextInput
            accessibilityLabel={t('chatPh')}
            value={text}
            onChangeText={(v) => {
              setText(v);
              actions.setTyping(threadId, !!v.trim());
              if (me) broadcastTyping(threadId, me.id, !!v.trim());
            }}
            placeholder={t('chatPh')}
            placeholderTextColor={colors.inkMuted}
            onSubmitEditing={send}
            returnKeyType="send"
            multiline
            numberOfLines={1}
            style={{ flex: 1, minHeight: 40, maxHeight: 120, borderRadius: 20, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10, fontSize: 17, fontFamily: lang === 'hi' ? fonts.hindi : fonts.body, color: colors.ink }}
          />
          <Pressable accessibilityRole="button" accessibilityLabel={t('send')} disabled={!text.trim()} hitSlop={4} onPress={() => { send(); actions.setTyping(threadId, false); if (me) broadcastTyping(threadId, me.id, false); }} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: text.trim() ? colors.emerald : colors.ivory2, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="send" size={18} color={text.trim() ? colors.white : colors.inkSubtle} />
          </Pressable>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
