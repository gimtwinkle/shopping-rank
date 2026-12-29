import { listPicks, pickProducts } from '@/lib/server/picks';

/** Coupang products for up to five registered picks. */
export async function GET(request: Request) {
  const ids = (new URL(request.url).searchParams.get('ids') ?? '').split(',');
  // Only registered ones, so this can't be used to spend Coupang calls on arbitrary searches.
  const picks = (await listPicks()).filter(({ id }) => ids.includes(id)).slice(0, 5);
  return Response.json(await pickProducts(picks));
}
