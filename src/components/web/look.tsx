import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { CAT_LOOK } from '@/data/cats';
import type { CategoryId } from '@/data/types';
import { PAGE as GRID } from '@/lib/wide';
import { colors } from '@/theme';
import { Icon, type IconName } from '../Icon';
import { Txt } from '../ui';

/**
 * Laptop look (approved 13 Dec 2026): white pages, forest green as the main colour, a pale green for quiet panels,
 * saffron only on the main button. Fraunces for English headings. Phones keep the app's own look.
 */
export const W = {
  bg: '#FFFFFF',
  soft: '#F6F8F7',
  tint: colors.emeraldTint,
  line: '#E3E8E5',
  field: '#B9C3BE',
  ink: colors.ink,
  muted: colors.inkMuted,
  green: colors.emerald,
  greenDeep: colors.emeraldDeep,
  night: colors.emeraldNight,
  saffron: colors.saffron,
  saffronDown: colors.saffronPressed,
  onSaffron: colors.onSaffron,
  gold: colors.saffronInk,
  goldSoft: '#FDF5E8',
  cream: colors.ivory,
  mist: colors.mistOnEmerald,
};

/** Every laptop page lines up to this width (one grid, set in lib/wide). */
export const PAGE: ViewStyle = GRID;

const DEVANAGARI = /[ऀ-ॿ]/;

/** Headings: Fraunces for English and Hinglish, the app's Hindi heading font for Devanagari. */
export function Serif({ children, size = 28, color = W.ink, italic, style, lines }: { children: string; size?: number; color?: string; italic?: boolean; style?: StyleProp<TextStyle>; lines?: number }) {
  if (DEVANAGARI.test(children)) {
    return <Txt v="h2" color={color} numberOfLines={lines} style={[{ fontSize: size * 0.82 }, style]}>{children}</Txt>;
  }
  return (
    <Txt
      v="h2"
      color={color}
      numberOfLines={lines}
      style={[{ fontFamily: italic ? 'Fraunces_400Regular_Italic' : size >= 34 ? 'Fraunces_400Regular' : 'Fraunces_500Medium', fontWeight: 'normal', fontSize: size, lineHeight: Math.round(size * 1.16), letterSpacing: size >= 34 ? -0.6 : -0.2 }, style]}
    >
      {children}
    </Txt>
  );
}

/** A maker's own words, set as a quote. */
export function Quote({ text, size = 16, color = W.ink, lines }: { text: string; size?: number; color?: string; lines?: number }) {
  if (!text) return null;
  const hi = DEVANAGARI.test(text);
  return (
    <Txt v="body" color={color} numberOfLines={lines} style={hi ? { fontSize: size } : { fontFamily: 'Fraunces_400Regular_Italic', fontWeight: 'normal', fontSize: size, lineHeight: Math.round(size * 1.4), letterSpacing: 0 }}>
      {`“${text}”`}
    </Txt>
  );
}

/** Small uppercase label after a short line. */
export function Label({ children, color = W.gold }: { children: string; color?: string }) {
  return <Txt v="label" color={color} style={DEVANAGARI.test(children) ? undefined : { textTransform: 'uppercase', letterSpacing: 1.4, fontSize: 12 }}>{`— ${children}`}</Txt>;
}

type BtnKind = 'saffron' | 'green' | 'ghost' | 'link';

export function Btn({ label, onPress, kind = 'saffron', icon, small, full, disabled, style }: { label: string; onPress?: () => void; kind?: BtnKind; icon?: IconName; small?: boolean; full?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const fg = kind === 'saffron' ? W.onSaffron : kind === 'green' ? '#FFFFFF' : W.green;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ hovered, pressed }: { pressed: boolean; hovered?: boolean }) => [
        {
          flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 8,
          height: kind === 'link' ? undefined : small ? 36 : 48, paddingHorizontal: kind === 'link' ? 0 : small ? 14 : 22,
          alignSelf: full ? 'stretch' : 'flex-start', maxWidth: '100%', minWidth: 0, opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
        },
        kind === 'saffron' && { backgroundColor: hovered ? W.saffronDown : W.saffron },
        kind === 'green' && { backgroundColor: hovered ? W.greenDeep : W.green },
        kind === 'ghost' && { borderWidth: 1, borderColor: W.green, backgroundColor: hovered ? W.tint : 'transparent' },
        style,
      ]}
    >
      {icon && <Icon name={icon} size={small ? 16 : 18} color={fg} />}
      <Txt v={small ? 'smallBold' : 'bodyBold'} color={fg} numberOfLines={1} style={kind === 'link' ? { textDecorationLine: 'underline', flexShrink: 1 } : { flexShrink: 1 }}>{label}</Txt>
      {kind === 'link' && <Icon name="chevron" size={14} color={fg} />}
    </Pressable>
  );
}

export function Pill({ label, on, onPress, icon }: { label: string; on?: boolean; onPress?: () => void; icon?: IconName }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!on }}
      onPress={onPress}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({
        flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 13, borderRadius: 17, borderWidth: 1,
        borderColor: on ? W.green : W.line, backgroundColor: on ? W.green : hovered ? W.soft : W.bg,
      })}
    >
      {icon && <Icon name={icon} size={15} color={on ? '#FFFFFF' : W.muted} />}
      <Txt v="small" color={on ? '#FFFFFF' : W.ink} style={{ fontSize: 14 }}>{label}</Txt>
    </Pressable>
  );
}

export function Tag({ label, tone = 'green', icon }: { label: string; tone?: 'green' | 'gold' | 'line'; icon?: IconName }) {
  const bg = tone === 'green' ? W.tint : tone === 'gold' ? W.goldSoft : 'transparent';
  const fg = tone === 'green' ? W.green : tone === 'gold' ? W.gold : W.muted;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 5, backgroundColor: bg, borderWidth: tone === 'line' ? 1 : 0, borderColor: W.line, alignSelf: 'flex-start' }}>
      {icon && <Icon name={icon} size={13} color={fg} />}
      <Txt v="label" color={fg} style={{ fontSize: 12, lineHeight: 16 }}>{label}</Txt>
    </View>
  );
}

/** A tick box or round option in the filter rail. */
export function Check({ label, on, onPress, round, count }: { label: string; on: boolean; onPress: () => void; round?: boolean; count?: number }) {
  return (
    <Pressable accessibilityRole={round ? 'radio' : 'checkbox'} accessibilityState={{ checked: on }} aria-checked={on} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
      <View style={{ width: 18, height: 18, borderRadius: round ? 9 : 4, borderWidth: 1.5, borderColor: on ? W.green : W.field, backgroundColor: on ? W.green : W.bg, alignItems: 'center', justifyContent: 'center' }}>
        {on && (round ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#FFFFFF' }} /> : <Icon name="check" size={13} color="#FFFFFF" strokeWidth={2.2} />)}
      </View>
      <Txt v="small" style={{ flex: 1, fontSize: 14 }}>{label}</Txt>
      {count !== undefined && <Txt v="small" color={W.muted} style={{ fontSize: 13 }}>{count}</Txt>}
    </Pressable>
  );
}

/** A real photo when there is one; otherwise a pale green tile with the category's icon. Never a stock picture. */
export function Photo({ uri, cat, style, iconSize = 44 }: { uri?: string; cat: CategoryId; style?: StyleProp<ViewStyle>; iconSize?: number }) {
  const look = CAT_LOOK[cat];
  return (
    <View style={[{ borderRadius: 12, overflow: 'hidden', backgroundColor: W.soft }, style]}>
      {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : (
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: W.line, borderRadius: 12 }]}>
          <Icon name={look.icon} size={iconSize} color={W.green} strokeWidth={1.3} />
        </View>
      )}
    </View>
  );
}

export function Hairline({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: 1, backgroundColor: W.line }, style]} />;
}

/** A note with a small green icon, used under the main buttons. */
export function Note({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
      <View style={{ paddingTop: 2 }}><Icon name={icon} size={15} color={W.green} /></View>
      <Txt v="small" color={W.muted} style={{ flex: 1, fontSize: 13, lineHeight: 19 }}>{text}</Txt>
    </View>
  );
}

/** The white card with a thin line used for side panels. */
export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ backgroundColor: W.bg, borderWidth: 1, borderColor: W.line, borderRadius: 14, padding: 22, gap: 14 }, style]}>{children}</View>;
}

/** A labelled text box in the web forms. */
export function FieldLabel({ children }: { children: string }) {
  return <Txt v="smallBold" style={{ fontSize: 13, marginBottom: 6 }}>{children}</Txt>;
}

export const inputStyle = { borderWidth: 1, borderColor: W.field, borderRadius: 8, backgroundColor: W.bg, paddingHorizontal: 12, paddingVertical: 11, fontSize: 15, color: W.ink, outlineStyle: 'none' } as object;
