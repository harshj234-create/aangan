import { useEffect, useState } from 'react';
import { AccessibilityInfo, type ViewStyle } from 'react-native';
import { Easing } from 'react-native-reanimated';

/**
 * Shared motion presets. New screens reuse these instead of ad-hoc timings.
 * Existing Give-and-take intro timings/easing stay in Intro.tsx (KEEP).
 * Existing press scales stay instant (KEEP); values recorded here so they are not reinvented.
 */

export const duration = {
  /** UI fades / layout (150–250 ms) */
  fast: 150,
  ui: 200,
  slow: 250,
  /** Guide press duration — do not apply to existing buttons (those stay instant). */
  press: 100,
} as const;

/** Same curve as the intro parcel/coin arc. */
export const easeStandard = Easing.bezier(0.4, 0, 0.2, 1);

export const intro = {
  walls: 300,
  people: 300,
  peopleDelay: 200,
  parcelIn: 200,
  parcelInDelay: 500,
  parcel: 550,
  parcelDelay: 600,
  coinIn: 200,
  coinInDelay: 800,
  coin: 550,
  coinDelay: 900,
  hop: 175,
  hopADelay: 1450,
  hopBDelay: 1500,
  leave: 330,
  leaveDelay: 1850,
  dot: 350,
  dotDelay: 2050,
  halo: 800,
  haloDelay: 2250,
  word: 400,
  wordDelay: 2200,
  fullMs: 3150,
  shortMs: 1000,
  reduceMs: 700,
  ease: easeStandard,
} as const;

/** Instant press scales already in the app — KEEP. */
export const pressScale = {
  button: 0.98,
  card: 0.985,
  chip: 0.96,
  stepper: 0.92,
  back: 0.94,
  icon: 0.94,
  tile: 0.95,
} as const;

export function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => { if (alive) setReduce(v); });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => { alive = false; sub.remove(); };
  }, []);
  return reduce;
}

export function pressStyle(reduce: boolean, pressed: boolean, scale: number): ViewStyle {
  return { transform: [{ scale: !reduce && pressed ? scale : 1 }] };
}

/** Gentle current-step pulse; off when reduce motion is on. */
export const pulse = {
  duration: duration.slow,
  minOpacity: 0.45,
} as const;
