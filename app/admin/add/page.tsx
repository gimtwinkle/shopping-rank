import type { Metadata } from 'next';
import Link from 'next/link';
import { groupBest } from '@/lib/best-groups';
import { categoriesOf } from '@/lib/categories';
import { ProductRow } from '@/app/product-row';
import { isAdmin } from '@/lib/server/admin';
import { coupangTop, uniqueProducts } from '@/lib/server/popular';
import { coupangLink, readShared } from '@/lib/shared-product';
import { FeatureForm, LoginForm } from '../forms';

export const metadata: Metadata = { title: '피카바이 상품 등록' };

type Params = Record<'title' | 'text' | 'url' | 'name' | 'id' | 'link', string | string[] | undefined>;
const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? '';

/** Opened by the phone's share menu (see manifest.ts) with what Coupang shared. */
export default async function Add({ searchParams }: { searchParams: Promise<Params> }) {
  // Signing in renders this page again, so the shared product isn't lost.
  if (!(await isAdmin())) return <LoginForm />;
  const params = await searchParams;
  const shared = readShared([params.title, params.text, params.url].map(one).join('\n'));
  const id = shared.id ?? (/^\d+$/.test(one(params.id)) ? one(params.id) : null);
  const link = shared.link ?? coupangLink(one(params.link)) ?? '';
  const name = (one(params.name) || shared.name).trim().slice(0, 100);
  const { products, error } = name ? await coupangTop(name) : { products: [], error: null };
  // The search order stays, with the shared product first when its id is known.
  const found = uniqueProducts(products, 10).sort((a, b) => Number(b.id === id) - Number(a.id === id));

  return (
    <section className="card admin">
      <h1 className="market-title">어떤 상품인가요?</h1>
      <form action="/admin/add">
        <label>
          상품 이름
          <input key={name} name="name" defaultValue={name} maxLength={100} required />
        </label>
        {id && <input type="hidden" name="id" value={id} />}
        {link && <input type="hidden" name="link" value={link} />}
        <button className="buy">다시 찾기</button>
      </form>
      {!name ? (
        <p className="market-note">공유한 내용에 상품 이름이 없어요. 이름을 입력해 주세요.</p>
      ) : found.length ? (
        <>
          <p className="market-note">
            {id && found[0].id !== id ? '공유한 상품은 아래 결과에 없어요. 이름을 바꿔 다시 찾아 보세요.' : '맞는 상품을 골라 등록하세요.'}
          </p>
          <ul className="top-products unranked">
            {found.map(product => {
              const [category] = categoriesOf(product.category);
              const kind = category && groupBest(category.id, [product.name])?.[0];
              return (
              <ProductRow
                buy
                key={product.id}
                product={product}
                heading={`${product.id === id ? '공유한 상품 · ' : ''}${product.category ?? '기타'}`}
                action={
                  <details className="fold" open={product.id === id}>
                    <summary>피카바이픽으로 등록</summary>
                    {/* A link shared for one product must not be saved with another. */}
                    <FeatureForm id={product.id} query={name} link={product.id === id ? link : ''} category={category?.id} word={kind && kind !== '기타' ? kind : ''} />
                  </details>
                }
              />
              );
            })}
          </ul>
        </>
      ) : (
        <p className="market-note">{error ?? '쿠팡에서 찾지 못했어요. 이름을 줄여 다시 찾아 보세요. 쿠팡이 파트너스에 제공하지 않는 상품일 수도 있어요.'}</p>
      )}
      {link && (
        <details className="fold by-link" open={Boolean(name) && !found.length}>
          <summary>목록에 없으면 공유한 링크로 바로 등록</summary>
          <p className="market-note">사진과 가격 없이 상품 이름과 링크만 보여줘요. 쿠팡 파트너스에서 만든 링크여야 수수료가 붙어요.</p>
          <FeatureForm id="" query={name} link={link} />
        </details>
      )}
      <Link className="market-link" href="/admin">관리 화면으로</Link>
    </section>
  );
}
