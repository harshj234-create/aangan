import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LAUNCH_AREAS } from '@/config/launch';
import { useLang } from '@/data/store';
import { useT } from '@/i18n';
import { pressScale, pressStyle, useReduceMotion } from '@/lib/motion';
import { colors, space } from '@/theme';
import { Icon } from './Icon';
import { Txt } from './ui';

/**
 * Mobile header: society cluster (launch areas only) + English / हिंदी.
 * Screens adopt this in Phase 4; Design check shows it now.
 */
export function AppHeader({
  cluster,
  onClusterPress,
  onEmerald,
}: {
  cluster: string;
  onClusterPress?: () => void;
  onEmerald?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { lang, setLang } = useLang();
  const { t } = useT();
  const reduce = useReduceMotion();
  const muted = onEmerald ? colors.mistOnEmerald : colors.inkMuted;
  const langColor = onEmerald ? colors.saffronSoft : colors.emerald;

  return (
    <View style={{
      paddingTop: insets.top + 8,
      paddingHorizontal: space.lg,
      paddingBottom: 4,
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 10,
      minHeight: 44,
    }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('clusterLabel')}
        onPress={onClusterPress}
        hitSlop={8}
        style={({ pressed }) => [{
          flexGrow: 1,
          flexShrink: 1,
          minWidth: 140,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          minHeight: 44,
        }, pressStyle(reduce, pressed, pressScale.back)]}
      >
        <Txt v="small" color={muted} numberOfLines={1} style={{ flexShrink: 1 }}>{cluster}</Txt>
        <Icon name="chevron" size={16} color={muted} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={lang === 'hi' ? 'English' : 'हिंदी'}
        onPress={() => setLang(lang === 'hi' ? 'en' : 'hi')}
        hitSlop={8}
        style={{
          minHeight: 44,
          minWidth: 72,
          flexShrink: 0,
          justifyContent: 'center',
        }}
      >
        <Txt
          v="smallBold"
          color={langColor}
          style={{ textDecorationLine: 'underline', textDecorationColor: langColor }}
        >
          {lang === 'hi' ? 'English' : 'हिन्दी'}
        </Txt>
      </Pressable>
    </View>
  );
}

export function nextLaunchArea(current: string): (typeof LAUNCH_AREAS)[number] {
  const i = LAUNCH_AREAS.findIndex((a) => a.en === current || a.hi === current);
  return LAUNCH_AREAS[(i + 1) % LAUNCH_AREAS.length] ?? LAUNCH_AREAS[0];
}
