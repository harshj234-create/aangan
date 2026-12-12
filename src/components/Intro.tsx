import { useCallback, useEffect, useRef } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { intro as beat } from '@/lib/motion';
import { colors } from '@/theme';
import { CourtyardWatermark } from './CourtyardWatermark';
import { LogoMark } from './Icon';
import { LogoWordmark } from './Logo';

// "Give and take": maker (saffron) passes a parcel, buyer (ivory) pays, both hop,
// then they step back and the saffron dot lands to complete the courtyard logo.
// Last frame = shared LogoMark + LogoWordmark (same as <Logo tone="onEmerald" />).
// Emerald stage. Full version on first open (~3 s); short version on later opens.
// The first frame is the native splash image at the same size and spot, so the hand-off from the
// splash screen has no jump, and the overlay fades out at the end instead of cutting. Tap to skip.

const SPLASH = require('../../assets/splash-icon.png');
const SPLASH_SIZE = 160; // app.json → expo-splash-screen imageWidth
const OUT = 280;
// The courtyard in the splash picture is 0.55 of the stage's size; the stage starts there and grows.
const SPLASH_SCALE = 0.55;

const K = 2.2;
const STAGE = 100 * K;

export function Intro({ full, onDone }: { full: boolean; onDone: () => void }) {
  const reduce = useReducedMotion();
  const walls = useSharedValue(0);
  const people = useSharedValue(0);
  const hopA = useSharedValue(0);
  const hopB = useSharedValue(0);
  const parcel = useSharedValue(0);
  const parcelIn = useSharedValue(0);
  const coin = useSharedValue(0);
  const coinIn = useSharedValue(0);
  const leave = useSharedValue(0);
  const dot = useSharedValue(0);
  const halo = useSharedValue(0);
  const word = useSharedValue(0);

  const splash = useSharedValue(1);
  const grow = useSharedValue(0);
  const tiles = useSharedValue(0);
  const out = useSharedValue(0);
  const done = useRef(false);
  const leaveNow = useCallback(() => {
    if (done.current) return;
    done.current = true;
    out.set(withTiming(1, { duration: OUT, easing: Easing.out(Easing.quad) }));
    setTimeout(onDone, OUT);
  }, [onDone, out]);

  useEffect(() => {
    // The faint courtyard tiles (same as the emerald bands in the app) fade in behind the logo.
    tiles.value = withTiming(1, { duration: reduce ? 0 : 500 });
    if (reduce || !full) {
      // Splash logo stays put; the name fades in under it, then everything fades into the app.
      word.value = withDelay(100, withTiming(1, { duration: reduce ? 0 : 300 }));
      const end = setTimeout(leaveNow, (reduce ? beat.reduceMs : beat.shortMs) - OUT);
      return () => clearTimeout(end);
    }
    // Take over from the splash picture: same courtyard and dot, same size, then grow to full size
    // while the dot steps aside for the maker and buyer. It lands back in the centre at the end.
    splash.value = 0;
    walls.value = 1;
    grow.value = withTiming(1, { duration: 450, easing: beat.ease });
    people.value = withDelay(beat.peopleDelay, withTiming(1, { duration: beat.people }));
    parcelIn.value = withDelay(beat.parcelInDelay, withTiming(1, { duration: beat.parcelIn }));
    parcel.value = withDelay(beat.parcelDelay, withTiming(1, { duration: beat.parcel, easing: Easing.bezier(0.4, 0, 0.2, 1) }));
    coinIn.value = withDelay(beat.coinInDelay, withTiming(1, { duration: beat.coinIn }));
    coin.value = withDelay(beat.coinDelay, withTiming(1, { duration: beat.coin, easing: Easing.bezier(0.4, 0, 0.2, 1) }));
    hopA.value = withDelay(beat.hopADelay, withSequence(withTiming(1, { duration: beat.hop }), withTiming(0, { duration: beat.hop })));
    hopB.value = withDelay(beat.hopBDelay, withSequence(withTiming(1, { duration: beat.hop }), withTiming(0, { duration: beat.hop })));
    leave.value = withDelay(beat.leaveDelay, withTiming(1, { duration: beat.leave, easing: Easing.in(Easing.quad) }));
    dot.value = 1;
    dot.value = withSequence(
      withTiming(0, { duration: 250, easing: Easing.in(Easing.quad) }),
      withDelay(beat.dotDelay - 250, withTiming(1, { duration: beat.dot, easing: Easing.back(2.2) })),
    );
    halo.value = withDelay(beat.haloDelay, withTiming(1, { duration: beat.halo, easing: Easing.out(Easing.quad) }));
    word.value = withDelay(beat.wordDelay, withTiming(1, { duration: beat.word }));
    const end = setTimeout(leaveNow, beat.fullMs - OUT);
    return () => clearTimeout(end);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const wallsS = useAnimatedStyle(() => ({ opacity: walls.value }));
  const makerS = useAnimatedStyle(() => ({
    opacity: people.value * (1 - leave.value),
    transform: [{ translateY: -4 * K * hopA.value }, { scale: 1 - 0.4 * leave.value }],
  }));
  const buyerS = useAnimatedStyle(() => ({
    opacity: people.value * (1 - leave.value),
    transform: [{ translateY: -4 * K * hopB.value }, { scale: 1 - 0.4 * leave.value }],
  }));
  const parcelS = useAnimatedStyle(() => ({
    opacity: parcelIn.value * (1 - leave.value),
    transform: [{ translateX: 16 * K * parcel.value }, { translateY: -14 * K * 4 * parcel.value * (1 - parcel.value) }, { scale: 1 - 0.4 * leave.value }],
  }));
  const coinS = useAnimatedStyle(() => ({
    opacity: coinIn.value * (1 - leave.value),
    transform: [{ translateX: -16 * K * coin.value }, { translateY: -8 * K * 4 * coin.value * (1 - coin.value) }, { scale: 1 - 0.4 * leave.value }],
  }));
  const dotS = useAnimatedStyle(() => ({ transform: [{ scale: dot.value }] }));
  const haloS = useAnimatedStyle(() => ({ opacity: halo.value > 0 ? 0.7 * (1 - halo.value) : 0, transform: [{ scale: 0.5 + 2.1 * halo.value }] }));
  const wordS = useAnimatedStyle(() => ({ opacity: word.value, transform: [{ translateY: 8 * (1 - word.value) }] }));
  const splashS = useAnimatedStyle(() => ({ opacity: splash.value }));
  const stageS = useAnimatedStyle(() => ({ transform: [{ scale: full && !reduce ? SPLASH_SCALE + (1 - SPLASH_SCALE) * grow.value : 1 }] }));
  const tilesS = useAnimatedStyle(() => ({ opacity: tiles.value }));
  const outS = useAnimatedStyle(() => ({ opacity: 1 - out.value }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, s.wrap, outS]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, tilesS]}>
        <CourtyardWatermark variant="pattern" tone="onEmerald" />
      </Animated.View>
      <Pressable accessibilityRole="button" accessibilityLabel="Aangan" onPress={leaveNow} style={[StyleSheet.absoluteFill, s.center]}>
        <Animated.View style={[{ width: STAGE, height: STAGE }, stageS]}>
          <Animated.View style={[StyleSheet.absoluteFill, wallsS]}>
            <LogoMark size={STAGE} wall={colors.ivory} dot={colors.brandDot} showDot={false} />
          </Animated.View>
          <Figure x={26} color={colors.brandDot} style={makerS} />
          <Figure x={56} color={colors.ivory} style={buyerS} />
          <Animated.View style={[s.abs, { left: 38 * K, top: 52 * K, width: 8 * K, height: 8 * K, borderRadius: 1.5 * K, backgroundColor: colors.brandDot, borderWidth: 1.2 * K, borderColor: colors.emerald }, parcelS]} />
          <Animated.View style={[s.abs, { left: 54.5 * K, top: 54.5 * K, width: 7 * K, height: 7 * K, borderRadius: 3.5 * K, backgroundColor: colors.ivory, borderWidth: 1.2 * K, borderColor: colors.emerald }, coinS]} />
          <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }, haloS]}>
            <View style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: colors.brandDot }} />
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, dotS]}>
            <LogoMark size={STAGE} wall={colors.ivory} showWall={false} dot={colors.brandDot} />
          </Animated.View>
        </Animated.View>
        {/* Same picture as the native splash, same size, dead centre: the first frame matches it exactly. */}
        <Animated.View pointerEvents="none" style={[s.splash, splashS]}>
          <Image source={SPLASH} style={{ width: SPLASH_SIZE, height: SPLASH_SIZE }} />
        </Animated.View>
        <Animated.View pointerEvents="none" style={[s.word, { top: '50%', marginTop: STAGE / 2 - 4 }, wordS]}>
          <LogoWordmark tone="onEmerald" markSize={62} />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

function Figure({ x, color, style }: { x: number; color: string; style: object }) {
  return (
    <Animated.View style={[s.abs, { left: x * K, top: 34 * K, width: 18 * K, height: 30 * K, alignItems: 'center' }, style]}>
      <View style={{ width: 12 * K, height: 12 * K, borderRadius: 6 * K, backgroundColor: color }} />
      <View style={{ position: 'absolute', bottom: 0, width: 18 * K, height: 14 * K, borderTopLeftRadius: 9 * K, borderTopRightRadius: 9 * K, backgroundColor: color }} />
    </Animated.View>
  );
}

const s = StyleSheet.create({
  wrap: { backgroundColor: colors.emerald, zIndex: 10 },
  center: { alignItems: 'center', justifyContent: 'center' },
  splash: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  word: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  abs: { position: 'absolute' },
});
