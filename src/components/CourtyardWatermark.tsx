import { memo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '@/theme';
import { CourtyardPattern } from './decor';
import { LogoMark } from './Icon';

type Variant = 'pattern' | 'single';
type Tone = 'onEmerald' | 'onIvory';

/**
 * Faint courtyard marks. Pattern = repeating tile; single = large cropped mark.
 * Ivory on emerald ~6–9%; emerald on ivory ~5%. Hidden from screen readers.
 */
function CourtyardWatermarkImpl({
  variant,
  tone = 'onEmerald',
  style,
}: {
  variant: Variant;
  tone?: Tone;
  style?: StyleProp<ViewStyle>;
}) {
  const onEmerald = tone === 'onEmerald';
  const a11y = {
    pointerEvents: 'none' as const,
    accessible: false,
    accessibilityElementsHidden: true,
    importantForAccessibility: 'no-hide-descendants' as const,
  };

  if (variant === 'pattern') {
    return (
      <View {...a11y} style={[StyleSheet.absoluteFill, style]}>
        <CourtyardPattern
          color={onEmerald ? colors.ivory : colors.emerald}
          opacity={onEmerald ? 0.07 : 0.05}
        />
      </View>
    );
  }

  return (
    <View {...a11y} style={[StyleSheet.absoluteFill, { overflow: 'hidden' }, style]}>
      <View
        style={{
          position: 'absolute',
          right: -40,
          bottom: -60,
          opacity: onEmerald ? 0.09 : 0.05,
        }}
      >
        <LogoMark size={280} wall={onEmerald ? colors.ivory : colors.emerald} dot={colors.saffron} />
      </View>
    </View>
  );
}

export const CourtyardWatermark = memo(CourtyardWatermarkImpl);
