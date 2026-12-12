import type { CategoryId } from './types';
import { colors, photoTints } from '@/theme';

export const CATS: CategoryId[] = ['cakes', 'sweets', 'meals', 'stitching', 'mehndi', 'gifts', 'art', 'other'];

// Words people actually type (English, Hinglish, Hindi). First match wins, so specific words come first.
const WORDS: [CategoryId, RegExp][] = [
  ['mehndi', /mehn?di|henna|मेहंदी/i],
  ['stitching', /stitch|blouse|kurt[ia]|lehenga|tailor|alteration|silai|सिलाई|ब्लाउज़?/i],
  ['cakes', /cake|cupcake|brownie|cookie|bak(e|ing)|muffin|केक/i],
  ['sweets', /laddoo|ladoo|mithai|barfi|burfi|halwa|sweet|namkeen|mathri|gujiya|chakli|मिठाई|लड्डू/i],
  ['meals', /tiffin|lunch|dinner|meal|thali|rajma|chawal|biryani|paratha|dal|sabzi|roti|khana|chole|pulao|खाना|टिफ़िन/i],
  ['gifts', /gift|hamper|basket|return gift|गिफ़्ट/i],
  ['art', /paint|art|decor|rangoli|diya|candle|resin|frame|सजावट/i],
];

/** A request a shop should see: its own category, or one the buyer marked Other. */
export function requestFitsShop(reqCat: CategoryId, shopCat: CategoryId) {
  return reqCat === shopCat || reqCat === 'other';
}

/** Best guess of the category from what the buyer wrote, or null when nothing matches. */
export function guessCategory(text: string): CategoryId | null {
  for (const [cat, re] of WORDS) if (re.test(text)) return cat;
  return null;
}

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
