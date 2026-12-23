import type { WorkloadCostReport } from "@/lib/cost-engine";
import { formatPercent, formatUsd } from "@/lib/format";

interface LeverChartProps {
  report: WorkloadCostReport;
}

const BAR_COLORS: Readonly<Record<string, string>> = {
  downgrade: "bg-emerald-500",
  routing: "bg-teal-400",
  caching: "bg-sky-400",
  batch: "bg-indigo-400",
};

export function LeverChart({ report }: LeverChartProps) {
  const rows = report.leverOrder.map((lever) => {
    const amount = report.levers[lever.key];
    const pctOfCurrent =
      report.currentMonthlyCost > 0 ? (amount / report.currentMonthlyCost) * 100 : 0;
    return {
      key: lever.key,
      label: lever.label,
      why: lever.why,
      amount,
      pctOfCurrent,
    };
  });

  const maxValue = Math.max(
    report.meterlineAdditionalSavings,
    ...rows.map((r) => r.amount),
    1,
  );

  return (
    <section
      aria-label="Savings contribution by optimization lever"
      className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 shadow-sm"
    >
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold text-[var(--ink)]">
            Where your monthly savings come from
          </h3>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Applied in strict order so levers never double-count. Totals sum exactly to{" "}
            <span className="tabular-nums font-mono font-semibold text-[var(--ink)]">
              {formatUsd(report.totalMonthlySavings)}/mo
            </span>{" "}
            before Meterline&apos;s optional discount.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {rows.map((row, idx) => {
          const widthPct = row.amount > 0 ? Math.max(3, (row.amount / maxValue) * 100) : 0;
          return (
            <div key={row.key} className="space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="font-medium text-[var(--ink)]">
                  <span className="mr-2 font-mono text-xs text-[var(--ink-muted)]">
                    {idx + 1}.
                  </span>
                  {row.label}
                </span>
                <span className="tabular-nums font-mono text-xs font-semibold text-[var(--ink)]">
                  {formatUsd(row.amount)}/mo{" "}
                  <span className="text-[var(--ink-muted)]">
                    ({formatPercent(row.pctOfCurrent, 1)} of current bill)
                  </span>
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--surface)]">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${BAR_COLORS[row.key] ?? "bg-[var(--accent)]"}`}
                  style={{ width: `${widthPct}%` }}
                  role="img"
                  aria-label={`${row.label}: ${formatUsd(row.amount)} per month`}
                />
              </div>
              <p className="text-[11px] text-[var(--ink-muted)]">{row.why}</p>
            </div>
          );
        })}

        {/* Stage 5 — Clearly separated Meterline committed capacity bar */}
        <div className="mt-2 border-t border-dashed border-[var(--border)] pt-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <span className="font-medium text-[var(--accent)]">
                <span className="mr-2 font-mono text-xs text-[var(--ink-muted)]">5.</span>
                Meterline committed capacity (flat 20% off optimized list)
              </span>
              <span className="tabular-nums font-mono text-xs font-semibold text-[var(--accent)]">
                +{formatUsd(report.meterlineAdditionalSavings)}/mo
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--surface)] ring-1 ring-dashed ring-[var(--accent)]/50">
              <div
                className="h-full rounded-full bg-[var(--accent)]/70 transition-all duration-300"
                style={{
                  width: `${
                    report.meterlineAdditionalSavings > 0
                      ? Math.max(3, (report.meterlineAdditionalSavings / maxValue) * 100)
                      : 0
                  }%`,
                }}
                role="img"
                aria-label={`Meterline 20% committed capacity: additional ${formatUsd(report.meterlineAdditionalSavings)} per month`}
              />
            </div>
            <p className="text-[11px] text-[var(--ink-muted)]">
              Assumed flat 20% committed-use discount applied strictly on top of your post-lever
              list spend ({formatUsd(report.optimizedMonthlyCost)}/mo), never on your unoptimized bill.
            </p>
          </div>
        </div>
      </div>

      {/* Screen-reader data table fallback */}
      <table className="sr-only">
        <caption>Monthly savings by lever</caption>
        <thead>
          <tr>
            <th>Lever</th>
            <th>Monthly Savings (USD)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              <td>{row.label}</td>
              <td>{formatUsd(row.amount)}</td>
            </tr>
          ))}
          <tr>
            <td>Meterline 20% committed capacity</td>
            <td>{formatUsd(report.meterlineAdditionalSavings)}</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
