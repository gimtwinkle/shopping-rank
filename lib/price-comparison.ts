export type Variant = {
  brand: string;
  model: string;
  shade: string;
  gramsPerUnit: number;
  units: number;
};

export type Offer = {
  id: string;
  store: string;
  variant: Partial<Variant>;
  price: number | null;
  shipping: number | null;
  memberPrice?: number;
  cardDiscount?: {
    card: string;
    amount: number;
    minimumSubtotal: number;
    stacksWithMembership: boolean;
  };
};

export function estimatePrice(offer: Offer, { wow, cards }: { wow: boolean; cards: readonly string[] }) {
  const { price, shipping, memberPrice, cardDiscount } = offer;
  const membershipDiscount = wow && offer.store === '쿠팡' && price !== null && memberPrice !== undefined
    ? Math.max(0, price - memberPrice)
    : 0;
  const subtotal = price === null ? null : price - membershipDiscount;
  const cardSavings = cardDiscount && cards.includes(cardDiscount.card) && subtotal !== null
    && subtotal >= cardDiscount.minimumSubtotal && (membershipDiscount === 0 || cardDiscount.stacksWithMembership)
    ? Math.min(cardDiscount.amount, subtotal)
    : 0;
  return {
    membershipDiscount,
    cardSavings,
    total: subtotal === null || shipping === null ? null : subtotal - cardSavings + shipping,
  };
}

const variantFields = ['brand', 'model', 'shade', 'gramsPerUnit', 'units'] as const;

function normalize(value: Variant[keyof Variant] | undefined) {
  return typeof value === 'string' ? value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase() : value;
}

export function matchVariant(reference: Variant, candidate: Partial<Variant>) {
  let incomplete = false;
  for (const field of variantFields) {
    const expected = normalize(reference[field]);
    const actual = normalize(candidate[field]);
    if (!expected || !actual) incomplete = true;
    else if (expected !== actual) return 'different' as const;
  }
  return incomplete ? 'unverified' as const : 'matched' as const;
}

export function totalPrice(offer: Pick<Offer, 'price' | 'shipping'>) {
  return offer.price === null || offer.shipping === null ? null : offer.price + offer.shipping;
}

export function compareOffers(reference: Variant, candidates: readonly Offer[]) {
  const offers = candidates.flatMap((offer) => matchVariant(reference, offer.variant) === 'matched'
    ? [{ ...offer, total: totalPrice(offer) }]
    : []);
  const totals = offers.map((offer) => offer.total).filter((total): total is number => total !== null);
  return { offers, bestTotal: totals.length ? Math.min(...totals) : null };
}
