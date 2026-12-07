// AI 호출 횟수 제한. 키(IP)마다 고정 창(windowMs) 안의 호출 수를 센다. 시간은 인자로 받아 순수하게 유지한다.
// ponytail: 서버 인스턴스 메모리라 인스턴스마다 따로 센다(서버리스에서 인스턴스가 늘면 한도도 그만큼 느슨). 정확한 전역 한도가 필요하면 공유 저장소(KV 등)로 옮긴다.

export interface RateRule {
  limit: number;
  windowMs: number;
}

// 허용이면 0, 초과면 다시 시도할 수 있을 때까지 남은 ms. 초과한 호출은 세지 않는다.
export function createRateLimiter(rules: RateRule[]) {
  const windows = rules.map((rule) => ({ rule, map: new Map<string, { start: number; count: number }>() }));
  return function hit(key: string, now: number): number {
    let wait = 0;
    const current = windows.map(({ rule, map }) => {
      let w = map.get(key);
      if (!w || now - w.start >= rule.windowMs) {
        // 지난 창은 버린다 — 키가 끝없이 쌓이지 않게 새 창을 열 때 오래된 키도 정리한다
        if (map.size > 10_000) for (const [k, v] of map) if (now - v.start >= rule.windowMs) map.delete(k);
        w = { start: now, count: 0 };
        map.set(key, w);
      }
      if (w.count >= rule.limit) wait = Math.max(wait, w.start + rule.windowMs - now);
      return w;
    });
    if (wait === 0) for (const w of current) w.count++;
    return wait;
  };
}

// 환경 변수 값 → 양의 정수 한도. 비었거나 잘못되면 기본값.
export function parseLimit(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}
