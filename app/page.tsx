import { MarketTabs } from './market-tabs';

export default async function Home({ searchParams }: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  const keyword = typeof q === 'string' ? q.trim().slice(0, 100) : '';

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
      <a href="/" className="inline-flex items-center gap-2 font-bold tracking-tight">
        <span aria-hidden="true" className="grid size-8 place-items-center rounded-lg bg-[#174a3a] text-white">↗</span>
        쇼핑랭크
      </a>
      <section className="mt-8 rounded-3xl bg-[#163b30] px-6 py-10 text-white sm:px-12 sm:py-14">
        <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">쇼핑몰 상품을 한눈에 비교</h1>
        <p className="mt-4 text-sm text-emerald-50/80 sm:text-base">상품명을 입력해 쇼핑몰별 검색 결과를 확인하세요.</p>
        <form action="/" className="mt-7 flex max-w-xl gap-2 rounded-xl bg-white p-2 text-[#182d26]">
          <input key={keyword} type="search" name="q" defaultValue={keyword} required maxLength={100} aria-label="상품 키워드" placeholder="예: 무선 이어폰" className="min-w-0 flex-1 rounded-lg px-3 outline-offset-[-2px]" />
          <button className="shrink-0 rounded-lg bg-[#d6edab] px-5 py-3 font-bold hover:bg-[#e5f5c7]">검색</button>
        </form>
      </section>
      <section className="mt-9" aria-labelledby="results-heading">
        <h2 id="results-heading" className="mb-4 text-xl font-bold">{keyword ? `‘${keyword}’ 검색 결과` : '쇼핑몰별 검색 결과'}</h2>
        <MarketTabs />
      </section>
    </main>
  );
}
