import { describe, expect, it } from "vitest";
import { createRateLimiter, parseLimit, rateKey } from "./rateLimit";

const MIN = 60_000;
const DAY = 24 * 60 * MIN;

describe("createRateLimiter", () => {
  it("한도 안의 호출은 허용", () => {
    const hit = createRateLimiter([{ limit: 3, windowMs: MIN }]);
    expect([hit("a", 0), hit("a", 1), hit("a", 2)]).toEqual([null, null, null]);
  });

  it("한도를 넘으면 창이 끝날 때까지 남은 시간을 돌려준다", () => {
    const hit = createRateLimiter([{ limit: 2, windowMs: MIN }]);
    hit("a", 0);
    hit("a", 10);
    expect(hit("a", 1_000)?.waitMs).toBe(MIN - 1_000);
  });

  it("창이 지나면 다시 허용", () => {
    const hit = createRateLimiter([{ limit: 1, windowMs: MIN }]);
    hit("a", 0);
    expect(hit("a", MIN - 1)).not.toBeNull();
    expect(hit("a", MIN)).toBeNull();
  });

  it("키(IP)마다 따로 센다", () => {
    const hit = createRateLimiter([{ limit: 1, windowMs: MIN }]);
    expect(hit("a", 0)).toBeNull();
    expect(hit("b", 0)).toBeNull();
    expect(hit("a", 0)).not.toBeNull();
  });

  it("분 한도가 남아도 하루 한도를 넘으면 막고 걸린 규칙을 알려 준다 — 막힌 호출은 세지 않는다", () => {
    const minute = { limit: 2, windowMs: MIN };
    const day = { limit: 3, windowMs: DAY };
    const hit = createRateLimiter([minute, day]);
    expect(hit("a", 0)).toBeNull();
    expect(hit("a", 0)).toBeNull();
    expect(hit("a", 0)).toEqual({ rule: minute, waitMs: MIN });
    expect(hit("a", MIN)).toBeNull(); // 하루 3번째
    expect(hit("a", 2 * MIN)).toEqual({ rule: day, waitMs: DAY - 2 * MIN });
    // 하루 창이 끝나기 1분 안이어도 남은 시간이 아니라 규칙으로 가린다
    expect(hit("a", DAY - 30_000)?.rule).toBe(day);
    expect(hit("a", DAY)).toBeNull();
  });

  it("두 규칙에 함께 걸리면 더 오래 기다려야 하는 규칙", () => {
    const minute = { limit: 1, windowMs: MIN };
    const day = { limit: 1, windowMs: DAY };
    const hit = createRateLimiter([minute, day]);
    hit("a", 0);
    expect(hit("a", 0)?.rule).toBe(day);
  });
});

describe("createRateLimiter 키 상한", () => {
  it("키가 상한을 넘으면 가장 오래된 키부터 지운다 — 맵이 주소 수만큼 자라지 않는다", () => {
    const hit = createRateLimiter([{ limit: 1, windowMs: DAY }], 2);
    hit("a", 0);
    hit("b", 1);
    hit("c", 2); // a가 밀려난다
    expect(hit("b", 3)).not.toBeNull();
    expect(hit("c", 3)).not.toBeNull();
    expect(hit("a", 3)).toBeNull(); // 새로 센다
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
