type Offer = { price: number; size: string; label?: string };

/** Reads "4g 3개" and "500ml + 250ml". A size such as "9.5g + 브러쉬" isn't only the product, so it has no amount. */
export function unitPrice({ price, size }: Offer) {
  const parts = size.split(' + ').map(part => part.match(/([\d.]+)(g|ml|매)(?: (\d+)개)?$/));
  const count = parts.length > 1 ? 1 : Number(parts[0]?.[3] ?? size.match(/ (\d+)개$/)?.[1] ?? 1);
  const unit = parts[0]?.[2] ?? null;
  const each = price / count;
  if (!unit || parts.some(part => part?.[2] !== unit)) return { count, each, unit: null, perUnit: null };
  const amount = parts.reduce((sum, part) => sum + Number(part![1]) * (parts.length > 1 ? Number(part![3] ?? 1) : 1), 0);
  return { count, each, unit, perUnit: each / amount };
}

/** The prices to compare: by amount when all are sold by the same unit, or else one of each. */
function comparable(offers: Offer[]) {
  const read = offers.map(unitPrice);
  const { unit } = read[0];
  return unit && read.every(r => r.unit === unit)
    ? { what: `1${unit}당 가격`, prices: read.map(r => r.perUnit!) }
    : { what: '한 개 가격', prices: read.map(r => r.each) };
}

/** "3개 중 2번째로 낮아요": where one price stands among all. */
function standing(prices: number[], at: number) {
  const place = prices.filter(price => price < prices[at]).length + 1;
  const lowest = place === 1;
  if (prices.length === 2) return { lowest, words: lowest ? '다른 하나보다 낮아요' : '다른 하나보다 높아요' };
  return { lowest, words: `${prices.length}개 중 ${lowest ? '가장 낮아요' : place === prices.length ? '가장 높아요' : `${place}번째로 낮아요`}` };
}

/** Why the calculated pick comes first, next to the alternatives shown with it. */
export function pickReason(pick: Offer, others: Offer[]) {
  if (!others.length) return '여러 쇼핑몰의 인기를 종합한 순위가 가장 높아요.';
  const { what, prices } = comparable([pick, ...others]);
  const { lowest, words } = standing(prices, 0);
  return lowest ? `종합 순위가 가장 높고, ${what}도 ${words}.` : `종합 순위가 가장 높지만, ${what}은 ${words}.`;
}

/** Why an alternative is worth a look, against the pick. */
export function otherReason(other: Offer, pick: Offer) {
  if (other.label === '비슷한 값에서 고른다면') return '종합 순위는 더 낮지만, 판매가가 피카바이픽과 비슷해요.';
  const { what, prices: [mine, its] } = comparable([other, pick]);
  const percent = Math.round((mine / its - 1) * 100);
  if (Math.abs(percent) < 5) return `종합 순위는 더 낮지만, ${what}은 피카바이픽과 비슷해요.`;
  if (percent < 0) return `종합 순위는 더 낮지만, ${what}이 피카바이픽보다 ${-percent}% 낮아요.`;
  // A percentage above that is hard to picture.
  return `여러 쇼핑몰의 인기 목록에 함께 올랐고, ${what}은 피카바이픽보다 ${percent < 100 ? `${percent}% ` : ''}높아요.`;
}

/** For the admin's ranked picks when they wrote no reason. Null when there is nothing to compare. */
export function rankReason(prices: (number | null)[], at: number) {
  if (prices.length < 2 || prices.some(price => price === null)) return null;
  const { lowest, words } = standing(prices as number[], at);
  const price = `${words}.`;
  if (at === 0) return lowest ? `피카바이 순위가 가장 높고, 판매가도 ${price}` : `피카바이 순위가 가장 높지만, 판매가는 ${price}`;
  return lowest ? `순위는 ${at + 1}위지만, 판매가는 ${price}` : `순위는 ${at + 1}위이고, 판매가는 ${price}`;
}
