/**
 * Prices are whole rupees. "750.50" must become ₹750, never ₹75,050 (stripping the dot
 * would glue the paise on). Commas like "1,080" are fine.
 */

/**
 * While typing: whole rupees only. Typing stops at the decimal point, so what's on screen is exactly what
 * is saved ("349.99" shows and saves as 349, never a silent change after Save).
 */
export function priceTyping(v: string): string {
  return v.split('.')[0].replace(/\D/g, '').slice(0, 7);
}

/** The whole rupees in what was typed; paise are dropped. */
export function rupeesInput(v: string): string {
  return v.split('.')[0].replace(/\D/g, '').slice(0, 7);
}
