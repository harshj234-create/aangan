import { goBack } from '@/lib/nav';
import { router } from 'expo-router';
import { memo, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Platform,
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
  InputAccessoryView,
  Keyboard,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLang } from '@/data/store';
import { useT } from '@/i18n';
import { pressScale, pressStyle, useReduceMotion } from '@/lib/motion';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { COLUMN, useWide } from '@/lib/wide';
import { colors, fonts, hiLine, radius, shadowCard, shadowElevated, space } from '@/theme';
import { CourtyardWatermark } from './CourtyardWatermark';
import { Gradient } from './decor';
import { Glass } from './Glass';
import { Icon, LogoMark, type IconName } from './Icon';

type Variant = 'display' | 'h1' | 'h2' | 'h3' | 'body' | 'bodyBold' | 'small' | 'smallBold' | 'label';

/** Apple text styles: Large Title 34, Title 1 28, Title 2 22, Title 3 20, Body 17, Subheadline 15, Footnote 13. */
const sizes: Record<Variant, { size: number; line: number; weight: TextStyle['fontWeight']; heading?: boolean; bold?: boolean; label?: boolean; medium?: boolean; display?: boolean }> = {
  display: { size: 34, line: 41, weight: '700', heading: true, display: true },
  h1: { size: 28, line: 34, weight: '700', heading: true },
  h2: { size: 22, line: 28, weight: '700', heading: true },
  h3: { size: 20, line: 25, weight: '600', heading: true },
  body: { size: 17, line: 22, weight: '400' },
  bodyBold: { size: 17, line: 22, weight: '600', bold: true },
  small: { size: 15, line: 20, weight: '400' },
  smallBold: { size: 15, line: 20, weight: '600', bold: true },
  label: { size: 13, line: 18, weight: '600', label: true, bold: true },
};

function hasDevanagari(node: ReactNode): boolean {
  if (typeof node === 'string') return /[\u0900-\u097F]/.test(node);
  if (typeof node === 'number' || node == null || typeof node === 'boolean') return false;
  if (Array.isArray(node)) return node.some(hasDevanagari);
  return false;
}

function fontFor(hi: boolean, s: (typeof sizes)[Variant], italic?: boolean) {
  if (hi) {
    if (s.heading) return fonts.hindiHeading;
    if (s.bold || s.label) return fonts.hindiBold;
    if (s.medium) return fonts.hindiMedium;
    return fonts.hindi;
  }
  if (s.heading) return italic ? fonts.headingItalic : s.display ? fonts.headingRegular : fonts.heading;
  if (s.bold || s.label) return fonts.bodyBold;
  if (s.medium) return fonts.bodyMedium;
  return fonts.body;
}

/**
 * Shared text. English headlines = Fraunces; Hindi headlines = Tiro; body = Jakarta / Anek.
 * `italic` is English-only (Fraunces italic highlight); Hindi uses colour, not italics.
 */
export const Txt = memo(function Txt({
  v = 'body',
  color = colors.ink,
  style,
  children,
  numberOfLines,
  center,
  italic,
}: {
  v?: Variant;
  color?: string;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  numberOfLines?: number;
  center?: boolean;
  italic?: boolean;
}) {
  const hi = hasDevanagari(children);
  const s = sizes[v];
  const fontFamily = fontFor(hi, s, false);
  let flat: TextStyle = StyleSheet.flatten([
    { fontFamily, fontSize: s.size, lineHeight: hi ? hiLine(s.size) : s.line, color, allowFontScaling: true },
    !hi && { fontWeight: s.weight, letterSpacing: s.size >= 20 ? 0.35 : -0.2 },
    center && { textAlign: 'center' as const },
    style,
  ]) ?? {};
  if (hi) {
    const fs = flat.fontSize ?? s.size;
    flat = { ...flat, lineHeight: Math.max(flat.lineHeight ?? 0, hiLine(fs)) };
  }
  return (
    <Text numberOfLines={numberOfLines} allowFontScaling style={flat}>
      {children}
    </Text>
  );
});

/** iOS keyboards (number pads, multi-line notes) have no way to close; every Field gets a Done bar. */
const KB_DONE = 'kb-done';

/** A screen with a header, scrolling content and an optional fixed footer. */
export function Screen({ title, back = true, right, children, footer, scroll = true, pad = true, bg = colors.ivory }: { title?: string; back?: boolean; right?: ReactNode; children: ReactNode; footer?: ReactNode; scroll?: boolean; pad?: boolean; bg?: string }) {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const wide = useWide();
  // Laptops: plain white pages, as approved for the desktop web app (13 Dec 2026).
  if (wide && bg === colors.ivory) bg = '#FFFFFF';
  // Laptops: line up with the top bar (1200 px page, 32 px sides) and keep lines readable (760 px).
  const col = wide ? { width: '100%' as const, maxWidth: 1200, alignSelf: 'center' as const, paddingHorizontal: 16 } : null;
  const inner = wide ? { width: '100%' as const, maxWidth: COLUMN } : null;
  const body = (
    <View style={[col, !scroll && { flex: 1 }]}>
      <View style={[pad && { padding: space.lg }, scroll ? { gap: space.lg } : { flex: 1 }, inner]}>
        {children}
        {/* Laptops: the main action follows the form, as on a website, instead of a bar pinned to the bottom. */}
        {wide && footer && <View style={{ marginTop: 8, maxWidth: 420 }}>{footer}</View>}
      </View>
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      {title !== undefined && (back ? (
        <View style={[st.header, { paddingTop: insets.top + 8 }, col && { ...col, paddingHorizontal: 32 }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('back')} onPress={() => (router.canGoBack() ? goBack() : router.replace('/'))} style={({ pressed }) => pressStyle(false, pressed, pressScale.back)} hitSlop={8}>
            {wide ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: 36, paddingRight: 8 }}><Icon name="back" size={18} color={colors.inkMuted} /><Txt v="small" color={colors.inkMuted}>{t('back')}</Txt></View>
            ) : (
              <Glass interactive style={st.iconBtn}><Icon name="back" size={22} /></Glass>
            )}
          </Pressable>
          <Txt v="h3" numberOfLines={1} style={{ flex: 1 }}>{title}</Txt>
          {right}
        </View>
      ) : (
        <View style={[st.bigHeader, { paddingTop: insets.top + (wide ? 28 : 14) }, col && { ...col, paddingHorizontal: 32 }]}>
          <Txt v="h1" numberOfLines={1} style={{ flex: 1 }}>{title}</Txt>
          {right}
        </View>
      ))}
      {scroll ? (
        <ScrollView focusable contentContainerStyle={{ paddingBottom: (footer && !wide ? 16 : back || wide ? 32 : Platform.OS === 'android' ? 24 : 110) + (footer ? 0 : insets.bottom) }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets showsVerticalScrollIndicator={false}>{body}</ScrollView>
      ) : (
        body
      )}
      {footer && !wide && <View style={[st.footer, { paddingBottom: insets.bottom + 12 }]}>{footer}</View>}
      {Platform.OS === 'ios' && (
        <InputAccessoryView nativeID={KB_DONE}>
          <View style={st.kbBar}><Pressable accessibilityRole="button" onPress={Keyboard.dismiss} hitSlop={12}><Txt v="bodyBold" color={colors.emerald}>{t('done')}</Txt></Pressable></View>
        </InputAccessoryView>
      )}
    </View>
  );
}

/** Runs `play` each time `on` changes after the first render (not on mount). */
function useOnChange(on: unknown, play: () => void) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    play();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);
}

/** Small spring "pop" whenever `on` changes: hearts, ticks. Still under Reduce Motion. */
export function Pop({ on, children }: { on: unknown; children: ReactNode }) {
  const reduce = useReduceMotion();
  const s = useSharedValue(1);
  useOnChange(on, () => {
    if (!reduce) s.value = withSequence(withTiming(1.35, { duration: 110 }), withSpring(1, { damping: 8, stiffness: 260 }));
  });
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return <Animated.View style={a}>{children}</Animated.View>;
}

/** Side-to-side shake whenever `on` changes (wrong code, bad input). Still under Reduce Motion. */
export function Shake({ on, children, style }: { on: unknown; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduce = useReduceMotion();
  const x = useSharedValue(0);
  useOnChange(on, () => {
    if (!on || reduce) return;
    const d = { duration: 50 };
    x.value = withSequence(withTiming(-10, d), withTiming(10, d), withTiming(-8, d), withTiming(8, d), withTiming(-4, d), withTiming(0, d));
  });
  const a = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return <Animated.View style={[a, style]}>{children}</Animated.View>;
}

export function Button({ label, onPress, kind = 'primary', icon, disabled, small, busy, done, pop, style }: { label: string; onPress?: () => void; kind?: 'primary' | 'coral' | 'secondary' | 'ghost' | 'danger' | 'link'; icon?: IconName; disabled?: boolean; small?: boolean; busy?: boolean; /** Finished: shows a tick that pops in. */ done?: boolean; /** Pops the icon when this value changes. */ pop?: unknown; style?: StyleProp<ViewStyle> }) {
  const reduce = useReduceMotion();
  if (kind === 'link') {
    return <TextLink label={label} onPress={disabled || busy ? undefined : onPress} style={style} />;
  }
  const isSaffron = kind === 'primary' || kind === 'coral';
  const fg = isSaffron ? colors.onSaffron : kind === 'ghost' ? colors.emerald : kind === 'danger' ? colors.danger : colors.ink;
  const border = kind === 'secondary' ? colors.line : kind === 'danger' ? colors.dangerTint : 'transparent';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      onPress={disabled || busy || done ? undefined : onPress}
      style={({ pressed }) => [
        {
          minHeight: small ? 44 : 52,
          paddingHorizontal: small ? 18 : 24,
          borderRadius: radius.sm,
          backgroundColor: isSaffron
            ? (pressed ? colors.saffronPressed : colors.saffron)
            : kind === 'ghost'
              ? 'transparent'
              : colors.panel,
          borderWidth: kind === 'secondary' || kind === 'danger' ? 1 : 0,
          borderColor: border,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          opacity: disabled && !done ? 0.4 : 1,
          ...pressStyle(reduce, pressed, pressScale.button),
        },
        style,
      ]}
    >
      {busy && !done ? <ActivityIndicator color={fg} /> : done || icon ? <Pop on={`${done}${String(pop)}`}><Icon name={done ? 'check' : icon!} size={20} color={fg} /></Pop> : null}
      <Txt v={small ? 'smallBold' : 'bodyBold'} color={fg} style={!small ? { fontSize: 16, lineHeight: 22 } : undefined}>{label}</Txt>
    </Pressable>
  );
}

/** Secondary action: underlined text + right chevron. Emerald on ivory, ivory on emerald. */
export function TextLink({ label, onPress, onEmerald, style }: { label: string; onPress?: () => void; onEmerald?: boolean; style?: StyleProp<ViewStyle> }) {
  const color = onEmerald ? colors.ivory : colors.emerald;
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', opacity: pressed ? 0.7 : 1 }, style]}
    >
      <Txt v="bodyBold" color={color} style={{ textDecorationLine: 'underline', textDecorationColor: color }}>{label}</Txt>
      <Icon name="chevron" size={18} color={color} />
    </Pressable>
  );
}

export function Card({ children, style, onPress, accessibilityLabel }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accessibilityLabel?: string }) {
  const reduce = useReduceMotion();
  const s = [st.card, style];
  if (onPress) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={({ pressed }) => [s, pressStyle(reduce, pressed, pressScale.card), !reduce && pressed && { opacity: 0.95 }]}>
        {children}
      </Pressable>
    );
  }
  return <View style={s}>{children}</View>;
}

export function Field({ label, error, hint, style, onFocus, onBlur, ...rest }: TextInputProps & { label?: string; error?: string; hint?: string }) {
  const { lang } = useLang();
  const hi = lang === 'hi';
  const [focused, setFocused] = useState(false);
  const a11y = label || (typeof rest.placeholder === 'string' ? rest.placeholder : undefined);
  return (
    <View style={{ gap: 8 }}>
      {!!label && <Txt v="smallBold" color={colors.inkMuted}>{label}</Txt>}
      <TextInput
        accessibilityLabel={a11y}
        placeholderTextColor={colors.inkMuted}
        inputAccessoryViewID={Platform.OS === 'ios' ? KB_DONE : undefined}
        onFocus={(e) => { setFocused(true); onFocus?.(e); }}
        onBlur={(e) => { setFocused(false); onBlur?.(e); }}
        style={[
          st.input,
          { fontFamily: hi ? fonts.hindi : fonts.body },
          rest.multiline && { minHeight: 96, textAlignVertical: 'top', paddingTop: 12 },
          focused && !error && st.inputFocus,
          !!error && { borderColor: colors.danger },
          style,
        ]}
        {...rest}
      />
      {!!hint && !error && <Txt v="small" color={colors.inkMuted}>{hint}</Txt>}
      {!!error && <Txt v="small" color={colors.danger}>{error}</Txt>}
    </View>
  );
}

export function Chip({ label, selected, onPress, icon, disabled }: { label: string; selected?: boolean; onPress?: () => void; icon?: IconName; disabled?: boolean }) {
  const reduce = useReduceMotion();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      onPress={disabled ? undefined : onPress}
      hitSlop={6}
      style={({ pressed }) => [{
        minHeight: 44,
        paddingHorizontal: 16,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: selected ? colors.emerald : colors.line,
        backgroundColor: selected ? colors.emerald : colors.ivory,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        opacity: disabled ? 0.35 : 1,
        ...pressStyle(reduce, pressed, pressScale.chip),
      }]}
    >
      {icon && <Icon name={icon} size={18} color={selected ? colors.ivory : colors.ink} />}
      <Txt v="smallBold" color={selected ? colors.ivory : colors.ink}>{label}</Txt>
    </Pressable>
  );
}

/**
 * Status / chip badges.
 * coral ≈ New (saffron fill); teal/green ≈ Done/Paid (emerald fill); grey ≈ outline Reply.
 */
export function Badge({ label, tone = 'teal', icon }: { label: string; tone?: 'teal' | 'coral' | 'green' | 'amber' | 'grey' | 'red'; icon?: IconName }) {
  const map: Record<string, { bg: string; fg: string; border?: string }> = {
    coral: { bg: colors.saffron, fg: colors.onSaffron },
    teal: { bg: colors.emerald, fg: colors.ivory },
    green: { bg: colors.emerald, fg: colors.ivory },
    amber: { bg: colors.amberTint, fg: colors.amber },
    grey: { bg: 'transparent', fg: colors.inkMuted, border: colors.fieldLine },
    red: { bg: colors.dangerBg, fg: colors.danger },
  };
  const m = map[tone];
  return (
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: m.bg,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: radius.badge,
      alignSelf: 'flex-start',
      borderWidth: m.border ? 1 : 0,
      borderColor: m.border ?? 'transparent',
    }}>
      {icon && <Icon name={icon} size={14} color={m.fg} strokeWidth={1.5} />}
      <Txt v="label" color={m.fg}>{label}</Txt>
    </View>
  );
}

export function Stars({ value, size = 16, onChange }: { value: number; size?: number; onChange?: (n: number) => void }) {
  const { lang } = useT();
  return (
    <View style={{ flexDirection: 'row', gap: onChange ? 6 : 2 }}>
      {[1, 2, 3, 4, 5].map((n) => {
        const star = <Icon name="star" size={size} color={n <= Math.round(value) ? colors.saffron : colors.line} fill={n <= Math.round(value) ? colors.saffronSoft : undefined} strokeWidth={1.5} />;
        return onChange ? (
          <Pressable key={n} accessibilityRole="button" accessibilityLabel={lang === "hi" ? `${n} सितारे` : `${n} star${n > 1 ? "s" : ""}`} onPress={() => onChange(n)} style={{ padding: 4 }}>{star}</Pressable>
        ) : <View key={n}>{star}</View>;
      })}
    </View>
  );
}

/** For a link to something deleted or mistyped: say so and offer a way home. */
export function NotFound({ icon }: { icon?: IconName }) {
  const { t } = useT();
  return <Empty icon={icon} text={t('notFound')} action={<Button label={t('tabHome')} small onPress={() => router.navigate('/buy')} />} />;
}

export function Empty({ icon, text, action }: { icon?: IconName; text: string; action?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', gap: 14, paddingVertical: 32, paddingHorizontal: 16 }}>
      <View style={{ width: 88, height: 88, alignItems: 'center', justifyContent: 'center', opacity: 0.55 }}>
        <LogoMark size={72} wall={colors.emerald} dot={colors.saffron} />
        {icon ? (
          <View style={{ position: 'absolute', bottom: 4, right: 4, width: 32, height: 32, borderRadius: 16, backgroundColor: colors.ivory2, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={icon} size={18} color={colors.emerald} />
          </View>
        ) : null}
      </View>
      <Txt v="h3" color={colors.ink} center>{text}</Txt>
      {action}
    </View>
  );
}

/** Section heading (Fraunces). Prefer SectionLabel for editorial “— HOW IT WORKS” marks. */
export function SectionTitle({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
      <Txt v="h2">{title}</Txt>
      {right}
    </View>
  );
}

/** Small uppercase label with a 28 px hairline before it. */
export function SectionLabel({ label, onEmerald }: { label: string; onEmerald?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ width: 28, height: StyleSheet.hairlineWidth * 2, backgroundColor: onEmerald ? 'rgba(251,246,236,0.35)' : colors.line }} />
      <Txt v="label" color={onEmerald ? colors.saffronSoft : colors.saffronInk}>{label}</Txt>
    </View>
  );
}

/** Numbered list: 01 / 02 in Fraunces italic saffron, hairline separators. */
export function NumberedList({ items, onEmerald }: { items: string[]; onEmerald?: boolean }) {
  const line = onEmerald ? colors.lineOnEmerald : colors.line;
  const body = onEmerald ? colors.ivory : colors.ink;
  return (
    <View>
      {items.map((text, i) => (
        <View
          key={i}
          style={{
            flexDirection: 'row',
            gap: 14,
            paddingVertical: 16,
            borderTopWidth: i === 0 ? 0 : StyleSheet.hairlineWidth,
            borderTopColor: line,
          }}
        >
          <Txt v="h3" italic color={colors.saffron} style={{ minWidth: 36 }}>
            {String(i + 1).padStart(2, '0')}
          </Txt>
          <Txt v="body" color={body} style={{ flex: 1 }}>{text}</Txt>
        </View>
      ))}
    </View>
  );
}

/** A round picture: a photo if there is one, otherwise the first letter on a tint. */
export function Avatar({ name, photo, tint = colors.successTint, size = 52 }: { name: string; photo?: string; tint?: string; size?: number }) {
  if (photo) return <Image source={{ uri: photo }} style={{ width: size, height: size, borderRadius: size / 2 }} accessibilityIgnoresInvertColors />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>
      <Txt v="h2" color={colors.emeraldDeep} style={{ fontSize: size * 0.4, lineHeight: size * 0.5 }}>{(name || '?').trim().charAt(0).toUpperCase()}</Txt>
    </View>
  );
}

/** A product picture, or a soft placeholder when there is no photo yet. */
function ThumbImpl({ photo, tint, size = 72, icon = 'store', fg = 'rgba(20,38,31,0.4)', width, round = radius.md }: { photo?: string; tint: string; size?: number; icon?: IconName; fg?: string; width?: number | `${number}%`; round?: number }) {
  const box = { width: width ?? size, height: size, borderRadius: round };
  if (photo) return <Image source={{ uri: photo }} style={box} accessibilityIgnoresInvertColors />;
  return (
    <View style={[box, { backgroundColor: tint, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }]}>
      <CourtyardWatermark variant="pattern" tone="onIvory" />
      <Icon name={icon} size={Math.min(size * 0.38, 56)} color={fg} strokeWidth={1.5} />
    </View>
  );
}

/** Flat emerald band (Stitch). Pass `rounded` only if a screen needs a soft bottom edge. */
export function Hero({ children, style, from = colors.emerald, to, ornament = true, rounded = false }: { children: ReactNode; style?: StyleProp<ViewStyle>; from?: string; to?: string; ornament?: boolean; rounded?: boolean }) {
  const end = to ?? from;
  return (
    // Solid colour on the view itself: an SVG fill sized at 100% kept its first height on iPhone when
    // the band grew (for example after switching from buyer to maker), leaving the bottom ivory.
    <View style={[{ overflow: 'hidden', backgroundColor: from }, rounded && { borderBottomLeftRadius: 32, borderBottomRightRadius: 32 }, style]}>
      {end !== from && <Gradient from={from} to={end} angle="down" />}
      <CourtyardWatermark variant="pattern" tone="onEmerald" />
      {ornament && <CourtyardWatermark variant="single" tone="onEmerald" />}
      {children}
    </View>
  );
}

export function Row({ children, gap = space.md, style, wrap }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle>; wrap?: boolean }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, wrap && { flexWrap: 'wrap' }, style]}>{children}</View>;
}

export function Notice({ text, tone = 'teal', icon = 'info' }: { text: string; tone?: 'teal' | 'coral' | 'amber' | 'green' | 'red'; icon?: IconName }) {
  const map = {
    teal: [colors.successTint, colors.emeraldDeep],
    coral: [colors.amberTint, colors.saffronInk],
    amber: [colors.amberTint, colors.amber],
    green: [colors.successTint, colors.emerald],
    red: [colors.dangerBg, colors.danger],
  }[tone];
  return (
    <View style={{ flexDirection: 'row', gap: 10, backgroundColor: map[0], borderRadius: radius.md, padding: 16 }}>
      <Icon name={icon} size={20} color={map[1]} />
      <Txt v="small" color={map[1]} style={{ flex: 1 }}>{text}</Txt>
    </View>
  );
}

/** A tappable settings-style line with an icon and a chevron. */
export function ListRow({ icon, label, sub, onPress, right }: { icon: IconName; label: string; sub?: string; onPress?: () => void; right?: ReactNode }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, minHeight: 56 }, pressed && { opacity: 0.7 }]}>
      <View style={{ width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.ivory2, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={20} color={colors.emerald} />
      </View>
      <View style={{ flex: 1 }}>
        <Txt v="bodyBold">{label}</Txt>
        {!!sub && <Txt v="small" color={colors.inkMuted}>{sub}</Txt>}
      </View>
      {right ?? <Icon name="chevron" size={20} color={colors.inkMuted} />}
    </Pressable>
  );
}

export function Divider() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.line }} />;
}

export function Toggle({ value, onChange, label, sub }: { value: boolean; onChange: (v: boolean) => void; label: string; sub?: string }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: value }} aria-checked={value} onPress={() => onChange(!value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 }}>
      <View style={{ flex: 1 }}>
        <Txt v="bodyBold">{label}</Txt>
        {!!sub && <Txt v="small" color={colors.inkMuted}>{sub}</Txt>}
      </View>
      <View style={{ width: 52, height: 30, borderRadius: 15, backgroundColor: value ? colors.emerald : colors.line, padding: 3, alignItems: value ? 'flex-end' : 'flex-start' }}>
        <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.panel }} />
      </View>
    </Pressable>
  );
}

export function Stepper({ value, onChange, min = 0, max = 99, label }: { value: number; onChange: (n: number) => void; min?: number; max?: number; label: string }) {
  const { lang } = useT();
  const reduce = useReduceMotion();
  const btn = (d: number, icon: string, a11y: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={() => onChange(Math.min(max, Math.max(min, value + d)))}
      style={({ pressed }) => [{
        width: 44,
        height: 44,
        borderRadius: radius.sm,
        backgroundColor: colors.ivory2,
        alignItems: 'center',
        justifyContent: 'center',
        ...pressStyle(reduce, pressed, pressScale.stepper),
      }]}
    >
      <Txt v="h2" color={colors.emeraldDeep}>{icon}</Txt>
    </Pressable>
  );
  return (
    <View accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {btn(-1, '−', lang === 'hi' ? 'एक कम' : 'One less')}
      <Txt v="h3" style={{ minWidth: 28, textAlign: 'center' }}>{value}</Txt>
      {btn(1, '+', lang === 'hi' ? 'एक और' : 'One more')}
    </View>
  );
}

/** Floating toast — soft shadow only. */
export function Toast({ text, visible }: { text: string; visible: boolean }) {
  const insets = useSafeAreaInsets();
  if (!visible || !text) return null;
  return (
    <View pointerEvents="none" style={[st.toast, { bottom: Math.max(insets.bottom, 16) + 16 }]}>
      <Txt v="body" color={colors.ink}>{text}</Txt>
    </View>
  );
}

/** Bottom sheet — panel, radius 20, soft shadow. */
export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(7,42,32,0.45)' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close / बंद करें" style={{ flex: 1 }} onPress={onClose} />
        <Glass style={[st.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={st.sheetHandle} />
          {!!title && <Txt v="h2" style={{ marginBottom: 8 }}>{title}</Txt>}
          {children}
        </Glass>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: space.lg, paddingBottom: 10, minHeight: 64, backgroundColor: colors.ivory },
  bigHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: space.lg, paddingBottom: 6, backgroundColor: colors.ivory },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: space.lg, paddingTop: 14, backgroundColor: colors.panel, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, gap: 8 },
  kbBar: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: space.lg, paddingVertical: 10, backgroundColor: colors.ivory2, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  card: { backgroundColor: colors.panel, borderRadius: radius.lg, padding: 18, gap: space.md, ...shadowCard },
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: colors.fieldLine,
    borderRadius: radius.sm,
    backgroundColor: colors.ivory2,
    paddingHorizontal: 16,
    fontSize: 17,
    color: colors.ink,
  },
  inputFocus: {
    borderColor: colors.emerald,
    shadowColor: colors.emerald,
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
    elevation: 2,
  },
  toast: {
    position: 'absolute',
    left: space.lg,
    right: space.lg,
    backgroundColor: colors.panel,
    borderRadius: radius.lg,
    paddingHorizontal: 18,
    paddingVertical: 14,
    zIndex: 80,
    ...shadowElevated,
  },
  sheet: {
    backgroundColor: colors.panel,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: space.lg,
    paddingTop: 10,
    gap: space.md,
    ...shadowElevated,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.line,
    marginBottom: 8,
  },
});

export const Thumb = memo(ThumbImpl);
