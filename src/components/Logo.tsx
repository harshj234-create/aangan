import { memo, type ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fonts } from '@/theme';
import { CourtyardWatermark } from './CourtyardWatermark';
import { LogoMark } from './Icon';

type Tone = 'onIvory' | 'onEmerald';

export function LogoWordmark({
  tone = 'onIvory',
  markSize = 48,
}: {
  tone?: Tone;
  markSize?: number;
}) {
  const onEmerald = tone === 'onEmerald';
  const word = onEmerald ? colors.ivory : colors.emerald;
  const hi = onEmerald ? colors.mistOnEmerald : colors.inkMuted;
  return (
    <View style={{ alignItems: 'center' }}>
      <Text allowFontScaling style={[st.word, { color: word, fontSize: Math.max(18, markSize * 0.55), lineHeight: Math.max(22, markSize * 0.65) }]}>aangan</Text>
      <Text allowFontScaling style={[st.hi, { color: hi, fontSize: Math.max(12, markSize * 0.32), lineHeight: Math.max(20, markSize * 0.48) }]}>आँगन</Text>
    </View>
  );
}

/**
 * Courtyard mark + optional wordmark.
 * Walls: emerald on ivory, ivory on emerald. Dot always saffron.
 * Wordmark "aangan" = Sora Bold only; "आँगन" = Anek below.
 * Intro last frame uses LogoMark + LogoWordmark from this module.
 */
function LogoImpl({
  size = 48,
  tone = 'onIvory',
  wordmark = true,
  showDot = true,
  style,
}: {
  size?: number;
  tone?: Tone;
  wordmark?: boolean;
  showDot?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const onEmerald = tone === 'onEmerald';
  const wall = onEmerald ? colors.ivory : colors.emerald;
  return (
    <View style={[{ alignItems: 'center', gap: wordmark ? 6 : 0 }, style]} accessibilityRole="image" accessibilityLabel="aangan">
      <LogoMark size={size} wall={wall} dot={colors.brandDot} showDot={showDot} />
      {wordmark && <LogoWordmark tone={tone} markSize={size} />}
    </View>
  );
}

/** Large faint courtyard mark — delegates to CourtyardWatermark. */
function CourtyardOrnamentImpl({ style }: { style?: StyleProp<ViewStyle> }) {
  return <CourtyardWatermark variant="single" tone="onEmerald" style={style} />;
}

const st = StyleSheet.create({
  word: { fontFamily: fonts.logo, letterSpacing: -0.5 },
  hi: { fontFamily: fonts.hindi, marginTop: -2 },
});

export const Logo = memo(LogoImpl);
export const CourtyardOrnament = memo(CourtyardOrnamentImpl);

/** Convenience: mark only, correct wall colour for surface. */
export function BrandMark({ size = 40, tone = 'onIvory' }: { size?: number; tone?: Tone }): ReactNode {
  return <LogoMark size={size} wall={tone === 'onEmerald' ? colors.ivory : colors.emerald} dot={colors.brandDot} />;
}

/** Horizontal lockup: courtyard mark + Sora wordmark + Anek आँगन (Stitch header). */
export function BrandLockup({ tone = 'onIvory', markSize = 36 }: { tone?: Tone; markSize?: number }): ReactNode {
  const onEmerald = tone === 'onEmerald';
  const word = onEmerald ? colors.ivory : colors.emerald;
  const hi = onEmerald ? colors.mistOnEmerald : colors.inkMuted;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }} accessibilityRole="image" accessibilityLabel="aangan">
      <LogoMark size={markSize} wall={onEmerald ? colors.ivory : colors.emerald} dot={colors.brandDot} />
      <View>
        <Text allowFontScaling style={[st.word, { color: word, fontSize: 23, lineHeight: 26 }]}>aangan</Text>
        <Text allowFontScaling style={[st.hi, { color: hi, fontSize: 13, lineHeight: 18 }]}>आँगन</Text>
      </View>
    </View>
  );
}
