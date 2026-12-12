import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { CAT_LOOK, CATS } from '@/data/cats';
import { completedCount, shopRating, useLang, useStore } from '@/data/store';
import type { CategoryId, Shop } from '@/data/types';
import { LAUNCH_AREAS } from '@/config/launch';
import { useT, type Key } from '@/i18n';
import { colors, fonts } from '@/theme';
import { Icon, LogoMark } from '../Icon';
import { CourtyardWatermark } from '../CourtyardWatermark';
import { Chip, Row, Sheet, Txt } from '../ui';
import { Footer, PAGE } from './Footer';

type Props = {
  shops: Shop[];
  q: string; setQ: (v: string) => void;
  cat: CategoryId | 'all'; setCat: (c: CategoryId | 'all') => void;
  cluster: string;
};

/** Laptop home: a search-first header, categories, and a photo grid of makers. Same data as the phone home. */
export function WebHome({ shops, q, setQ, cat, setCat, cluster }: Props) {
  const { state, actions } = useStore();
  const { lang } = useLang();
  const { t } = useT();
  const { width } = useWindowDimensions();
  const [picking, setPicking] = useState(false);
  const cols = width >= 1180 ? 4 : 3;
  const areaLabel = (en: string) => (lang === 'hi' ? LAUNCH_AREAS.find((a) => a.en === en)?.hi ?? en : en);
  const photos = Object.values(state.products).filter((p) => p.photo && state.shops[p.shopId]?.level !== 'none').slice(0, 3).map((p) => p.photo!);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.ivory }} contentContainerStyle={{ flexGrow: 1 }}>
      {/* Header: the question, the search, the neighbourhood */}
      <View style={{ backgroundColor: colors.emerald, overflow: 'hidden' }}>
        {/* Same green and courtyard pattern as the opening screen. */}
        <CourtyardWatermark variant="pattern" tone="onEmerald" />
        <View style={[PAGE, { flexDirection: 'row', alignItems: 'center', gap: 48, paddingVertical: 56 }]}>
          <View style={{ flex: 1.15, gap: 18 }}>
            <Txt v="display" color={colors.ivory} style={{ fontSize: 52, lineHeight: 58, letterSpacing: -1.2 }}>{t('welcomeTitle')}</Txt>
            <Txt v="body" color="rgba(254,252,248,0.82)" style={{ fontSize: 18, lineHeight: 27, maxWidth: 520 }}>{t('wpNearSub')}</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.panel, borderRadius: 16, padding: 6, marginTop: 10, maxWidth: 620, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: 10 } }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('yourNeighbourhood')}: ${areaLabel(cluster)}`}
                onPress={() => setPicking(true)}
                style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, height: 48, paddingHorizontal: 14, borderRadius: 12, backgroundColor: hovered ? colors.ivory2 : 'transparent' })}
              >
                <Icon name="pin" size={18} color={colors.emerald} />
                <Txt v="bodyBold" color={colors.emerald} numberOfLines={1}>{areaLabel(cluster)}</Txt>
                <View style={{ transform: [{ rotate: '90deg' }] }}><Icon name="chevron" size={14} color={colors.emerald} /></View>
              </Pressable>
              <View style={{ width: 1, height: 28, backgroundColor: colors.line, marginHorizontal: 6 }} />
              <Icon name="search" size={20} color={colors.inkMuted} />
              <TextInput
                accessibilityLabel={t('searchNeed')}
                value={q}
                onChangeText={setQ}
                placeholder={t('searchPh')}
                placeholderTextColor={colors.inkMuted}
                style={{ flex: 1, marginLeft: 10, height: 48, fontSize: 16, fontFamily: lang === 'hi' ? fonts.hindi : fonts.body, color: colors.ink, outlineStyle: 'none' } as object}
              />
            </View>
          </View>
          {photos.length < 3 && (
            <View style={{ flex: 0.8, alignItems: 'center', justifyContent: 'center', opacity: 0.95 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <LogoMark size={220} wall="rgba(254,252,248,0.85)" dot={colors.saffron} />
            </View>
          )}
          {photos.length >= 3 && (
            <View style={{ flex: 1, height: 300, flexDirection: 'row', gap: 14 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <Image source={{ uri: photos[0] }} style={{ flex: 1.2, height: '100%', borderRadius: 20 }} />
              <View style={{ flex: 1, gap: 14 }}>
                <Image source={{ uri: photos[1] }} style={{ flex: 1, borderRadius: 20 }} />
                <Image source={{ uri: photos[2] }} style={{ flex: 1, borderRadius: 20 }} />
              </View>
            </View>
          )}
        </View>
      </View>

      {/* Categories */}
      <View style={[PAGE, { paddingTop: 32, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }]}>
        <Chip label={t('catAll')} selected={cat === 'all'} onPress={() => setCat('all')} />
        {CATS.map((c) => (
          <Chip key={c} label={t(`cat_${c}` as Key)} icon={CAT_LOOK[c].icon} selected={cat === c} onPress={() => setCat(cat === c ? 'all' : c)} />
        ))}
      </View>

      {/* Makers */}
      <View style={[PAGE, { paddingTop: 36, gap: 20 }]}>
        <Row style={{ alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Txt v="h1">{t('makersNearYou')}</Txt>
          <Txt v="small" color={colors.inkMuted}>{areaLabel(cluster)} · {shops.length}</Txt>
        </Row>
        {shops.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -12 }}>
            {shops.map((s) => (
              <View key={s.id} style={{ width: `${100 / cols}%`, paddingHorizontal: 12, paddingBottom: 32 }}>
                <GridCard shop={s} />
              </View>
            ))}
          </View>
        ) : (
          <View style={{ paddingVertical: 64, alignItems: 'center', gap: 8 }}>
            <Icon name="search" size={28} color={colors.inkMuted} />
            <Txt v="body" color={colors.inkMuted}>{q.trim() || cat !== 'all' ? t('noResults') : t('noMakersYet')}</Txt>
          </View>
        )}
      </View>

      {/* Requests: for what isn't listed */}
      <View style={[PAGE, { paddingTop: 16, paddingBottom: 72 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 32, padding: 36, borderRadius: 24, backgroundColor: colors.ivory2 }}>
          <View style={{ flex: 1, gap: 8 }}>
            <Txt v="h2">
              {t('requestSpecialLead')}
              <Txt v="h2" color={colors.emerald} italic={lang !== 'hi'}>{t('requestSpecialEm')}</Txt>
              {t('requestSpecialTail')}
            </Txt>
            <Txt v="body" color={colors.inkMuted} style={{ maxWidth: 560 }}>{t('requestBannerSub')}</Txt>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/request/new')}
            style={({ hovered, pressed }: { pressed: boolean; hovered?: boolean }) => ({ height: 52, paddingHorizontal: 28, borderRadius: 26, justifyContent: 'center', backgroundColor: hovered ? colors.saffronPressed : colors.saffron, opacity: pressed ? 0.85 : 1 })}
          >
            <Txt v="bodyBold" color={colors.onSaffron}>{t('sendRequest')}</Txt>
          </Pressable>
        </View>
      </View>

      <Footer />

      <Sheet visible={picking} onClose={() => setPicking(false)} title={t('yourNeighbourhood')}>
        <Row gap={8} wrap>
          {LAUNCH_AREAS.map((a) => (
            <Chip key={a.en} label={lang === 'hi' ? a.hi : a.en} selected={cluster === a.en} onPress={() => { actions.setCluster(a.en); setPicking(false); }} />
          ))}
        </Row>
      </Sheet>
    </ScrollView>
  );
}

/** Fills its box: the first product photo, or the category's colour, pattern and icon. */
function Cover({ shop }: { shop: Shop }) {
  const { state } = useStore();
  const look = CAT_LOOK[shop.category];
  const photo = shop.photo || Object.values(state.products).find((p) => p.shopId === shop.id && p.photo)?.photo;
  if (photo) return <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" />;
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: look.bg, alignItems: 'center', justifyContent: 'center' }]}>
      <CourtyardWatermark variant="pattern" tone="onIvory" />
      <Icon name={look.icon} size={52} color={look.fg} strokeWidth={1.4} />
    </View>
  );
}

/** A maker in the grid: big photo, then name, what they make, distance, rating and price. */
function GridCard({ shop }: { shop: Shop }) {
  const { state } = useStore();
  const { t, L } = useT();
  const items = Object.values(state.products).filter((p) => p.shopId === shop.id && p.available);
  const min = items.length ? Math.min(...items.map((p) => p.price)) : 0;
  const r = shopRating(state, shop.id);
  const done = completedCount(state, shop.id);
  const verified = shop.trusted || shop.level === 'verified';
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={L(shop.name)}
      onPress={() => router.push(`/shop/${shop.id}`)}
      style={({ pressed }) => ({ gap: 12, opacity: pressed ? 0.9 : 1 })}
    >
      {({ hovered }: { pressed: boolean; hovered?: boolean }) => (
        <>
          <View style={{ aspectRatio: 4 / 3, borderRadius: 18, overflow: 'hidden', backgroundColor: colors.ivory2, transform: [{ scale: hovered ? 1.015 : 1 }], transitionDuration: '220ms', shadowColor: '#14261F', shadowOpacity: hovered ? 0.14 : 0, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } } as object}>
            <Cover shop={shop} />
          </View>
          <View style={{ gap: 3 }}>
            <Row gap={6} style={{ alignItems: 'center' }}>
              <Txt v="h3" numberOfLines={1} style={{ flexShrink: 1, textDecorationLine: hovered ? 'underline' : 'none' }}>{L(shop.name)}</Txt>
              {verified && <Icon name={shop.trusted ? 'shield' : 'check'} size={16} color={colors.emerald} />}
            </Row>
            <Txt v="small" color={colors.inkMuted} numberOfLines={1}>
              {t(`cat_${shop.category}` as Key)} · {t('kmShort', { km: shop.km })}
              {done > 0 ? ` · ${t(done === 1 ? 'ordersCountOne' : 'ordersCount', { n: done })}` : ''}
            </Txt>
            <Row gap={10} style={{ marginTop: 2 }}>
              {r.count >= 5 ? (
                <Row gap={4}>
                  <Icon name="star" size={14} color={colors.saffron} />
                  <Txt v="smallBold">{r.avg.toFixed(1)}</Txt>
                  <Txt v="small" color={colors.inkMuted}>({r.count})</Txt>
                </Row>
              ) : (
                <Txt v="small" color={colors.saffronInk}>{t('newOnAangan')}</Txt>
              )}
              {min > 0 && <Txt v="smallBold" color={colors.emerald}>{t('from', { n: min.toLocaleString('en-IN') })}</Txt>}
            </Row>
          </View>
        </>
      )}
    </Pressable>
  );
}
