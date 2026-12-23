import { describe, expect, it } from "vitest";

import { calculateWorkloadReport } from "@/lib/cost-engine";
import { sanitizePublicReport } from "@/lib/db/sanitize";
import { DEFAULT_WORKLOAD_LINES } from "@/data/presets";

describe("Public shareable report sanitizer", () => {
  it("strips email, company name, role, and spend band from public payloads", () => {
    const results = calculateWorkloadReport(DEFAULT_WORKLOAD_LINES);
    const sanitized = sanitizePublicReport({
      slug: "abc123def456",
      createdAt: new Date("2026-12-23T10:00:00.000Z"),
      pricingDate: "2026-12-21",
      engineVersion: results.engineVersion,
      workloadJson: DEFAULT_WORKLOAD_LINES,
      resultsJson: results,
      email: "founder@secretcorp.io",
      companyName: "SecretCorp Inc.",
      role: "CTO / VP Engineering",
      spendBand: "$10,000 - $50,000/mo",
    });

    const serialized = JSON.stringify(sanitized);
    expect(serialized).not.toContain("founder@secretcorp.io");
    expect(serialized).not.toContain("SecretCorp Inc.");
    expect(serialized).not.toContain("CTO / VP Engineering");
    expect(serialized).not.toContain("$10,000 - $50,000/mo");

    expect(sanitized.slug).toBe("abc123def456");
    expect(sanitized.workloadLines).toHaveLength(DEFAULT_WORKLOAD_LINES.length);
    expect(sanitized.results.totalAnnualSavings).toBe(results.totalAnnualSavings);
  });
});
