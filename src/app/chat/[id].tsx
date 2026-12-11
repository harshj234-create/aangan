import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { pickPhoto } from '@/components/photo';
import { Button, Chip, Empty, Field, Notice, Screen, Txt } from '@/components/ui';
import { addDays, canSeeThread, dayKey, useMe, useStore } from '@/data/store';
import { broadcastTyping, subscribeTyping } from '@/lib/typingChannel';
import { useT } from '@/i18n';
import { colors, fonts, radius } from '@/theme';

// Chat stays inside Aangan. Phone numbers and UPI IDs are hidden as they are sent.
// The thread id is an order id, or "ask:<shopId>:<buyerId>" for questions before ordering.

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const threadId = decodeURIComponent(id);
  const { state, actions } = useStore();
  const { me } = useMe();
  const { t, L, lang, locale } = useT();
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

  useEffect(() => {
    const tm = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(tm);
  }, [msgs.length]);

  useEffect(() => {
    if (!me) return;
    return subscribeTyping(threadId, me.id, (fromId, on) => actions.setRemoteTyping(threadId, fromId, on));
  }, [threadId, me?.id, actions]);

  const peerTyping = state.typing[threadId] && state.typing[threadId].fromId !== me?.id && state.typing[threadId].until > Date.now();

  if (!allowed) {
    return <Screen title={t('chat')}><Empty icon="chat" text="—" /></Screen>;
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
        <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 8 }}>
          {!msgs.length && <Notice text={t('chatEmpty')} icon="chat" />}
          {msgs.map((m) => {
            const mine = m.fromId === me?.id;
            return (
              <View key={m.id} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '82%', backgroundColor: mine ? colors.emerald : colors.panel, borderRadius: radius.lg, borderBottomRightRadius: mine ? 4 : radius.lg, borderBottomLeftRadius: mine ? radius.lg : 4, paddingHorizontal: 14, paddingVertical: 10, gap: 6 }}>
                {!!m.slip?.photo && <Image source={{ uri: m.slip.photo }} style={{ width: 160, height: 120, borderRadius: 12 }} />}
                <Txt v="body" color={mine ? colors.ivory : colors.ink}>{m.slip ? m.slip.item : m.text}</Txt>
                {m.slip && (
                  <>
                    <Txt v="small" color={mine ? colors.mistOnEmerald : colors.inkMuted}>₹{m.slip.price.toLocaleString('en-IN')}{m.slip.eggless ? ` · ${t('eggless')}` : ''} · {m.slip.readyBy}</Txt>
                    {!mine && !iAmMaker && (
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
        </ScrollView>
        {iAmMaker && slipOpen && (
          <View style={{ padding: 12, gap: 8, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.ivory }}>
            <Field label={t('slipItem')} value={slipItem} onChangeText={setSlipItem} />
            <Field label={t('slipPrice')} value={slipPrice} onChangeText={setSlipPrice} keyboardType="number-pad" />
            <Field label={t('slipReadyBy')} value={slipReady} onChangeText={setSlipReady} />
            <Chip label={t('eggless')} selected={slipEggless} onPress={() => setSlipEggless(!slipEggless)} />
            <Button label={t('slipPhoto')} kind="ghost" small onPress={async () => { const u = await pickPhoto(false); if (u) setSlipPhoto(u); }} />
            <Button label={t('sendSlip')} small onPress={() => {
              const p = parseInt(slipPrice.replace(/\D/g, ''), 10);
              if (!actions.sendSlip(threadId, { item: slipItem, price: p, readyBy: slipReady, eggless: slipEggless, photo: slipPhoto })) return;
              setSlipOpen(false); setSlipItem(''); setSlipPrice('');
            }} />
          </View>
        )}
        <View style={{ flexDirection: 'row', gap: 10, padding: 12, paddingBottom: insets.bottom + 12, backgroundColor: colors.panel, borderTopWidth: 1, borderTopColor: colors.line }}>
          {iAmMaker && (
            <Pressable accessibilityRole="button" accessibilityLabel={t('sendSlip')} onPress={() => setSlipOpen((v) => !v)} style={{ width: 48, height: 48, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="bag" size={20} color={colors.emerald} />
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
            style={{ flex: 1, minHeight: 48, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.fieldLine, backgroundColor: colors.ivory2, paddingHorizontal: 16, fontSize: 16, fontFamily: lang === 'hi' ? fonts.hindi : fonts.body, color: colors.ink }}
          />
          <Pressable accessibilityRole="button" accessibilityLabel={t('send')} onPress={() => { send(); actions.setTyping(threadId, false); if (me) broadcastTyping(threadId, me.id, false); }} style={{ width: 48, height: 48, borderRadius: radius.sm, backgroundColor: colors.saffron, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="send" size={20} color={colors.onSaffron} />
          </Pressable>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
