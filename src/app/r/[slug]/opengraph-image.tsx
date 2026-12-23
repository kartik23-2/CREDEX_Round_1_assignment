import { ImageResponse } from "next/og";

import { getPublicReportBySlug } from "@/lib/db/reports";
import { formatPercent, formatUsd } from "@/lib/format";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "TokenTrim by Meterline — LLM Cost Audit Savings";

export default async function OpenGraphImage(context: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await context.params;
  const report =
    slug && /^[A-Za-z0-9_-]{6,32}$/.test(slug) ? await getPublicReportBySlug(slug) : null;

  if (!report) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            backgroundColor: "#0b0f14",
            color: "#edf2f7",
            padding: "64px",
            fontFamily: "sans-serif",
          }}
        >
          <div style={{ fontSize: 24, fontWeight: 700, color: "#22c55e", letterSpacing: 3 }}>
            TOKENTRIM BY METERLINE
          </div>
          <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.1 }}>
            Cut your LLM API bill without lowering quality.
          </div>
          <div style={{ fontSize: 24, color: "#98a8bc" }}>
            Free audit across 6 providers · No login required
          </div>
        </div>
      ),
      { ...size },
    );
  }

  const { results } = report;
  const isLow = results.savingsBand === "low";
  const annual = formatUsd(results.totalAnnualSavings);
  const current = formatUsd(results.currentMonthlyCost);
  const optimized = formatUsd(results.optimizedMonthlyCost);
  const monthly = formatUsd(results.totalMonthlySavings);
  const pct = formatPercent(results.savingsPercent, 0);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #0b0f14 0%, #0f1b17 65%, #0b0f14 100%)",
          color: "#edf2f7",
          padding: "56px 64px",
          fontFamily: "sans-serif",
          border: "2px solid #1f3329",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 700, color: "#22c55e", letterSpacing: 2.5 }}>
            TOKENTRIM BY METERLINE
          </div>
          <div
            style={{
              fontSize: 18,
              color: "#98a8bc",
              border: "1px solid #223041",
              borderRadius: 999,
              padding: "8px 18px",
            }}
          >
            {report.workloadLines.length} workload{report.workloadLines.length === 1 ? "" : "s"} ·
            Verified {report.pricingDate}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 24, color: "#98a8bc", textTransform: "uppercase", letterSpacing: 2 }}>
            {isLow ? "LLM Cost Audit Result" : "Annual Savings Uncovered"}
          </div>
          <div
            style={{
              fontSize: isLow ? 66 : 92,
              fontWeight: 800,
              color: "#22c55e",
              lineHeight: 1.05,
              letterSpacing: -2,
            }}
          >
            {isLow ? "Already running lean" : `Save ${annual}/yr`}
          </div>
          {!isLow && (
            <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 6 }}>
              <span style={{ fontSize: 30, color: "#edf2f7", fontWeight: 600 }}>
                {current}/mo → {optimized}/mo
              </span>
              <span
                style={{
                  fontSize: 24,
                  fontWeight: 700,
                  color: "#04130a",
                  backgroundColor: "#22c55e",
                  padding: "6px 16px",
                  borderRadius: 999,
                }}
              >
                −{pct} ({monthly}/mo)
              </span>
            </div>
          )}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #223041",
            paddingTop: 22,
            fontSize: 20,
            color: "#98a8bc",
          }}
        >
          <span>Model downgrade · routing · prompt caching · 24h batch</span>
          <span style={{ color: "#edf2f7", fontWeight: 600 }}>Email &amp; company stripped</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
