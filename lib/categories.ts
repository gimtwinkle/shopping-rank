// Coupang Partners category ids for /products/bestcategories/{categoryId}.
export const CATEGORIES = [
  { id: 1010, name: '뷰티' },
  { id: 1016, name: '가전디지털' },
  { id: 1014, name: '생활용품' },
  { id: 1012, name: '식품' },
  { id: 1013, name: '주방용품' },
  { id: 1015, name: '홈인테리어' },
  { id: 1001, name: '여성패션' },
  { id: 1002, name: '남성패션' },
  { id: 1017, name: '스포츠/레저' },
  { id: 1024, name: '헬스/건강식품' },
  { id: 1011, name: '출산/유아동' },
  { id: 1020, name: '완구/취미' },
  { id: 1021, name: '문구/오피스' },
  { id: 1029, name: '반려동물용품' },
] as const;

export type Category = (typeof CATEGORIES)[number];

/** Search results name categories slightly differently (e.g. 가구/홈인테리어). */
export const categoryByName = (name: string | null) =>
  name ? CATEGORIES.find(c => name === c.name || name.endsWith(`/${c.name}`)) : undefined;

/**
 * What Coupang calls the products that belong in each category's best list. The ids are right, but
 * some lists mostly hold other goods (checked 2026-12), so only products named here are used.
 */
const BEST_NAMES: Record<Category['id'], string[]> = {
  1001: ['패션의류', '패션잡화', '스포츠/레저용품'],
  1002: ['패션의류', '패션잡화', '스포츠/레저용품'],
  1010: ['뷰티'],
  1011: ['출산/유아'],
  1012: ['식품', '로켓프레시'],
  1013: ['주방용품'],
  1014: ['생활용품'],
  1015: ['가구/홈인테리어'],
  1016: ['가전디지털'],
  1017: ['스포츠/레저용품'],
  1020: ['완구/취미'],
  1021: ['문구/사무용품'],
  1024: ['헬스/건강식품'],
  1029: ['반려/애완용품'],
};

/** Every category goods of this name can be ranked in: 패션잡화 is listed under both 여성패션 and 남성패션. */
export function categoriesOf(name: string | null): Category[] {
  const named = categoryByName(name);
  if (named) return [named];
  // The fashion lists hold some sports goods too, but those belong to 스포츠/레저.
  if (name === '스포츠/레저용품') return CATEGORIES.filter(({ id }) => id === 1017);
  return CATEGORIES.filter(({ id }) => belongsInBest(id, name));
}

/** The list to read: 생활용품's own holds baby goods, while household goods fill 홈인테리어's. */
export const bestListOf = (id: Category['id']) => (id === 1014 ? 1015 : id);
export const belongsInBest = (id: Category['id'], name: string | null) => name !== null && BEST_NAMES[id].includes(name);
