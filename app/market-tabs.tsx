'use client';

import * as Tabs from '@radix-ui/react-tabs';

const markets = [
  { id: 'coupang', name: '쿠팡', status: '상품 API 연결 준비 중', detail: 'API 연결을 완료하면 쿠팡 상품을 확인할 수 있어요.' },
  { id: 'naver', name: '네이버 쇼핑', status: '데이터 제공 경로 확인 중', detail: '네이버 쇼핑 상품을 불러올 공식 제휴 경로를 확인하고 있어요.' },
  { id: 'gmarket', name: 'G마켓', status: '데이터 제공 경로 확인 중', detail: 'G마켓의 키워드별 상품 데이터를 제공할 공식 경로를 확인하고 있어요.' },
];

export function MarketTabs() {
  return (
    <Tabs.Root defaultValue="coupang" className="rounded-2xl border border-[#dce3da] bg-white p-4 sm:p-6">
      <Tabs.List aria-label="쇼핑몰 선택" className="grid grid-cols-3 gap-1 rounded-xl bg-[#eef1ea] p-1">
        {markets.map(({ id, name }) => (
          <Tabs.Trigger key={id} value={id} className="rounded-lg px-2 py-3 text-sm font-semibold data-[state=active]:bg-white data-[state=active]:shadow-sm">
            {name}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {markets.map(({ id, status, detail }) => (
        <Tabs.Content key={id} value={id} className="px-2 py-12 text-center sm:py-16">
          <p className="font-bold">{status}</p>
          <p className="mt-2 text-sm text-[#52645a]">{detail}</p>
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}
