import Link from 'next/link';
import type { Product } from '../../fixtures/lip-balms';
import { won } from '../../lib/shopping';

const tips: Record<string, [string, string]> = {
  'rose-tint-4g': ['은은한 장밋빛이 도는 스틱이라 외출 중에도 가볍게 덧바르기 좋아요.', '진한 발색을 원한다면 아쉬울 수 있어요.'],
  'daily-moisture-4g': ['색과 향이 없어 입술이 건조할 때 수시로 바르기 좋아요.', '입술에 생기를 더하려면 틴트 타입이 좋아요.'],
  'daily-moisture-4g-duo': ['무향 립밤 두 개가 한 세트라 집과 가방에 하나씩 두기 좋아요.', '처음 써본다면 낱개로 먼저 확인해 보세요.'],
};

function Balm({ tone }: Pick<Product, 'tone'>) {
  return <svg className={`balm-art ${tone}`} viewBox="0 0 150 184" aria-hidden="true">
    <defs>
      <linearGradient id="case">
        <stop stopColor="#ce6870"/><stop offset=".2" stopColor="#ffb6b6"/>
        <stop offset=".35" stopColor="#ffdbd2"/><stop offset=".75" stopColor="#f79a9e"/><stop offset="1" stopColor="#c85b61"/>
      </linearGradient>
      <linearGradient id="metal">
        <stop stopColor="#ae7656"/><stop offset=".25" stopColor="#fff5dc"/><stop offset=".6" stopColor="#e6ad7f"/><stop offset=".8" stopColor="#fff7db"/><stop offset="1" stopColor="#9a5739"/>
      </linearGradient>
      <linearGradient id="stick">
        <stop stopColor={tone === 'rose' ? '#c73048' : '#deb98d'}/><stop offset=".33" stopColor={tone === 'rose' ? '#ff797d' : '#fff9ea'}/><stop offset="1" stopColor={tone === 'rose' ? '#b62543' : '#dfbc98'}/>
      </linearGradient>
    </defs>
    <circle cx="75" cy="94" r="67" fill="#fff" opacity=".52"/>
    <g transform="rotate(13 84 90)">
      <rect x="66" y="15" width="30" height="62" rx="14" fill="url(#stick)"/>
      <ellipse cx="81" cy="24" rx="13" ry="8" fill={tone === 'rose' ? '#ff9291' : '#fff7df'}/>
      <rect x="62" y="57" width="38" height="57" rx="4" fill="url(#metal)"/>
      <rect x="58" y="86" width="46" height="79" rx="6" fill="url(#case)"/>
      <path d="M58 94h46v4H58z" fill="url(#metal)"/>
      <text transform="translate(84 153) rotate(-90)" fill="#873030" fontSize="9" letterSpacing="1.5">LOWDAY</text>
    </g>
    <path fill="#ee9146" d="M30 36q0 14 12 14-12 0-12 14 0-14-12-14 12 0 12-14M126 101q0 10 9 10-9 0-9 10 0-10-9-10 9 0 9-10"/>
  </svg>;
}

export function PopularPick({ product, total }: { product: Product; total: number | null }) {
  const tip = tips[product.id];
  return <article className="pick">
    <header><span>✦ MD 추천</span><small>샘플 데이터</small></header>
    <Link className="pick-hero" href={`/products/${product.id}`}>
      <div>
        <p>{product.brand} · {product.option}</p>
        <h2>{product.name}</h2>
        <strong>{total === null ? '가격 미확인' : won(total)}</strong>
        <p>{total === null ? '배송비 확인 필요' : '배송비 포함 최저가'}</p>
      </div>
      <Balm tone={product.tone} />
    </Link>
    {tip && <div className="pick-note">
      <h3>추천 이유</h3>
      <p>{tip[0]}</p>
      <p>{tip[1]}</p>
    </div>}
    <Link className="pick-price" href={`/products/${product.id}`}>쇼핑몰별 가격 비교하기 <span aria-hidden="true">→</span></Link>
  </article>;
}
