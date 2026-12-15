import { isNewShop } from '@/lib/paySafety';
import { planLapsed } from '@/lib/plan';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import { addDays, canTakeOrders, completedCount, dayKey, foodAskOnly, reviewVisible, sellsFood, shopRating, threadIdFor, useMe, useStore } from '@/data/store';
import type { Product, Shop } from '@/data/types';
import { useT, type Key } from '@/i18n';
import { fonts } from '@/theme';
import { clockLabel } from '../shop';
import { Avatar, Stars, Txt } from '../ui';
import { Footer } from './Footer';
import { Btn, FieldLabel, Hairline, Label, Note, PAGE, Panel, Photo, Pill, Quote, Serif, Tag, W, inputStyle } from './look';
import { useW } from './words';

/**
 * Laptop shop page. Her photos and her own words first, then past work with starting prices and reviews from real orders.
 * The box on the right asks this one maker for a price (it starts a chat); there is no cart.
 */
export function WebShop({ shop }: { shop: Shop }) {
  const { state, actions } = useStore();
  const { me } = useMe();
  const { t, L, lang, money, ago, dateLabel } = useT();
  const w = useW();
  const { width } = useWindowDimensions();
  const mine = shop.ownerId === me?.id;
  const products = Object.values(state.products).filter((p) => p.shopId === shop.id && (p.available || mine)).sort((a, b) => a.createdAt - b.createdAt);
  const reviews = state.reviews.filter((r) => r.by === 'buyer' && r.toId === shop.id && reviewVisible(state, r)).sort((a, b) => b.at - a.at);
  const r = shopRating(state, shop.id);
  const done = completedCount(state, shop.id);
  const open = canTakeOrders(shop) && !mine;
  const photos = [shop.photo, ...products.map((p) => p.photo)].filter(Boolean) as string[];
  const first = L(shop.ownerName).split(' ')[0] || L(shop.name);
  const cols = width >= 1240 ? 3 : 2;
  const [tab, setTab] = useState<'work' | 'reviews' | 'how'>('work');

  // The ask box
  const days = useMemo(() => Array.from({ length: 10 }, (_, i) => dayKey(addDays(i + 1))), []);
  const [what, setWhat] = useState('');
  const [date, setDate] = useState(days[1]);
  const [how, setHow] = useState<'pickup' | 'delivery'>(shop.deliver ? 'delivery' : 'pickup');
  const [err, setErr] = useState('');
  const thread = me ? threadIdFor(shop.id, me.id) : '';
  const send = () => {
    if (!me) return router.push({ pathname: '/sign-in', params: { next: `/shop/${shop.id}` } });
    if (what.trim().length < 3) return setErr(w('errWhat'));
    const lines = [what.trim(), `${w('forWhen')}: ${dateLabel(date)}`, how === 'delivery' ? w('wantDelivery') : w('wantPickup')];
    actions.sendMessage(thread, lines.join('\n'));
    router.push(`/chat/${encodeURIComponent(thread)}`);
  };
  const askFor = (p: Product) => {
    setWhat([L(p.name), p.unit ? L(p.unit) : ''].filter(Boolean).join(', '));
    setErr('');
  };

  const dayNames = t('dayNames').split(',');
  const daysText = shop.days.length === 7 ? t('everyDay') : shop.days.map((d) => dayNames[d]).join(', ');
  const hour = (h: number) => clockLabel(h, lang === 'hi');

  return (
    <ScrollView style={{ flex: 1, backgroundColor: W.bg }} contentContainerStyle={{ flexGrow: 1 }}>
      <View style={[PAGE, { paddingTop: 22 }]}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Crumb label={t('tabHome')} onPress={() => router.push('/buy')} />
          <Txt v="small" color={W.muted}>/</Txt>
          <Crumb label={t(`cat_${shop.category}` as Key)} onPress={() => router.push({ pathname: '/buy', params: { cat: shop.category } })} />
          <Txt v="small" color={W.muted}>/</Txt>
          <Txt v="small" style={{ fontSize: 13 }}>{L(shop.name)}</Txt>
          <View style={{ flex: 1 }} />
          {!mine && <Crumb label={t('report')} onPress={() => router.push({ pathname: '/report', params: { type: 'shop', id: shop.id } })} />}
        </View>

        <View style={{ flexDirection: 'row', gap: 48, paddingTop: 22, paddingBottom: 70, alignItems: 'flex-start' }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            {/* Her photos: one big, two small. Without photos, the category tile. */}
            <View style={{ flexDirection: 'row', gap: 10, height: 330 }}>
              <Photo uri={photos[0]} cat={shop.category} style={{ flex: 2 }} iconSize={64} />
              {photos.length > 1 && (
                <View style={{ flex: 1, gap: 10 }}>
                  <Photo uri={photos[1]} cat={shop.category} style={{ flex: 1 }} />
                  <Photo uri={photos[2]} cat={shop.category} style={{ flex: 1 }} />
                </View>
              )}
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 22 }}>
              <Avatar name={L(shop.name)} photo={shop.selfie || shop.photo} tint={shop.tint} size={80} />
              <View style={{ flex: 1, gap: 4 }}>
                <Serif size={36}>{L(shop.name)}</Serif>
                <Txt v="small" color={W.muted}>{[L(shop.ownerName), L(shop.area), state.session.pincode && shop.pincode === state.session.pincode ? t('nearSamePin') : ''].filter(Boolean).join(' · ')}</Txt>
              </View>
              {!mine && <FollowBtn shop={shop} />}
            </View>

            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 18 }}>
              {shop.idChecked && <Tag icon="shield" label={shop.bankChecked ? w('idBankChecked') : w('idChecked')} />}
              {!!shop.fssai && <Tag label={shop.fssaiChecked ? t('fssaiChecked', { n: shop.fssai }) : t('fssaiUnchecked')} />}
              {isNewShop(state, shop) && <Tag tone="gold" label={`${t('newShop')} · ${t('newShopWhy')}`} />}
              {products.some((p) => p.isEggless) && <Tag tone="line" label={w('egglessOk')} />}
              <Tag tone="line" label={shop.deliver ? w('pickupOrDeliver', { km: shop.radiusKm }) : t('pickupOnly')} />
              {r.count > 0 && <Tag tone="line" icon="star" label={`${r.avg.toFixed(1)} · ${w('nReviews', { n: r.count })} · ${t(done === 1 ? 'ordersCountOne' : 'ordersCount', { n: done })}`} />}
              <Tag tone="gold" icon="home" label={t('makesItHerself')} />
            </View>

            {!!L(shop.story) && (
              <View style={{ flexDirection: 'row', gap: 20, marginTop: 28, paddingVertical: 22, borderTopWidth: 1, borderBottomWidth: 1, borderColor: W.line }}>
                <View style={{ width: 140, paddingTop: 6 }}><Label>{w('inHerWords')}</Label></View>
                <View style={{ flex: 1 }}><Quote text={L(shop.story)} size={22} /></View>
              </View>
            )}

            <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 28, borderBottomWidth: 1, borderColor: W.line, marginTop: 30, marginBottom: 22 }}>
              <TabLink label={w('workTab', { n: products.length })} on={tab === 'work'} onPress={() => setTab('work')} />
              <TabLink label={w('reviewsTab', { n: reviews.length })} on={tab === 'reviews'} onPress={() => setTab('reviews')} />
              <TabLink label={w('howTab')} on={tab === 'how'} onPress={() => setTab('how')} />
            </View>

            {tab === 'work' && (products.length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -11 }}>
                {products.map((p) => (
                  <View key={p.id} style={{ width: `${100 / cols}%`, paddingHorizontal: 11, paddingBottom: 26, gap: 4 }}>
                    <Photo uri={p.photo} cat={shop.category} style={{ aspectRatio: 1 }} />
                    <Serif size={17} lines={2} style={{ marginTop: 8 }}>{L(p.name)}</Serif>
                    <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{[p.unit && L(p.unit), p.noticeDays === 0 ? t('noticeNone') : t(p.noticeDays === 1 ? 'noticeDays' : 'noticeDaysMany', { n: p.noticeDays }), p.isEggless ? t('eggless') : ''].filter(Boolean).join(' · ')}</Txt>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
                      <Txt v="small" style={{ flex: 1 }}>{w('fromPrice')} <Txt v="smallBold">{money(p.price)}</Txt></Txt>
                      {open && <Btn kind="link" small label={w('askForThis')} onPress={() => askFor(p)} />}
                    </View>
                  </View>
                ))}
              </View>
            ) : <Txt v="body" color={W.muted}>{w('noWorkYet', { name: first })}</Txt>)}

            {tab === 'reviews' && (
              <View>
                <Txt v="small" color={W.muted} style={{ marginBottom: 6 }}>{w('reviewsOnlyReal', { name: first })}</Txt>
                {reviews.length ? reviews.map((rv) => {
                  const order = state.orders[rv.orderId];
                  const who = state.users[rv.fromId]?.name || '—';
                  return (
                    <View key={rv.id} style={{ flexDirection: 'row', gap: 14, paddingVertical: 18, borderBottomWidth: 1, borderColor: W.line }}>
                      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: W.tint, alignItems: 'center', justifyContent: 'center' }}><Txt v="smallBold" color={W.green}>{who.charAt(0)}</Txt></View>
                      <View style={{ flex: 1, gap: 6 }}>
                        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                          <Stars value={rv.stars} size={14} />
                          {rv.tags.map((tg) => <Tag key={tg} tone="line" label={t(`tag_${tg}` as Key)} />)}
                        </View>
                        {!!L(rv.comment) && <Txt v="body" style={{ maxWidth: 680 }}>{L(rv.comment)}</Txt>}
                        <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{[who, order?.items.map((x) => L(x.name)).join(', '), ago(rv.at)].filter(Boolean).join(' · ')}</Txt>
                        {!!rv.reply && <View style={{ backgroundColor: W.soft, borderRadius: 10, padding: 12, maxWidth: 680 }}><Txt v="small"><Txt v="smallBold">{t('makerReply', { name: first })} </Txt>{rv.reply}</Txt></View>}
                      </View>
                    </View>
                  );
                }) : <Txt v="body" color={W.muted}>{t('noReviews')}</Txt>}
              </View>
            )}

            {tab === 'how' && (
              <View style={{ gap: 14, maxWidth: 640 }}>
                <InfoRow k={w('hours')} v={t('hoursLine', { days: daysText, from: hour(shop.fromHour), to: hour(shop.toHour) })} />
                <InfoRow k={w('takes')} v={w('upToADay', { n: shop.capacity })} />
                <InfoRow k={w('gettingIt')} v={shop.deliver ? t('pickupOrDelivery', { km: shop.radiusKm, fee: shop.deliveryCharge }) : t('pickupOnly')} />
                <InfoRow k={w('paying')} v={t('payDirect')} />
              </View>
            )}
          </View>

          {/* Ask this maker for a price. Sticky beside the page. */}
          <View style={{ width: 380, position: 'sticky', top: 24 } as object}>
            <Panel>
              <Serif size={24}>{w('askNameForPrice', { name: first })}</Serif>
              <Txt v="small" color={W.muted} style={{ fontSize: 13.5, lineHeight: 20, marginTop: -6 }}>{w('askNameSub', { name: first })}</Txt>
              {mine ? <Txt v="small" color={W.muted}>{w('yourOwnShop')}</Txt> : !open ? (
                <Txt v="small" color={W.gold}>{shop.holiday ? t('onHoliday') : sellsFood(shop) && !shop.fssai && shop.level === 'verified' ? t('foodNeedsFssai', { name: L(shop.ownerName).split(' ')[0] }) : planLapsed(shop) ? t('closedNow') : t('notSellingYet')}</Txt>
              ) : (
                <>
                  <View>
                    <FieldLabel>{w('whatNeed')}</FieldLabel>
                    <TextInput accessibilityLabel={w('whatNeed')} value={what} onChangeText={(v) => { setWhat(v); setErr(''); }} multiline placeholder={w('askShopPh')} placeholderTextColor="#8A938D" style={[inputStyle, { minHeight: 78, fontFamily: lang === 'hi' ? fonts.hindi : fonts.body }] as never} />
                    {!!err && <Txt v="small" color="#B42318" style={{ marginTop: 4 }}>{err}</Txt>}
                  </View>
                  <View>
                    <FieldLabel>{w('forWhen')}</FieldLabel>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                      {days.slice(0, 6).map((d) => <Pill key={d} label={dateLabel(d)} on={date === d} onPress={() => setDate(d)} />)}
                    </View>
                  </View>
                  <View>
                    <FieldLabel>{w('howGet')}</FieldLabel>
                    <View style={{ flexDirection: 'row', borderWidth: 1, borderColor: W.field, borderRadius: 8, overflow: 'hidden' }}>
                      <Seg label={w('illPickUp')} on={how === 'pickup'} onPress={() => setHow('pickup')} />
                      {shop.deliver && <Seg label={shop.deliveryCharge ? w('deliverFee', { fee: shop.deliveryCharge }) : w('deliverFree')} on={how === 'delivery'} onPress={() => setHow('delivery')} />}
                    </View>
                  </View>
                  <Btn full label={me ? w('sendToName', { name: first }) : w('signInToAsk')} onPress={send} />
                  <Note icon="receipt" text={w('payNameDirect', { name: first })} />
                  <Note icon="shield" text={w('numberHiddenTill')} />
                  {foodAskOnly(shop) && <Note icon="info" text={t('foodAskOnly')} />}
                </>
              )}
              <Hairline style={{ marginVertical: 4 }} />
              <InfoRow k={w('hours')} v={t('hoursLine', { days: daysText, from: hour(shop.fromHour), to: hour(shop.toHour) })} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Txt v="small" color={W.muted} style={{ width: 110, fontSize: 13.5 }}>{w('pricesFromOthers')}</Txt>
                <Btn kind="link" small label={w('askAllNear')} onPress={() => router.push({ pathname: '/request/new', params: { cat: shop.category } })} />
              </View>
            </Panel>
          </View>
        </View>
      </View>
      <Footer />
    </ScrollView>
  );
}

function FollowBtn({ shop }: { shop: Shop }) {
  const { actions } = useStore();
  const { me } = useMe();
  const { t } = useT();
  const following = !!me && shop.followers.includes(me.id);
  return <Btn small kind="ghost" icon={following ? 'check' : 'heart'} label={following ? t('following') : t('follow')} onPress={() => (me ? actions.toggleFollow(shop.id) : router.push({ pathname: '/sign-in', params: { next: `/shop/${shop.id}` } }))} />;
}

function InfoRow({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Txt v="small" color={W.muted} style={{ width: 110, fontSize: 13.5 }}>{k}</Txt>
      <Txt v="small" style={{ flex: 1, fontSize: 13.5 }}>{v}</Txt>
    </View>
  );
}

function Seg({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} onPress={onPress} style={{ flex: 1, paddingVertical: 10, alignItems: 'center', backgroundColor: on ? W.tint : W.bg }}>
      <Txt v={on ? 'smallBold' : 'small'} color={on ? W.green : W.ink} style={{ fontSize: 14 }}>{label}</Txt>
    </Pressable>
  );
}

function TabLink({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: on }} aria-selected={on} onPress={onPress} style={{ paddingVertical: 12, borderBottomWidth: 2, borderColor: on ? W.green : 'transparent', marginBottom: -1 }}>
      <Txt v={on ? 'bodyBold' : 'body'} color={on ? W.ink : W.muted} style={{ fontSize: 15 }}>{label}</Txt>
    </Pressable>
  );
}

function Crumb({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress}>
      {({ hovered }: { pressed: boolean; hovered?: boolean }) => <Txt v="small" color={W.muted} style={{ fontSize: 13, textDecorationLine: hovered ? 'underline' : 'none' }}>{label}</Txt>}
    </Pressable>
  );
}

