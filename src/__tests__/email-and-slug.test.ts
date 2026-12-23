import { describe, expect, it } from "vitest";

import { generateReportSlug } from "@/lib/db/reports";
import { buildReportEmailContent } from "@/lib/email/send-report";

describe("Report slug generation & transactional email formatting", () => {
  it("generates unique URL-safe non-guessable report slugs", () => {
    const slugs = new Set(Array.from({ length: 50 }, () => generateReportSlug()));
    expect(slugs.size).toBe(50);
    for (const slug of slugs) {
      expect(slug).toMatch(/^[A-Za-z0-9_-]{12}$/);
    }
  });

  it("includes savings figure, share URL, PII note, and Meterline CTA for high-savings reports", () => {
    const email = buildReportEmailContent({
      to: "user@example.com",
      shareUrl: 'https://tokentrim.example/r/abc123def456?x="bad"',
      currentMonthlyCost: 5_000,
      optimizedMonthlyCost: 1_800,
      totalMonthlySavings: 3_200,
      totalAnnualSavings: 38_400,
      isHighValue: true,
      pricingLastVerified: "2026-12-21",
    });

    expect(email.subject).toContain("$38,400");
    expect(email.html).toContain("&quot;bad&quot;"); // escaped safely
    expect(email.html).toContain("Savings above $1,000/month");
    expect(email.html).toContain("stripped from the public report URL");
    expect(email.text).toContain("https://tokentrim.example/r/abc123def456");
  });

  it("uses honest low-savings wording and omits high-value sales pitch under $50/mo", () => {
    const email = buildReportEmailContent({
      to: "lean@example.com",
      shareUrl: "https://tokentrim.example/r/lean12345678",
      currentMonthlyCost: 80,
      optimizedMonthlyCost: 65,
      totalMonthlySavings: 15,
      totalAnnualSavings: 180,
      isHighValue: false,
      pricingLastVerified: "2026-12-21",
    });

    expect(email.subject).not.toContain("Save $");
    expect(email.html).toContain("Your stack is already lean");
    expect(email.html).not.toContain("Savings above $1,000/month");
  });
});
