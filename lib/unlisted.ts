/** Goods Coupang's partner API returns no products for, though its site sells them. Checked 2026-12. */
export type Unlisted = { word: string; naver: string; brands: string };

const SWIMWEAR = { naver: '50000007', brands: '후그 아레나 르망고 배럴 졸린 나이키 레노마 스피도 펑키타 랠리 미즈노 풀타임' };
const UNDERWEAR = { naver: '50000000', brands: '비비안 비너스 트라이엄프 예스 에블린 게스 보디가드 캘빈클라인 와코루 제임스딘 원더브라 BYC 스파오 유니클로 트라이' };

// `word` is what brands are compared with on Naver: narrower searches have too few clicks.
const GROUPS: [RegExp, Unlisted][] = [
  [/수영복|비키니/, { word: '수영복', ...SWIMWEAR }],
  [/팬티|드로즈/, { word: '팬티', ...UNDERWEAR }],
  [/브라렛|브래지어|브라$/, { word: '브라', ...UNDERWEAR }],
  [/속옷|언더웨어|란제리/, { word: '속옷', ...UNDERWEAR }],
];

export function unlistedFor(query: string) {
  return GROUPS.find(([pattern]) => pattern.test(query))?.[1];
}
