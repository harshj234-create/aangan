import { Platform } from 'react-native';

/**
 * Apple system design (Harsh, 11 Dec 2026): iOS system colours, SF font, grouped backgrounds.
 * Old token names are kept so screens didn't need rewriting: `emerald` = tint (accessible blue),
 * `ivory` = grouped background, `panel` = card, `saffron` = filled button. Logo dot stays warm (systemOrange).
 * Tint is #0066CC, not #007AFF, so text and buttons pass 4.5:1 contrast.
 */

export const colors = {
  // Brand — keep (website)
  emerald: '#0066CC',
  emeraldDeep: '#004C99',
  emeraldNight: '#003D7A',
  ivory: '#F2F2F7',
  ivory2: '#E5E5EA',
  panel: '#FFFFFF',
  line: '#D1D1D6',
  lineOnEmerald: 'rgba(255,255,255,0.28)',
  fieldLine: '#C7C7CC',
  saffron: '#0066CC',
  saffronPressed: '#004C99',
  onSaffron: '#FFFFFF',
  saffronSoft: '#FFFFFF',
  saffronInk: '#C93400',
  ink: '#000000',
  inkMuted: '#6C6C70',
  mistOnEmerald: 'rgba(255,255,255,0.85)',
  danger: '#D70015',
  white: '#FFFFFF',
  /** Logo dot only. */
  brandDot: '#FF9500',

  // Added from Stitch guide
  emeraldLight: '#3395FF',
  emeraldTint: '#E5F0FA',
  emeraldSurface: '#F2F7FC',
  saffronLight: '#FFB340',
  saffronSubtle: '#FFF4E5',
  ivoryContainerLow: '#F2F2F7',
  ivoryContainerMid: '#E5E5EA',
  ivoryContainerHigh: '#D1D1D6',
  /** Labels only. Never body text. Check contrast. */
  inkSubtle: '#8E8E93',
  successBg: '#E8F8EC',
  dangerBg: '#FFEBEA',

  // Soft fills still used by chips / photo tiles
  dangerTint: '#FFEBEA',
  success: '#248A3D',
  successTint: '#E8F8EC',
  amber: '#C93400',
  amberTint: '#FFF4E5',
  cream: '#F2F2F7',

  /** Badge/Notice tone prop names (`tone="teal"|"coral"`). Mapped to Courtyard tokens. */
  teal: '#0066CC',
  tealDark: '#004C99',
  tealDeep: '#003D7A',
  tealGlow: '#0066CC',
  tealTint: '#E5F0FA',
  coral: '#FF9500',
  coralDeep: '#C93400',
  coralTint: '#FFF4E5',
  coralText: '#C93400',
  onCoral: '#000000',
  muted: '#6C6C70',
  faint: '#8E8E93',
  mist: '#F2F2F7',
};

export const radius = {
  /** Buttons and inputs */
  sm: 12,
  badge: 6,
  /** Photo tiles */
  md: 10,
  /** Cards and sheets (inset grouped) */
  card: 12,
  lg: 12,
  xl: 16,
  pill: 999,
};

/** Spacing on an 8pt grid. `lg` doubles as screen side padding (22). */
export const space = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  huge: 64,
};

const SYS = Platform.select({ ios: 'System', android: 'sans-serif', default: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif' })!;

/** Latin text uses the system font (SF Pro on iPhone); Hindi keeps Anek Devanagari. Weight comes from `fontWeight`. */
export const fonts = {
  heading: SYS,
  headingRegular: SYS,
  headingItalic: SYS,
  headingSemi: SYS,
  /** Logo wordmark only */
  logo: 'Sora_700Bold',
  logoSemi: 'Sora_600SemiBold',
  body: SYS,
  bodyMedium: SYS,
  bodyBold: SYS,
  hindiHeading: 'AnekDevanagari_600SemiBold',
  hindi: 'AnekDevanagari_400Regular',
  hindiMedium: 'AnekDevanagari_500Medium',
  hindiBold: 'AnekDevanagari_600SemiBold',
};

/** Anek Devanagari needs ~1.76× size or matras get clipped. */
export const hiLine = (size: number) => Math.ceil(size * 1.76);

/** Cards only — offset 0/1, radius 3, opacity 0.05, #1B2420. */
export const shadowCard = {
  shadowColor: '#000000',
  shadowOpacity: 0,
  shadowRadius: 3,
  shadowOffset: { width: 0, height: 1 },
  elevation: 0,
} as const;

/** Floating sheets and toasts only — offset 0/8, radius 24, opacity 0.12, emerald. */
export const shadowElevated = {
  shadowColor: '#000000',
  shadowOpacity: 0.12,
  shadowRadius: 24,
  shadowOffset: { width: 0, height: 8 },
  elevation: 6,
} as const;

/** @deprecated use shadowElevated */
export const shadow = shadowElevated;

/** @deprecated use shadowCard */
export const shadowSoft = shadowCard;

/** Category / empty photo placeholder tints (until assets/photos/*.jpg exist). */
export const photoTints = ['#E5E5EA', '#E5F0FA', '#FFF4E5', '#E8F8EC'] as const;
