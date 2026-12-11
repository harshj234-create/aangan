import type { CategoryId } from './types';
import { colors, photoTints } from '@/theme';

export const CATS: CategoryId[] = ['cakes', 'sweets', 'meals', 'stitching', 'mehndi', 'gifts', 'art', 'other'];

/** Icon and colours for each category — ivory-friendly tints, emerald ink. */
export const CAT_LOOK: Record<CategoryId, { icon: 'cake' | 'sweet' | 'bowl' | 'needle' | 'leaf' | 'gift' | 'brush' | 'sparkle'; bg: string; fg: string }> = {
  cakes: { icon: 'cake', bg: photoTints[0], fg: colors.saffronInk },
  sweets: { icon: 'sweet', bg: photoTints[2], fg: colors.saffronInk },
  meals: { icon: 'bowl', bg: photoTints[1], fg: colors.emerald },
  stitching: { icon: 'needle', bg: photoTints[3], fg: colors.emeraldDeep },
  mehndi: { icon: 'leaf', bg: photoTints[0], fg: colors.saffronInk },
  gifts: { icon: 'gift', bg: photoTints[2], fg: colors.emerald },
  art: { icon: 'brush', bg: photoTints[3], fg: colors.saffronInk },
  other: { icon: 'sparkle', bg: photoTints[1], fg: colors.emerald },
};
