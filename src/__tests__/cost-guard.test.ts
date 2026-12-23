import { beforeEach, describe, expect, it } from "vitest";

import {
  __resetMemoryGuardsForTests,
  checkRateLimit,
  estimateIntakeTokenCostUsd,
  hashIp,
  reserveDailyLlmBudget,
} from "@/lib/intake/cost-guard";

describe("Abuse protection and daily spend cap", () => {
  beforeEach(() => {
    delete process.env.DATABASE_URL;
    delete process.env.LLM_DAILY_SPEND_CAP_USD;
    delete process.env.LLM_DAILY_REQUEST_CAP;
    __resetMemoryGuardsForTests();
  });

  it("hashes visitor IPs deterministically without storing raw IP addresses", () => {
    const hashed = hashIp("203.0.113.42");
    expect(hashed).not.toContain("203.0.113.42");
    expect(hashed).toHaveLength(32);
    expect(hashIp("203.0.113.42")).toBe(hashed);
    expect(hashIp("203.0.113.43")).not.toBe(hashed);
  });

  it("enforces per-IP fixed-window rate limits and resets after window expires", async () => {
    const start = new Date("2026-12-23T10:00:00.000Z");

    const r1 = await checkRateLimit({ endpoint: "intake", ip: "1.2.3.4", limit: 2, windowSeconds: 60, now: start });
    const r2 = await checkRateLimit({ endpoint: "intake", ip: "1.2.3.4", limit: 2, windowSeconds: 60, now: start });
    const r3 = await checkRateLimit({ endpoint: "intake", ip: "1.2.3.4", limit: 2, windowSeconds: 60, now: start });

    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(false);
    expect(r3.retryAfterSeconds).toBeGreaterThan(0);

    const afterWindow = new Date(start.getTime() + 61_000);
    const r4 = await checkRateLimit({ endpoint: "intake", ip: "1.2.3.4", limit: 2, windowSeconds: 60, now: afterWindow });
    expect(r4.allowed).toBe(true);
  });

  it("blocks LLM calls once the global daily spend cap is reached", async () => {
    process.env.LLM_DAILY_SPEND_CAP_USD = "0.01"; // allows 2 reservations of $0.005
    const now = new Date("2026-12-23T12:00:00.000Z");

    const first = await reserveDailyLlmBudget(now);
    const second = await reserveDailyLlmBudget(now);
    const third = await reserveDailyLlmBudget(now);

    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(true);
    expect(third.allowed).toBe(false);
    expect(third.reason).toContain("cap");
  });

  it("never lets env cap override above the $5/day safety ceiling", async () => {
    process.env.LLM_DAILY_SPEND_CAP_USD = "500";
    const result = await reserveDailyLlmBudget(new Date("2026-12-23T12:00:00.000Z"));
    expect(result.capUsd).toBeLessThanOrEqual(5);
  });

  it("estimates positive token cost conservatively", () => {
    const cost = estimateIntakeTokenCostUsd(1000, 500);
    expect(cost).toBeGreaterThan(0);
    expect(cost).toBeLessThan(0.005);
  });
});
