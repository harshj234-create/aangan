import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { BrandMark } from '@/components/Logo';
import { Button, Divider, Txt } from '@/components/ui';
import { CourtyardWatermark } from '@/components/CourtyardWatermark';
import { useLang } from '@/data/store';
import type { Mode } from '@/data/types';
import { useT } from '@/i18n';
import { colors, space } from '@/theme';

/** Stitch B1.2 welcome: ~60% emerald hero + ivory buyer/maker blocks. */
export default function Welcome() {
  const { t, lang } = useT();
  const { setLang } = useLang();
  const insets = useSafeAreaInsets();
  const go = (mode: Mode) => router.push({ pathname: '/sign-in', params: { mode } });
  const highlight = lang === 'hi' ? 'आपके पास।' : 'near you.';
  const title = t('welcomeTitle');
  const lead = title.endsWith(highlight) ? title.slice(0, -highlight.length) : title;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.ivory }}
      contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 28 }}
      bounces={false}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="always"
    >
      {/* Emerald hero — Stitch top band */}
      <View style={{
        backgroundColor: colors.emerald,
        paddingTop: insets.top + 16,
        paddingHorizontal: space.lg,
        paddingBottom: 48,
        overflow: 'hidden',
        minHeight: 340,
        justifyContent: 'space-between',
      }}>
        <CourtyardWatermark variant="single" tone="onEmerald" style={{ position: 'absolute', right: -48, top: '18%', opacity: 0.09, width: 280, height: 280 }} />

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <BrandMark size={24} tone="onEmerald" />
            <Txt v="label" color={colors.mistOnEmerald} style={{ letterSpacing: 1.5, opacity: 0.9 }}>AANGAN</Txt>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={lang === 'hi' ? 'English' : 'हिंदी'}
            onPress={() => setLang(lang === 'hi' ? 'en' : 'hi')}
            hitSlop={8}
            style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}
          >
            <Txt v="smallBold" color={lang === 'en' ? colors.ivory : colors.mistOnEmerald}>English</Txt>
            <Txt v="small" color="rgba(191,211,198,0.55)">|</Txt>
            <Txt v="smallBold" color={lang === 'hi' ? colors.ivory : colors.mistOnEmerald}>हिंदी</Txt>
          </Pressable>
        </View>

        <View style={{ zIndex: 1, gap: 14, marginTop: 48 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 28, height: 1, backgroundColor: colors.lineOnEmerald }} />
            <Txt v="label" color={colors.mistOnEmerald} style={{ letterSpacing: 2, opacity: 0.85 }}>{t('neighbourhoodGoods')}</Txt>
          </View>
          <Txt v="h1" color={colors.ivory} style={{ maxWidth: 300 }}>
            {lead}
            <Txt v="h1" color={colors.saffronSoft} italic={lang !== 'hi'}>{highlight}</Txt>
          </Txt>
          <Txt v="body" color={colors.mistOnEmerald} style={{ maxWidth: 290, lineHeight: 24 }}>{t('welcomeSub')}</Txt>
        </View>
      </View>

      {/* Ivory ground — buyer then maker */}
      <View style={{ paddingHorizontal: space.lg, paddingTop: 28, gap: 0 }}>
        <View style={{ gap: 12, paddingBottom: 28 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <Txt v="label" color={colors.inkMuted} style={{ letterSpacing: 1.2 }}>— {t('iWantToBuy').toUpperCase()}</Txt>
            <Txt v="small" color={colors.inkSubtle} numberOfLines={1} style={{ flexShrink: 1 }}>{t('exploreLocal')}</Txt>
          </View>
          <Txt v="h3" color={colors.ink}>{t('discoverHeading')}</Txt>
          <Button label={t('findMakersNearMe')} onPress={() => go('buyer')} icon="pin" />
        </View>

        <Divider />

        <View style={{ gap: 10, paddingTop: 24, paddingBottom: 28 }}>
          <Txt v="label" color={colors.inkMuted} style={{ letterSpacing: 1.2 }}>— {t('iMake').toUpperCase()}</Txt>
          <Txt v="h3" color={colors.ink}>{t('shareKitchen')}</Txt>
          <Txt v="small" color={colors.inkMuted}>{t('makerInviteSub')}</Txt>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('joinMaker')}
            onPress={() => go('maker')}
            style={({ pressed }) => ({
              alignSelf: 'flex-start',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              minHeight: 44,
              opacity: pressed ? 0.7 : 1,
              borderBottomWidth: 1,
              borderBottomColor: 'rgba(15,77,59,0.4)',
              paddingBottom: 2,
            })}
          >
            <Txt v="bodyBold" color={colors.emerald}>{t('joinMaker')}</Txt>
            <Icon name="chevron" size={18} color={colors.emerald} />
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap', paddingTop: 4 }}>
          <Icon name="shield" size={16} color={colors.emerald} />
          <Txt v="small" color={colors.inkMuted}>{t('verifiedMakersTrust')}</Txt>
          <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: colors.line }} />
          <Txt v="small" color={colors.inkMuted}>{t('realOrderReviews')}</Txt>
        </View>
      </View>
    </ScrollView>
  );
}
