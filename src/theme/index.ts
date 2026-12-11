/**
 * Courtyard Editorial design system (website + Stitch merge).
 * Emerald + ivory, saffron sparingly. No teal / coral peacock palette.
 * Fraunces only — do not add Newsreader.
 */

export const colors = {
  // Brand — keep (website)
  emerald: '#0F4D3B',
  emeraldDeep: '#0A3A2C',
  emeraldNight: '#072A20',
  ivory: '#FBF6EC',
  ivory2: '#F3EBDB',
  panel: '#FFFCF5',
  line: '#E2D7C1',
  lineOnEmerald: 'rgba(251,246,236,0.18)',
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

  // Added from Stitch guide
  emeraldLight: '#1B6550',
  emeraldTint: '#E8F3EE',
  emeraldSurface: '#F4F9F6',
  saffronLight: '#F4BA68',
  saffronSubtle: '#FDF6EB',
  ivoryContainerLow: '#F7F1E5',
  ivoryContainerMid: '#F2EBDC',
  ivoryContainerHigh: '#EAE1D0',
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
  mist: '#FBF6EC',
};

export const radius = {
  /** Buttons and inputs */
  sm: 4,
  /** Badges */
  badge: 8,
  /** Photo tiles */
  md: 12,
  /** Cards and sheets (16–20) */
  card: 16,
  lg: 20,
  xl: 20,
  /** Chips / status tags only */
  pill: 999,
};

/** Spacing on an 8pt grid. `lg` doubles as screen side padding (22). */
export const space = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 22,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  huge: 64,
};

export const fonts = {
  /** English headlines — Fraunces (no Newsreader) */
  heading: 'Fraunces_500Medium',
  headingRegular: 'Fraunces_400Regular',
  headingItalic: 'Fraunces_400Regular_Italic',
  /** Logo wordmark only */
  logo: 'Sora_700Bold',
  logoSemi: 'Sora_600SemiBold',
  /** English body / UI — Plus Jakarta */
  body: 'PlusJakartaSans_400Regular',
  bodyMedium: 'PlusJakartaSans_500Medium',
  bodyBold: 'PlusJakartaSans_600SemiBold',
  /** Hindi headlines — Tiro */
  hindiHeading: 'TiroDevanagariHindi_400Regular',
  /** Hindi body — Anek */
  hindi: 'AnekDevanagari_400Regular',
  hindiMedium: 'AnekDevanagari_500Medium',
  hindiBold: 'AnekDevanagari_600SemiBold',
  headingSemi: 'Fraunces_500Medium',
};

/** Anek Devanagari needs ~1.76× size or matras get clipped. */
export const hiLine = (size: number) => Math.ceil(size * 1.76);

/** Cards only — offset 0/1, radius 3, opacity 0.05, #1B2420. */
export const shadowCard = {
  shadowColor: '#1B2420',
  shadowOpacity: 0.05,
  shadowRadius: 3,
  shadowOffset: { width: 0, height: 1 },
  elevation: 1,
} as const;

/** Floating sheets and toasts only — offset 0/8, radius 24, opacity 0.12, emerald. */
export const shadowElevated = {
  shadowColor: '#0F4D3B',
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
