'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { CoupangProduct } from '@/lib/server/coupang';
import { GroupButtons } from './group-buttons';
import { ProductRow } from './product-row';

const STEP = 5;

export type NaverItem = { keyword: string; query: string; group: string; rank: number };
/** null means Coupang has no fitting product. */
export type ItemProducts = Record<string, CoupangProduct | null>;

/** Ranked items whose products load five at a time, as each one costs a Coupang search. */
export function NaverList({ categoryId, items, initial }: { categoryId: number; items: NaverItem[]; initial: ItemProducts }) {
  const [group, setGroup] = useState<string | null>(null);
  const [shown, setShown] = useState(STEP);
  const [products, setProducts] = useState(initial);
  const [failed, setFailed] = useState(false);

  const picked = items.filter(item => !group || item.group === group);
  const visible = picked.slice(0, shown);
  const missing = visible.filter(({ keyword }) => !(keyword in products)).map(({ keyword }) => keyword).join(',');

  useEffect(() => {
    if (!missing || failed) return;
    const controller = new AbortController();
    fetch(`/api/items?${new URLSearchParams({ c: String(categoryId), w: missing })}`, { signal: controller.signal })
      .then(response => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((found: ItemProducts) => {
        setProducts(known => ({ ...known, ...found }));
        // Left out when Coupang's call limit was reached.
        if (missing.split(',').some(word => !(word in found))) setFailed(true);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [missing, failed, categoryId]);

  return (
    <>
      <GroupButtons
        groups={items.map(item => item.group)}
        picked={group}
        onPick={name => {
          setGroup(name);
          setShown(STEP);
          setFailed(false);
        }}
      />
      <ol className="top-products">
        {visible.map(({ keyword, query, rank }) => {
          const product = products[keyword];
          return product && (
            <ProductRow
              key={keyword}
              rank={rank}
              product={product}
              heading={<Link href={{ pathname: '/', query: { q: query } }} prefetch={false}>{keyword} 더 보기 →</Link>}
              hideRocket
            />
          );
        })}
      </ol>
      {failed ? (
        <>
          <p className="market-note" role="status">지금 찾는 사람이 많아 일부 상품을 불러오지 못했어요. 1분쯤 뒤에 다시 눌러 주세요.</p>
          <button type="button" className="more" onClick={() => setFailed(false)}>다시 불러오기</button>
        </>
      ) : missing ? (
        <p className="market-note" role="status">상품을 불러오는 중…</p>
      ) : picked.length > shown && (
        <button type="button" className="more" onClick={() => setShown(count => count + STEP)}>
          더보기 ({shown}/{picked.length})
        </button>
      )}
    </>
  );
}
