"use client";

import { ArrowRight, Bookmark, CalendarClock, TrendingDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { LeadCaptureModal } from "@/components/lead-capture-modal";
import { LeverChart } from "@/components/lever-chart";
import { ModelComparison } from "@/components/model-comparison";
import { PriceAlertCard } from "@/components/price-alert-card";
import { ShareBar } from "@/components/share-bar";
import type { WorkloadCostReport } from "@/lib/cost-engine";
import { formatPercent, formatUsd } from "@/lib/format";
import type { WorkloadLine } from "@/lib/schemas/workload";

interface ResultsDashboardProps {
  report: WorkloadCostReport;
  lines: WorkloadLine[];
  /** True on public /r/[slug] pages (hides email capture modal trigger) */
  isPublicView?: boolean;
  existingShareUrl?: string;
}

export function ResultsDashboard({
  report,
  lines,
  isPublicView = false,
  existingShareUrl,
}: ResultsDashboardProps) {
  const [modalSource, setModalSource] = useState<"report_save" | "meterline_call" | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(existingShareUrl ?? null);

  return (
    <div className="space-y-6">
      {/* Headline KPI row — screenshot-worthy */}
      <section
        aria-label="Headline savings summary"
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 shadow-md sm:p-8"
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
            <TrendingDown className="h-4 w-4" aria-hidden="true" />
            {report.isAlreadyEfficient ? "Audit Complete — Already Lean" : "Your Savings Breakdown"}
          </div>
          <span className="font-mono text-[11px] text-[var(--ink-muted)]">
            Prices verified {report.pricingLastVerified} · Engine v{report.engineVersion}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--ink-muted)]">
              Current monthly spend
            </p>
            <p className="tabular-nums mt-1.5 font-mono text-3xl font-bold text-[var(--ink)] sm:text-4xl">
              {formatUsd(report.currentMonthlyCost)}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--ink-muted)]">
              Optimised monthly spend
            </p>
            <p className="tabular-nums mt-1.5 font-mono text-3xl font-bold text-[var(--accent)] sm:text-4xl">
              {formatUsd(report.optimizedMonthlyCost)}
            </p>
            {report.savingsPercent >= 1 && (
              <p className="mt-1 inline-flex rounded-full bg-[var(--accent)]/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--accent)]">
                −{formatPercent(report.savingsPercent, 0)} list bill
              </p>
            )}
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--ink-muted)]">
              Annual savings
            </p>
            <p className="tabular-nums mt-1.5 font-mono text-3xl font-bold text-[var(--accent)] sm:text-4xl">
              {formatUsd(report.totalAnnualSavings)}
            </p>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              {formatUsd(report.totalMonthlySavings)}/mo before Meterline discount
            </p>
          </div>
        </div>

        {/* Save / Share action bar — email asked ONLY after user sees results */}
        {!isPublicView && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-5">
            {shareUrl ? (
              <ShareBar shareUrl={shareUrl} annualSavings={report.totalAnnualSavings} />
            ) : (
              <button
                type="button"
                onClick={() => setModalSource("report_save")}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                Save report &amp; get shareable link
              </button>
            )}

            <p className="text-[11px] text-[var(--ink-muted)]">
              Email &amp; company name are stripped from every public share link.
            </p>
          </div>
        )}
      </section>

      {/* Conditional Threshold UX: High savings (> $1,000/mo) */}
      {report.savingsBand === "high" && (
        <section
          aria-label="Meterline committed capacity recommendation"
          className="rounded-2xl border border-[var(--accent)]/60 bg-gradient-to-br from-emerald-500/15 via-[var(--surface-elevated)] to-[var(--surface-elevated)] p-6 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
                High-Savings Opportunity (&gt;$1,000/mo)
              </p>
              <h3 className="text-xl font-bold text-[var(--ink)]">
                Capture an extra{" "}
                <span className="tabular-nums font-mono text-[var(--accent)]">
                  {formatUsd(report.meterlineAdditionalSavings)}/mo
                </span>{" "}
                with Meterline
              </h3>
              <p className="text-sm text-[var(--ink-muted)]">
                On top of list-price optimizations, Meterline&apos;s routing gateway and assumed flat{" "}
                <strong className="text-[var(--ink)]">20% committed-use discount</strong> bring your
                estimated spend down to{" "}
                <strong className="tabular-nums font-mono text-[var(--ink)]">
                  {formatUsd(report.withMeterlineMonthlyCost)}/mo
                </strong>{" "}
                ({formatUsd(report.withMeterlineTotalAnnualSavings)}/yr total savings).
              </p>
            </div>

            {isPublicView ? (
              <Link
                href="/?ref=share"
                className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition hover:opacity-90"
              >
                Audit your own stack
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setModalSource("meterline_call")}
                className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition hover:opacity-90"
              >
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
                Book a 15-min review
              </button>
            )}
          </div>
        </section>
      )}

      {/* Conditional Threshold UX: Low savings (< $50/mo or already efficient) */}
      {report.savingsBand === "low" && !isPublicView && (
        <PriceAlertCard lines={lines} monthlySavings={report.totalMonthlySavings} />
      )}

      {/* Lever contribution chart */}
      <LeverChart report={report} />

      {/* Per-line breakdown */}
      <section aria-label="Per-workload breakdown" className="space-y-4">
        <h3 className="text-lg font-semibold text-[var(--ink)]">Per-workload breakdown</h3>

        {report.lineResults.map((line) => (
          <article
            key={line.lineId}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-3.5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-base font-semibold text-[var(--ink)]">{line.label}</h4>
                  <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] text-[var(--ink-muted)] ring-1 ring-[var(--border)]">
                    {line.taskType}
                  </span>
                  <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] text-[var(--ink-muted)] ring-1 ring-[var(--border)]">
                    {line.qualityRequirement}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                  <span className="font-medium text-[var(--ink)]">{line.currentModelName}</span> (
                  <span className="tabular-nums font-mono">
                    {formatUsd(line.currentMonthlyCost)}/mo
                  </span>
                  ) →{" "}
                  <span className="font-medium text-[var(--accent)]">
                    {line.targetModelName}
                  </span>
                  {line.routing.applied && line.routing.economyModelName
                    ? ` + ${Math.round(line.routing.easyShare * 100)}% routed to ${line.routing.economyModelName}`
                    : ""}{" "}
                  (
                  <span className="tabular-nums font-mono text-[var(--accent)]">
                    {formatUsd(line.optimizedMonthlyCost)}/mo
                  </span>
                  )
                </p>
              </div>

              <div className="text-right">
                <p className="tabular-nums font-mono text-lg font-bold text-[var(--accent)]">
                  {line.totalMonthlySavings > 0
                    ? `Save ${formatUsd(line.totalMonthlySavings)}/mo`
                    : "Optimal"}
                </p>
                <p className="tabular-nums font-mono text-[11px] text-[var(--ink-muted)]">
                  {formatUsd(line.totalAnnualSavings)}/yr
                </p>
              </div>
            </div>

            <p className="mt-3 text-sm text-[var(--ink)]">{line.reason}</p>

            {line.notes.length > 0 && (
              <ul className="mt-2 space-y-0.5 text-[11px] text-[var(--ink-muted)]">
                {line.notes.map((note, idx) => (
                  <li key={idx}>• {note}</li>
                ))}
              </ul>
            )}

            <ModelComparison options={line.topOptions} lineLabel={line.label} />
          </article>
        ))}
      </section>

      {!isPublicView && (
        <LeadCaptureModal
          open={modalSource !== null}
          source={modalSource ?? "report_save"}
          lines={lines}
          annualSavingsLabel={formatUsd(report.totalAnnualSavings)}
          onClose={() => setModalSource(null)}
          onSaved={(info) => setShareUrl(info.shareUrl)}
        />
      )}
    </div>
  );
}
