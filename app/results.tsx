import { Suspense, type ReactNode } from 'react';
import Link from 'next/link';
import { itemProducts } from '@/lib/server/items';
import { MoreList } from './more-list';
import { NaverList } from './naver-list';
import { ProductRow, won } from './product-row';
import { groupBest } from '@/lib/best-groups';
import { belongsInBest, bestListOf, type Category } from '@/lib/categories';
import { fitsChoice, guideFor, itemFor, type Guide } from '@/lib/guides';
import { itemGroup, NAVER_ITEMS } from '@/lib/naver-items';
import { looksOutdated } from '@/lib/outdated';
import { unlistedFor, type Unlisted } from '@/lib/unlisted';
import { bestDeals, bestPlaces, flat, searchedCategories, type Best } from '@/lib/server/best-places';
import type { CoupangProduct } from '@/lib/server/coupang';
import { naverBrands, naverItems, naverPopular, type NaverPopular as Popular } from '@/lib/server/naver';
import { isAdmin } from '@/lib/server/admin';
import { pickProducts, picksFor, type Pick } from '@/lib/server/picks';
import { coupangBest, coupangDeals, coupangItem, coupangTop, uniqueProducts } from '@/lib/server/popular';


const DISCLOSURE = '이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.';

const coupangSearchUrl = (query: string) => `https://www.coupang.com/np/search?q=${encodeURIComponent(query)}`;

/** For goods Coupang sells but won't list to partners: links to its own results instead of products. */
function UnlistedResults({ query, unlisted, moreUrl }: { query: string; unlisted: Unlisted; moreUrl: string | null }) {
  // A search that already names a brand only needs the link.
  const named = unlisted.brands.split(' ').some(brand => query.includes(brand));
  return (
    <>
      {!named && (
        <Suspense
          fallback={
            <section className="card">
              <h2 className="market-title">네이버 {query} 인기 브랜드</h2>
              <p className="market-note" role="status">네이버 클릭 데이터를 확인하는 중…</p>
            </section>
          }
        >
          <BrandLinks query={query} unlisted={unlisted} />
        </Suspense>
      )}
      <section className="card">
        <h2 className="market-title">쿠팡 {query}</h2>
        <p className="market-note">쿠팡이 이 상품은 목록을 제공하지 않아요. 쿠팡에서 바로 확인해 보세요.</p>
        <a className="buy buy-wide" href={moreUrl ?? coupangSearchUrl(query)} target="_blank" rel="noopener noreferrer nofollow sponsored">
          쿠팡에서 {query} 보기 ↗
        </a>
        <p className="disclosure">{DISCLOSURE}</p>
      </section>
    </>
  );
}

async function BrandLinks({ query, unlisted }: { query: string; unlisted: Unlisted }) {
  const brands = await naverBrands(unlisted);
  if (!brands.length) return null;
  const rows = await Promise.all(
    brands.map(async ({ brand, score }) => {
      const search = `${brand} ${query}`;
      return { search, score, url: (await coupangItem(search)).moreUrl ?? coupangSearchUrl(search) };
    }),
  );
  return (
    <section className="card">
      <h2 className="market-title">네이버 {query} 인기 브랜드</h2>
      <p className="how">최근 7일 네이버 쇼핑에서 많이 클릭한 {unlisted.word} 브랜드예요.</p>
      <ol className="brand-links">
        {rows.map(({ search, score, url }, i) => (
          <li key={search}>
            <b>{i + 1}</b>
            <strong>{search}</strong>
            <span>{score}점</span>
            <a className="buy" href={url} target="_blank" rel="noopener noreferrer nofollow sponsored">쿠팡에서 보기 ↗</a>
          </li>
        ))}
      </ol>
      <p className="disclosure">1위를 100점으로 표시했어요. {DISCLOSURE}</p>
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
      <p className="market-note rank-note">쿠팡 골드박스 상품이에요. 카테고리 베스트에 있는 상품을 먼저 보여드려요. 매일 아침 7시 30분에 바뀌어요. 와우 회원 할인가가 따로 있을 수 있으니 쿠팡에서 확인해 주세요.</p>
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

export async function Results({ query }: { query: string }) {
  const { products, moreUrl, error } = await coupangTop(query);
  // Coupang now and then lists a stray product or two for these.
  const unlisted = products.length > 2 || error ? undefined : unlistedFor(query);
  if (unlisted) return <UnlistedResults query={query} unlisted={unlisted} moreUrl={moreUrl} />;
  const chosen = itemFor(query);
  const type = chosen?.type;
  const fitting = chosen?.type ? products.filter(product => fitsChoice(chosen, product.name)) : products;
  // Coupang mixes in other types. When no name states the type, show its results as they are.
  const listed = fitting.length ? fitting : products;
  const top = uniqueProducts(listed, 5);
  // Compared deeper than the five shown, so more Naver favourites can be matched.
  const compared = uniqueProducts(listed, 10);
  // Started once, awaited by both the recommendation and the Naver list.
  const [category] = searchedCategories(products);
  const best = bestPlaces(query, products);
  const popular = preferBest(naverPopular(query, products), best, query);
  const picks = picksFor(query);
  const guide = guideFor(query);
  const note =
    !type ? '쿠팡 파트너스 검색 결과예요. 판매량 순위는 아니에요.'
    : fitting.length ? `쿠팡 파트너스 검색 결과에서 제품 이름을 보고 ${type.name} 제품만 골랐어요. 판매량 순위는 아니에요.`
    : `이름에 ${type.name} 표시가 있는 제품이 없어 쿠팡 파트너스 검색 결과를 그대로 보여드려요.`;

  return (
    <>
      <Suspense
        fallback={
          <section className="card recommend">
            <h2 className="market-title">피카바이의 추천은!</h2>
            <p className="market-note" role="status">추천 제품을 고르는 중…</p>
          </section>
        }
      >
        <Recommendation query={query} top={compared} popular={popular} best={best} picks={picks} />
      </Suspense>

      {guide && <TypeGuide guide={guide} />}

      <Suspense fallback={null}>
        <Rising top={compared} popular={popular} best={best} picks={picks} />
      </Suspense>

      <Suspense
        fallback={
          <section className="card">
            <h2 className="market-title">네이버 {query} 인기 제품</h2>
            <p className="market-note" role="status">네이버 클릭 데이터를 확인하는 중…</p>
          </section>
        }
      >
        <NaverPopular query={query} result={popular} best={best} />
      </Suspense>

      <section className="card">
        {top.length ? (
          <Suspense
            fallback={
              <>
                <h2 className="market-title">쿠팡 {query}</h2>
                <p className="market-note" role="status">쿠팡 카테고리 베스트에서 찾는 중…</p>
              </>
            }
          >
            <CoupangList query={query} products={compared} note={note} popular={popular} best={best} />
          </Suspense>
        ) : (
          <>
            <h2 className="market-title">쿠팡 {query} 검색 결과</h2>
            <p className="market-note">{error ?? '쿠팡에서 맞는 상품을 찾지 못했어요.'}</p>
          </>
        )}
        <a
          className={top.length ? 'market-link' : 'buy buy-wide'}
          href={moreUrl ?? coupangSearchUrl(query)}
          target="_blank"
          rel="noopener noreferrer nofollow sponsored"
        >
          쿠팡에서 더 보기 ↗
        </a>
        {!top.length && moreUrl && <p className="disclosure">{DISCLOSURE}</p>}
        {category && (
          <Link className="market-link" href={{ pathname: '/', query: { c: category.id, channel: 'coupang' } }} prefetch={false}>
            쿠팡 {category.name} 베스트 보기 →
          </Link>
        )}
      </section>
    </>
  );
}

/** What each type of the item is like; picking one searches for it. */
function TypeGuide({ guide }: { guide: Guide }) {
  return (
    <section className="card">
      <h2 className="market-title">{guide.item}, 어떤 걸 살까?</h2>
      <ul className="type-guide">
        {guide.types.map(({ name, pro, con, search }) => (
          <li key={name}>
            <Link href={{ pathname: '/', query: { q: search ?? `${name} ${guide.item}` } }} prefetch={false}>
              <strong>{name}</strong>
              <span>
                <span><em>장점</em>{pro}</span>
                <span className="con"><em>단점</em>{con}</span>
              </span>
              <b aria-hidden>›</b>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

const bestRank = (best: Best | null, product: CoupangProduct) => best?.places.get(product.id)?.[0].rank ?? null;

/** Shows each Naver brand's product from Coupang's best list where the list has one. */
async function preferBest(
  result: Promise<Popular>, places: Promise<Best | null>, query: string,
): Promise<Popular> {
  const [popular, best] = await Promise.all([result, places]);
  if (popular.status !== 'ok' || !best) return popular;
  const item = popular.basis?.item ?? query;
  const used = new Set(popular.items.map(({ product }) => product.id));
  const items = popular.items.map(entry => {
    const brand = flat(entry.keyword.slice(0, -item.length - 1));
    if (brand.length < 2 || bestRank(best, entry.product)) return entry;
    const product = best.products.find(({ id, name }) =>
      !used.has(id) && flat(name).includes(brand) && !looksOutdated(name));
    if (!product) return entry;
    used.add(product.id);
    return { ...entry, product };
  });
  return { ...popular, items };
}

/** Where the numbers stand: the brand among this item's clicks, and the product in Coupang's best list. */
function Places({ path, naver, best, product, children }: { path: string | null; naver: number; best: Best | null; product: CoupangProduct; children?: ReactNode }) {
  // Coupang gives no smaller categories, so count the searched goods within its list.
  const counted = best?.places.get(product.id)?.find(({ among }) => among > 0);
  if (!path && !counted && !children) return null;
  return (
    <p className="places">
      {path && <span>네이버 {path} {naver}위</span>}
      {counted
        ? <span className="best">쿠팡 {counted.category.name} &gt; {best!.item} {counted.among}위</span>
        : children}
    </p>
  );
}

/** "화장품/미용 > 립밤", or null when brands were ranked by their name alone rather than within the item. */
const pathOf = (popular: Popular, query: string) =>
  popular.status !== 'ok' || popular.byName ? null : [popular.category, popular.basis?.item ?? query].filter(Boolean).join(' > ');

const BEST_NOTE = '쿠팡 베스트 순위는 쿠팡 파트너스가 주는 카테고리 베스트 목록에서 같은 물건끼리 피카바이가 순서대로 센 거예요. 쿠팡이 정한 소분류 순위나 판매량 순위는 아니에요.';

export function CategoryBest({ category, market }: { category: Category; market: 'coupang' | 'naver' }) {
  return (
    <section className="card">
      <h2 className="market-title">{category.name} 베스트</h2>
      <p className="market-note rank-note">
        {market === 'naver' ? '네이버는 최근 7일 클릭이 많은 품목순으로 보여드려요.' : '쿠팡에서 이 카테고리의 상품을 모아 보여드려요.'}
      </p>
      {market === 'naver' ? <NaverItems category={category} /> : <CoupangBest category={category} />}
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
          쿠팡 파트너스가 제공하는 베스트 목록에서 이 카테고리 상품 {best.length}개를 골랐어요. 상세 분류는 상품 이름을 보고 피카바이가 나눴어요. 판매량 순위는 아니에요. {DISCLOSURE}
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
        쿠팡이 이 카테고리의 베스트 목록을 제대로 주지 않아, 주요 품목을 하나씩 검색한 결과를 모았어요. 판매량 순위는 아니에요. {DISCLOSURE}
      </p>
      <MoreList key={category.id} groups={groups}>
        {picked.map(product => <ProductRow key={product.id} product={product} />)}
      </MoreList>
    </>
  );
}

/** Items ordered by Naver clicks, each with its first fitting Coupang product. */
async function NaverItems({ category }: { category: Category }) {
  const result = await naverItems(category.id);
  if (result.status !== 'ok') return <p className="market-note">네이버 인기 데이터를 불러오지 못했어요.</p>;
  const { prefix = '' } = NAVER_ITEMS[category.id];
  const items = result.keywords.map((keyword, i) => ({ keyword, query: prefix + keyword, group: itemGroup(category.id, keyword), rank: i + 1 }));
  const initial = await itemProducts(category.id, result.keywords.slice(0, 5));
  return (
    <>
      <p className="disclosure best-note">
        피카바이가 고른 주요 품목 {items.length}개를 네이버 쇼핑 클릭량으로 비교했어요. ({result.from} ~ {result.to}, 네이버 쇼핑 인사이트) 제품은 쿠팡 파트너스 검색 결과에서 품목과 맞는 상품을 앞에서부터 고른 것으로, 판매량 순위는 아니에요. {DISCLOSURE}
      </p>
      <NaverList key={category.id} categoryId={category.id} items={items} initial={initial} />
    </>
  );
}

/** The searched goods found in Coupang's category best lists, or the search results when there are none. */
async function CoupangList({ query, products, note, popular, best }: { query: string; products: CoupangProduct[]; note: string; popular: Promise<Popular>; best: Promise<Best | null> }) {
  const places = await best;
  const found = places?.products ?? [];
  if (!found.length) {
    const shown = (await popular).status === 'ok' ? 5 : 10;
    return (
      <>
        <h2 className="market-title">쿠팡 {query} 검색 결과</h2>
        <p className="market-note rank-note">지금 쿠팡 카테고리 베스트에는 {query} 상품이 없어 검색 결과를 보여드려요.</p>
        <TopProducts products={products.slice(0, shown)} note={note} />
      </>
    );
  }
  return (
    <>
      <h2 className="market-title">쿠팡 베스트에 있는 {query}</h2>
      <p className="market-note rank-note">쿠팡 카테고리 베스트 상품 중 {query} {found.length}개를 순위대로 보여드려요.</p>
      <MoreList step={10}>
        {found.map(product => (
          <ProductRow key={product.id} product={product} places={<Places path={null} naver={0} best={places} product={product} />} />
        ))}
      </MoreList>
      <p className="disclosure">{BEST_NOTE} {DISCLOSURE}</p>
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
        {note} 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
      </p>
    </>
  );
}

/**
 * Among Naver's five, the highest that is in Coupang's best list, else the lowest rank sum of those
 * Coupang's results also hold, else Naver's first.
 * Without Naver data, Coupang's first that isn't outdated.
 * Naver only ranks brands, so Coupang's place keeps a top brand's outdated product from winning.
 */
function pickRecommendation(top: CoupangProduct[], popular: Popular, best: Best | null) {
  if (popular.status !== 'ok') {
    const product = best?.products.find(p => !looksOutdated(p.name)) ?? top.find(p => !looksOutdated(p.name)) ?? top[0];
    return product ? { product, naver: 0, coupang: top.indexOf(product) + 1 } : null;
  }
  const items = popular.items.map(({ product, rank }) => ({
    product,
    naver: rank,
    coupang: top.findIndex(p => p.id === product.id) + 1,
  }));
  const inBest = items.find(({ product }) => bestRank(best, product) && !looksOutdated(product.name));
  if (inBest) return inBest;
  const both = items.filter(item => item.coupang > 0);
  return both.sort((a, b) => a.naver + a.coupang - (b.naver + b.coupang) || a.naver - b.naver)[0] ?? items[0] ?? null;
}

/** The admin's leading picks of the searched kind, in the admin's order. */
async function PickedProducts({ query, picks }: { query: string; picks: Pick[] }) {
  const [products, admin] = await Promise.all([pickProducts(picks), isAdmin()]);
  return (
    <section className="card recommend">
      <h2 className="market-title">피카바이의 추천은!</h2>
      <p className="market-note rank-note">여러 쇼핑몰의 인기를 참고해 피카바이가 고른 {query} 순위예요.</p>
      <ol className="top-products">
        {picks.map(({ id }, i) => <ProductRow key={id} rank={i + 1} product={products[id]} />)}
      </ol>
      {admin && <Link className="market-link" href="/admin" prefetch={false}>순위 바꾸기</Link>}
      <p className="disclosure">판매량 순위는 아니에요. {DISCLOSURE}</p>
    </section>
  );
}

type RecommendationProps = { top: CoupangProduct[]; popular: Promise<Popular>; best: Promise<Best | null>; picks: Promise<Pick[]> };

async function Recommendation({ query, top, popular, best, picks }: RecommendationProps & { query: string }) {
  const picked = await picks;
  if (picked.length) return <PickedProducts query={query} picks={picked} />;
  const [result, places] = await Promise.all([popular, best]);
  const pick = pickRecommendation(top, result, places);
  if (!pick) return null;
  const { product, coupang, naver } = pick;
  return (
    <section className="card recommend">
      <h2 className="market-title">피카바이의 추천은!</h2>
      <div className="recommend-body">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {product.imageUrl && <img src={product.imageUrl} alt="" referrerPolicy="no-referrer" />}
        <div>
          <Places path={naver > 0 ? pathOf(result, query) : null} naver={naver} best={places} product={product}>
            {naver > 0 && coupang > 0 && <span>쿠팡 검색 결과에도 있어요</span>}
          </Places>
          <h3>{product.name}</h3>
          <p className="pick-price">
            {product.price != null ? won(product.price) : '가격 미확인'}
            {product.rocket && <span className="pick-store">로켓배송</span>}
          </p>
        </div>
      </div>
      {product.url && (
        <a className="buy" href={product.url} target="_blank" rel="noopener noreferrer nofollow sponsored">
          쿠팡에서 구매하기 ↗
        </a>
      )}
      <p className="disclosure">
        {naver > 0
          ? `${bestRank(places, product) ? '네이버 인기 브랜드 중 쿠팡 베스트에도 있는 제품이에요.' : '네이버 인기 순위를 우선으로 골랐어요.'} 네이버 순위는 브랜드 기준이에요.`
          : `네이버에서 브랜드별로 비교할 클릭이 적어 쿠팡 ${bestRank(places, product) ? '카테고리 베스트' : '검색 결과'}에서 골랐어요.`} {bestRank(places, product) && BEST_NOTE} 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
      </p>
    </section>
  );
}

/** Fastest-growing product other than the recommendation. Hidden when nothing surged. */
async function Rising({ top, popular, best, picks }: RecommendationProps) {
  const [result, places, picked] = await Promise.all([popular, best, picks]);
  if (result.status !== 'ok') return null;
  const recommended = picked.length ? picked.map(({ id }) => id) : [pickRecommendation(top, result, places)?.product.id];
  const item = result.rising.find(({ product }) => !recommended.includes(product.id));
  if (!item) return null;
  return (
    <section className="card">
      <h2 className="market-title">🔥 급상승</h2>
      <p className="rising-claim">
        지난 5일간 네이버 쇼핑 클릭이 <strong>{item.growth.toLocaleString('ko-KR')}%</strong> 급증했어요
      </p>
      <ol className="top-products">
        <ProductRow rank="↑" product={item.product} heading={item.keyword} />
      </ol>
      <p className="disclosure">
        ‘{item.keyword}’ 클릭량을 일주일 전 같은 요일과 비교했어요. 판매량은 아니에요. ({item.from} ~ {item.to}, 네이버 쇼핑 인사이트) 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
      </p>
    </section>
  );
}

/** Hidden without data: Coupang's list then grows to ten and leads the page. */
async function NaverPopular({ query, result, best }: { query: string; result: Promise<Popular>; best: Promise<Best | null> }) {
  const [popular, places] = await Promise.all([result, best]);
  if (popular.status !== 'ok') return null;
  const path = pathOf(popular, query);
  return (
    <section className="card">
      <h2 className="market-title">네이버 {query} 인기 제품</h2>
      <p className="how">
        {popular.basis
          ? `최근 7일 네이버 쇼핑에서 많이 클릭한 ${popular.basis.item} 브랜드의 ${popular.basis.type} 제품을 골랐어요.`
          : popular.byName
            ? '최근 7일 네이버 쇼핑에서 이름을 많이 찾은 브랜드 순서예요. 이 물건만의 순위는 아니에요.'
            : '최근 7일 네이버 쇼핑에서 많이 클릭한 브랜드를 기준으로 골랐어요.'}
      </p>
      <ol className="top-products">
        {popular.items.map(({ rank, keyword, score, product }) => (
          <ProductRow
            key={keyword}
            rank={rank}
            product={product}
            heading={keyword}
            score={score}
            hideRocket
            places={<Places path={path} naver={rank} best={places} product={product} />}
          />
        ))}
      </ol>
      <p className="disclosure">
        네이버 쇼핑 인사이트 {popular.from} ~ {popular.to} 기준, 피카바이가 비교한 브랜드 안에서의 순위이고, 1위를 100점으로 표시했어요. 가격과 구매는 쿠팡 기준이에요. {popular.items.some(({ product }) => bestRank(places, product)) && BEST_NOTE} 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
      </p>
    </section>
  );
}
