import { Suspense } from 'react';
import { balmRanking } from '../../lib/server/providers/naver';
import styles from './click-ranking.module.css';

async function Board() {
  const data = await balmRanking();
  if (!data) return <p>네이버 클릭 순위 데이터를 불러오지 못했어요.</p>;
  return <>
    <small>{data.from} ~ {data.to} · 전주 대비 순위 변동</small>
    <ol>{data.rows.map(({ keyword, rank, score, movement }) =>
      <li key={keyword}>
        <a href={`https://search.shopping.naver.com/search/all?query=${encodeURIComponent(keyword)}`} target="_blank" rel="noopener noreferrer">
          <b>{rank}</b>
          <strong>{keyword}</strong>
          <span className={movement > 0 ? styles.up : movement < 0 ? styles.down : undefined}
            aria-label={movement ? `${Math.abs(movement)}계단 ${movement > 0 ? '상승' : '하락'}` : '순위 유지'}>
            {movement ? `${movement > 0 ? '▲' : '▼'} ${Math.abs(movement)}` : '—'}
          </span>
          <strong>{score}점</strong>
        </a>
      </li>
    )}</ol>
    <small>선정한 브랜드 키워드 5개의 7일 클릭 지수 합계를 비교해 1위를 100점으로 환산했어요.</small>
  </>;
}

export function ClickRanking() {
  return <section className={styles.board}>
    <h2>립밤 클릭 인기 순위</h2>
    <small>네이버 쇼핑 인사이트 · 화장품/미용</small>
    <Suspense fallback={<p role="status">클릭 순위를 확인하고 있어요…</p>}><Board /></Suspense>
  </section>;
}
