/**
 * Prices are whole rupees. "750.50" must become ₹750, never ₹75,050 (stripping the dot
 * would glue the paise on). Commas like "1,080" are fine.
 */

/** While typing: digits and one decimal point, so what's on screen is what was typed. */
export function priceTyping(v: string): string {
  const [whole, ...rest] = v.replace(/[^\d.]/g, '').split('.');
  return rest.length ? `${whole.slice(0, 7)}.${rest.join('').slice(0, 2)}` : whole.slice(0, 7);
}

/** The whole rupees in what was typed; paise are dropped. */
export function rupeesInput(v: string): string {
  return v.split('.')[0].replace(/\D/g, '').slice(0, 7);
}
