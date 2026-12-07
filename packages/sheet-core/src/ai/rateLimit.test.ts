import { describe, expect, it } from "vitest";
import { createRateLimiter, parseLimit, rateKey } from "./rateLimit";

const MIN = 60_000;
const DAY = 24 * 60 * MIN;

describe("createRateLimiter", () => {
  it("한도 안의 호출은 허용", () => {
    const hit = createRateLimiter([{ limit: 3, windowMs: MIN }]);
    expect([hit("a", 0), hit("a", 1), hit("a", 2)]).toEqual([0, 0, 0]);
  });

  it("한도를 넘으면 창이 끝날 때까지 남은 시간을 돌려준다", () => {
    const hit = createRateLimiter([{ limit: 2, windowMs: MIN }]);
    hit("a", 0);
    hit("a", 10);
    expect(hit("a", 1_000)).toBe(MIN - 1_000);
  });

  it("창이 지나면 다시 허용", () => {
    const hit = createRateLimiter([{ limit: 1, windowMs: MIN }]);
    hit("a", 0);
    expect(hit("a", MIN - 1)).toBeGreaterThan(0);
    expect(hit("a", MIN)).toBe(0);
  });

  it("키(IP)마다 따로 센다", () => {
    const hit = createRateLimiter([{ limit: 1, windowMs: MIN }]);
    expect(hit("a", 0)).toBe(0);
    expect(hit("b", 0)).toBe(0);
    expect(hit("a", 0)).toBeGreaterThan(0);
  });

  it("분 한도가 남아도 하루 한도를 넘으면 막는다 — 막힌 호출은 세지 않는다", () => {
    const hit = createRateLimiter([
      { limit: 2, windowMs: MIN },
      { limit: 3, windowMs: DAY },
    ]);
    expect(hit("a", 0)).toBe(0);
    expect(hit("a", 0)).toBe(0);
    expect(hit("a", 0)).toBe(MIN); // 분 한도
    expect(hit("a", MIN)).toBe(0); // 하루 3번째
    expect(hit("a", 2 * MIN)).toBe(DAY - 2 * MIN); // 하루 한도
    expect(hit("a", DAY)).toBe(0);
  });
});

describe("createRateLimiter 키 상한", () => {
  it("키가 상한을 넘으면 가장 오래된 키부터 지운다 — 맵이 주소 수만큼 자라지 않는다", () => {
    const hit = createRateLimiter([{ limit: 1, windowMs: DAY }], 2);
    hit("a", 0);
    hit("b", 1);
    hit("c", 2); // a가 밀려난다
    expect(hit("b", 3)).toBeGreaterThan(0);
    expect(hit("c", 3)).toBeGreaterThan(0);
    expect(hit("a", 3)).toBe(0); // 새로 센다
  });
});

describe("rateKey", () => {
  it("IPv4는 그대로, IPv6는 /64로 묶는다", () => {
    expect(rateKey("203.0.113.7")).toBe("203.0.113.7");
    expect(rateKey("2001:db8:1:2:aaaa::1")).toBe("2001:db8:1:2::/64");
    expect(rateKey("2001:0DB8:0001:0002:ffff:1:2:3")).toBe("2001:db8:1:2::/64");
    expect(rateKey("2001:db8::5")).toBe("2001:db8:0:0::/64");
    expect(rateKey("::1")).toBe("0:0:0:0::/64");
  });
});

describe("parseLimit", () => {
  it("양의 정수만 받고 나머지는 기본값", () => {
    expect(parseLimit("5", 10)).toBe(5);
    for (const bad of [undefined, "", "0", "-1", "1.5", "abc"]) expect(parseLimit(bad, 10)).toBe(10);
  });
});
