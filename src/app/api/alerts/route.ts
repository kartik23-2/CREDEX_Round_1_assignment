import { NextResponse } from "next/server";

import { savePriceAlert } from "@/lib/db/reports";
import { checkRateLimit, extractClientIp } from "@/lib/intake/cost-guard";
import { priceAlertRequestSchema } from "@/lib/schemas/lead";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { status: "invalid_request", message: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const parsed = priceAlertRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        status: "invalid_request",
        message: parsed.error.issues[0]?.message ?? "Enter a valid email address.",
      },
      { status: 400 },
    );
  }

  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    return NextResponse.json(
      { status: "invalid_request", message: "Submission rejected." },
      { status: 400 },
    );
  }

  const ip = extractClientIp(request.headers);
  const limit = await checkRateLimit({
    endpoint: "price_alerts",
    ip,
    limit: 5,
    windowSeconds: 600,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      {
        status: "rate_limited",
        message: `Too many requests. Try again in ${limit.retryAfterSeconds}s.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  const saved = await savePriceAlert({
    email: parsed.data.email,
    lines: parsed.data.lines,
  });

  if (!saved.ok) {
    return NextResponse.json(
      {
        status: "storage_unconfigured",
        message: "Database storage is not connected yet in this environment. Add DATABASE_URL to activate price alerts.",
      },
      { status: 503 },
    );
  }

  return NextResponse.json({ status: "ok", message: "Alert saved — we'll notify you when prices drop for your stack." }, { status: 201 });
}
