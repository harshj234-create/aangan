import { Platform } from 'react-native';

/**
 * Aangan colours (emerald, ivory, saffron) on Apple's layout: system font (SF Pro on iPhone),
 * Apple text sizes, rounded corners, no card shadows. Decided by Harsh, 11 Dec 2026.
 * Saffron is for the main button and the logo dot only; emerald is the tint for links and selection.
 */

/** Backgrounds are ivory white, not beige (Harsh, 13 Dec 2026). */
export const colors = {
  // Brand — keep (website)
  emerald: '#0F4D3B',
  emeraldDeep: '#0A3A2C',
  emeraldNight: '#072A20',
  ivory: '#FFFEFA',
  ivory2: '#F4F3EE',
  panel: '#FFFFFF',
  line: '#E8E6DF',
  lineOnEmerald: 'rgba(255,254,250,0.18)',
  fieldLine: '#8F8573',
  saffron: '#D9963A',
  saffronPressed: '#C38734',
  onSaffron: '#2B1600',
  saffronSoft: '#E8C089',
  saffronInk: '#825A23',
  ink: '#14261F',
  inkMuted: '#56655D',
  mistOnEmerald: '#BFD3C6',
  danger: '#B42318',
  white: '#FFFFFF',
  /** Logo dot only. */
  brandDot: '#D9963A',

  // Added from Stitch guide
  emeraldLight: '#1B6550',
  emeraldTint: '#E8F3EE',
  emeraldSurface: '#F4F9F6',
  saffronLight: '#F4BA68',
  saffronSubtle: '#FDF6EB',
  ivoryContainerLow: '#FAF9F5',
  ivoryContainerMid: '#F4F3EE',
  ivoryContainerHigh: '#E6E4DC',
  /** Labels only. Never body text. Check contrast. */
  inkSubtle: '#7F9188',
  successBg: '#E8F5EF',
  dangerBg: '#FCEBEB',

  // Soft fills still used by chips / photo tiles
  dangerTint: '#FCEBEB',
  success: '#0F4D3B',
  successTint: '#E8F3EE',
  amber: '#825A23',
  amberTint: '#FDF6EB',
  cream: '#EFE0C4',

  /** Badge/Notice tone prop names (`tone="teal"|"coral"`). Mapped to Courtyard tokens. */
  teal: '#0F4D3B',
  tealDark: '#0A3A2C',
  tealDeep: '#072A20',
  tealGlow: '#0F4D3B',
  tealTint: '#E8F3EE',
  coral: '#D9963A',
  coralDeep: '#C38734',
  coralTint: '#FDF6EB',
  coralText: '#825A23',
  onCoral: '#2B1600',
  muted: '#56655D',
  faint: '#8F8573',
  mist: '#FFFEFA',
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
export const photoTints = ['#EFE0C4', '#E3E8DD', '#F1E3CF', '#E8DCCB'] as const;
