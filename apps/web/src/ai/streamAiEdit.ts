import type { AiErrorCode, AiRequestBody, AiStreamEvent } from "@sheet/core";

// 서버의 NDJSON 스트림을 이벤트로 읽는다. React·시트 상태를 모른다 — 수명주기(시작·수신·중지·실패)만 다룬다.
export const IDLE_TIMEOUT_MS = 20_000; // 이 시간 동안 아무것도 오지 않으면 실패 (DESIGN.md 13절)

export class AbortedByUser extends Error {}

// 오류 이벤트에는 서버가 준 Retry-After(초)를 붙인다 — 분 한도(rate)일 때 그동안 다시 시도를 막는다
export type ClientStreamEvent = AiStreamEvent | { type: "error"; code: AiErrorCode; retryAfter?: number };

// 끝나면(done/error 포함) 정상 반환. 사용자가 중지하면 AbortedByUser를 던진다.
// 연결 실패만 network로 바꾼다 — onEvent 안의 버그는 그대로 던져 연결 오류로 덮지 않는다.
export async function streamAiEdit(
  body: AiRequestBody,
  { signal, onEvent }: { signal: AbortSignal; onEvent: (event: ClientStreamEvent) => void },
): Promise<void> {
  const idle = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const resetIdle = () => {
    clearTimeout(timer);
    timer = setTimeout(() => idle.abort(), IDLE_TIMEOUT_MS);
  };
  const fail = (code: "network" | "timeout" | "upstream") => onEvent({ type: "error", code });

  resetIdle();
  try {
    const response = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.any([signal, idle.signal]),
    });
    if (!response.body) return fail("network");
    // 라우트는 오류도 NDJSON으로 보낸다. 다른 형식이면 플랫폼의 오류 페이지(502·504 등)다.
    if (!response.headers.get("Content-Type")?.includes("ndjson")) return fail("upstream");
    // 상위(OpenAI) 429도 rate로 오지만 이 헤더가 없다 — 그때는 바로 다시 시도할 수 있다
    const retryAfter = Number(response.headers.get("Retry-After")) || undefined;
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      resetIdle();
      buffer += value;
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.trim()) continue;
        const event = JSON.parse(line) as AiStreamEvent;
        onEvent(event.type === "error" && retryAfter ? { ...event, retryAfter } : event);
        if (event.type === "done" || event.type === "error") return;
      }
    }
    fail("network"); // done 없이 끊김
  } catch (error) {
    if (signal.aborted) throw new AbortedByUser();
    if (idle.signal.aborted) return fail("timeout");
    if (error instanceof TypeError) return fail("network"); // fetch·스트림 읽기 실패
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
