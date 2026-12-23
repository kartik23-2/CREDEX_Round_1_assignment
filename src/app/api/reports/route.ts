import { NextResponse } from "next/server";

import { calculateWorkloadReport } from "@/lib/cost-engine";
import { saveReportWithOptionalLead } from "@/lib/db/reports";
import { sendReportEmail } from "@/lib/email/send-report";
import { checkRateLimit, extractClientIp } from "@/lib/intake/cost-guard";
import { createReportRequestSchema } from "@/lib/schemas/lead";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function resolveBaseUrl(request: Request): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (envUrl && !envUrl.includes("localhost")) {
    return envUrl.replace(/\/$/, "");
  }
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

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

  const parsed = createReportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        status: "invalid_request",
        message: parsed.error.issues[0]?.message ?? "Invalid report payload.",
      },
      { status: 400 },
    );
  }

  // Honeypot spam trap — respond quietly with 400 if populated
  if (parsed.data.lead?.website && parsed.data.lead.website.trim().length > 0) {
    return NextResponse.json(
      { status: "invalid_request", message: "Submission rejected." },
      { status: 400 },
    );
  }

  const ip = extractClientIp(request.headers);
  const ipLimit = await checkRateLimit({
    endpoint: "reports_create",
    ip,
    limit: 5,
    windowSeconds: 600,
  });
  if (!ipLimit.allowed) {
    return NextResponse.json(
      {
        status: "rate_limited",
        message: `Too many report saves. Please try again in ${ipLimit.retryAfterSeconds}s.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
      },
    );
  }

  // Prevent email-bombing a third-party inbox
  if (parsed.data.lead?.email) {
    const emailLimit = await checkRateLimit({
      endpoint: "reports_email",
      ip: parsed.data.lead.email.toLowerCase(),
      limit: 1,
      windowSeconds: 300,
    });
    if (!emailLimit.allowed) {
      return NextResponse.json(
        {
          status: "rate_limited",
          message: "A report was just emailed to this address. Wait 5 minutes before resending.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(emailLimit.retryAfterSeconds) },
        },
      );
    }
  }

  // ALWAYS recompute costs deterministically on the server — never trust client totals
  const results = calculateWorkloadReport(parsed.data.lines);

  const sanitizedLead = parsed.data.lead
    ? {
        email: parsed.data.lead.email,
        companyName: parsed.data.lead.companyName || undefined,
        role: parsed.data.lead.role || undefined,
        spendBand: parsed.data.lead.spendBand || undefined,
        source: parsed.data.lead.source,
      }
    : undefined;

  const saved = await saveReportWithOptionalLead({
    lines: parsed.data.lines,
    results,
    lead: sanitizedLead,
  });

  if (!saved.ok) {
    return NextResponse.json(
      {
        status: "storage_unconfigured",
        message:
          "Database storage is not connected yet in this environment. Add DATABASE_URL to enable saved shareable links.",
      },
      { status: 503 },
    );
  }

  const baseUrl = resolveBaseUrl(request);
  const shareUrl = `${baseUrl}/r/${saved.record.slug}`;

  let emailSent = false;
  let emailNote: string | undefined;

  if (sanitizedLead) {
    const delivery = await sendReportEmail({
      to: sanitizedLead.email,
      shareUrl,
      currentMonthlyCost: results.currentMonthlyCost,
      optimizedMonthlyCost: results.optimizedMonthlyCost,
      totalMonthlySavings: results.totalMonthlySavings,
      totalAnnualSavings: results.totalAnnualSavings,
      isHighValue: saved.record.isHighValue,
      pricingLastVerified: results.pricingLastVerified,
    });
    emailSent = delivery.sent;
    emailNote = delivery.note;
  }

  return NextResponse.json(
    {
      status: "ok",
      slug: saved.record.slug,
      shareUrl,
      emailSent,
      emailNote,
      isHighValue: saved.record.isHighValue,
    },
    { status: 201 },
  );
}
