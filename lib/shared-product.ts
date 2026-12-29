/** Lines the Coupang app may add around the product name. */
const GREETING = /쿠팡을\s*추천합니다!?|^\s*\[?쿠팡\]?!?\s*$/g;

/** Finds the product name, and the id when the link shows it, in text shared from Coupang. */
export function readShared(text: string) {
  // Short links (link.coupang.com/a/…) don't show the id.
  const id = text.match(/https?:\/\/(?:[\w-]+\.)*coupang\.com\/(?:vp|vm)\/products\/(\d+)/)?.[1] ?? null;
  const name = text
    .normalize('NFC')
    .replace(/https?:\/\/\S+/g, '\n')
    .split(/\n/)
    .map(line => line.replace(GREETING, '').replace(/\s+/g, ' ').trim())
    // Product names are longer than any greeting.
    .reduce((longest, line) => (line.length > longest.length ? line : longest), '');
  return { id, name: name.slice(0, 100) };
}
