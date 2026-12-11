import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CourtyardWatermark } from '@/components/CourtyardWatermark';
import { Icon, type IconName } from '@/components/Icon';
import { BrandLockup } from '@/components/Logo';
import { Button, Txt } from '@/components/ui';
import { useLang, useStore } from '@/data/store';
import { useT, type Key } from '@/i18n';
import { colors, space } from '@/theme';

const POINTS: [IconName, Key, Key][] = [
  ['home', 'wpNearTitle', 'wpNearSub'],
  ['star', 'wpReviewsTitle', 'wpReviewsSub'],
  ['shield', 'wpPayTitle', 'wpPaySub'],
];

/** First open: Apple-style welcome. Buyers look around first; sign-in waits until it is needed. */
export default function Welcome() {
  const { t, lang } = useT();
  const { setLang } = useLang();
  const { actions } = useStore();
  const insets = useSafeAreaInsets();
  const highlight = lang === 'hi' ? 'आपके पास।' : 'near you.';
  const title = t('welcomeTitle');
  const lead = title.endsWith(highlight) ? title.slice(0, -highlight.length) : title;

  const explore = () => {
    actions.startBrowsing();
    router.replace('/buy');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.ivory }}>
      <ScrollView bounces={false} showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ backgroundColor: colors.emerald, paddingTop: insets.top + 12, paddingHorizontal: space.lg, paddingBottom: 40, overflow: 'hidden', minHeight: 360, justifyContent: 'space-between' }}>
          <CourtyardWatermark variant="single" tone="onEmerald" style={{ position: 'absolute', right: -56, bottom: -40, opacity: 0.09, width: 260, height: 260 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <BrandLockup tone="onEmerald" markSize={34} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={lang === 'hi' ? 'Switch to English' : 'हिंदी में बदलें'}
              onPress={() => setLang(lang === 'hi' ? 'en' : 'hi')}
              hitSlop={8}
              style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 22, borderWidth: 1, borderColor: colors.lineOnEmerald, opacity: pressed ? 0.7 : 1 })}
            >
              <Txt v="smallBold" color={colors.ivory}>{lang === 'hi' ? 'English' : 'हिंदी'}</Txt>
            </Pressable>
          </View>
          <View style={{ flex: 1, minHeight: 48 }} />
          <Txt v="display" color={colors.ivory}>
            {lead}
            <Txt v="display" color={colors.saffronSoft} italic={lang !== 'hi'}>{highlight}</Txt>
          </Txt>
        </View>

        <View style={{ paddingHorizontal: space.lg, paddingTop: 32, gap: 24 }}>
          {POINTS.map(([icon, head, sub]) => (
            <View key={head} style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }} accessible>
              <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: colors.emeraldTint, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={icon} size={22} color={colors.emerald} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt v="bodyBold">{t(head)}</Txt>
                <Txt v="small" color={colors.inkMuted}>{t(sub)}</Txt>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={{ paddingHorizontal: space.lg, paddingTop: 12, paddingBottom: insets.bottom + 16, gap: 4 }}>
        <Button label={t('startExploring')} onPress={explore} />
        <Button label={t('iMake')} kind="ghost" onPress={() => router.push({ pathname: '/sign-in', params: { mode: 'maker' } })} />
      </View>
    </View>
  );
}
