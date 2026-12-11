import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '@/theme';

/** Real Liquid Glass on iOS 26+; a frosted fallback elsewhere (blurred on web, translucent on Android). */
const NATIVE = Platform.OS === 'ios' && isLiquidGlassAvailable();
const frost = Platform.select<ViewStyle>({
  web: { backgroundColor: 'rgba(255,255,255,0.62)', backdropFilter: 'blur(18px) saturate(1.6)' } as ViewStyle,
  default: { backgroundColor: 'rgba(255,255,255,0.9)' },
});

export function Glass({ style, children, interactive }: { style?: StyleProp<ViewStyle>; children?: ReactNode; interactive?: boolean }) {
  if (NATIVE) return <GlassView glassEffectStyle="regular" isInteractive={interactive} style={style}>{children}</GlassView>;
  return <View style={[frost, { borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }, style]}>{children}</View>;
}
