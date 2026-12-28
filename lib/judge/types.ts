// Shared by the server (tool schema) and the client (rendering).
// Mirrors the output format in docs/JUDGMENT_RULES.md.

export const VERDICTS = ['budget_enough', 'worth_premium', 'try_cheap_first', 'fit_matters'] as const;
export type VerdictType = (typeof VERDICTS)[number];

export const PICK_SLOTS = ['budget', 'premium', 'starter', 'upgrade'] as const;
export type PickSlot = (typeof PICK_SLOTS)[number];

export type Pick = {
  name: string;
  /** KRW. null when no current price could be confirmed. */
  price: number | null;
  why: string;
  /** Page the price was confirmed on. */
  source_url: string | null;
  /** Coupang product the model matched; resolved to an offer by the server. */
  coupang_product_id?: string | null;
  /** Attached by the server from real Coupang API results only. */
  coupang?: CoupangOffer | null;
};

export type CoupangOffer = { name: string; price: number | null; imageUrl: string | null; url: string; rocket: boolean };

export type Verdict = {
  verdict: VerdictType;
  one_liner: string;
  picks: Record<PickSlot, Pick | null>;
  recommended: PickSlot | null;
  reasons: string[];
  cost_per_year: { this: number; alternative: number; note: string } | null;
  follow_up_questions: string[];
};

export type Answer = { question: string; answer: string };

export type AskRequest = {
  question: string;
  /** Budget, purpose or situation the user typed up front. */
  context?: string;
  /** Answers to an earlier fit_matters follow-up. */
  answers?: Answer[];
};

/** One line of the NDJSON stream from /api/ask. */
export type AskEvent =
  | { type: 'search'; query: string; source: 'web' | 'coupang' }
  | { type: 'result'; verdict: Verdict }
  | { type: 'error'; message: string };

export const VERDICT_LABEL: Record<VerdictType, string> = {
  budget_enough: '가성비로 충분',
  worth_premium: '돈 값 함',
  try_cheap_first: '일단 찍먹',
  fit_matters: '나한테 맞는 게 기준',
};

export const SLOT_LABEL: Record<PickSlot, string> = {
  budget: '가성비 픽',
  premium: '프리미엄 픽',
  starter: '입문 픽',
  upgrade: '업그레이드 픽',
};
