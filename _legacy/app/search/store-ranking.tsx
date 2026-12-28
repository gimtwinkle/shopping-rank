import Link from 'next/link';
import { products } from '../../fixtures/lip-balms';

// Fictional ranks only. Never combine these with live Naver keyword scores.
const examples = [
  { id: 'rose-tint-4g', naver: 1, gmarket: 1 },
  { id: 'daily-moisture-4g', naver: 2, gmarket: 2 },
  { id: 'daily-moisture-4g-duo', naver: 3, gmarket: 3 },
];

const rows = examples.map(item => ({
  ...item,
  product: products.find(product => product.id === item.id)!,
  sum: item.naver + item.gmarket,
})).sort((a, b) => a.sum - b.sum);

export function StoreRanking() {
  return <section className="store-ranking">
    <h2>2사 합산 인기 순위 <small>예시 데이터</small></h2>
    <table aria-label="립밤 샘플 상품별 쇼핑몰 순위">
      <thead><tr><th scope="col">종합</th><th scope="col">립밤</th><th scope="col">네이버</th><th scope="col">G마켓</th></tr></thead>
      <tbody>{rows.map(({ product, naver, gmarket, sum }) =>
        <tr key={product.id}>
          <td>{rows.findIndex(row => row.sum === sum) + 1}</td>
          <th scope="row"><Link href={`/products/${product.id}`}>{product.name}</Link></th>
          <td>{naver}위</td><td>{gmarket}위</td>
        </tr>
      )}</tbody>
    </table>
    <p>두 쇼핑몰의 순위 합이 낮을수록 상위예요. 합이 같으면 공동 순위예요.</p>
  </section>;
}
