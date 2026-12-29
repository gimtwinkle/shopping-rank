'use client';

import { useEffect, useState } from 'react';
import type { CoupangProduct } from '@/lib/server/coupang';
import type { Pick } from '@/lib/server/picks';
import { GroupButtons } from './group-buttons';
import { ProductRow } from './product-row';

const STEP = 5;

/** Picks whose products load five at a time, as each one costs a Coupang search. */
export function PickList({ picks, initial }: { picks: (Pick & { rank: number })[]; initial: Record<string, CoupangProduct> }) {
  const [group, setGroup] = useState<string | null>(null);
  const [shown, setShown] = useState(STEP);
  const [products, setProducts] = useState(initial);
  const [failed, setFailed] = useState(false);

  const chosen = picks.filter(({ category }) => !group || category === group);
  const visible = chosen.slice(0, shown);
  const missing = visible.filter(({ id }) => !products[id]).slice(0, STEP).map(({ id }) => id).join(',');

  useEffect(() => {
    if (!missing || failed) return;
    const controller = new AbortController();
    fetch(`/api/picks?${new URLSearchParams({ ids: missing })}`, { signal: controller.signal })
      .then(response => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((found: Record<string, CoupangProduct>) => {
        setProducts(known => ({ ...known, ...found }));
        // Left out when a pick was removed after this page opened.
        if (missing.split(',').some(id => !found[id])) setFailed(true);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [missing, failed]);

  return (
    <>
      <GroupButtons
        groups={picks.map(({ category }) => category)}
        picked={group}
        onPick={name => {
          setGroup(name);
          setShown(STEP);
          setFailed(false);
        }}
      />
      <ol className="top-products">
        {visible.map(({ id, category, rank }) => products[id] && (
          <ProductRow key={id} rank={rank} product={products[id]} heading={category} />
        ))}
      </ol>
      {missing && !failed ? (
        <p className="market-note" role="status">상품을 불러오는 중…</p>
      ) : chosen.length > shown && (
        <button type="button" className="more" onClick={() => { setShown(count => count + STEP); setFailed(false); }}>
          더보기 ({shown}/{chosen.length})
        </button>
      )}
    </>
  );
}
