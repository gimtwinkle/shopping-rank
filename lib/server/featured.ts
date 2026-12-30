import 'server-only';
import type { Category } from '@/lib/categories';
import { cleanQuery } from '@/lib/query';
import { answeredKind } from './beta-picks';
import { bindings } from './cloudflare';
import type { CoupangProduct } from './coupang';
import { kindOf } from './picks';
import { coupangItem, coupangLinks } from './popular';

/** How many 피카바이픽 one place can have. */
export const MAX_PICKS = 3;

/**
 * A product the admin ranked as 피카바이픽 in one place: a searched kind such as 립밤, or a whole category by its name.
 * Coupang's terms forbid storing its product data, so only what the admin entered is kept: `query` is the name they
 * used, `link` the address they shared. `id` is empty when neither the link nor a search told it.
 */
export type Featured = { key: number; place: string; category: string; id: string; query: string; link: string; reason: string; comment: string };
/** With what Coupang says about it now. */
export type FeaturedProduct = Featured & { product: CoupangProduct };

let ready: Promise<unknown> | undefined;

async function database() {
  const { DB } = await bindings();
  ready ??= DB.prepare(
    `CREATE TABLE IF NOT EXISTS top_picks (key INTEGER PRIMARY KEY, place TEXT NOT NULL, category TEXT NOT NULL, id TEXT NOT NULL,
     query TEXT NOT NULL, link TEXT NOT NULL, reason TEXT NOT NULL, comment TEXT NOT NULL, position INTEGER NOT NULL)`,
  ).run();
  try {
    await ready;
  } catch (error) {
    ready = undefined;
    throw error;
  }
  return DB;
}

/** The same place for every way of searching for it: 립 케어 and 립밤 추천 are both 립밤. */
export const placeOf = (word: string) => answeredKind(word) ?? kindOf(cleanQuery(word));

export async function listFeatured(): Promise<Featured[]> {
  const db = await database();
  return (await db.prepare('SELECT * FROM top_picks ORDER BY category, place != category, place, position').all<Featured>()).results;
}

/** Adds to the end of its place, or updates the product there already. False when the place is full. */
export async function addFeatured({ place, category, id, query, link, reason, comment }: Omit<Featured, 'key'>) {
  const db = await database();
  const same = id ? 'id = ?' : "id = '' AND link = ?";
  const updated = await db
    .prepare(`UPDATE top_picks SET category = ?, query = ?, link = ?, reason = ?, comment = ? WHERE place = ? AND ${same}`)
    .bind(category, query, link, reason, comment, place, id || link)
    .run();
  if (updated.meta.changes) return true;
  const { meta } = await db
    .prepare(
      `INSERT INTO top_picks (place, category, id, query, link, reason, comment, position)
       SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, COALESCE(MAX(position), 0) + 1 FROM top_picks WHERE place = ?1 HAVING COUNT(*) < ${MAX_PICKS}`,
    )
    .bind(place, category, id, query, link, reason, comment)
    .run();
  return meta.changes > 0;
}

export async function deleteFeatured(key: number) {
  await (await database()).prepare('DELETE FROM top_picks WHERE key = ?').bind(key).run();
}

export async function orderFeatured(place: string, keys: number[]) {
  const db = await database();
  const update = db.prepare('UPDATE top_picks SET position = ? WHERE key = ? AND place = ?');
  await db.batch(keys.map((key, i) => update.bind(i + 1, key, place)));
}

/** Coupang's current data, or just the admin's own words and link when it doesn't return the product. */
async function withProducts(items: Featured[]): Promise<FeaturedProduct[]> {
  const ids = items.map(({ id }) => id).filter(Boolean);
  const [links, products] = await Promise.all([
    ids.length ? coupangLinks(ids) : {} as Record<string, string>,
    Promise.all(items.map(async ({ id, query }) => (id ? (await coupangItem(query)).products.find(p => p.id === id) : undefined))),
  ]);
  return items.map((item, i) => {
    const { id, query, link, category } = item;
    const found = products[i] ?? { id, name: query, category, price: null, imageUrl: null, rocket: false, rank: null, url: null };
    // Coupang's API link surely earns the commission; a shared one does only when made in Partners.
    return { ...item, product: { ...found, url: links[id] ?? found.url ?? (link || `https://www.coupang.com/vp/products/${id}`) } };
  });
}

async function found(where: string, value: string, limit: number) {
  try {
    const db = await database();
    const { results } = await db.prepare(`SELECT * FROM top_picks WHERE ${where} LIMIT ${limit}`).bind(value).all<Featured>();
    return await withProducts(results);
  } catch (error) {
    console.error('[featured]', error);
    return [];
  }
}

/** The admin's picks for a search, first place first. */
export const featuredFor = (query: string) => found('place = ? ORDER BY position', placeOf(query), MAX_PICKS);

/** Each one costs a Coupang search. */
const SHOWN = 9;
/** The category's own picks, then the first of each of its kinds. */
export const featuredIn = ({ name }: Category) =>
  found(
    `category = ? AND (place = category OR position = (SELECT MIN(position) FROM top_picks other WHERE other.place = top_picks.place))
     ORDER BY place != category, place, position`,
    name,
    SHOWN,
  );
