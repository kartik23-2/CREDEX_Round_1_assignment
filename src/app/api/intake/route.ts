import { NextResponse } from "next/server";

import {
  checkRateLimit,
  extractClientIp,
  recordActualLlmCost,
  reserveDailyLlmBudget,
} from "@/lib/intake/cost-guard";
import { isAiIntakeConfigured, parseWorkloadDescription } from "@/lib/intake/parse-workload";
import { intakeRequestSchema } from "@/lib/schemas/intake";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isAiIntakeConfigured()) {
    return NextResponse.json(
      {
        status: "disabled",
        message: "AI intake is currently turned off. Fill out the manual workload form below.",
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { status: "invalid_request", message: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const parsedInput = intakeRequestSchema.safeParse(body);
  if (!parsedInput.success) {
    return NextResponse.json(
      {
        status: "invalid_request",
        message: parsedInput.error.issues[0]?.message ?? "Invalid description.",
      },
      { status: 400 },
    );
  }

  const ip = extractClientIp(request.headers);

  // Per-IP burst + hourly rate limits
  const burst = await checkRateLimit({
    endpoint: "intake_min",
    ip,
    limit: 3,
    windowSeconds: 60,
  });
  if (!burst.allowed) {
    return NextResponse.json(
      {
        status: "rate_limited",
        message: `Too many requests. Try again in ${burst.retryAfterSeconds}s or use the manual form below.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(burst.retryAfterSeconds) },
      },
    );
  }

  const hourly = await checkRateLimit({
    endpoint: "intake_hour",
    ip,
    limit: 12,
    windowSeconds: 3600,
  });
  if (!hourly.allowed) {
    return NextResponse.json(
      {
        status: "rate_limited",
        message: "Hourly AI intake limit reached for your IP. Use the manual form below — it works identically.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(hourly.retryAfterSeconds) },
      },
    );
  }

  // Global daily spend/request safety cap (< $5/day mandate)
  const budget = await reserveDailyLlmBudget();
  if (!budget.allowed) {
    return NextResponse.json(
      {
        status: "cap_reached",
        message:
          budget.reason ??
          "Daily AI intake limit reached. Please enter your workload manually below.",
      },
      { status: 503 },
    );
  }

  const result = await parseWorkloadDescription(parsedInput.data.description);
  await recordActualLlmCost(result.estimatedCostUsd);

  if (!result.ok) {
    return NextResponse.json(
      {
        status: result.reason,
        message: result.message,
      },
      { status: result.reason === "timeout" ? 504 : 502 },
    );
  }

  return NextResponse.json({
    status: "ok",
    provider: result.provider,
    model: result.model,
    lines: result.data.lines,
    assumptionsNote: result.data.assumptionsNote,
  });
}
