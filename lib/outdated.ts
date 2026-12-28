const USED = /중고|리퍼|반품|전시|공기계|[SA]급|\bused\b/i;
// Intel 11th generation and older: i5-6200U, I5 3320M, i5-1135G7, i7-10750H.
const OLD_CPU = /\bi[3579][\s-]*(?:[2-9]\d{3}|1[01]\d{2,3})(?!\d)/i;
const OLD_GENERATION = /(?:인텔|코어|i[3579])[^,]{0,8}?(?<!\d)(?:[2-9]|1[01])세대/i;
const OLD_WINDOWS = /(?:win(?:dows)?|윈도우)\s*(?:7|8|10)(?!\d)/i;
// "인텔 i5" with no generation, model number or recent year: current PCs always state one.
const VAGUE_CPU = /\bi[3579](?![\s-]*\d)/i;
const NEW_GENERATION = /(?<!\d)1[2-9]세대/;

/** Whether a product name says it is used, refurbished or years old. Many old products don't say so. */
export function looksOutdated(name: string) {
  const newest = new Date().getFullYear() - 3;
  const years = [...name.matchAll(/(?<![A-Za-z\d-])20[1-9]\d(?![\dA-Za-z])/g)].map(match => Number(match[0]));
  return (
    USED.test(name) || OLD_CPU.test(name) || OLD_GENERATION.test(name) || OLD_WINDOWS.test(name) ||
    years.some(year => year <= newest) ||
    (VAGUE_CPU.test(name) && !NEW_GENERATION.test(name) && !years.length)
  );
}
