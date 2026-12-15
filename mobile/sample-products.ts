export const markets = ['쿠팡', '네이버 스토어'] as const;

export type SampleProduct = {
  id: string;
  name: string;
  category: string;
  keywords: string;
  image: number;
  coupangPrice: number;
  naverPrice?: number;
  wowPrice?: number;
};

export const sampleProducts: SampleProduct[] = [
  {
    id: 'balm-rose', name: '로즈 틴트 립밤', category: '뷰티 · 립케어', keywords: '립밤 보습',
    image: require('./assets/sample-lip-balm.png'),
    coupangPrice: 12900, naverPrice: 11900, wowPrice: 10900,
  },
  {
    id: 'air-b01',
    name: '모노 에어 B01 무선 이어폰',
    category: '디지털 · 이어폰',
    keywords: '블루투스 이어버드 earbuds',
    image: require('./assets/sample-earbuds.png'),
    coupangPrice: 45900, naverPrice: 42900,
    wowPrice: 39900,
  },
  {
    id: 'tumbler-520', name: '데일리 보온 텀블러 520mL', category: '생활 · 주방용품', keywords: '텀블러 물병 보온',
    image: require('./assets/sample-tumbler.png'),
    coupangPrice: 24900, naverPrice: 23900,
  },
  {
    id: 'air-b02',
    name: '모노 에어 B02 무선 이어폰',
    category: '디지털 · 이어폰',
    keywords: '블루투스 이어버드 노이즈 캔슬링 earbuds',
    image: require('./assets/sample-earbuds-pro.png'),
    coupangPrice: 64900,
    wowPrice: 59900,
  },
];

export function searchSampleProducts(keyword: string) {
  const words = keyword.trim().toLowerCase().split(/\s+/u).filter(Boolean);
  if (words.length === 0) return [];

  return sampleProducts.filter(({ name, keywords }) => {
    const searchable = `${name} ${keywords}`.toLowerCase();
    return words.every((word) => searchable.includes(word));
  });
}
