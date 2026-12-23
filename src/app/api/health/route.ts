import { NextResponse } from "next/server";

import { PRICING_LAST_VERIFIED } from "@/data/models";
import { getDb } from "@/lib/db";
import { isAiIntakeConfigured } from "@/lib/intake/parse-workload";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    ok: true,
    aiIntakeAvailable: isAiIntakeConfigured(),
    dbConfigured: getDb() !== null,
    pricingLastVerified: PRICING_LAST_VERIFIED,
  });
}
