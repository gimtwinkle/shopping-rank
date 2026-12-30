import { Suspense } from 'react';
import Link from 'next/link';
import { itemProducts } from '@/lib/server/items';
import { MoreList } from './more-list';
import { ProductRow, won } from './product-row';
import { TypeGuide } from './type-guide';
import { groupBest } from '@/lib/best-groups';
import { belongsInBest, bestListOf, type Category } from '@/lib/categories';
import { fitsChoice, itemFor } from '@/lib/guides';
import { itemGroup, NAVER_ITEMS } from '@/lib/naver-items';
import { looksOutdated } from '@/lib/outdated';
import { unlistedFor } from '@/lib/unlisted';
import { bestDeals, bestPlaces, searchedCategories, type Best } from '@/lib/server/best-places';
import type { CoupangProduct } from '@/lib/server/coupang';
import { isAdmin } from '@/lib/server/admin';
import { pickProducts, picksFor, type Pick } from '@/lib/server/picks';
import { coupangBest, coupangDeals, coupangTop, uniqueProducts } from '@/lib/server/popular';

const DISCLOSURE = '이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.';

const coupangSearchUrl = (query: string) => `https://www.coupang.com/np/search?q=${encodeURIComponent(query)}`;

/** For goods Coupang sells but won't list to partners. Its own results are the only way on from here. */
function UnlistedResults({ query }: { query: string }) {
  return (
    <section className="card">
      <h2 className="market-title">쿠팡 {query}</h2>
      <p className="market-note">쿠팡이 이 상품은 목록을 제공하지 않아요. 쿠팡에서 바로 확인해 보세요.</p>
      <a className="buy buy-wide" href={coupangSearchUrl(query)} target="_blank" rel="noopener noreferrer">쿠팡에서 {query} 찾아보기 ↗</a>
    </section>
  );
}


const DEALS_SHOWN = 8;

/** Today's Coupang deals, those in its category best lists first. Hidden when they can't be loaded. */
export async function Deals() {
  const { products } = await coupangDeals();
  // Trips and tickets have names like "스위트 더블룸" that mean nothing on their own.
  const all = uniqueProducts(products.filter(p => !/투어|여행|티켓|쿠폰/.test(p.category ?? '')), 100);
  const best = await bestDeals(all);
  const listed = new Set(best.map(({ deal }) => deal.id));
  const rest = all.filter(({ id }) => !listed.has(id)).map(deal => ({ deal, place: null }));
  const deals = [...best, ...rest.slice(0, Math.max(0, DEALS_SHOWN - best.length))];
  if (!deals.length) return null;
  return (
    <section className="card">
      <h2 className="market-title">오늘의 특가</h2>
      <p className="market-note rank-note">쿠팡 골드박스 상품이에요. 카테고리 베스트에 있는 상품을 먼저 보여드려요. 매일 아침 7시 30분에 바뀌어요. 와우 회원이라면 눌러서 회원가도 확인해 보세요.</p>
      <ul className="deals">
        {deals.map(({ deal: { id, name, price, imageUrl, url }, place }) => (
          <li key={id}>
            <a href={url ?? undefined} target="_blank" rel="noopener noreferrer nofollow sponsored">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {imageUrl && <img src={imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" />}
              <h3>{name}</h3>
              <strong>{price != null ? won(price) : '가격 미확인'}</strong>
              {place && <span className="deal-place">{place}</span>}
            </a>
          </li>
        ))}
      </ul>
      <p className="disclosure">순위는 쿠팡 카테고리 베스트 100개 안에서의 순서예요. {DISCLOSURE}</p>
    </section>
  );
}

/** Coupang's results for a search, narrowed to the type it names. */
async function searched(query: string) {
  const { products, error } = await coupangTop(query);
  const chosen = itemFor(query);
  const type = chosen?.type;
  const fitting = type ? products.filter(product => fitsChoice(chosen, product.name)) : products;
  return {
    products,
    error,
    type,
    fits: fitting.length > 0,
    // Coupang mixes in other types. When no name states the type, show its results as they are.
    top: uniqueProducts(fitting.length ? fitting : products, 10),
    // Coupang now and then lists a stray product or two for goods it doesn't give to partners.
    unlisted: products.length > 2 || error ? undefined : unlistedFor(query),
  };
}

/** 피카바이's recommendation, above the channel tabs. Without `buy` it carries no purchase link, for Naver's tab. */
export async function Recommended({ query, buy }: { query: string; buy: boolean }) {
  const { products, top, unlisted } = await searched(query);
  if (unlisted) return null;
  return (
    <>
      <Recommendation query={query} top={top} best={bestPlaces(query, products)} picks={picksFor(query)} buy={buy} />
      <TypeGuide query={query} naver={!buy} />
    </>
  );
}

/** What Coupang's tab shows. */
export async function CoupangResults({ query }: { query: string }) {
  const { products, error, top, type, fits, unlisted } = await searched(query);
  if (unlisted) return <UnlistedResults query={query} />;
  const [category] = searchedCategories(products);
  const note =
    !type ? '쿠팡 파트너스 검색 결과예요. 판매량 순위는 아니에요.'
    : fits ? `쿠팡 파트너스 검색 결과에서 제품 이름을 보고 ${type.name} 제품만 골랐어요. 판매량 순위는 아니에요.`
    : `이름에 ${type.name} 표시가 있는 제품이 없어 쿠팡 파트너스 검색 결과를 그대로 보여드려요.`;
  return (
    <>
      <section className="card">
        {top.length ? (
          <CoupangList query={query} products={top} note={note} best={bestPlaces(query, products)} />
        ) : (
          <>
            <h2 className="market-title">쿠팡 {query} 검색 결과</h2>
            <p className="market-note">{error ?? '쿠팡에서 맞는 상품을 찾지 못했어요.'}</p>
          </>
        )}
        {category && (
          <Link className="market-link" href={{ pathname: '/', query: { c: category.id } }} prefetch={false}>
            쿠팡 {category.name} 베스트 보기 →
          </Link>
        )}
      </section>
    </>
  );
}

/** Where Naver's tab sends people to buy: that tab may not hold a purchase link itself. */
const ToPurchase = ({ query }: { query: string }) => (
  <Link className="buy" href={{ pathname: '/', query: { q: query } }} prefetch={false}>쿠팡 탭에서 구매하기 →</Link>
);

const bestRank = (best: Best | null, product: CoupangProduct) => best?.places.get(product.id)?.[0].rank ?? null;

/** The product's place among the searched goods in Coupang's best list. */
function Place({ best, product }: { best: Best | null; product: CoupangProduct }) {
  // Coupang gives no smaller categories, so count the searched goods within its list.
  const counted = best?.places.get(product.id)?.find(({ among }) => among > 0);
  return counted && <p className="places"><span className="best">쿠팡 {counted.category.name} &gt; {best!.item} {counted.among}위</span></p>;
}

const BEST_NOTE = '쿠팡 베스트 순위는 쿠팡 파트너스가 주는 카테고리 베스트 목록에서 같은 물건끼리 피카바이가 순서대로 센 거예요. 쿠팡이 정한 소분류 순위나 판매량 순위는 아니에요.';

export function CategoryBest({ category }: { category: Category }) {
  return (
    <section className="card">
      <h2 className="market-title">{category.name} 베스트</h2>
      <p className="market-note rank-note">쿠팡에서 이 카테고리의 상품을 모아 보여드려요.</p>
      <CoupangBest category={category} />
    </section>
  );
}

const MIN_BEST = 5;
// Coupang searches spent on a category without a usable list.
const MAX_ITEMS = 8;

async function CoupangBest({ category }: { category: Category }) {
  const { products, error } = await coupangBest(bestListOf(category.id));
  const best = uniqueProducts(products.filter(product => belongsInBest(category.id, product.category)), 100);
  if (best.length >= MIN_BEST) {
    return (
      <>
        {/* Above the list, which grows as people scroll. */}
        <p className="disclosure best-note">
          쿠팡 파트너스가 제공하는 베스트 목록에서 이 카테고리 상품 {best.length}개를 골랐어요. 상세 분류는 상품 이름을 보고 피카바이가 나눴어요. 판매량 순위는 아니에요.
        </p>
        <MoreList key={category.id} groups={groupBest(category.id, best.map(({ name }) => name))}>
          {best.map(product => <ProductRow key={product.id} product={product} />)}
        </MoreList>
      </>
    );
  }
  if (error) return <p className="market-note">{error}</p>;
  // Coupang fills some lists with other goods, such as 헬스/건강식품 with fresh food.
  const words = Object.values(NAVER_ITEMS[category.id].groups).map(group => group.split(' ')[0]).slice(0, MAX_ITEMS);
  const found = await itemProducts(category.id, words);
  const picked = uniqueProducts(Object.values(found).filter(product => product !== null), MAX_ITEMS);
  const groups = picked.map(({ id }) => itemGroup(category.id, words.find(word => found[word]?.id === id)!));
  if (!picked.length) return <p className="market-note">베스트 상품이 없어요.</p>;
  return (
    <>
      <p className="disclosure best-note">
        쿠팡이 이 카테고리의 베스트 목록을 제대로 주지 않아, 주요 품목을 하나씩 검색한 결과를 모았어요. 판매량 순위는 아니에요.
      </p>
      <MoreList key={category.id} groups={groups}>
        {picked.map(product => <ProductRow key={product.id} product={product} />)}
      </MoreList>
    </>
  );
}

/** The searched goods found in Coupang's category best lists, or the search results when there are none. */
async function CoupangList({ query, products, note, best }: { query: string; products: CoupangProduct[]; note: string; best: Promise<Best | null> }) {
  const places = await best;
  const found = places?.products ?? [];
  if (!found.length) {
    return (
      <>
        <h2 className="market-title">쿠팡 {query} 검색 결과</h2>
        <p className="market-note rank-note">지금 쿠팡 카테고리 베스트에는 {query} 상품이 없어 검색 결과를 보여드려요.</p>
        <TopProducts products={products} note={note} />
      </>
    );
  }
  return (
    <>
      <h2 className="market-title">쿠팡 베스트에 있는 {query}</h2>
      <p className="market-note rank-note">쿠팡 카테고리 베스트 상품 중 {query} {found.length}개를 순위대로 보여드려요.</p>
      <MoreList step={10}>
        {found.map(product => (
          <ProductRow key={product.id} product={product} places={<Place best={places} product={product} />} />
        ))}
      </MoreList>
      <p className="disclosure">{BEST_NOTE}</p>
    </>
  );
}

function TopProducts({ products, note }: { products: CoupangProduct[]; note: string }) {
  return (
    <>
      <ul className="top-products unranked">
        {products.map(product => (
          <ProductRow key={product.id} product={product} />
        ))}
      </ul>
      <p className="disclosure">
        {note}
      </p>
    </>
  );
}

/** The highest in Coupang's best list, else first in its results, that isn't outdated. */
const pickRecommendation = (top: CoupangProduct[], best: Best | null) =>
  best?.products.find(p => !looksOutdated(p.name)) ?? top.find(p => !looksOutdated(p.name)) ?? top[0] ?? null;

/** The admin's leading picks of the searched kind, in the admin's order. */
async function PickedProducts({ query, picks, buy }: { query: string; picks: Pick[]; buy: boolean }) {
  const [products, admin] = await Promise.all([pickProducts(picks), isAdmin()]);
  return (
    <section className="card recommend">
      <h2 className="market-title">피카바이의 추천은!</h2>
      <p className="market-note rank-note">여러 쇼핑몰의 인기를 참고해 피카바이가 고른 {query} 순위예요.</p>
      <ol className="top-products">
        {picks.map(({ id }, i) => <ProductRow key={id} rank={i + 1} product={products[id]} buy={buy} />)}
      </ol>
      {!buy && <ToPurchase query={query} />}
      {admin && <Link className="market-link" href="/admin" prefetch={false}>순위 바꾸기</Link>}
      <p className="disclosure">판매량 순위는 아니에요. {buy && DISCLOSURE}</p>
    </section>
  );
}

async function Recommendation({ query, top, best, picks, buy }: { query: string; top: CoupangProduct[]; best: Promise<Best | null>; picks: Promise<Pick[]>; buy: boolean }) {
  const picked = await picks;
  if (picked.length) return <PickedProducts query={query} picks={picked} buy={buy} />;
  const places = await best;
  const product = pickRecommendation(top, places);
  if (!product) return null;
  return (
    <section className="card recommend">
      <h2 className="market-title">피카바이의 추천은!</h2>
      <div className="recommend-body">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {product.imageUrl && <img src={product.imageUrl} alt="" referrerPolicy="no-referrer" />}
        <div>
          <Place best={places} product={product} />
          <h3>{product.name}</h3>
          <p className="pick-price">
            {product.price != null ? won(product.price) : '가격 미확인'}
            {product.rocket && <span className="pick-store">로켓배송</span>}
          </p>
        </div>
      </div>
      <p className="beta-reason">
        {bestRank(places, product) ? `쿠팡 카테고리 베스트에 있는 ${query} 중에서 순위가 앞서요.` : '쿠팡 검색 결과에서 앞에 나온 상품이에요.'}
      </p>
      {!buy ? <ToPurchase query={query} /> : product.url && (
        <a className="buy" href={product.url} target="_blank" rel="noopener noreferrer nofollow sponsored">
          쿠팡에서 구매하기 ↗
        </a>
      )}
      <p className="disclosure">
        쿠팡 {bestRank(places, product) ? '카테고리 베스트' : '검색 결과'}에서 골랐어요. {bestRank(places, product) && BEST_NOTE} {buy && DISCLOSURE}
      </p>
    </section>
  );
}
