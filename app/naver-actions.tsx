'use server';

import { cleanQuery } from '@/lib/query';
import { Brands } from './naver-brands';

/** An item's brands, asked for when it is picked: all items at once would take over a hundred calls to Naver. */
export async function brandsOf(query: string) {
  return <Brands query={cleanQuery(String(query))} />;
}
