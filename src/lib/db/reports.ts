import crypto from "node:crypto";
import { eq } from "drizzle-orm";

import type { WorkloadCostReport } from "@/lib/cost-engine";
import { HIGH_SAVINGS_THRESHOLD_USD } from "@/lib/cost-engine";
import { getDb } from "@/lib/db";
import { leads, priceAlerts, reports } from "@/lib/db/schema";
import { sanitizePublicReport, type PublicReportPayload } from "@/lib/db/sanitize";
import type { LeadCaptureInput } from "@/lib/schemas/lead";
import type { WorkloadLine } from "@/lib/schemas/workload";

export function generateReportSlug(bytes = 9): string {
  // 9 random bytes -> 12 URL-safe base64url characters (non-guessable, short)
  return crypto.randomBytes(bytes).toString("base64url");
}

export interface SaveReportInput {
  lines: WorkloadLine[];
  results: WorkloadCostReport;
  lead?: Omit<LeadCaptureInput, "website">;
}

export interface SavedReportRecord {
  id: string;
  slug: string;
  isHighValue: boolean;
}

export async function saveReportWithOptionalLead(
  input: SaveReportInput,
): Promise<{ ok: true; record: SavedReportRecord } | { ok: false; reason: "db_unconfigured" }> {
  const db = getDb();
  if (!db) {
    return { ok: false, reason: "db_unconfigured" };
  }

  const slug = generateReportSlug();
  const isHighValue = input.results.totalMonthlySavings >= HIGH_SAVINGS_THRESHOLD_USD;

  const [insertedReport] = await db
    .insert(reports)
    .values({
      slug,
      workloadJson: input.lines,
      resultsJson: input.results,
      pricingDate: input.results.pricingLastVerified,
      engineVersion: input.results.engineVersion,
      currentMonthlyUsd: input.results.currentMonthlyCost,
      optimizedMonthlyUsd: input.results.optimizedMonthlyCost,
      monthlySavingsUsd: input.results.totalMonthlySavings,
      annualSavingsUsd: input.results.totalAnnualSavings,
      isHighValue,
    })
    .returning({ id: reports.id, slug: reports.slug, isHighValue: reports.isHighValue });

  if (!insertedReport) {
    throw new Error("Failed to insert report row.");
  }

  if (input.lead) {
    await db.insert(leads).values({
      reportId: insertedReport.id,
      email: input.lead.email.toLowerCase(),
      companyName: input.lead.companyName || null,
      role: input.lead.role || null,
      spendBand: input.lead.spendBand || null,
      source: input.lead.source,
    });
  }

  return { ok: true, record: insertedReport };
}

export async function getPublicReportBySlug(slug: string): Promise<PublicReportPayload | null> {
  const db = getDb();
  if (!db) return null;

  // Explicitly select ONLY non-PII columns — never join leads on public reads.
  const rows = await db
    .select({
      slug: reports.slug,
      createdAt: reports.createdAt,
      pricingDate: reports.pricingDate,
      engineVersion: reports.engineVersion,
      workloadJson: reports.workloadJson,
      resultsJson: reports.resultsJson,
    })
    .from(reports)
    .where(eq(reports.slug, slug))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  return sanitizePublicReport(row);
}

export async function savePriceAlert(input: {
  email: string;
  lines: WorkloadLine[];
  reportId?: string | null;
}): Promise<{ ok: true } | { ok: false; reason: "db_unconfigured" }> {
  const db = getDb();
  if (!db) {
    return { ok: false, reason: "db_unconfigured" };
  }

  await db.insert(priceAlerts).values({
    email: input.email.toLowerCase(),
    reportId: input.reportId ?? null,
    stackSnapshotJson: input.lines,
  });

  return { ok: true };
}
