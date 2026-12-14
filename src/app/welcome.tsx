import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/Icon';
import { BrandMark } from '@/components/Logo';
import { Button, PageTitle, SidePanel, Txt } from '@/components/ui';
import { PAGE, useWide } from '@/lib/wide';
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
  const wide = useWide();

  const explore = () => {
    actions.startBrowsing();
    router.replace('/buy');
  };

  if (wide) {
    // Laptops: the three promises on the left, the two ways in on the right, on the same grid as every page.
    return (
      <ScrollView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <View style={[PAGE, { flexDirection: 'row', gap: 64, paddingTop: 56, paddingBottom: 72, alignItems: 'flex-start' }]}>
          <View style={{ flex: 1, gap: 32 }}>
            <View style={{ width: 72, height: 72, borderRadius: 18, backgroundColor: colors.emerald, alignItems: 'center', justifyContent: 'center' }}>
              <BrandMark size={44} tone="onEmerald" />
            </View>
            <PageTitle style={{ fontSize: 48, lineHeight: 54 }}>{t('welcomeTitle')}</PageTitle>
            <View style={{ flexDirection: 'row', gap: 32 }}>
              {POINTS.map(([icon, head, sub]) => (
                <View key={head} style={{ flex: 1, gap: 8 }} accessible>
                  <Icon name={icon} size={26} color={colors.emerald} />
                  <Txt v="bodyBold" style={{ fontSize: 16 }}>{t(head)}</Txt>
                  <Txt v="small" color={colors.inkMuted} style={{ fontSize: 14 }}>{t(sub)}</Txt>
                </View>
              ))}
            </View>
          </View>
          <View style={{ width: 340 }}>
            <SidePanel>
              <Button label={t('startExploring')} onPress={explore} />
              <Button label={t('iMake')} kind="secondary" onPress={() => router.push({ pathname: '/sign-in', params: { mode: 'maker' } })} />
            </SidePanel>
          </View>
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.panel }}>
      <ScrollView bounces={false} showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ paddingTop: insets.top + 8, paddingHorizontal: space.lg, alignItems: 'flex-end' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={lang === 'hi' ? 'Switch to English' : 'हिंदी में बदलें'}
            onPress={() => setLang(lang === 'hi' ? 'en' : 'hi')}
            hitSlop={8}
            style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
          >
            <Txt v="bodyBold" color={colors.emerald}>{lang === 'hi' ? 'English' : 'हिंदी'}</Txt>
          </Pressable>
        </View>
        <View style={{ alignItems: 'center', paddingHorizontal: space.lg, paddingTop: 24, gap: 20 }}>
          <View style={{ width: 96, height: 96, borderRadius: 22, backgroundColor: colors.emerald, alignItems: 'center', justifyContent: 'center' }}>
            <BrandMark size={60} tone="onEmerald" />
          </View>
          <Txt v="display" center>{t('welcomeTitle')}</Txt>
        </View>

        <View style={{ paddingHorizontal: space.lg, paddingTop: 40, gap: 28 }}>
          {POINTS.map(([icon, head, sub]) => (
            <View key={head} style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }} accessible>
              <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={icon} size={30} color={colors.emerald} />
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
