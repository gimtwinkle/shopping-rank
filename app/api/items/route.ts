import { CATEGORIES } from '@/lib/categories';
import { itemWords } from '@/lib/naver-items';
import { itemProducts } from '@/lib/server/items';

/** Coupang products for up to five of a category's listed items. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const category = CATEGORIES.find(({ id }) => String(id) === params.get('c'));
  if (!category) return Response.json({ message: '없는 카테고리예요.' }, { status: 400 });
  const known = new Set(itemWords(category.id));
  // Only listed words, so this can't be used to spend Coupang calls on arbitrary searches.
  const words = [...new Set((params.get('w') ?? '').split(','))].filter(word => known.has(word)).slice(0, 5);
  return Response.json(await itemProducts(category.id, words));
}
