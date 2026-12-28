import Anthropic from '@anthropic-ai/sdk';
import { judge, JudgeError } from '@/lib/judge/ask';
import type { Answer, AskEvent, AskRequest } from '@/lib/judge/types';

// Web search + judgment can take a while.
export const maxDuration = 120;

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

function parse(body: unknown): AskRequest | null {
  const raw = body as Partial<AskRequest> | null;
  const question = text(raw?.question, 200);
  if (!question) return null;
  const answers: Answer[] = Array.isArray(raw?.answers)
    ? raw.answers
        .slice(0, 8)
        .map(a => ({ question: text(a?.question, 300), answer: text(a?.answer, 300) }))
        .filter(a => a.question && a.answer)
    : [];
  return { question, context: text(raw?.context, 300) || undefined, answers };
}

function errorMessage(error: unknown) {
  if (error instanceof JudgeError) return error.message;
  if (error instanceof Anthropic.AuthenticationError) return '서버에 Claude API 인증이 설정되지 않았어요. (ANTHROPIC_API_KEY)';
  if (error instanceof Anthropic.RateLimitError) return '지금 물어보는 사람이 많아요. 잠시 후 다시 해 주세요.';
  if (error instanceof Anthropic.APIError) return `잠깐 문제가 생겼어요. (${error.status ?? '연결 오류'})`;
  // Thrown before any request is sent, e.g. when no credentials can be resolved.
  if (error instanceof Anthropic.AnthropicError && !process.env.ANTHROPIC_API_KEY) {
    return '서버에 Claude API 인증이 설정되지 않았어요. (ANTHROPIC_API_KEY)';
  }
  return '잠깐 문제가 생겼어요. 다시 시도해 주세요.';
}

export async function POST(request: Request) {
  const input = parse(await request.json().catch(() => null));
  if (!input) return Response.json({ message: '뭘 살지 적어 주세요.' }, { status: 400 });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: AskEvent) => controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'));
      try {
        const verdict = await judge(input, (query, source) => send({ type: 'search', query, source }), request.signal);
        send({ type: 'result', verdict });
      } catch (error) {
        if (!request.signal.aborted) {
          console.error('[ask]', error);
          send({ type: 'error', message: errorMessage(error) });
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
