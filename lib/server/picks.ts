import 'server-only';
import { bindings } from './cloudflare';
import type { CoupangProduct } from './coupang';
import { coupangItem } from './popular';

/**
 * A product the admin registered. Coupang's terms forbid storing its product data, so prices, photos
 * and links are looked up when shown: `query` is the name the admin searched with to find `id`.
 */
export type Pick = { id: string; query: string; category: string };

let ready: Promise<unknown> | undefined;

async function database() {
  const { DB } = await bindings();
  ready ??= DB.prepare(
    'CREATE TABLE IF NOT EXISTS picks (id TEXT PRIMARY KEY, query TEXT NOT NULL, category TEXT NOT NULL, position INTEGER NOT NULL)',
  ).run();
  try {
    await ready;
  } catch (error) {
    ready = undefined;
    throw error;
  }
  return DB;
}

/** By category, each in the admin's order. */
export async function listPicks(): Promise<Pick[]> {
  const db = await database();
  return (await db.prepare('SELECT id, query, category FROM picks ORDER BY category, position, id').all<Pick>()).results;
}

/** Adds to the end of its category. False when it was registered already. */
export async function addPick({ id, query, category }: Pick) {
  const db = await database();
  const { meta } = await db
    .prepare(
      `INSERT INTO picks (id, query, category, position)
       SELECT ?1, ?2, ?3, COALESCE(MAX(position), 0) + 1 FROM picks WHERE category = ?3
       ON CONFLICT (id) DO NOTHING`,
    )
    .bind(id, query, category)
    .run();
  return meta.changes > 0;
}

export async function deletePick(id: string) {
  await (await database()).prepare('DELETE FROM picks WHERE id = ?').bind(id).run();
}

export async function orderPicks(category: string, ids: string[]) {
  const db = await database();
  const update = db.prepare('UPDATE picks SET position = ? WHERE id = ? AND category = ?');
  await db.batch(ids.map((id, i) => update.bind(i + 1, id, category)));
}

/** Current Coupang data of each pick, or just its name and a plain link when Coupang doesn't return it. */
export async function pickProducts(picks: Pick[]): Promise<Record<string, CoupangProduct>> {
  const rows = await Promise.all(
    picks.map(async ({ id, query, category }) => {
      const { products } = await coupangItem(query);
      const product: CoupangProduct = products.find(p => p.id === id) ?? {
        id, name: query, category, price: null, imageUrl: null, rocket: false, rank: null,
        url: `https://www.coupang.com/vp/products/${id}`,
      };
      return [id, product] as const;
    }),
  );
  return Object.fromEntries(rows);
}
