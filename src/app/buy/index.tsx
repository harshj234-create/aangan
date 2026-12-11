import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { MakerFeedCard } from '@/components/shop';
import { Button, Empty, Field, Row, SectionLabel, Txt } from '@/components/ui';
import { canTakeOrders, shopRating, tx, useLang, useMe, useStore } from '@/data/store';
import { CATS } from '@/data/cats';
import type { CategoryId } from '@/data/types';
import { useT, type Key } from '@/i18n';
import { colors, fonts, radius, shadowCard, space } from '@/theme';

const CAT_IDS = new Set<string>(CATS);

const OCCASIONS: { key: Key; cat: CategoryId }[] = [
  { key: 'occBirthday', cat: 'cakes' },
  { key: 'occFestival', cat: 'sweets' },
  { key: 'occWedding', cat: 'mehndi' },
  { key: 'occBaby', cat: 'gifts' },
  { key: 'occGifting', cat: 'gifts' },
];

/** Stitch B1.4 buyer home: ivory chrome, location pill, search, request banner, occasions, maker cards. */
export default function BuyerHome() {
  const { state, actions } = useStore();
  const { me } = useMe();
  const { lang, setLang } = useLang();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ cat?: string }>();
  const cluster = state.session.cluster || me?.area || 'Indirapuram';
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<CategoryId | 'all'>('all');
  const [checkin, setCheckin] = useState('');
  const [thanks, setThanks] = useState(false);

  useEffect(() => {
    const c = typeof params.cat === 'string' ? params.cat : Array.isArray(params.cat) ? params.cat[0] : undefined;
    if (c && CAT_IDS.has(c as CategoryId)) setCat(c as CategoryId);
  }, [params.cat]);

  const shops = useMemo(() => {
    const term = q.trim().toLowerCase();
    return Object.values(state.shops)
      .filter((s) => s.ownerId !== me?.id && !s.suspended && s.level !== 'none')
      .filter((s) => !state.session.cluster || tx(s.area, 'en') === state.session.cluster)
      .filter((s) => cat === 'all' || s.category === cat)
      .filter((s) => {
        if (!term) return true;
        const hay = [tx(s.name, 'en'), tx(s.name, 'hi'), tx(s.story, 'en'), tx(s.story, 'hi'), t(`cat_${s.category}` as Key)];
        for (const p of Object.values(state.products)) if (p.shopId === s.id) hay.push(tx(p.name, 'en'), tx(p.name, 'hi'));
        return hay.some((h) => h.toLowerCase().includes(term));
      })
      .map((s) => {
        const r = shopRating(state, s.id);
        const score = (canTakeOrders(s) ? 10 : 0) + (r.count >= 5 ? r.avg : 4) - s.km * 0.3;
        return { s, score };
      })
      .sort((a, b) => b.score - a.score)
      .map((x) => x.s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, q, cat, me?.id]);

  const myCompleted = Object.values(state.orders).filter((o) => o.buyerId === me?.id && o.status === 'completed').length;
  const showCheckin = myCompleted >= 3 && !state.session.checkinDone;
  const browsing = !!q.trim() || cat !== 'all';
  const societyHint = state.societies.find((s) => s.cluster === cluster);

  return (
    <View style={{ flex: 1, backgroundColor: colors.ivory }}>
      {/* Fixed-feel ivory header */}
      <View style={{
        paddingTop: insets.top + 8,
        paddingHorizontal: space.lg,
        paddingBottom: 10,
        backgroundColor: 'rgba(251,246,236,0.94)',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.line,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        zIndex: 2,
      }}>
        <Txt v="h3" color={colors.emerald}>{t('buyerHomeTitle')}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={lang === 'hi' ? 'English' : 'हिंदी'}
            onPress={() => setLang(lang === 'hi' ? 'en' : 'hi')}
            hitSlop={8}
            style={{ minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' }}
          >
            <Txt v="smallBold" color={colors.emerald}>{lang === 'hi' ? 'EN' : 'हि'}</Txt>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('tabAccount')}
            onPress={() => router.push('/buy/account')}
            hitSlop={8}
            style={{
              width: 44, height: 44, borderRadius: 22, backgroundColor: colors.ivoryContainerMid,
              alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Icon name="user" size={20} color={colors.emerald} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 36 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Location cluster bar */}
        <View style={{ paddingHorizontal: space.lg, paddingTop: 12 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('clusterLabel')}
            onPress={() => router.push('/society')}
            style={({ pressed }) => [{
              backgroundColor: colors.emerald,
              borderRadius: radius.card,
              paddingHorizontal: 14,
              paddingVertical: 12,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              opacity: pressed ? 0.95 : 1,
              ...shadowCard,
            }]}
          >
            <Icon name="pin" size={20} color={colors.saffronSoft} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt v="label" color={colors.mistOnEmerald} style={{ letterSpacing: 1.2, fontSize: 10 }}>{t('yourNeighbourhood')}</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Txt v="smallBold" color={colors.ivory} numberOfLines={1} style={{ flexShrink: 1 }}>
                  {cluster}{societyHint ? ` · ${societyHint.name}` : ''}
                </Txt>
                <Icon name="chevron" size={16} color={colors.mistOnEmerald} />
              </View>
            </View>
            <View style={{
              width: 32, height: 32, borderRadius: 16, backgroundColor: colors.emeraldDeep,
              alignItems: 'center', justifyContent: 'center',
            }}>
              <Icon name="grid" size={16} color={colors.saffronSoft} />
            </View>
          </Pressable>
        </View>

        {/* Search */}
        <View style={{ paddingHorizontal: space.lg, paddingTop: 16, gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 20, height: 1, backgroundColor: colors.fieldLine }} />
            <Txt v="label" color={colors.inkMuted} style={{ letterSpacing: 1.2 }}>{t('searchCraftLabel')}</Txt>
          </View>
          <View style={{
            flexDirection: 'row', alignItems: 'center',
            backgroundColor: colors.panel, borderRadius: radius.card,
            paddingLeft: 12, paddingRight: 6, height: 50, ...shadowCard,
          }}>
            <Icon name="search" size={20} color={colors.inkMuted} />
            <TextInput
              accessibilityLabel={t('searchNeed')}
              value={q}
              onChangeText={setQ}
              placeholder={t('searchPh')}
              placeholderTextColor={colors.inkMuted}
              returnKeyType="search"
              style={{
                flex: 1, marginLeft: 8, fontSize: 14, lineHeight: 20,
                fontFamily: lang === 'hi' ? fonts.hindi : fonts.body,
                color: colors.ink, paddingVertical: 0,
              }}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('categories')}
              onPress={() => setCat(cat === 'all' ? 'cakes' : 'all')}
              style={{ width: 36, height: 36, borderRadius: radius.sm, backgroundColor: colors.ivoryContainerLow, alignItems: 'center', justifyContent: 'center' }}
            >
              <Icon name="grid" size={18} color={colors.ink} />
            </Pressable>
          </View>
        </View>

        {/* Request hero banner */}
        {!browsing && (
          <View style={{ paddingHorizontal: space.lg, paddingTop: 20 }}>
            <View style={{
              backgroundColor: colors.panel,
              borderRadius: 16,
              padding: 22,
              gap: 10,
              overflow: 'hidden',
              ...shadowCard,
            }}>
              <View style={{
                alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6,
                backgroundColor: 'rgba(217,150,58,0.15)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999,
              }}>
                <Icon name="sparkle" size={14} color={colors.saffronInk} />
                <Txt v="label" color={colors.saffronInk} style={{ letterSpacing: 0 }}>{t('aanganSpecial')}</Txt>
              </View>
              <Txt v="h2" color={colors.ink}>
                {t('requestSpecialLead')}
                <Txt v="h2" color={colors.emerald} italic={lang !== 'hi'}>{t('requestSpecialEm')}</Txt>
                {t('requestSpecialTail')}
              </Txt>
              <Txt v="small" color={colors.inkMuted}>{t('requestBannerSub')}</Txt>
              <Button label={t('sendRequest')} onPress={() => router.push('/request/new')} icon="chevron" style={{ marginTop: 6 }} />
            </View>
          </View>
        )}

        {/* Occasions carousel */}
        {!browsing && (
          <View style={{ paddingTop: 24 }}>
            <View style={{ paddingHorizontal: space.lg, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ width: 24, height: 1, backgroundColor: colors.saffron }} />
                <Txt v="label" color={colors.ink} style={{ letterSpacing: 1.2 }}>{t('occasionsBy')}</Txt>
              </View>
              <Pressable onPress={() => router.push('/occasions')} hitSlop={8}>
                <Txt v="small" color={colors.inkMuted}>{t('getInspired')}</Txt>
              </Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingHorizontal: space.lg }}>
              {OCCASIONS.map((o) => (
                <Pressable
                  key={o.key}
                  accessibilityRole="button"
                  accessibilityLabel={t(o.key)}
                  onPress={() => setCat(o.cat)}
                  style={({ pressed }) => [{ width: 140, opacity: pressed ? 0.9 : 1 }]}
                >
                  <View style={{
                    width: 140, height: 160, borderRadius: radius.card, overflow: 'hidden',
                    backgroundColor: o.cat === 'cakes' ? '#E8C089' : o.cat === 'sweets' ? '#EFE0C4' : o.cat === 'mehndi' ? '#E3E8DD' : '#F1E3CF',
                    justifyContent: 'flex-end', padding: 12, ...shadowCard,
                  }}>
                    <Txt v="h3" color={colors.ink} style={{ fontSize: 15, lineHeight: 20 }}>{t(o.key)}</Txt>
                    <Txt v="small" color={colors.inkMuted} numberOfLines={1} style={{ fontSize: 11 }}>{t(`cat_${o.cat}` as Key)}</Txt>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        {browsing && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: space.lg, paddingTop: 16 }}>
            <ChipPill label={t('catAll')} selected={cat === 'all'} onPress={() => setCat('all')} />
            {CATS.map((c) => (
              <ChipPill key={c} label={t(`cat_${c}` as Key)} selected={cat === c} onPress={() => setCat(cat === c ? 'all' : c)} />
            ))}
          </ScrollView>
        )}

        {showCheckin && (
          <View style={{ paddingHorizontal: space.lg, paddingTop: 24, gap: 12 }}>
            <SectionLabel label={t('checkinTitle')} />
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

        {/* Makers near you */}
        <View style={{ paddingHorizontal: space.lg, paddingTop: 28, gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 24, height: 1, backgroundColor: colors.saffron }} />
            <Txt v="label" color={colors.ink} style={{ letterSpacing: 1.2 }}>{t('makersNearYou')}</Txt>
          </View>
          {shops.length ? shops.map((s) => <MakerFeedCard key={s.id} shop={s} />) : (
            <Empty text={t('noResults')} action={<Button label={t('postRequest')} small onPress={() => router.push('/request/new')} />} />
          )}
        </View>

        <View style={{
          marginHorizontal: space.lg, marginTop: 24, padding: 16, borderRadius: radius.card,
          backgroundColor: colors.ivoryContainerLow, flexDirection: 'row', gap: 12, alignItems: 'flex-start',
        }}>
          <Icon name="shield" size={20} color={colors.emerald} />
          <Txt v="small" color={colors.inkMuted} style={{ flex: 1 }}>{t('trustBannerHome')}</Txt>
        </View>

        <Row gap={16} wrap style={{ paddingHorizontal: space.lg, paddingTop: 20 }}>
          <Pressable onPress={() => router.push('/bulk')} hitSlop={8}>
            <Txt v="smallBold" color={colors.emerald} style={{ textDecorationLine: 'underline' }}>{t('bulkShort')}</Txt>
          </Pressable>
        </Row>
      </ScrollView>
    </View>
  );
}

function ChipPill({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        minHeight: 40, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1,
        borderColor: selected ? colors.emerald : colors.line,
        backgroundColor: selected ? colors.emerald : colors.panel,
        justifyContent: 'center',
      }}
    >
      <Txt v="smallBold" color={selected ? colors.ivory : colors.ink}>{label}</Txt>
    </Pressable>
  );
}
