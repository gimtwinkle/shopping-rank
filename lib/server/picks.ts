import 'server-only';
import { groupBest } from '@/lib/best-groups';
import { bindings } from './cloudflare';
import type { CoupangProduct } from './coupang';
import { coupangItem, coupangLinks } from './popular';

/**
 * A product the admin registered. Coupang's terms forbid storing its product data, so prices, photos
 * and links are looked up when shown: `query` is the name the admin searched with to find `id`.
 */
export type Pick = { id: string; query: string; category: string };
/** `group` is what it is ranked within: "뷰티 > 토너" for beauty, the category for the rest. */
export type GroupedPick = Pick & { group: string };

const BEAUTY = '뷰티';
/** Beauty kinds in the order they are used on the skin. Others follow. */
const KINDS = ['토너', '세럼', '크림', '로션', '미스트'].map(kind => `${BEAUTY} > ${kind}`);

function groupOf({ query, category }: Pick) {
  const kind = category === BEAUTY ? groupBest(1010, [query])?.[0] : null;
  return kind && kind !== '기타' ? `${category} > ${kind}` : category;
}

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

/** By group, each in the admin's order. */
export async function listPicks(): Promise<GroupedPick[]> {
  const db = await database();
  const { results } = await db.prepare('SELECT id, query, category FROM picks ORDER BY category, position, id').all<Pick>();
  const groups = new Map<string, GroupedPick[]>(KINDS.map(kind => [kind, []]));
  for (const pick of results) {
    const group = groupOf(pick);
    groups.set(group, [...(groups.get(group) ?? []), { ...pick, group }]);
  }
  return [...groups.values()].flat();
}

const SHOWN = 3;
/** Searches that mean one of the kinds. */
const KIND_OF: Record<string, string> = {
  스킨: '토너', 스킨토너: '토너', 앰플: '세럼', 에센스: '세럼', 수분크림: '크림', 얼굴크림: '크림', 페이스크림: '크림',
  에멀전: '로션', 에멀젼: '로션', 얼굴로션: '로션', 페이스로션: '로션', 페이스미스트: '미스트', 얼굴미스트: '미스트',
  립케어: '립밤', 보습립밤: '립밤', 입술보호제: '립밤',
};

/** The beauty kind a search asks for as a whole, or the search itself without spaces. */
export function kindOf(query: string) {
  const word = query.replace(/\s|추천|순위|인기/g, '');
  return KIND_OF[word] ?? word;
}

/** The leading picks for a search of a whole beauty kind. None for narrower searches, which they may not fit. */
export async function picksFor(query: string): Promise<GroupedPick[]> {
  const group = `${BEAUTY} > ${kindOf(query)}`;
  try {
    return (await listPicks()).filter(pick => pick.group === group).slice(0, SHOWN);
  } catch (error) {
    console.error('[picks]', error);
    return [];
  }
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

/** `ids` may be one group of the category: only the order within a group counts. */
export async function orderPicks(category: string, ids: string[]) {
  const db = await database();
  const update = db.prepare('UPDATE picks SET position = ? WHERE id = ? AND category = ?');
  await db.batch(ids.map((id, i) => update.bind(i + 1, id, category)));
}

/** Current Coupang data of each pick, or just its name and a link when Coupang doesn't return it. */
export async function pickProducts(picks: Pick[]): Promise<Record<string, CoupangProduct>> {
  const [links, ...rows] = await Promise.all([
    coupangLinks(picks.map(({ id }) => id)),
    ...picks.map(async ({ id, query, category }) => {
      const { products } = await coupangItem(query);
      const product: CoupangProduct = products.find(p => p.id === id) ?? {
        id, name: query, category, price: null, imageUrl: null, rocket: false, rank: null,
        url: `https://www.coupang.com/vp/products/${id}`,
      };
      return product;
    }),
  ]);
  return Object.fromEntries(rows.map(product => [product.id, { ...product, url: links[product.id] ?? product.url }]));
}
