import { router } from 'expo-router';
import { Linking, Pressable, View } from 'react-native';
import { useT, type Key } from '@/i18n';
import { colors, fonts } from '@/theme';
import { Logo } from '../Logo';
import { Txt } from '../ui';

/** The content width every laptop page lines up to. */
export const PAGE = { width: '100%' as const, maxWidth: 1200, alignSelf: 'center' as const, paddingHorizontal: 32 };

const LINKS: { label: Key; go: () => void }[] = [
  { label: 'privacyPolicy', go: () => router.push('/legal/privacy') },
  { label: 'termsOfUse', go: () => router.push('/legal/terms') },
  { label: 'feedbackTitle', go: () => router.push('/feedback') },
  { label: 'bulkShort', go: () => router.push('/bulk') },
];

export function Footer() {
  const { t } = useT();
  return (
    <View style={{ marginTop: 'auto', borderTopWidth: 1, borderColor: colors.line }}>
      <View style={[PAGE, { paddingVertical: 28, flexDirection: 'row', alignItems: 'center', gap: 28, flexWrap: 'wrap' }]}>
        <Pressable accessibilityRole="link" onPress={() => void Linking.openURL('https://aanganbazaar.in')} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Logo size={22} wordmark={false} />
          <Txt v="smallBold" style={{ fontFamily: fonts.logo }}>aangan</Txt>
        </Pressable>
        <Txt v="small" color={colors.inkMuted} style={{ flex: 1 }}>{t('trustBannerHome')}</Txt>
        {LINKS.map((l) => (
          <Pressable key={l.label} accessibilityRole="link" onPress={l.go}>
            {({ hovered }: { pressed: boolean; hovered?: boolean }) => (
              <Txt v="small" color={colors.inkMuted} style={{ textDecorationLine: hovered ? 'underline' : 'none' }}>{t(l.label)}</Txt>
            )}
          </Pressable>
        ))}
      </View>
    </View>
  );
}
