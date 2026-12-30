import 'server-only';
import { cache } from 'react';
import { groupBest, isKind } from '@/lib/best-groups';
import { belongsInBest, bestListOf, CATEGORIES, categoriesOf, type Category } from '@/lib/categories';
import { fitsChoice, itemFor } from '@/lib/guides';
import type { CoupangProduct } from './coupang';
import { coupangBest, uniqueProducts } from './popular';

/** A product's place in one category's best list, and among the searched goods there (0 when not one). */
export type Place = { category: Category; rank: number; among: number; of: number };
/** `products` are the searched goods found in the best lists, highest place first. */
export type Best = { item: string; products: CoupangProduct[]; places: Map<string, Place[]> };

export const flat = (text: string) => text.replace(/\s/g, '').toLowerCase();
// "마우스패드" is not a 마우스.
const ACCESSORY = /^(패드|케이스|커버|거치대|스트랩|리필|파우치|홀더|받침|필터|세정제|클리너)/;
const PEOPLE: Record<string, RegExp> = { 남자: /남자|남성|남녀/, 남성: /남자|남성|남녀/, 여자: /여자|여성|남녀/, 여성: /여자|여성|남녀/ };

/** Tells whether a product name is what was searched for. */
function matcher(query: string) {
  const chosen = itemFor(query);
  const item = chosen?.guide.item;
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const type = flat(`${chosen?.type?.name ?? ''}${chosen?.type?.search ?? ''}`);
  // With a guide its own patterns judge the item and type, leaving words such as a brand.
  const rest = chosen ? words.filter(word => !word.includes(flat(item!)) && !type.includes(word) && !flat(item!).includes(word)) : words;
  const last = chosen ? flat(item!) : words[words.length - 1];
  // "고양이 건식사료" is 고양이 사료 too, though the item's words are apart.
  const parts = chosen && !chosen.type && !chosen.guide.noun ? item!.toLowerCase().split(' ') : null;
  const kind = (chosen ? item! : query).trim().split(/\s+/).pop()!;
  return (category: Category, name: string) => {
    if (!isKind(category.id, kind, name)) return false;
    // A clock "(건전지 포함)" is not a 건전지.
    const text = flat(name.replace(/\([^)]*포함[^)]*\)/g, ' '));
    if (parts ? !parts.every(part => text.includes(part)) : chosen && !fitsChoice(chosen, name)) return false;
    // One letter, as in 배 or 김, turns up inside unrelated words.
    if (!rest.every(word => PEOPLE[word]?.test(text) ?? (word.length > 1 ? text.includes(word) : name.split(/[\s,()]+/).includes(word)))) return false;
    const at = text.indexOf(last);
    return at < 0 || !ACCESSORY.test(text.slice(at + last.length));
  };
}

type Listed = { category: Category; products: CoupangProduct[] };

async function listOf(category: Category, maxCalls?: number): Promise<Listed> {
  const { products } = await coupangBest(bestListOf(category.id), maxCalls);
  const unique = uniqueProducts(products, 100);
  // 생활용품 and 홈인테리어 share a list, so each counts places among its own goods.
  if (category.id !== 1014 && category.id !== 1015) return { category, products: unique };
  return { category, products: unique.filter(p => belongsInBest(category.id, p.category)).map((p, i) => ({ ...p, rank: i + 1 })) };
}

function placesIn(lists: Listed[], item: string, fits: (category: Category, product: CoupangProduct) => boolean): Best {
  const places: Best['places'] = new Map();
  const found: CoupangProduct[] = [];
  for (const { category, products } of lists) {
    const peers = products.filter(product => fits(category, product));
    found.push(...peers);
    for (const product of products) {
      if (product.rank === null) continue;
      const place = { category, rank: product.rank, among: peers.indexOf(product) + 1, of: peers.length };
      places.set(product.id, [...(places.get(product.id) ?? []), place].sort((a, b) => a.rank - b.rank));
    }
  }
  return { item, products: uniqueProducts(found.sort((a, b) => (a.rank ?? 101) - (b.rank ?? 101)), 100), places };
}

/** Categories the search results are in, most common first. A lone stray result doesn't count. */
export function searchedCategories(results: CoupangProduct[]) {
  const counts = new Map<Category, number>();
  for (const { category } of results) for (const c of categoriesOf(category)) counts.set(c, (counts.get(c) ?? 0) + 1);
  return [...counts].filter(([, count]) => count > 1 || results.length < 3).sort((a, b) => b[1] - a[1]).map(([category]) => category);
}

// Coupang fills this list with fresh food.
const UNUSABLE: Category['id'][] = [1024];
/** Every list costs a call, so looking through all of them gives way to searches when calls run low. */
const ALL_LISTS_CALLS = 30;

/** Finds the searched goods in Coupang's category best lists: the results' own categories, else all others. */
export const bestPlaces = cache(async (query: string, results: CoupangProduct[]): Promise<Best | null> => {
  const fits = matcher(query);
  const usable = (category: Category) => !UNUSABLE.includes(category.id);
  const own = searchedCategories(results).filter(usable);
  const lists = await Promise.all(own.map(category => listOf(category)));
  const best = placesIn(lists, query, (category, { name, category: kind }) => belongsInBest(category.id, kind) && fits(category, name));
  if (best.products.length || !results.length) return best;

  // Goods sometimes sit in another category's list. Same kind only: a toy 노트북 is not a 노트북.
  const kinds = new Set(results.map(({ category }) => category));
  const others = CATEGORIES.filter(category => usable(category) && category.id !== 1014 && !own.includes(category));
  const rest = await Promise.all(others.map(category => listOf(category, ALL_LISTS_CALLS)));
  return placesIn([...lists, ...rest], query, (list, { name, category }) => kinds.has(category) && fits(list, name));
});

/** The home page's extra: it stops first, leaving Coupang's calls for searches. */
const DEAL_CALLS = 15;

/** The deals found in Coupang's category best lists, highest place first, each with its place: "생활용품 > 세제 3위". */
export async function bestDeals(deals: CoupangProduct[]): Promise<{ deal: CoupangProduct; place: string }[]> {
  const usable = new Map(deals.map(({ id, category }) => [id, categoriesOf(category).filter(c => !UNUSABLE.includes(c.id))]));
  const lists = await Promise.all([...new Set([...usable.values()].flat())].map(category => listOf(category, DEAL_CALLS)));
  return deals.flatMap(deal => {
    const { id } = deal;
    const found = lists.flatMap(({ category, products }) => {
      const at = usable.get(id)!.includes(category) ? products.findIndex(p => p.id === id) : -1;
      if (at < 0) return [];
      const kinds = groupBest(category.id, products.map(p => p.name));
      const kind = kinds?.[at];
      return kind && kind !== '기타'
        ? [{ path: `${category.name} > ${kind}`, rank: kinds!.slice(0, at + 1).filter(k => k === kind).length }]
        : [{ path: category.name, rank: products[at].rank ?? at + 1 }];
    }).sort((a, b) => a.rank - b.rank)[0];
    return found ? [{ deal, place: `쿠팡 ${found.path} ${found.rank}위`, rank: found.rank }] : [];
  }).sort((a, b) => a.rank - b.rank);
}
