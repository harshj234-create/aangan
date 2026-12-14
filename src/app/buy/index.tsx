import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { MakerFeedCard } from '@/components/shop';
import { Button, Chip, Empty, Field, Row, Sheet, Txt } from '@/components/ui';
import { areaName, PinSheet, pinLabel } from '@/components/PinSheet';
import { canTakeOrders, shopRating, tx, useLang, useMe, useStore } from '@/data/store';
import { CATS } from '@/data/cats';
import type { CategoryId } from '@/data/types';
import { useT, type Key } from '@/i18n';
import { WebHome } from '@/components/web/WebHome';
import { useWide } from '@/lib/wide';
import { nearRank } from '@/lib/pincode';
import { colors, fonts, radius, space } from '@/theme';
import { planLapsed } from '@/lib/plan';

const CAT_IDS = new Set<string>(CATS);

/** Buyer home: area, one question, search, categories, makers near you. Requests come after, for what isn't listed. */
export default function BuyerHome() {
  const { state, actions } = useStore();
  const { me } = useMe();
  const wide = useWide();
  const { lang, setLang } = useLang();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ cat?: string; q?: string }>();
  const pin = state.session.pincode;
  const [typed, setQ] = useState('');
  // Laptops: the search box lives in the top bar and arrives here as ?q=.
  const q = wide ? (typeof params.q === 'string' ? params.q : '') : typed;
  const [cat, setCat] = useState<CategoryId | 'all'>('all');
  const [checkin, setCheckin] = useState('');
  const [thanks, setThanks] = useState(false);

  useEffect(() => {
    const c = typeof params.cat === 'string' ? params.cat : Array.isArray(params.cat) ? params.cat[0] : undefined;
    setCat(c && CAT_IDS.has(c as CategoryId) ? (c as CategoryId) : 'all');
  }, [params.cat]);


  const shops = useMemo(() => {
    const term = q.trim().toLowerCase();
    return Object.values(state.shops)
      .filter((s) => s.ownerId !== me?.id && !s.suspended && s.level !== 'none' && !planLapsed(s))
      .filter((s) => !pin || nearRank(pin, s.pincode) < 9)
      .filter((s) => cat === 'all' || s.category === cat)
      .filter((s) => {
        if (!term) return true;
        const hay = [tx(s.name, 'en'), tx(s.name, 'hi'), tx(s.story, 'en'), tx(s.story, 'hi'), t(`cat_${s.category}` as Key)];
        for (const p of Object.values(state.products)) if (p.shopId === s.id) hay.push(tx(p.name, 'en'), tx(p.name, 'hi'));
        return hay.some((h) => h.toLowerCase().includes(term));
      })
      .map((s) => {
        const r = shopRating(state, s.id);
        // Nearest first (same PIN, then sorting area, district, state); within that, open and well rated.
        const score = (pin ? (3 - nearRank(pin, s.pincode)) * 100 : 0) + (canTakeOrders(s) ? 10 : 0) + (r.count >= 5 ? r.avg : 4) - s.km * 0.3;
        return { s, score };
      })
      .sort((a, b) => b.score - a.score)
      .map((x) => x.s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, q, cat, me?.id]);

  const myCompleted = Object.values(state.orders).filter((o) => o.buyerId === me?.id && o.status === 'completed').length;
  const showCheckin = myCompleted >= 3 && !state.session.checkinDone;
  const [picking, setPicking] = useState(false);
  const where = pinLabel(pin, lang, t('pinSet'));

  if (wide) return <WebHome shops={shops} q={q} setQ={setQ} cat={cat} setCat={setCat} pin={pin} where={areaName(pin, lang, t('pinSet'))} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.ivory }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingTop: insets.top + 4, paddingBottom: (Platform.OS === 'android' ? 24 : 110) + insets.bottom }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={{ paddingHorizontal: space.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t('yourNeighbourhood')}: ${where}`}
            onPress={() => setPicking(true)}
            hitSlop={8}
            style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, opacity: pressed ? 0.6 : 1, flexShrink: 1 })}
          >
            <Icon name="pin" size={18} color={colors.emerald} />
            <Txt v="bodyBold" color={colors.emerald} numberOfLines={1}>{where}</Txt>
            <View style={{ transform: [{ rotate: '90deg' }] }}><Icon name="chevron" size={16} color={colors.emerald} /></View>
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={lang === 'hi' ? 'Switch to English' : 'हिंदी में बदलें'}
              onPress={() => setLang(lang === 'hi' ? 'en' : 'hi')}
              hitSlop={8}
              style={{ minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' }}
            >
              <Txt v="smallBold" color={colors.emerald}>{lang === 'hi' ? 'English' : 'हिंदी'}</Txt>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('tabAccount')}
              onPress={() => router.push('/buy/account')}
              hitSlop={8}
              style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.emeraldTint, alignItems: 'center', justifyContent: 'center' }}
            >
              <Icon name="user" size={20} color={colors.emerald} />
            </Pressable>
          </View>
        </View>

        <View style={{ paddingHorizontal: space.lg, paddingTop: 8, gap: 14 }}>
          <Txt v="h1">{t('searchNeed')}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.ivory2, borderRadius: radius.lg, paddingHorizontal: 12, minHeight: 48 }}>
            <Icon name="search" size={20} color={colors.inkMuted} />
            <TextInput
              accessibilityLabel={t('searchNeed')}
              value={q}
              onChangeText={setQ}
              placeholder={t('searchPh')}
              placeholderTextColor={colors.inkMuted}
              returnKeyType="search"
              clearButtonMode="while-editing"
              style={{ flex: 1, marginLeft: 8, fontSize: 16, fontFamily: lang === 'hi' ? fonts.hindi : fonts.body, color: colors.ink, paddingVertical: 12 }}
            />
          </View>
        </View>

        <ScrollView horizontal={!wide} showsHorizontalScrollIndicator={false} contentContainerStyle={[{ gap: 8, paddingHorizontal: space.lg, paddingTop: 14 }, wide && { flexDirection: 'row', flexWrap: 'wrap' }]}>
          <Chip label={t('catAll')} selected={cat === 'all'} onPress={() => setCat('all')} />
          {CATS.map((c) => (
            <Chip key={c} label={t(`cat_${c}` as Key)} selected={cat === c} onPress={() => setCat(cat === c ? 'all' : c)} />
          ))}
        </ScrollView>

        {showCheckin && (
          <View style={{ paddingHorizontal: space.lg, paddingTop: 24, gap: 12 }}>
            <Txt v="h3">{t('checkinTitle')}</Txt>
            {thanks ? (
              <Txt v="body" color={colors.emerald}>{t('checkinThanks')}</Txt>
            ) : (
              <>
                <Txt v="small" color={colors.inkMuted}>{t('checkinSub')}</Txt>
                <Field label={t('checkinPh')} value={checkin} onChangeText={setCheckin} multiline />
                <Row gap={8}>
                  <Button label={t('send')} small onPress={() => { if (checkin.trim()) { actions.sendFeedback({ kind: 'checkin', text: checkin.trim() }); setThanks(true); } }} />
                  <Button label={t('notNow')} small kind="ghost" onPress={actions.skipCheckin} />
                </Row>
              </>
            )}
          </View>
        )}

        <View style={{ paddingHorizontal: space.lg, paddingTop: 24, gap: 14 }}>
          <Txt v="h2">{t('makersNearYou')}</Txt>
          {shops.length ? (
            // Laptops: two cards per row.
            <View style={wide ? { flexDirection: 'row', flexWrap: 'wrap', gap: 14 } : { gap: 14 }}>
              {shops.map((s) => <View key={s.id} style={wide ? { width: '48.9%' } : null}><MakerFeedCard shop={s} /></View>)}
            </View>
          ) : <Empty text={q.trim() || cat !== 'all' ? t('noResults') : pin ? t('noneNearPin', { pin }) : t('noMakersYet')} />}
        </View>

        <View style={{ marginHorizontal: space.lg, marginTop: 24, padding: 20, borderRadius: radius.lg, backgroundColor: colors.panel, gap: 8 }}>
          <Txt v="h3">
            {t('requestSpecialLead')}
            <Txt v="h3" color={colors.emerald} italic={lang !== 'hi'}>{t('requestSpecialEm')}</Txt>
            {t('requestSpecialTail')}
          </Txt>
          <Txt v="small" color={colors.inkMuted}>{t('requestBannerSub')}</Txt>
          <Button label={t('sendRequest')} kind="secondary" onPress={() => router.push('/request/new')} style={{ marginTop: 6 }} />
        </View>

        <View style={{ paddingHorizontal: space.lg, paddingTop: 20, gap: 12 }}>
          <Row gap={10} style={{ alignItems: 'flex-start' }}>
            <Icon name="shield" size={18} color={colors.emerald} />
            <Txt v="small" color={colors.inkMuted} style={{ flex: 1 }}>{t('trustBannerHome')}</Txt>
          </Row>
          <Button label={t('bulkShort')} kind="link" onPress={() => router.push('/bulk')} />
        </View>
      </ScrollView>

      <PinSheet visible={picking} onClose={() => setPicking(false)} />
    </View>
  );
}
