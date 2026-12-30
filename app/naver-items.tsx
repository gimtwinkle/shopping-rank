'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { brandsOf } from './naver-actions';

const SHOWN = 12;

type Item = { keyword: string; query: string };

/** A category's items in order of Naver clicks. Picking one shows its most clicked brands below. */
export function ItemList({ items }: { items: Item[] }) {
  const [picked, setPicked] = useState(items[0]);
  const [all, setAll] = useState(false);
  // Kept while the page is open, so going back to an item is instant. null means it failed.
  const [brands, setBrands] = useState<Record<string, ReactNode>>({});
  const { keyword, query } = picked;
  const found = brands[query];
  const wanted = found === undefined;
  const reload = () => setBrands(({ [query]: _, ...rest }) => rest);

  useEffect(() => {
    if (!wanted) return;
    // Shown even after moving on, as it is then ready for coming back.
    const show = (result: ReactNode) => setBrands(known => ({ ...known, [query]: result }));
    brandsOf(query).then(show, () => show(null));
  }, [wanted, query]);

  return (
    <>
      <div className="groups naver" role="group" aria-label="품목">
        {(all ? items : items.slice(0, SHOWN)).map(item => (
          <button key={item.keyword} type="button" aria-pressed={item.keyword === keyword} onClick={() => (item.keyword === keyword ? reload() : setPicked(item))}>{item.keyword}</button>
        ))}
        {!all && items.length > SHOWN && <button type="button" onClick={() => setAll(true)}>더보기</button>}
      </div>
      <h3 className="item-title">{keyword} 인기 브랜드</h3>
      {found === null ? (
        <>
          <p className="market-note" role="status">불러오지 못했어요.</p>
          <button type="button" className="more" onClick={reload}>다시 불러오기</button>
        </>
      ) : found ?? <p className="market-note" role="status">{keyword} 브랜드를 불러오는 중…</p>}
      <Link className="market-link" href={{ pathname: '/', query: { q: query, channel: 'naver' } }} prefetch={false}>{keyword} 피카바이픽 보기 →</Link>
    </>
  );
}
