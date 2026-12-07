import { openai } from "@ai-sdk/openai";
import { APICallError, Output, jsonSchema, streamText } from "ai";
import { createRateLimiter, isValidScope, parseLimit, rateKey, recentTurns, resolveModel, type AiErrorCode, type AiItem, type AiRequestBody, type AiStreamEvent } from "@sheet/core";
import { Failure, mockItems } from "./mock";
import { SYSTEM_PROMPT, buildPrompt } from "./prompt";

// AI 편집 서버 라우트. 브라우저에는 NDJSON(한 줄에 이벤트 하나)으로 흘려보낸다 (DESIGN.md 13절).
// 키는 서버 환경 변수로만 읽는다 (TECH_RULES.md 5절).

const MAX_INSTRUCTION_CHARS = 1_000;
const MAX_CONTEXT_CHARS = 60_000; // 셀 600개 상한(sheetContext)과 별개로 문자 수도 막는다
const MAX_OUTPUT_TOKENS = 6_000;
const SILENCE_MS = 20_000; // 모델 출력이 이 시간 동안 없으면 실패 — 브라우저의 무응답 판정과 같다
// 항목 하나가 완성돼야 줄을 보내므로, 긴 값을 쓰는 동안 브라우저가 무응답으로 오판하지 않게 빈 줄을 보낸다
const KEEPALIVE_MS = 5_000;

export const maxDuration = 120;

// 로그인 없는 공개 경로라 모델 호출 시도를 IP별로 센다. 가짜 응답·잘못된 요청·키 없음(config)은 세지 않고,
// 모델까지 간 뒤의 실패(상위 오류·시간 초과·사용자 중단)는 센다 — 결과를 보고 되돌리지 않는 대가.
// Vercel에서만 센다(VERCEL=1): 플랫폼이 x-forwarded-for 맨 앞을 실제 접속 IP로 덮어쓴다. 그 밖에서는 Next가 이 헤더를
// 소켓 주소(로컬 ::1, 프록시 뒤면 프록시 주소)로 채워 모두가 키 하나를 나눠 쓰다 전원이 막히거나, 클라이언트가 헤더를 꾸밀 수 있다.
// 로그인·서버 세션이 없어 세션별 한도는 두지 않는다.
const DAY_RULE = { limit: parseLimit(process.env.AI_RATE_LIMIT_PER_DAY, 200), windowMs: 24 * 60 * 60_000 };
const hitRateLimit = createRateLimiter([
  { limit: parseLimit(process.env.AI_RATE_LIMIT_PER_MINUTE, 10), windowMs: 60_000 },
  DAY_RULE,
]);

const ITEM_SCHEMA = jsonSchema<AiItem>({
  type: "object",
  properties: {
    kind: { type: "string", enum: ["reply", "edit"] },
    cell: { type: "string", description: "edit이면 A1 형식 주소, reply면 빈 문자열" },
    text: { type: "string", description: "reply면 사용자에게 할 말, edit이면 셀의 새 값 전체" },
  },
  required: ["kind", "cell", "text"],
  additionalProperties: false,
});

export async function POST(request: Request) {
  const body = await readBody(request);
  if (typeof body === "string") return ndjson([{ type: "error", code: body }], body === "too_large" ? 413 : 400);

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim();
  if (!body.mock && process.env.OPENAI_API_KEY && process.env.VERCEL && ip) {
    const blocked = hitRateLimit(rateKey(ip), Date.now());
    if (blocked) {
      // 분 한도는 곧 풀려 다시 시도가 맞고, 하루 한도는 몇 시간을 기다려야 해 다시 시도를 내밀지 않는다
      const response = ndjson([{ type: "error", code: blocked.rule === DAY_RULE ? "limited" : "rate" }], 429);
      response.headers.set("Retry-After", String(Math.ceil(blocked.waitMs / 1000)));
      return response;
    }
  }

  const items = body.mock ? mockItems(body, request.signal) : modelItems(body, request.signal);
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: AiStreamEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      const keepalive = setInterval(() => controller.enqueue(encoder.encode("\n")), KEEPALIVE_MS);
      try {
        for await (const item of items) {
          if (item.kind === "reply") send({ type: "reply", text: item.text });
          else send({ type: "edit", cell: item.cell, value: item.text });
        }
        send({ type: "done" });
      } catch (error) {
        // 브라우저가 중지·이탈해 끊긴 경우는 받을 사람이 없다
        if (!request.signal.aborted) send({ type: "error", code: errorCode(error) });
      } finally {
        clearInterval(keepalive);
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8" } });
}

async function* modelItems(body: AiRequestBody, signal: AbortSignal): AsyncGenerator<AiItem> {
  if (!process.env.OPENAI_API_KEY) throw new Failure("config");
  let streamError: unknown = null;
  const result = streamText({
    model: openai(resolveModel(body.model)), // 허용 목록 밖이면 기본 모델
    system: SYSTEM_PROMPT,
    prompt: buildPrompt(body),
    output: Output.array({ element: ITEM_SCHEMA }),
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    maxRetries: 0, // 한도는 요청을 한 번 세므로 SDK 기본 재시도(2회)로 모델 호출이 세 배가 되지 않게 한다. 다시 시도는 사용자가 고른다
    abortSignal: signal, // 중지하면 OpenAI 호출까지 끊는다
    timeout: { firstChunkMs: SILENCE_MS, chunkMs: SILENCE_MS },
    providerOptions: { openai: { reasoningEffort: "low", reasoningSummary: null } },
    onError: ({ error }) => {
      streamError = error;
    },
  });
  for await (const item of result.elementStream) yield item;
  if (streamError) throw streamError;
}

async function readBody(request: Request): Promise<AiRequestBody | AiErrorCode> {
  let body: AiRequestBody;
  try {
    body = await request.json();
  } catch {
    return "invalid";
  }
  if (
    typeof body?.instruction !== "string" ||
    typeof body.context !== "string" ||
    !body.instruction.trim() ||
    !isValidScope(body.scope)
  ) {
    return "invalid";
  }
  if (body.instruction.length > MAX_INSTRUCTION_CHARS || body.context.length > MAX_CONTEXT_CHARS) return "too_large";
  const history = recentTurns(body.history);
  if (!history) return "invalid";
  return { ...body, history };
}

function errorCode(error: unknown): AiErrorCode {
  if (error instanceof Failure) return error.code;
  // 재시도 끝에 실패하면 마지막 오류가 감싸여 온다
  const cause = (error as { lastError?: unknown })?.lastError ?? error;
  if (APICallError.isInstance(cause)) {
    const body = cause.responseBody ?? "";
    if (cause.statusCode === 401 || cause.statusCode === 403) return "config";
    if (cause.statusCode === 429) return body.includes("insufficient_quota") ? "quota" : "rate";
    if (cause.statusCode === 400 && body.includes("context_length")) return "too_large";
    return "upstream";
  }
  const name = (cause as Error)?.name ?? "";
  if (/Timeout/i.test(name)) return "timeout";
  if (/JSONParse|TypeValidation|NoObjectGenerated|NoOutput/i.test(name)) return "invalid";
  return "upstream";
}

function ndjson(events: AiStreamEvent[], status: number) {
  return new Response(events.map((e) => `${JSON.stringify(e)}\n`).join(""), {
    status,
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8" },
  });
}
