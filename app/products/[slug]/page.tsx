import Link from 'next/link';
import { notFound } from 'next/navigation';
import { products } from '../../../fixtures/lip-balms';
import { productComparison } from '../../../lib/shopping';
import { ProductImage } from '../../components/catalog';
import { ProductActions } from '../../components/session';
import { ProductPrices } from '../../components/product-prices';

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = products.find((item) => item.id === slug);
  if (!product) notFound();
  const { offers } = productComparison(product);
  return <>
    <Link href="/search" className="eyebrow">‹ 상품 둘러보기</Link>
    <div className="detail">
      <ProductImage product={product} />
      <section>
        <p className="eyebrow">{product.brand} · {product.option}</p>
        <h1>{product.name}</h1>
        <p>{product.finish} · {product.features.join(' · ')}</p>
        <ProductActions id={product.id} />
      </section>
    </div>
    <h2>같은 옵션의 쇼핑몰 가격</h2>
    <p className="fine">{product.option} 기준 · 샘플 판매 정보</p>
    <ProductPrices key={product.id} offers={offers} name={product.name} />
  </>;
}
