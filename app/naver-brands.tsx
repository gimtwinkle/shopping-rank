import type { ReactNode } from 'react';
import Link from 'next/link';
import { naverBrands, naverPopular } from '@/lib/server/naver';
import { coupangTop } from '@/lib/server/popular';
import { unlistedFor } from '@/lib/unlisted';

export const Period = ({ from, to, children }: { from: string; to: string; children?: ReactNode }) => (
  <p className="disclosure">네이버 쇼핑 인사이트 {from} ~ {to} 기준이에요. {children} 판매량 순위는 아니에요.</p>
);

export const Failed = () => <p className="market-note">네이버 인기 데이터를 불러오지 못했어요. 잠시 후 다시 해 주세요.</p>;

function Ranking({ rows }: { rows: { name: string; score: number }[] }) {
  return (
    <ol className="naver-ranking">
      {rows.map(({ name, score }, i) => (
        <li key={name}>
          <b>{i + 1}</b>
          {/* Photos and prices are on Coupang's tab: Naver gives neither. */}
          <strong><Link href={{ pathname: '/', query: { q: name } }} prefetch={false}>{name} ›</Link></strong>
          <span>{score}점</span>
        </li>
      ))}
    </ol>
  );
}

/** The most clicked brands of what was searched for. */
export async function Brands({ query }: { query: string }) {
  const { products, error } = await coupangTop(query);
  const unlisted = products.length > 2 || error ? undefined : unlistedFor(query);
  if (unlisted) {
    const brands = await naverBrands(unlisted);
    if (!brands.length) return <Failed />;
    return (
      <>
        <p className="how">최근 7일 네이버 쇼핑에서 많이 클릭한 {unlisted.word} 브랜드예요.</p>
        <Ranking rows={brands.map(({ brand, score }) => ({ name: `${brand} ${query}`, score }))} />
        <p className="disclosure">1위를 100점으로 표시했어요. 판매량 순위는 아니에요.</p>
      </>
    );
  }
  const popular = await naverPopular(query, products);
  if (popular.status === 'empty') return <p className="market-note">네이버에서 브랜드끼리 비교할 만큼 클릭이 모이지 않았어요.</p>;
  if (popular.status !== 'ok') return <Failed />;
  const [rising] = popular.rising;
  return (
    <>
      <p className="how">
        {popular.basis
          ? `${popular.basis.type}만으로는 클릭이 적어, ${popular.basis.item} 전체에서 많이 클릭한 브랜드를 보여드려요.`
          : popular.byName
            ? '최근 7일 네이버 쇼핑에서 이름을 많이 찾은 브랜드 순서예요. 이 물건만의 순위는 아니에요.'
            : '최근 7일 네이버 쇼핑에서 많이 클릭한 브랜드예요.'}
      </p>
      <Ranking rows={popular.items.map(({ keyword, score }) => ({ name: keyword, score }))} />
      {rising && (
        <p className="rising-claim">🔥 {rising.keyword}: 지난 5일간 클릭이 <strong>{rising.growth.toLocaleString('ko-KR')}%</strong> 늘었어요</p>
      )}
      <Period from={popular.from} to={popular.to}>피카바이가 비교한 브랜드 안에서의 순위이고, 1위를 100점으로 표시했어요.</Period>
    </>
  );
}
