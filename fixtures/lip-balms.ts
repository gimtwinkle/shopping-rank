import type { Offer, Variant } from '../lib/price-comparison';

export type Product = {
  id: string;
  name: string;
  brand: string;
  option: string;
  finish: string;
  features: string[];
  tone: 'rose' | 'cream' | 'lilac';
  variant: Variant;
};

const rose: Variant = { brand: '로우데이', model: 'rose-tint', shade: 'rose', gramsPerUnit: 4, units: 1 };
const daily: Variant = { brand: '로우데이', model: 'daily-moisture', shade: 'clear', gramsPerUnit: 4, units: 1 };
const dailyDuo: Variant = { ...daily, units: 2 };

export const sampleOffers: Offer[] = [
  {
    id: 'c-rose', store: '쿠팡', variant: rose, price: 7900, shipping: 3000, memberPrice: 6900,
    cardDiscount: { card: '샘플 제휴카드 A', amount: 2000, minimumSubtotal: 6000, stacksWithMembership: true },
  },
  { id: 'n-rose', store: '네이버 스토어', variant: rose, price: 8400, shipping: 0 },
  { id: 'c-daily', store: '쿠팡', variant: daily, price: 8900, shipping: 0 },
  { id: 'n-daily', store: '네이버 스토어', variant: daily, price: 7800, shipping: null },
  { id: 'c-daily-duo', store: '쿠팡', variant: dailyDuo, price: 13900, shipping: 0 },
  { id: 'n-daily-unspecified', store: '네이버 스토어', variant: { ...daily, units: undefined }, price: 6500, shipping: 0 },
];

export const products: Product[] = [
  {
    id: 'rose-tint-4g', name: '로즈 틴트 립밤', brand: '로우데이', option: '4g · 1개',
    finish: '옅은 장밋빛', features: ['은은한 발색', '휴대하기 편한 스틱'], tone: 'rose',
    variant: rose,
  },
  {
    id: 'daily-moisture-4g', name: '데일리 보습 립밤', brand: '로우데이', option: '4g · 1개',
    finish: '무색', features: ['무향', '건조한 입술용'], tone: 'cream',
    variant: daily,
  },
  {
    id: 'daily-moisture-4g-duo', name: '데일리 보습 립밤 듀오', brand: '로우데이', option: '4g · 2개',
    finish: '무색', features: ['무향', '건조한 입술용', '2개 묶음'], tone: 'lilac',
    variant: dailyDuo,
  },
];
