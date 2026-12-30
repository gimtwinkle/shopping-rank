/** Lines the Coupang app may add around the product name. */
const GREETING = /쿠팡을\s*추천합니다!?|^\s*\[?쿠팡\]?!?\s*$/g;

/** A Coupang address to open the product with, or null. */
export function coupangLink(text: string) {
  for (const [address] of text.matchAll(/https:\/\/[^\s<>"']+/g)) {
    if (!URL.canParse(address)) continue;
    const { hostname, username, password, port, href } = new URL(address);
    if (/(^|\.)coupang\.com$/.test(hostname) && !username && !password && !port && href.length <= 500) return href;
  }
  return null;
}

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
  return { id, link: coupangLink(text), name: name.slice(0, 100) };
}
