// AI 호출 횟수 제한. 키(IP)마다 고정 창(windowMs) 안의 호출 수를 센다. 시간은 인자로 받아 순수하게 유지한다.
// ponytail: 서버 인스턴스 메모리라 인스턴스마다 따로 센다(서버리스에서 인스턴스가 늘면 한도도 그만큼 느슨). 정확한 전역 한도가 필요하면 공유 저장소(KV 등)로 옮긴다.

export interface RateRule {
  limit: number;
  windowMs: number;
}

// 허용이면 null, 초과면 가장 오래 기다려야 하는 규칙과 남은 ms. 초과한 호출은 세지 않는다.
// ponytail: 맵이 아직 창이 살아 있는 키로 가득 차도 가장 오래된 키를 밀어낸다 — 주소를 많이 가진 쪽(IPv6 /48 등)은
// 자기 하루 횟수를 초기화할 수 있다. 막아야 하면 공유 저장소로 옮길 때 함께 푼다.
// 창마다 키는 maxKeys개까지 — 새 창은 지우고 다시 넣어 Map이 창 시작 순서를 지키므로, 앞에서부터 지난 창을 지우고
// 그래도 넘치면 가장 오래된 키를 지운다(그 키의 횟수가 초기화되는 대가로 메모리·CPU가 주소 수에 묶이지 않는다).
export function createRateLimiter(rules: RateRule[], maxKeys = 10_000) {
  const windows = rules.map((rule) => ({ rule, map: new Map<string, { start: number; count: number }>() }));
  return function hit(key: string, now: number): { rule: RateRule; waitMs: number } | null {
    let blocked: { rule: RateRule; waitMs: number } | null = null;
    const current = windows.map(({ rule, map }) => {
      let w = map.get(key);
      if (!w || now - w.start >= rule.windowMs) {
        w = { start: now, count: 0 };
        map.delete(key);
        map.set(key, w);
        for (const [k, v] of map) {
          if (map.size <= maxKeys && now - v.start < rule.windowMs) break;
          map.delete(k);
        }
      }
      const waitMs = w.start + rule.windowMs - now;
      if (w.count >= rule.limit && waitMs > (blocked?.waitMs ?? 0)) blocked = { rule, waitMs };
      return w;
    });
    if (!blocked) for (const w of current) w.count++;
    return blocked;
  };
}

// 접속 IP → 횟수를 세는 키. IPv6는 한 가입자가 /64 안의 주소를 마음대로 바꿀 수 있어 앞 64비트로 묶는다.
export function rateKey(ip: string): string {
  if (!ip.includes(":") || ip.includes(".")) return ip; // IPv4, IPv4 섞인 표기는 그대로
  const [head, tail] = ip.toLowerCase().split("::");
  const h = head ? head.split(":") : [];
  const t = tail ? tail.split(":") : [];
  const full = tail === undefined ? h : [...h, ...Array<string>(Math.max(8 - h.length - t.length, 0)).fill("0"), ...t];
  return `${full.slice(0, 4).map((p) => p.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

// 환경 변수 값 → 양의 정수 한도. 비었거나 잘못되면 기본값.
export function parseLimit(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}
