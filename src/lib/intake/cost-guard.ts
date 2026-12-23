import crypto from "node:crypto";
import { eq, sql } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { llmSpendDaily, rateLimits } from "@/lib/db/schema";

/** Hard safety ceiling enforced below the $5.00/day assignment mandate */
export const DEFAULT_DAILY_SPEND_CAP_USD = 4.0;
export const DEFAULT_DAILY_REQUEST_CAP = 300;
/** Worst-case reservation per single intake call (1,500 chars in + 1,200 tok out on Flash/mini) */
export const INTAKE_WORST_CASE_COST_USD = 0.005;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  backend: "postgres" | "memory";
}

export interface DailyBudgetResult {
  allowed: boolean;
  day: string;
  projectedUsd: number;
  capUsd: number;
  requestCount: number;
  requestCap: number;
  reason?: string;
  backend: "postgres" | "memory";
}

const memoryWindows = new Map<string, { windowStartMs: number; count: number }>();
const memoryDaily = new Map<
  string,
  { estimatedUsd: number; actualUsd: number; requestCount: number; cappedHits: number }
>();

export function hashIp(ip: string): string {
  const salt = process.env.IP_HASH_SALT?.trim() || "tokentrim-dev-salt";
  return crypto.createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

export function getUtcDayKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function getDailySpendCapUsd(): number {
  const parsed = Number(process.env.LLM_DAILY_SPEND_CAP_USD);
  if (Number.isFinite(parsed) && parsed > 0 && parsed <= 5) {
    return parsed;
  }
  return DEFAULT_DAILY_SPEND_CAP_USD;
}

export function getDailyRequestCap(): number {
  const parsed = Number.parseInt(process.env.LLM_DAILY_REQUEST_CAP ?? "", 10);
  if (Number.isFinite(parsed) && parsed > 0) {
    return parsed;
  }
  return DEFAULT_DAILY_REQUEST_CAP;
}

export function estimateIntakeTokenCostUsd(promptTokens: number, outputTokens: number): number {
  // Conservative upper-bound paid-tier equivalent pricing ($0.30/1M in, $2.50/1M out)
  // Free-tier Gemini bills $0, so this tracks worst-case paid equivalent safely.
  const inputUsd = (Math.max(0, promptTokens) / 1_000_000) * 0.3;
  const outputUsd = (Math.max(0, outputTokens) / 1_000_000) * 2.5;
  return inputUsd + outputUsd;
}

export async function checkRateLimit(opts: {
  endpoint: string;
  ip: string;
  limit: number;
  windowSeconds: number;
  now?: Date;
}): Promise<RateLimitResult> {
  const now = opts.now ?? new Date();
  const nowMs = now.getTime();
  const windowMs = opts.windowSeconds * 1000;
  const key = `${opts.endpoint}:${hashIp(opts.ip)}`;
  const db = getDb();

  if (!db) {
    const existing = memoryWindows.get(key);
    if (!existing || nowMs - existing.windowStartMs >= windowMs) {
      memoryWindows.set(key, { windowStartMs: nowMs, count: 1 });
      return {
        allowed: true,
        remaining: Math.max(0, opts.limit - 1),
        retryAfterSeconds: 0,
        backend: "memory",
      };
    }

    if (existing.count >= opts.limit) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((existing.windowStartMs + windowMs - nowMs) / 1000),
      );
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds,
        backend: "memory",
      };
    }

    existing.count += 1;
    memoryWindows.set(key, existing);
    return {
      allowed: true,
      remaining: Math.max(0, opts.limit - existing.count),
      retryAfterSeconds: 0,
      backend: "memory",
    };
  }

  // Atomic Postgres upsert for durable serverless rate limiting
  const cutoffIso = new Date(nowMs - windowMs).toISOString();
  const rows = await db
    .insert(rateLimits)
    .values({
      key,
      windowStart: now,
      count: 1,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        windowStart: sql`CASE WHEN ${rateLimits.windowStart} <= ${cutoffIso}::timestamptz THEN ${now.toISOString()}::timestamptz ELSE ${rateLimits.windowStart} END`,
        count: sql`CASE WHEN ${rateLimits.windowStart} <= ${cutoffIso}::timestamptz THEN 1 ELSE ${rateLimits.count} + 1 END`,
        updatedAt: now,
      },
    })
    .returning({ windowStart: rateLimits.windowStart, count: rateLimits.count });

  const row = rows[0];
  const count = row?.count ?? 1;
  const windowStartMs = row?.windowStart ? row.windowStart.getTime() : nowMs;
  const allowed = count <= opts.limit;
  const retryAfterSeconds = allowed
    ? 0
    : Math.max(1, Math.ceil((windowStartMs + windowMs - nowMs) / 1000));

  return {
    allowed,
    remaining: Math.max(0, opts.limit - count),
    retryAfterSeconds,
    backend: "postgres",
  };
}

/**
 * Reserves worst-case budget BEFORE calling the LLM so concurrent requests
 * cannot race past the daily $5/day safety ceiling.
 */
export async function reserveDailyLlmBudget(now = new Date()): Promise<DailyBudgetResult> {
  const day = getUtcDayKey(now);
  const capUsd = getDailySpendCapUsd();
  const requestCap = getDailyRequestCap();
  const db = getDb();

  if (!db) {
    const entry = memoryDaily.get(day) ?? {
      estimatedUsd: 0,
      actualUsd: 0,
      requestCount: 0,
      cappedHits: 0,
    };

    const projectedUsd = entry.estimatedUsd + INTAKE_WORST_CASE_COST_USD;
    if (projectedUsd > capUsd || entry.requestCount + 1 > requestCap) {
      entry.cappedHits += 1;
      memoryDaily.set(day, entry);
      return {
        allowed: false,
        day,
        projectedUsd,
        capUsd,
        requestCount: entry.requestCount,
        requestCap,
        reason:
          projectedUsd > capUsd
            ? "Daily AI spend safety cap reached."
            : "Daily AI intake request cap reached.",
        backend: "memory",
      };
    }

    entry.estimatedUsd = projectedUsd;
    entry.requestCount += 1;
    memoryDaily.set(day, entry);

    return {
      allowed: true,
      day,
      projectedUsd,
      capUsd,
      requestCount: entry.requestCount,
      requestCap,
      backend: "memory",
    };
  }

  await db
    .insert(llmSpendDaily)
    .values({
      day,
      estimatedUsd: 0,
      actualUsd: 0,
      requestCount: 0,
      cappedHits: 0,
      updatedAt: now,
    })
    .onConflictDoNothing({ target: llmSpendDaily.day });

  const updated = await db
    .update(llmSpendDaily)
    .set({
      estimatedUsd: sql`${llmSpendDaily.estimatedUsd} + ${INTAKE_WORST_CASE_COST_USD}`,
      requestCount: sql`${llmSpendDaily.requestCount} + 1`,
      updatedAt: now,
    })
    .where(
      sql`${llmSpendDaily.day} = ${day}
        AND ${llmSpendDaily.estimatedUsd} + ${INTAKE_WORST_CASE_COST_USD} <= ${capUsd}
        AND ${llmSpendDaily.requestCount} + 1 <= ${requestCap}`,
    )
    .returning({
      estimatedUsd: llmSpendDaily.estimatedUsd,
      requestCount: llmSpendDaily.requestCount,
    });

  const row = updated[0];
  if (!row) {
    await db
      .update(llmSpendDaily)
      .set({
        cappedHits: sql`${llmSpendDaily.cappedHits} + 1`,
        updatedAt: now,
      })
      .where(eq(llmSpendDaily.day, day));

    const currentRows = await db
      .select({
        estimatedUsd: llmSpendDaily.estimatedUsd,
        requestCount: llmSpendDaily.requestCount,
      })
      .from(llmSpendDaily)
      .where(eq(llmSpendDaily.day, day));
    const current = currentRows[0];

    return {
      allowed: false,
      day,
      projectedUsd: (current?.estimatedUsd ?? capUsd) + INTAKE_WORST_CASE_COST_USD,
      capUsd,
      requestCount: current?.requestCount ?? requestCap,
      requestCap,
      reason: "Daily AI safety cap reached. Please use the manual form below.",
      backend: "postgres",
    };
  }

  return {
    allowed: true,
    day,
    projectedUsd: row.estimatedUsd,
    capUsd,
    requestCount: row.requestCount,
    requestCap,
    backend: "postgres",
  };
}

export async function recordActualLlmCost(
  actualUsd: number,
  now = new Date(),
): Promise<void> {
  const safeCost = Number.isFinite(actualUsd) && actualUsd >= 0 ? actualUsd : 0;
  const day = getUtcDayKey(now);
  const db = getDb();

  if (!db) {
    const entry = memoryDaily.get(day);
    if (entry) {
      entry.actualUsd += safeCost;
      memoryDaily.set(day, entry);
    }
    return;
  }

  await db
    .update(llmSpendDaily)
    .set({
      actualUsd: sql`${llmSpendDaily.actualUsd} + ${safeCost}`,
      updatedAt: now,
    })
    .where(eq(llmSpendDaily.day, day));
}

/**
 * Helper strictly for unit tests to clear in-memory guard state between runs.
 */
export function __resetMemoryGuardsForTests(): void {
  memoryWindows.clear();
  memoryDaily.clear();
}
