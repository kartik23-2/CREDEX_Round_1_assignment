import type { WorkloadCostReport } from "@/lib/cost-engine";
import type { WorkloadLine } from "@/lib/schemas/workload";

export interface PublicReportPayload {
  slug: string;
  createdAt: string;
  pricingDate: string;
  engineVersion: string;
  workloadLines: WorkloadLine[];
  results: WorkloadCostReport;
}

export interface RawReportRecord {
  slug: string;
  createdAt: Date | string;
  pricingDate: string;
  engineVersion: string;
  workloadJson: WorkloadLine[];
  resultsJson: WorkloadCostReport;
  /** Possible joined/attached private fields — guaranteed stripped below */
  email?: string | null;
  companyName?: string | null;
  role?: string | null;
  spendBand?: string | null;
}

/**
 * Explicit allow-list projection for public shareable URLs (/r/[slug]).
 * Email, company name, role, and spend band are NEVER forwarded publicly.
 */
export function sanitizePublicReport(record: RawReportRecord): PublicReportPayload {
  return {
    slug: record.slug,
    createdAt:
      record.createdAt instanceof Date
        ? record.createdAt.toISOString()
        : new Date(record.createdAt).toISOString(),
    pricingDate: record.pricingDate,
    engineVersion: record.engineVersion,
    workloadLines: record.workloadJson,
    results: record.resultsJson,
  };
}
