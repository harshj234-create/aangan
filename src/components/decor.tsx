import { memo, useRef } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

// Decorative layers drawn with SVG, so no extra packages are needed.
// The pattern repeats the courtyard mark from the logo, which is Aangan's own visual language.

let gid = 0;

/** A soft two-colour gradient that fills its parent. */
function GradientImpl({ from, to, angle = 'down', style }: { from: string; to: string; angle?: 'down' | 'diagonal'; style?: StyleProp<ViewStyle> }) {
  const id = useRef(`g${++gid}`).current;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <Svg pointerEvents="none" width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2={angle === 'diagonal' ? '1' : '0'} y2="1">
            <Stop offset="0" stopColor={from} />
            <Stop offset="1" stopColor={to} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const TILE = require('../../assets/courtyard-tile.png');

/**
 * Small courtyard marks repeated across the background, at low strength.
 * Drawn from a tiny tinted image tile, not SVG: an SVG pattern is slow for phones to redraw,
 * and it was redrawn every time text changed size (for example when switching to Hindi).
 */
function CourtyardPatternImpl({ color = '#FFFFFF', opacity = 0.07, style }: { color?: string; opacity?: number; size?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }, style]}>
      <Image pointerEvents="none" source={TILE} resizeMode="repeat" style={{ width: '100%', height: '100%', tintColor: color, opacity }} />
    </View>
  );
}

export const Gradient = memo(GradientImpl);

export const CourtyardPattern = memo(CourtyardPatternImpl);
