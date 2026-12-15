import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import { CATS, guessCategory } from '@/data/cats';
import { completedCount, shopRating, tx, useLang, useMe, useStore } from '@/data/store';
import type { CategoryId, Shop, State } from '@/data/types';
import { nearRank } from '@/lib/pincode';
import { useT, type Key } from '@/i18n';
import { fonts } from '@/theme';
import { Icon, LogoMark } from '../Icon';
import { PinSheet } from '../PinSheet';
import { useNear } from '../shop';
import { Txt } from '../ui';
import { Footer } from './Footer';
import { Btn, Check, Hairline, Label, Note, PAGE, Photo, Pill, Quote, Serif, Tag, W } from './look';
import { useW } from './words';
import { planLapsed } from '@/lib/plan';

type Props = {
  shops: Shop[];
  q: string; setQ: (v: string) => void;
  cat: CategoryId | 'all'; setCat: (c: CategoryId | 'all') => void;
  pin?: string;
  where: string;
};

/** Every maker the buyer could reach: not suspended, past the first checks, near the buyer's PIN code. */
function reachable(state: State, pin: string | undefined, meId?: string) {
  return Object.values(state.shops).filter((s) => s.ownerId !== meId && !s.suspended && s.level !== 'none' && !planLapsed(s) && (!pin || nearRank(pin, s.pincode) < 9));
}

function firstPhoto(state: State, shop: Shop) {
  return shop.photo || Object.values(state.products).find((p) => p.shopId === shop.id && p.photo)?.photo;
}

function startingPrice(state: State, shopId: string) {
  const prices = Object.values(state.products).filter((p) => p.shopId === shopId && p.available).map((p) => p.price);
  return prices.length ? Math.min(...prices) : 0;
}

/**
 * Laptop home. With nothing searched it is the front page (ask box, categories, makers, open requests).
 * With a category or a search it becomes a results page with filters. Every path ends in a request or a chat, never a cart.
 */
export function WebHome(p: Props) {
  return p.cat === 'all' && !p.q.trim() ? <Front {...p} /> : <Results {...p} />;
}

function Front({ shops, pin, where }: Props) {
  const { state } = useStore();
  const { me } = useMe();
  const { t, L, lang } = useT();
  const w = useW();
  const { width } = useWindowDimensions();
  const [ask, setAsk] = useState('');
  const [picking, setPicking] = useState(false);
  const near = useMemo(() => reachable(state, pin, me?.id), [state, pin, me?.id]);
  const cols = width >= 1200 ? 4 : 3;
  const guess = ask.trim() ? guessCategory(ask) : null;
  const hero = shops.find((s) => firstPhoto(state, s) && tx(s.story, 'en'));
  const open = Object.values(state.requests).filter((r) => r.status === 'open' && r.buyerId !== me?.id).sort((a, b) => b.createdAt - a.createdAt).slice(0, 4);
  const goAsk = () => router.push({ pathname: '/request/new', params: ask.trim() ? { text: ask.trim() } : {} });

  return (
    <ScrollView style={{ flex: 1, backgroundColor: W.bg }} contentContainerStyle={{ flexGrow: 1 }}>
      {/* The ask box is the biggest thing on the page: Aangan is ask-and-get-prices, not a cart. */}
      <View style={[PAGE, { flexDirection: 'row', gap: 56, paddingTop: 48, paddingBottom: 56 }]}>
        <View style={{ flex: 7, gap: 14 }}>
          <Pressable onPress={() => setPicking(true)} accessibilityRole="button"><Label>{pin ? where : w('setPin')}</Label></Pressable>
          <Txt v="display" style={lang === 'hi' ? { fontSize: 40, lineHeight: 64 } : { fontFamily: 'Fraunces_400Regular', fontWeight: 'normal', fontSize: 50, lineHeight: 54, letterSpacing: -1 }}>
            {w('heroLead')}
            <Txt v="display" color={W.green} style={lang === 'hi' ? { fontSize: 40, lineHeight: 64 } : { fontFamily: 'Fraunces_400Regular_Italic', fontWeight: 'normal', fontSize: 50, lineHeight: 54 }}>{w('heroEm')}</Txt>
            {w('heroTail')}
          </Txt>
          <Txt v="body" color={W.muted} style={{ fontSize: 17, lineHeight: 26, maxWidth: 560 }}>{w('heroSub')}</Txt>
          <View style={{ marginTop: 12, borderWidth: 1, borderColor: W.line, borderRadius: 14, padding: 18, gap: 12, backgroundColor: W.bg }}>
            <TextInput
              accessibilityLabel={w('askLabel')}
              value={ask}
              onChangeText={setAsk}
              placeholder={w('askPh')}
              placeholderTextColor="#7D877F"
              multiline
              style={{ minHeight: 56, fontSize: 17, lineHeight: 25, fontFamily: lang === 'hi' ? fonts.hindi : fonts.body, color: W.ink, outlineStyle: 'none' } as object}
            />
            <Hairline />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              {guess ? <Tag tone="gold" label={w('spotted', { cat: t(`cat_${guess}` as Key) })} /> : <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{w('askHint')}</Txt>}
              <View style={{ flex: 1 }} />
              <Btn label={w('askMakers')} icon="send" onPress={goAsk} />
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 22, flexWrap: 'wrap' }}>
            <Note icon="check" text={w('freeBuyers')} />
            <Note icon="shield" text={w('numberHidden')} />
            <Note icon="receipt" text={w('payMakerUpi')} />
          </View>
        </View>
        <View style={{ flex: 5, minHeight: 440 }}>
          {hero ? (
            <Pressable accessibilityRole="link" onPress={() => router.push(`/shop/${hero.id}`)} style={{ flex: 1 }}>
              <Photo uri={firstPhoto(state, hero)} cat={hero.category} style={{ flex: 1 }} />
              <View style={{ position: 'absolute', left: 14, right: 14, bottom: 14, backgroundColor: 'rgba(255,255,255,0.96)', borderRadius: 10, padding: 16, gap: 6 }}>
                <Quote text={L(hero.story)} size={17} lines={3} />
                <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{L(hero.ownerName)} · {L(hero.name)}, {L(hero.area)}</Txt>
              </View>
            </Pressable>
          ) : (
            <View style={{ flex: 1, borderRadius: 12, backgroundColor: W.tint, alignItems: 'center', justifyContent: 'center' }}>
              <LogoMark size={180} wall={W.green} dot={W.saffron} />
            </View>
          )}
        </View>
      </View>

      {/* Categories: a real photo from a maker in that category when there is one */}
      <Section title={w('browseTitle')} hi="क्या ढूँढ रहे हैं?">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -9 }}>
          {CATS.filter((c) => c !== 'other').map((c) => {
            const inCat = near.filter((s) => s.category === c);
            const photo = inCat.map((s) => firstPhoto(state, s)).find(Boolean);
            return (
              <Pressable key={c} accessibilityRole="link" onPress={() => router.push({ pathname: '/buy', params: { cat: c } })} style={{ width: '25%', paddingHorizontal: 9, paddingBottom: 22 }}>
                {({ hovered }: { pressed: boolean; hovered?: boolean }) => (
                  <>
                    <Photo uri={photo} cat={c} style={{ aspectRatio: 4 / 3, opacity: hovered ? 0.92 : 1 }} />
                    <Serif size={18} style={{ marginTop: 12, textDecorationLine: hovered ? 'underline' : 'none' }}>{t(`cat_${c}` as Key)}</Serif>
                    <Txt v="small" color={W.muted} numberOfLines={1} style={{ fontSize: 13.5 }}>{inCat.length ? w('nMakersNear', { n: inCat.length }) : w('noneYetAsk')}</Txt>
                  </>
                )}
              </Pressable>
            );
          })}
        </View>
      </Section>

      <Section title={pin ? w('makersNearPin', { area: where }) : t('makersNearYou')} hi="आपके पास" sub={w('makersSub')}>
        {shops.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -11 }}>
            {shops.slice(0, cols * 2).map((s) => (
              <View key={s.id} style={{ width: `${100 / cols}%`, paddingHorizontal: 11, paddingBottom: 30 }}><MakerCard shop={s} /></View>
            ))}
          </View>
        ) : <EmptyNear pin={pin} />}
        {shops.length > cols * 2 && <Btn kind="ghost" small label={w('seeAllMakers', { n: shops.length })} onPress={() => router.push({ pathname: '/buy', params: { q: ' ' } })} />}
      </Section>

      {!!open.length && (
        <Section title={w('askedNear')} hi="आज की माँग" sub={w('askedSub')} right={<Btn kind="link" label={t('sendRequest')} onPress={goAsk} />}>
          <Hairline />
          {open.map((r) => (
            <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 20, paddingVertical: 16, borderBottomWidth: 1, borderColor: W.line }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt v="bodyBold" numberOfLines={1}>{L(r.text)}</Txt>
                <Txt v="small" color={W.muted} style={{ fontSize: 13.5 }}>{t(`cat_${r.category}` as Key)}</Txt>
              </View>
              <View style={{ width: 200, flexDirection: 'row', gap: 6, alignItems: 'center' }}><Icon name="pin" size={15} color={W.muted} /><Txt v="small" color={W.muted} numberOfLines={1}>{L(r.area) || '—'}</Txt></View>
              <Txt v="small" style={{ width: 150 }}>{(r.quoteCount ?? r.quotes.length) ? w('nPrices', { n: r.quoteCount ?? r.quotes.length }) : w('noPricesYet')}</Txt>
            </View>
          ))}
        </Section>
      )}

      <Section title={w('howTitle')} hi="कैसे काम करता है">
        <Hairline />
        <View style={{ flexDirection: 'row' }}>
          {[1, 2, 3, 4].map((n) => (
            <View key={n} style={{ flex: 1, paddingTop: 22, paddingRight: 24, gap: 8 }}>
              <Txt v="h1" color={W.saffron} style={{ fontFamily: 'Fraunces_400Regular_Italic', fontWeight: 'normal', fontSize: 30, lineHeight: 34 }}>{`0${n}`}</Txt>
              <Serif size={18}>{w(`step${n}` as never)}</Serif>
              <Txt v="small" color={W.muted} style={{ fontSize: 14, lineHeight: 21 }}>{w(`step${n}Sub` as never)}</Txt>
            </View>
          ))}
        </View>
        <View style={{ marginTop: 26, padding: 18, borderRadius: 10, backgroundColor: W.tint, flexDirection: 'row', gap: 28, flexWrap: 'wrap' }}>
          <Txt v="small" style={{ fontSize: 14 }}><Txt v="smallBold" style={{ fontSize: 14 }}>{w('noCart')}</Txt> {w('noCartSub')}</Txt>
          <Txt v="small" style={{ fontSize: 14 }}><Txt v="smallBold" style={{ fontSize: 14 }}>{w('noHold')}</Txt> {w('noHoldSub')}</Txt>
          <Txt v="small" style={{ fontSize: 14 }}><Txt v="smallBold" style={{ fontSize: 14 }}>{w('realReviews')}</Txt> {w('realReviewsSub')}</Txt>
        </View>
      </Section>

      <View style={{ backgroundColor: W.green }}>
        <View style={[PAGE, { flexDirection: 'row', alignItems: 'center', gap: 56, paddingVertical: 56 }]}>
          <View style={{ flex: 5, gap: 12 }}>
            <Label color={colors_gold}>{w('forMakers')}</Label>
            <Txt v="display" color={W.cream} style={lang === 'hi' ? { fontSize: 32, lineHeight: 52 } : { fontFamily: 'Fraunces_400Regular', fontWeight: 'normal', fontSize: 34, lineHeight: 39 }}>{w('makerBandTitle')}</Txt>
            <Txt v="body" color={W.mist} style={{ fontSize: 16, lineHeight: 24 }}>{w('makerBandSub')}</Txt>
          </View>
          <View style={{ flex: 4, alignItems: 'flex-start' }}>
            <Btn label={w('startShop')} onPress={() => router.push(me ? '/maker/setup' : '/sign-in?next=/maker/setup')} />
          </View>
        </View>
      </View>
      <Footer />
      <PinSheet visible={picking} onClose={() => setPicking(false)} />
    </ScrollView>
  );
}

const colors_gold = '#E8C089';

type Filters = { km: number; deliver: boolean; eggless: boolean; fssai: boolean; rated: boolean; price: 0 | 1 | 2 | 3; ready: 0 | 1 | 2 };
const NO_FILTERS: Filters = { km: 0, deliver: false, eggless: false, fssai: false, rated: false, price: 0, ready: 0 };

/** Category or search results: filters on the left, makers on the right, and a card that turns it into one request. */
function Results({ shops, q, cat, setCat, pin, where }: Props) {
  const { state } = useStore();
  const { t } = useT();
  const w = useW();
  const { width } = useWindowDimensions();
  const [f, setF] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useState<'near' | 'orders' | 'price'>('near');
  const set = (p: Partial<Filters>) => setF({ ...f, ...p });
  const cols = width >= 1240 ? 3 : 2;
  const term = q.trim();

  const prods = (s: Shop) => Object.values(state.products).filter((p) => p.shopId === s.id && p.available);
  const list = useMemo(() => {
    const out = shops.filter((s) => {
      const ps = prods(s);
      const min = startingPrice(state, s.id);
      if (f.km && (!pin || nearRank(pin, s.pincode) > f.km - 1)) return false;
      if (f.deliver && !s.deliver) return false;
      if (f.fssai && !(s.fssai && s.fssaiChecked)) return false;
      if (f.eggless && !ps.some((p) => p.isEggless)) return false;
      if (f.rated && shopRating(state, s.id).avg < 4) return false;
      if (f.price === 1 && !(min && min < 500)) return false;
      if (f.price === 2 && !(min >= 500 && min <= 1000)) return false;
      if (f.price === 3 && !(min > 1000)) return false;
      const quick = ps.length ? Math.min(...ps.map((p) => p.noticeDays)) : 9;
      if (f.ready === 1 && quick > 0) return false;
      if (f.ready === 2 && quick > 1) return false;
      return true;
    });
    if (sort === 'orders') out.sort((a, b) => completedCount(state, b.id) - completedCount(state, a.id));
    if (sort === 'price') out.sort((a, b) => (startingPrice(state, a.id) || 1e9) - (startingPrice(state, b.id) || 1e9));
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shops, f, sort, state]);

  const title = cat !== 'all' ? t(`cat_${cat}` as Key) : w('resultsFor', { q: term });
  const within = (n: number) => (pin ? shops.filter((s) => nearRank(pin, s.pincode) <= n - 1).length : 0);
  const askCard = (
    <View style={{ borderRadius: 12, backgroundColor: W.green, padding: 26, gap: 12, flex: 1, minHeight: 300 }}>
      <LogoMark size={34} wall={W.cream} dot={W.saffron} />
      <Serif size={25} color={W.cream}>{w('askAllTitle')}</Serif>
      <Txt v="small" color={W.mist} style={{ flex: 1, fontSize: 14, lineHeight: 21 }}>{w('askAllSub', { n: shops.length || 0 })}</Txt>
      <Btn label={cat !== 'all' ? w('postCatRequest', { cat: t(`cat_${cat}` as Key) }) : t('sendRequest')} onPress={() => router.push({ pathname: '/request/new', params: { ...(cat !== 'all' ? { cat } : {}), ...(term ? { text: term } : {}) } })} />
    </View>
  );
  const cells = list.map((s) => <MakerCard key={s.id} shop={s} />);
  cells.splice(Math.min(3, cells.length), 0, <View key="ask" style={{ flex: 1 }}>{askCard}</View>);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: W.bg }} contentContainerStyle={{ flexGrow: 1 }}>
      <View style={[PAGE, { paddingTop: 22 }]}>
        <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{t('tabHome')} / {title}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', paddingTop: 10, paddingBottom: 22, borderBottomWidth: 1, borderColor: W.line, gap: 20 }}>
          <View style={{ flex: 1, gap: 6 }}>
            <Serif size={40}>{title}</Serif>
            <Txt v="small" color={W.muted}>{pin ? w('nMakersNearPin', { n: shops.length, area: where }) : w('nMakers', { n: shops.length })}</Txt>
          </View>
          <Btn label={cat !== 'all' ? w('postCatRequest', { cat: t(`cat_${cat}` as Key) }) : t('sendRequest')} onPress={() => router.push({ pathname: '/request/new', params: cat !== 'all' ? { cat } : {} })} />
        </View>

        <View style={{ flexDirection: 'row', gap: 40, paddingTop: 26, paddingBottom: 60 }}>
          <View style={{ width: 240 }}>
            <FGroup title={w('fDistance')}>
              {/* Nearness by PIN code (1 = same PIN, 2 = next-door PINs, 3 = same district); the app has no true km. */}
              {pin ? ([['nearPinOnly', 1], ['nearNext', 2], ['nearDistrict', 3]] as const).map(([k, n]) => <Check key={n} round label={w(k)} on={f.km === n} onPress={() => set({ km: f.km === n ? 0 : n })} count={within(n)} />) : <Txt v="small" color={W.muted}>{w('setPin')}</Txt>}
            </FGroup>
            <FGroup title={w('fReady')}>
              <Check label={w('sameDay')} on={f.ready === 1} onPress={() => set({ ready: f.ready === 1 ? 0 : 1 })} />
              <Check label={w('oneDay')} on={f.ready === 2} onPress={() => set({ ready: f.ready === 2 ? 0 : 2 })} />
            </FGroup>
            <FGroup title={w('fGet')}>
              <Check label={w('delivers')} on={f.deliver} onPress={() => set({ deliver: !f.deliver })} />
            </FGroup>
            <FGroup title={w('fFood')}>
              <Check label={w('eggless')} on={f.eggless} onPress={() => set({ eggless: !f.eggless })} />
              <Check label={w('fssai')} on={f.fssai} onPress={() => set({ fssai: !f.fssai })} />
            </FGroup>
            <FGroup title={w('fPrice')}>
              {([1, 2, 3] as const).map((n) => <Check key={n} round label={w(`price${n}` as never)} on={f.price === n} onPress={() => set({ price: f.price === n ? 0 : n })} />)}
              <Txt v="small" color={W.muted} style={{ fontSize: 12.5, lineHeight: 18, marginTop: 6 }}>{w('priceNote')}</Txt>
            </FGroup>
            <FGroup title={w('fReviews')} last>
              <Check label={w('rated4')} on={f.rated} onPress={() => set({ rated: !f.rated })} />
            </FGroup>
          </View>

          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
              {cat !== 'all' && <Pill label={t('catAll')} onPress={() => setCat('all')} />}
              <Txt v="smallBold">{w('nShown', { n: list.length })}</Txt>
              {JSON.stringify(f) !== JSON.stringify(NO_FILTERS) && <Btn kind="link" small label={w('clearFilters')} onPress={() => setF(NO_FILTERS)} />}
              <View style={{ flex: 1 }} />
              <Txt v="small" color={W.muted}>{w('sort')}</Txt>
              <Pill label={w('sortNear')} on={sort === 'near'} onPress={() => setSort('near')} />
              <Pill label={w('sortOrders')} on={sort === 'orders'} onPress={() => setSort('orders')} />
              <Pill label={w('sortPrice')} on={sort === 'price'} onPress={() => setSort('price')} />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -11 }}>
              {cells.map((c, i) => <View key={i} style={{ width: `${100 / cols}%`, paddingHorizontal: 11, paddingBottom: 30 }}>{c}</View>)}
            </View>
            {!list.length && (shops.length ? <Txt v="body" color={W.muted}>{w('noMatchFilters')}</Txt> : <EmptyNear pin={pin} inline />)}
          </View>
        </View>
      </View>
      <Footer />
    </ScrollView>
  );
}

function FGroup({ title, children, last }: { title: string; children: React.ReactNode; last?: boolean }) {
  return (
    <View style={{ paddingVertical: 16, borderBottomWidth: last ? 0 : 1, borderColor: W.line, gap: 2 }}>
      <Txt v="smallBold" style={{ fontSize: 13, marginBottom: 6 }}>{title}</Txt>
      {children}
    </View>
  );
}

function Section({ title, hi, sub, right, children }: { title: string; hi?: string; sub?: string; right?: React.ReactNode; children: React.ReactNode }) {
  const { lang } = useLang();
  return (
    <View style={[PAGE, { paddingBottom: 56, gap: 22 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 20 }}>
        <View style={{ flex: 1, gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
            <Serif size={30}>{title}</Serif>
            {hi && lang !== 'hi' && <Txt v="body" color={W.muted} style={{ fontSize: 19 }}>{hi}</Txt>}
          </View>
          {sub && <Txt v="small" color={W.muted}>{sub}</Txt>}
        </View>
        {right}
      </View>
      {children}
    </View>
  );
}

function EmptyNear({ pin, inline }: { pin?: string; inline?: boolean }) {
  const { t } = useT();
  const w = useW();
  const body = (
    <View style={{ gap: 12, alignItems: 'flex-start', paddingVertical: inline ? 0 : 24 }}>
      <Txt v="body" color={W.muted}>{pin ? t('noneNearPin', { pin }) : t('noMakersYet')}</Txt>
      <Btn label={t('sendRequest')} kind="ghost" small onPress={() => router.push('/request/new')} />
      <Txt v="small" color={W.muted}>{w('emptyAskNote')}</Txt>
    </View>
  );
  return body;
}

/** A maker in a grid: her photo, her name, her own words, distance, real-order rating and where her prices start. */
export function MakerCard({ shop }: { shop: Shop }) {
  const { state } = useStore();
  const { t, L, money } = useT();
  const near = useNear();
  const w = useW();
  const r = shopRating(state, shop.id);
  const done = completedCount(state, shop.id);
  const min = startingPrice(state, shop.id);
  return (
    <Pressable accessibilityRole="link" onPress={() => router.push(`/shop/${shop.id}`)} style={{ gap: 4 }}>
      {({ hovered }: { pressed: boolean; hovered?: boolean }) => (
        <>
          <View>
            <Photo uri={firstPhoto(state, shop)} cat={shop.category} style={{ aspectRatio: 5 / 4, opacity: hovered ? 0.93 : 1 }} />
            <View style={{ position: 'absolute', top: 10, left: 10 }}>
              {shop.idChecked ? <Tag icon="shield" label={w('idChecked')} /> : done === 0 ? <Tag tone="gold" label={t('newOnAangan')} /> : null}
            </View>
          </View>
          <Serif size={19} lines={1} style={{ marginTop: 10, textDecorationLine: hovered ? 'underline' : 'none' }}>{L(shop.name)}</Serif>
          <Txt v="small" color={W.muted} numberOfLines={1} style={{ fontSize: 13.5 }}>{[L(shop.ownerName), near(shop)].filter(Boolean).join(' · ')}</Txt>
          <View style={{ marginTop: 6, minHeight: 40 }}><Quote text={L(shop.story)} size={14.5} lines={2} /></View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, paddingTop: 10, borderTopWidth: 1, borderColor: W.line }}>
            {r.count ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 }}>
                <Icon name="star" size={14} color={W.gold} fill={W.gold} />
                <Txt v="smallBold" color={W.gold}>{r.avg.toFixed(1)}</Txt>
                <Txt v="small" color={W.muted} style={{ fontSize: 13.5 }}>· {t(done === 1 ? 'ordersCountOne' : 'ordersCount', { n: done })}</Txt>
              </View>
            ) : <Txt v="small" color={W.muted} style={{ flex: 1, fontSize: 13.5 }}>{w('noReviewsYet')}</Txt>}
            {min > 0 && <Txt v="small" style={{ fontSize: 13.5 }}>{w('fromPrice')} <Txt v="smallBold" style={{ fontSize: 13.5 }}>{money(min)}</Txt></Txt>}
          </View>
        </>
      )}
    </Pressable>
  );
}
