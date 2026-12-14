import { goBack } from '@/lib/nav';
import { router } from 'expo-router';
import { Children, isValidElement, memo, useEffect, useRef, useState, type ReactNode } from 'react';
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
import { ASIDE, COLUMN, PAGE, useWide } from '@/lib/wide';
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
export function Screen({ title, back = true, right, children, footer, scroll = true, pad = true, bg = colors.ivory, aside, layout = 'form' }: {
  title?: string; back?: boolean; right?: ReactNode; children: ReactNode; footer?: ReactNode; scroll?: boolean; pad?: boolean; bg?: string;
  /** Laptops only: a side panel (summary, help, next steps) to the right of the content. The footer button moves into it. */
  aside?: ReactNode;
  /** Laptops only: 'form' keeps a readable column next to the side panel; 'full' uses the whole page width (lists, grids). */
  layout?: 'form' | 'full';
}) {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const wide = useWide();
  if (wide) return <WideScreen title={title} back={back} right={right} footer={footer} scroll={scroll} aside={aside} layout={layout}>{children}</WideScreen>;
  const body = (
    <View style={!scroll && { flex: 1 }}>
      <View style={[pad && { padding: space.lg }, scroll ? { gap: space.lg } : { flex: 1 }]}>
        {children}
      </View>
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      {title !== undefined && (back ? (
        <View style={[st.header, { paddingTop: insets.top + 8 }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('back')} onPress={() => (router.canGoBack() ? goBack() : router.replace('/'))} style={({ pressed }) => pressStyle(false, pressed, pressScale.back)} hitSlop={8}>
            <Glass interactive style={st.iconBtn}><Icon name="back" size={22} /></Glass>
          </Pressable>
          <Txt v="h3" numberOfLines={1} style={{ flex: 1 }}>{title}</Txt>
          {right}
        </View>
      ) : (
        <View style={[st.bigHeader, { paddingTop: insets.top + 14 }]}>
          <Txt v="h1" numberOfLines={1} style={{ flex: 1 }}>{title}</Txt>
          {right}
        </View>
      ))}
      {scroll ? (
        <ScrollView focusable contentContainerStyle={{ paddingBottom: (footer ? 16 : back ? 32 : Platform.OS === 'android' ? 24 : 110) + (footer ? 0 : insets.bottom) }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets showsVerticalScrollIndicator={false}>{body}</ScrollView>
      ) : (
        body
      )}
      {footer && <View style={[st.footer, { paddingBottom: insets.bottom + 12 }]}>{footer}</View>}
      {Platform.OS === 'ios' && (
        <InputAccessoryView nativeID={KB_DONE}>
          <View style={st.kbBar}><Pressable accessibilityRole="button" onPress={Keyboard.dismiss} hitSlop={12}><Txt v="bodyBold" color={colors.emerald}>{t('done')}</Txt></Pressable></View>
        </InputAccessoryView>
      )}
    </View>
  );
}

const DEVANAGARI = /[\u0900-\u097F]/;

/** Page title on laptops: Fraunces, the same size as the web pages' titles. Hindi keeps the Hindi heading font. */
export function PageTitle({ children, style }: { children: string; style?: StyleProp<TextStyle> }) {
  const hi = DEVANAGARI.test(children);
  return (
    <Txt v="h1" numberOfLines={2} style={[hi ? { fontSize: 30 } : { fontFamily: 'Fraunces_400Regular', fontWeight: 'normal', fontSize: 36, lineHeight: 42, letterSpacing: -0.6 }, style]}>
      {children}
    </Txt>
  );
}

/**
 * Laptops (approved 14 Dec 2026): one page grid (lib/wide PAGE, the same as the top bar), the title on the page itself
 * instead of an app bar, a readable form column with a side panel next to it, and the main button where the form ends.
 */
function WideScreen({ title, back, right, children, footer, scroll, aside, layout }: { title?: string; back: boolean; right?: ReactNode; children: ReactNode; footer?: ReactNode; scroll: boolean; aside?: ReactNode; layout: 'form' | 'full' }) {
  const { t } = useT();
  const head = title !== undefined && (
    <View style={{ gap: 10, paddingBottom: 22, marginBottom: 28, borderBottomWidth: 1, borderColor: WIDE_LINE }}>
      {back && (
        <Pressable accessibilityRole="button" accessibilityLabel={t('back')} onPress={() => (router.canGoBack() ? goBack() : router.replace('/'))} style={{ alignSelf: 'flex-start' }}>
          {({ hovered }: { pressed: boolean; hovered?: boolean }) => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Icon name="back" size={16} color={colors.inkMuted} />
              <Txt v="small" color={colors.inkMuted} style={{ fontSize: 14, textDecorationLine: hovered ? 'underline' : 'none' }}>{t('back')}</Txt>
            </View>
          )}
        </Pressable>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 44 }}>
        <View style={{ flex: 1 }}><PageTitle>{title}</PageTitle></View>
        {right}
      </View>
    </View>
  );
  const hasAside = aside !== undefined && aside !== null && aside !== false;
  const main = (
    <View style={[{ flex: 1, minWidth: 0, gap: 22 }, layout === 'form' && !hasAside && { maxWidth: COLUMN }, !scroll && { alignSelf: 'stretch' }]}>
      {children}
      {footer && !hasAside && <View style={[{ gap: 10, marginTop: 6 }, layout === 'full' && { alignSelf: 'flex-start', minWidth: 280 }]}>{footer}</View>}
    </View>
  );
  const page = (
    <View style={[PAGE, { paddingTop: 28, paddingBottom: scroll ? 72 : 24 }, !scroll && { flex: 1 }]}>
      {head}
      <View style={[{ flexDirection: 'row', gap: 48, alignItems: 'flex-start' }, !scroll && { flex: 1, alignItems: 'stretch' }]}>
        {main}
        {hasAside && (
          <View style={{ width: ASIDE, gap: 16, position: 'sticky' as never, top: 24 }}>
            {aside}
            {footer && <View style={{ gap: 10 }}>{footer}</View>}
          </View>
        )}
      </View>
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      {scroll ? <ScrollView focusable keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>{page}</ScrollView> : page}
    </View>
  );
}

const WIDE_LINE = '#E3E8E5';

/** A side panel for laptop pages: a thin-lined white box with an optional small heading. */
export function SidePanel({ title, children, tone = 'white' }: { title?: string; children: ReactNode; tone?: 'white' | 'soft' }) {
  return (
    <View style={{ borderWidth: 1, borderColor: WIDE_LINE, borderRadius: 14, padding: 22, gap: 12, backgroundColor: tone === 'soft' ? '#F6F8F7' : '#FFFFFF' }}>
      {!!title && <Txt v="smallBold" style={{ fontSize: 15 }}>{title}</Txt>}
      {children}
    </View>
  );
}

/** One line in a side panel: a small green icon and a short note. */
export function SideNote({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
      <View style={{ paddingTop: 2 }}><Icon name={icon} size={15} color={colors.emerald} /></View>
      <Txt v="small" color={colors.inkMuted} style={{ flex: 1, fontSize: 13, lineHeight: 19 }}>{text}</Txt>
    </View>
  );
}

/** Short numbered steps for a side panel (how something works). */
export function SideSteps({ items }: { items: string[] }) {
  return (
    <View style={{ gap: 12 }}>
      {items.map((x, i) => (
        <View key={x} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
          <Txt v="smallBold" color={colors.saffronInk} style={{ width: 22, fontSize: 14, fontFamily: 'Fraunces_500Medium' }}>{String(i + 1).padStart(2, '0')}</Txt>
          <Txt v="small" color={colors.ink} style={{ flex: 1, fontSize: 14, lineHeight: 20 }}>{x}</Txt>
        </View>
      ))}
    </View>
  );
}

/** A label above its value, for summaries in side panels. */
export function SideRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 2, paddingVertical: 9, borderTopWidth: 1, borderColor: WIDE_LINE }}>
      <Txt v="small" color={colors.inkMuted} style={{ fontSize: 12, lineHeight: 16 }}>{label}</Txt>
      <Txt v="small" color={value ? colors.ink : colors.inkMuted} style={{ fontSize: 14, lineHeight: 20 }} numberOfLines={3}>{value || '—'}</Txt>
    </View>
  );
}

/** Laptops: short fields side by side. Phones: one under another. */
export function FieldRow({ children }: { children: ReactNode }) {
  const wide = useWide();
  if (!wide) return <View style={{ gap: space.lg }}>{children}</View>;
  return (
    <View style={{ flexDirection: 'row', gap: 20, alignItems: 'flex-start' }}>
      {Children.toArray(children).map((c, i) => <View key={i} style={{ flex: 1, minWidth: 0 }}>{c}</View>)}
    </View>
  );
}

/** Laptops: lays cards out in columns. Phones: one card under another, as before. */
export function Grid({ children, cols = 2, gap = 16 }: { children: ReactNode; cols?: number; gap?: number }) {
  const wide = useWide();
  if (!wide) return <View style={{ gap: space.lg }}>{children}</View>;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -gap / 2 }}>
      {Children.toArray(children).map((c, i) => (
        <View key={i} style={{ width: `${100 / cols}%`, paddingHorizontal: gap / 2, marginBottom: gap }}>{c}</View>
      ))}
    </View>
  );
}

/**
 * A row of chips (dates, times). Phones scroll it sideways; laptops wrap it so nothing is cut off at the edge,
 * and show at most `wideMax` chips (the selected one always stays).
 */
export function ChipRow({ children, wideMax = 14, gap = 8 }: { children: ReactNode; wideMax?: number; gap?: number }) {
  const wide = useWide();
  if (wide) {
    const all = Children.toArray(children);
    const shown = all.filter((c, i) => i < wideMax || (isValidElement(c) && (c.props as { selected?: boolean }).selected));
    return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>{shown}</View>;
  }
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={Platform.OS === 'web'} contentContainerStyle={{ gap }}>
      {children}
    </ScrollView>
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
  const wide = useWide();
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
          minHeight: wide ? (small ? 38 : 48) : small ? 40 : 48,
          maxWidth: '100%',
          paddingHorizontal: small ? (wide ? 14 : 16) : 22,
          borderRadius: wide ? 8 : radius.sm,
          backgroundColor: isSaffron
            ? (pressed ? colors.saffronPressed : colors.saffron)
            : kind === 'ghost'
              ? 'transparent'
              : colors.panel,
          borderWidth: kind === 'secondary' || kind === 'danger' ? 1 : 0,
          borderColor: wide && kind === 'secondary' ? WIDE_LINE : border,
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
      <Txt v={small ? 'smallBold' : 'bodyBold'} color={fg} numberOfLines={1} style={!small ? { fontSize: 15, lineHeight: 20, flexShrink: 1 } : { fontSize: 14, flexShrink: 1 }}>{label}</Txt>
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
  const wide = useWide();
  const s = [st.card, wide && st.cardWide, style];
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
  const wide = useWide();
  const a11y = label || (typeof rest.placeholder === 'string' ? rest.placeholder : undefined);
  return (
    <View style={{ gap: wide ? 6 : 8 }}>
      {!!label && <Txt v="smallBold" color={wide ? colors.ink : colors.inkMuted} style={wide ? { fontSize: 14 } : undefined}>{label}</Txt>}
      <TextInput
        accessibilityLabel={a11y}
        placeholderTextColor={colors.inkMuted}
        inputAccessoryViewID={Platform.OS === 'ios' ? KB_DONE : undefined}
        onFocus={(e) => { setFocused(true); onFocus?.(e); }}
        onBlur={(e) => { setFocused(false); onBlur?.(e); }}
        style={[
          st.input,
          wide && st.inputWide,
          { fontFamily: hi ? fonts.hindi : fonts.body },
          rest.multiline && { minHeight: wide ? 120 : 96, textAlignVertical: 'top', paddingTop: 12 },
          focused && !error && (wide ? { borderColor: colors.emerald } : st.inputFocus),
          !!error && { borderColor: colors.danger },
          style,
        ]}
        {...rest}
      />
      {!!hint && !error && <Txt v="small" color={colors.inkMuted} style={wide ? { fontSize: 13 } : undefined}>{hint}</Txt>}
      {!!error && <Txt v="small" color={colors.danger}>{error}</Txt>}
    </View>
  );
}

export function Chip({ label, selected, onPress, icon, disabled }: { label: string; selected?: boolean; onPress?: () => void; icon?: IconName; disabled?: boolean }) {
  const reduce = useReduceMotion();
  const wide = useWide();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      onPress={disabled ? undefined : onPress}
      hitSlop={6}
      style={({ pressed }) => [{
        minHeight: 36,
        paddingHorizontal: 14,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: selected ? colors.emerald : wide ? WIDE_LINE : colors.line,
        backgroundColor: selected ? colors.emerald : wide ? '#FFFFFF' : colors.ivory,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        opacity: disabled ? 0.35 : 1,
        ...pressStyle(reduce, pressed, pressScale.chip),
      }]}
    >
      {icon && <Icon name={icon} size={wide ? 16 : 18} color={selected ? colors.ivory : colors.ink} />}
      <Txt v="small" color={selected ? colors.ivory : colors.ink} style={{ fontSize: 14, fontWeight: selected ? '600' : '500' }}>{label}</Txt>
    </Pressable>
  );
}

/**
 * Status / chip badges.
 * coral ≈ New (saffron fill); teal/green ≈ Done/Paid (emerald fill); grey ≈ outline Reply.
 */
export function Badge({ label, tone = 'teal', icon }: { label: string; tone?: 'teal' | 'coral' | 'green' | 'amber' | 'grey' | 'red'; icon?: IconName }) {
  const map: Record<string, { bg: string; fg: string; border?: string }> = {
    coral: { bg: colors.saffronSubtle, fg: colors.saffronInk },
    teal: { bg: colors.emeraldTint, fg: colors.emerald },
    green: { bg: colors.emeraldTint, fg: colors.emerald },
    amber: { bg: colors.amberTint, fg: colors.amber },
    grey: { bg: 'transparent', fg: colors.inkMuted, border: colors.fieldLine },
    red: { bg: colors.dangerBg, fg: colors.danger },
  };
  const m = map[tone];
  return (
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: m.bg,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: radius.badge,
      alignSelf: 'flex-start',
      borderWidth: m.border ? 1 : 0,
      borderColor: m.border ?? 'transparent',
    }}>
      {icon && <Icon name={icon} size={12} color={m.fg} strokeWidth={1.75} />}
      <Txt v="label" color={m.fg} style={{ fontSize: 12, lineHeight: 16 }}>{label}</Txt>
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
  cardWide: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E3E8E5', borderRadius: 14, padding: 20, gap: 10, shadowOpacity: 0, elevation: 0 },
  inputWide: { minHeight: 46, borderColor: '#B9C3BE', borderRadius: 8, backgroundColor: '#FFFFFF', paddingHorizontal: 12, fontSize: 15 },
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
