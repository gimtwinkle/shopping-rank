import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { coupangEnabled, searchCoupang, type CoupangProduct } from '@/lib/server/coupang';
import { COUPANG_RULES, COUPANG_SEARCH_TOOL, SUBMIT_VERDICT_TOOL, SYSTEM_PROMPT } from './prompt';
import { PICK_SLOTS, VERDICTS, type AskRequest, type Verdict } from './types';

const client = new Anthropic();

// Searches, pause_turn resumes, Coupang lookups and one nudge.
const MAX_REQUESTS = 10;

export class JudgeError extends Error {}

type OnSearch = (query: string, source: 'web' | 'coupang') => void;

function today() {
  return new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long', timeZone: 'Asia/Seoul' }).format(new Date());
}

function userMessage({ question, context, answers }: AskRequest) {
  const lines = [`오늘 날짜: ${today()}`, '', `살까 말까 고민 중인 것: ${question}`];
  if (context) lines.push(`내 상황/예산: ${context}`);
  if (answers?.length) {
    lines.push('', '네가 물어본 것에 대한 내 답:');
    for (const { question: q, answer } of answers) lines.push(`- ${q} → ${answer}`);
  }
  return lines.join('\n');
}

function isVerdict(input: unknown): input is Verdict {
  const v = input as Verdict | null;
  return !!v && VERDICTS.includes(v.verdict) && typeof v.one_liner === 'string' && !!v.picks;
}

/** Replace model-chosen product ids with offers from real API results; drop unknown ids. */
function attachOffers(verdict: Verdict, seen: Map<string, CoupangProduct>): Verdict {
  for (const slot of PICK_SLOTS) {
    const pick = verdict.picks[slot];
    if (!pick) continue;
    const product = pick.coupang_product_id ? seen.get(pick.coupang_product_id) : undefined;
    pick.coupang = product?.url
      ? { name: product.name, price: product.price, imageUrl: product.imageUrl, url: product.url, rocket: product.rocket }
      : null;
    delete pick.coupang_product_id;
  }
  return verdict;
}

async function runCoupang(
  block: Anthropic.Beta.BetaToolUseBlock,
  seen: Map<string, CoupangProduct>,
  onSearch: OnSearch,
): Promise<Anthropic.Beta.BetaToolResultBlockParam> {
  const keyword = (block.input as { keyword?: unknown })?.keyword;
  if (typeof keyword !== 'string' || !keyword.trim()) {
    return { type: 'tool_result', tool_use_id: block.id, content: 'keyword가 비어 있어.', is_error: true };
  }
  onSearch(keyword, 'coupang');
  try {
    const { products } = await searchCoupang(keyword);
    for (const p of products) seen.set(p.id, p);
    const rows = products.map(({ id, name, price, rocket }) => ({ id, name, price, rocket }));
    return { type: 'tool_result', tool_use_id: block.id, content: rows.length ? JSON.stringify(rows) : '검색 결과 없음' };
  } catch (error) {
    const message = error instanceof Error ? error.message : '쿠팡 검색 실패';
    return { type: 'tool_result', tool_use_id: block.id, content: `${message} 쿠팡 없이 진행해.`, is_error: true };
  }
}

export async function judge(request: AskRequest, onSearch: OnSearch, signal?: AbortSignal): Promise<Verdict> {
  const coupang = coupangEnabled();
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: 'user', content: userMessage(request) }];
  const seen = new Map<string, CoupangProduct>();
  let container: string | undefined;
  let nudged = false;

  for (let i = 0; i < MAX_REQUESTS; i++) {
    const stream = client.beta.messages.stream(
      {
        model: 'claude-opus-5-5',
        max_tokens: 16000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'medium' },
        cache_control: { type: 'ephemeral' },
        system: coupang ? SYSTEM_PROMPT + COUPANG_RULES : SYSTEM_PROMPT,
        tools: [
          {
            type: 'web_search_20260318',
            name: 'web_search',
            max_uses: 5,
            user_location: { type: 'approximate', country: 'KR', timezone: 'Asia/Seoul' },
          },
          ...(coupang ? [COUPANG_SEARCH_TOOL] : []),
          SUBMIT_VERDICT_TOOL,
        ],
        tool_choice: { type: 'auto' },
        ...(container ? { container } : {}),
        messages,
      },
      { signal },
    );
    stream.on('contentBlock', block => {
      if (block.type === 'server_tool_use' && block.name === 'web_search') {
        const query = (block.input as { query?: unknown })?.query;
        if (typeof query === 'string') onSearch(query, 'web');
      }
    });

    const message = await stream.finalMessage();
    if (message.container?.id) container = message.container.id;

    const toolUses = message.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === 'tool_use');
    const submit = toolUses.find(b => b.name === SUBMIT_VERDICT_TOOL.name);
    if (submit) {
      if (!isVerdict(submit.input)) throw new JudgeError('판단 결과 형식이 올바르지 않아요.');
      return attachOffers(submit.input, seen);
    }

    switch (message.stop_reason) {
      case 'refusal':
        throw new JudgeError('이 질문에는 답하기 어려워요. 다른 물건으로 물어봐 주세요.');
      case 'max_tokens':
        throw new JudgeError('답이 너무 길어져서 멈췄어요. 질문을 조금 좁혀 주세요.');
      case 'pause_turn':
        // Server-side search loop paused: send the turn back unchanged to resume.
        messages.push({ role: 'assistant', content: message.content });
        continue;
      case 'tool_use': {
        // All results go back in one user message so parallel lookups stay parallel.
        const results = await Promise.all(
          toolUses.map(block =>
            block.name === COUPANG_SEARCH_TOOL.name
              ? runCoupang(block, seen, onSearch)
              : Promise.resolve<Anthropic.Beta.BetaToolResultBlockParam>({
                  type: 'tool_result',
                  tool_use_id: block.id,
                  content: '알 수 없는 도구야.',
                  is_error: true,
                }),
          ),
        );
        messages.push({ role: 'assistant', content: message.content }, { role: 'user', content: results });
        continue;
      }
      default:
        if (nudged) throw new JudgeError('판단을 끝내지 못했어요. 다시 시도해 주세요.');
        nudged = true;
        messages.push(
          { role: 'assistant', content: message.content },
          { role: 'user', content: '조사한 내용으로 submit_verdict 도구를 호출해서 결과를 제출해.' },
        );
    }
  }
  throw new JudgeError('판단을 끝내지 못했어요. 다시 시도해 주세요.');
}
