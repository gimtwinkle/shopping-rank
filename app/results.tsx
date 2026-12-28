import { Suspense } from 'react';
import Link from 'next/link';
import { categoryByName, type Category } from '@/lib/categories';
import type { CoupangProduct } from '@/lib/server/coupang';
import { naverPopular, naverShoppingUrl, type NaverPopular as Popular } from '@/lib/server/naver';
import { coupangBest, coupangTop, uniqueProducts } from '@/lib/server/popular';

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

export async function Results({ query }: { query: string }) {
  const { products, error } = await coupangTop(query);
  const top = uniqueProducts(products, 5);
  // Started once, awaited by both the recommendation and the Naver list.
  const popular = naverPopular(query, products);
  const category = products.map(p => categoryByName(p.category)).find(Boolean);

  return (
    <>
      <section className="card recommend">
        <h2 className="market-title">피카바이의 추천은!</h2>
        <Suspense fallback={<p className="market-note" role="status">두 순위를 비교하는 중…</p>}>
          <Recommendation top={top} popular={popular} />
        </Suspense>
      </section>

      <Suspense fallback={null}>
        <Rising top={top} popular={popular} />
      </Suspense>

      <section className="card">
        <h2 className="market-title">쿠팡 인기 제품</h2>
        {top.length ? <TopProducts products={top} note="쿠팡 파트너스 검색 결과 순서예요. 쿠팡 사이트의 판매량순과는 달라요." /> : <p className="market-note">{error ?? '쿠팡에서 맞는 상품을 찾지 못했어요.'}</p>}
        <a
          className="market-link"
          href={`https://www.coupang.com/np/search?q=${encodeURIComponent(query)}&sorter=saleCountDesc`}
          target="_blank"
          rel="noopener noreferrer"
        >
          쿠팡에서 판매량순으로 보기 ↗
        </a>
        {category && (
          <Link className="market-link" href={{ pathname: '/', query: { c: category.id } }} prefetch={false}>
            쿠팡 {category.name} 베스트 보기 →
          </Link>
        )}
      </section>

      <section className="card">
        <h2 className="market-title">네이버 인기 제품</h2>
        <Suspense fallback={<p className="market-note" role="status">네이버 클릭 데이터를 확인하는 중…</p>}>
          <NaverPopular result={popular} />
        </Suspense>
        <a className="market-link" href={naverShoppingUrl(query)} target="_blank" rel="noopener noreferrer">
          네이버 쇼핑에서 ‘{query}’ 보기 ↗
        </a>
      </section>
    </>
  );
}

function ProductRow({ rank, product, heading, score, hideRocket }: { rank?: number; product: CoupangProduct; heading?: string; score?: number; hideRocket?: boolean }) {
  return (
    <li>
      <b>{rank ?? '↑'}</b>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {product.imageUrl ? <img src={product.imageUrl} alt="" referrerPolicy="no-referrer" /> : <span />}
      <div>
        {heading && (
          <p className="popular-keyword">
            <strong>{heading}</strong>
            {score !== undefined && <span>{score}점</span>}
          </p>
        )}
        <h3>{product.name}</h3>
        <p className="pick-price">
          {product.price != null ? won(product.price) : '가격 미확인'}
          {product.rocket && !hideRocket && <span className="pick-store">로켓배송</span>}
        </p>
        {product.url && (
          <a className="buy" href={product.url} target="_blank" rel="noopener noreferrer nofollow sponsored">
            구매하러 가기 ↗
          </a>
        )}
      </div>
    </li>
  );
}

export async function CategoryBest({ category }: { category: Category }) {
  const { products, error } = await coupangBest(category.id);
  const best = uniqueProducts(products, 10);
  return (
    <section className="card">
      <h2 className="market-title">쿠팡 {category.name} 베스트</h2>
      {best.length ? (
        <TopProducts products={best} note="쿠팡 파트너스의 카테고리별 베스트 상품이에요." />
      ) : (
        <p className="market-note">{error ?? '베스트 상품이 없어요.'}</p>
      )}
    </section>
  );
}

function TopProducts({ products, note }: { products: CoupangProduct[]; note: string }) {
  return (
    <>
      <ol className="top-products">
        {products.map((product, i) => (
          <ProductRow key={product.id} rank={i + 1} product={product} />
        ))}
      </ol>
      <p className="disclosure">
        {note} 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
      </p>
    </>
  );
}

/** In both lists, lowest rank sum wins; ties go to the better Naver rank. */
function pickRecommendation(top: CoupangProduct[], popular: Popular) {
  if (popular.status !== 'ok') return null;
  return popular.items
    .map(({ product }, i) => ({ product, naver: i + 1, coupang: top.findIndex(p => p.id === product.id) + 1 }))
    .filter(item => item.coupang > 0)
    .sort((a, b) => a.coupang + a.naver - (b.coupang + b.naver) || a.naver - b.naver)[0] ?? null;
}

async function Recommendation({ top, popular }: { top: CoupangProduct[]; popular: Promise<Popular> }) {
  const pick = pickRecommendation(top, await popular);
  if (!pick) return <p className="market-note">쿠팡과 네이버 순위에 함께 오른 제품이 없어서 이번엔 추천을 쉬어요.</p>;
  const { product, coupang, naver } = pick;
  return (
    <>
      <div className="recommend-body">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {product.imageUrl && <img src={product.imageUrl} alt="" referrerPolicy="no-referrer" />}
        <div>
          <p className="recommend-ranks">
            <span>쿠팡 {coupang}위</span>
            <span>네이버 {naver}위</span>
          </p>
          <h3>{product.name}</h3>
          <p className="pick-price">
            {product.price != null ? won(product.price) : '가격 미확인'}
            {product.rocket && <span className="pick-store">로켓배송</span>}
          </p>
        </div>
      </div>
      {product.url && (
        <a className="buy" href={product.url} target="_blank" rel="noopener noreferrer nofollow sponsored">
          구매하러 가기 ↗
        </a>
      )}
      <p className="disclosure">
        아래 두 순위에 모두 오른 제품 중 두 순위를 합쳐 가장 앞선 제품이에요. 네이버 순위는 브랜드 기준이에요. 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
      </p>
    </>
  );
}

/** Fastest-growing product other than the recommendation. Hidden when nothing surged. */
async function Rising({ top, popular }: { top: CoupangProduct[]; popular: Promise<Popular> }) {
  const result = await popular;
  if (result.status !== 'ok') return null;
  const recommended = pickRecommendation(top, result)?.product.id;
  const item = result.rising.find(({ product }) => product.id !== recommended);
  if (!item) return null;
  return (
    <section className="card">
      <h2 className="market-title">🔥 급상승</h2>
      <p className="rising-claim">
        지난 5일간 네이버 쇼핑 클릭이 <strong>{item.growth.toLocaleString('ko-KR')}%</strong> 급증했어요
      </p>
      <ol className="top-products">
        <ProductRow product={item.product} heading={item.keyword} />
      </ol>
      <p className="disclosure">
        ‘{item.keyword}’ 클릭량을 일주일 전 같은 요일과 비교했어요. 판매량은 아니에요. ({item.from} ~ {item.to}, 네이버 쇼핑 인사이트) 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
      </p>
    </section>
  );
}

async function NaverPopular({ result }: { result: Promise<Popular> }) {
  const popular = await result;
  if (popular.status !== 'ok') {
    return (
      <p className="market-note">
        {popular.status === 'empty' ? '비교할 만큼 클릭 데이터가 모이지 않은 물건이에요.' : '네이버 인기 데이터를 불러오지 못했어요.'}
      </p>
    );
  }
  return (
    <>
      <p className="market-note naver-note">순위는 네이버 쇼핑 인기 순위를 참고했고, 구매는 쿠팡으로 이어져요.</p>
      <ol className="top-products">
        {popular.items.map(({ keyword, score, product }, i) => (
          <ProductRow key={keyword} rank={i + 1} product={product} heading={keyword} score={score} hideRocket />
        ))}
      </ol>
      <p className="disclosure">
        쿠팡 상위 제품의 브랜드를 네이버 쇼핑 클릭량으로 비교했어요. 1위가 100점이에요. ({popular.from} ~ {popular.to}, 네이버 쇼핑 인사이트) 상품과 가격은 쿠팡 기준이에요. 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
      </p>
    </>
  );
}
