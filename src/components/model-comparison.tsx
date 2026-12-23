import { ExternalLink } from "lucide-react";

import type { ModelOptionSummary } from "@/lib/cost-engine";
import { formatUsd } from "@/lib/format";

interface ModelComparisonProps {
  options: ModelOptionSummary[];
  lineLabel: string;
}

const TIER_STYLES: Readonly<Record<string, string>> = {
  frontier: "bg-violet-500/15 text-violet-300 ring-violet-400/30",
  mid: "bg-sky-500/15 text-sky-300 ring-sky-400/30",
  economy: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/30",
};

export function ModelComparison({ options, lineLabel }: ModelComparisonProps) {
  return (
    <div className="mt-4 overflow-x-auto rounded-lg border border-[var(--border)]">
      <table className="w-full min-w-[560px] border-collapse text-left text-xs">
        <caption className="sr-only">Top three model options for {lineLabel}</caption>
        <thead>
          <tr className="border-b border-[var(--border)] bg-[var(--surface)] text-[11px] uppercase tracking-wide text-[var(--ink-muted)]">
            <th className="px-3.5 py-2.5 font-medium">Model</th>
            <th className="px-3.5 py-2.5 font-medium">Quality tier</th>
            <th className="px-3.5 py-2.5 font-medium text-right">Est. / mo*</th>
            <th className="px-3.5 py-2.5 font-medium">Trade-off</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border)]">
          {options.map((opt) => (
            <tr
              key={opt.modelId}
              className={opt.isRecommended ? "bg-[var(--accent)]/5" : "bg-transparent"}
            >
              <td className="px-3.5 py-3 align-top">
                <div className="flex flex-wrap items-center gap-1.5">
                  <a
                    href={opt.sourceUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1 font-semibold text-[var(--ink)] hover:text-[var(--accent)] hover:underline"
                  >
                    {opt.modelName}
                    <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
                  </a>
                  {opt.isRecommended && (
                    <span className="rounded-full bg-[var(--accent)]/20 px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
                      Best pick
                    </span>
                  )}
                  {opt.isCurrent && !opt.isRecommended && (
                    <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--ink-muted)] ring-1 ring-[var(--border)]">
                      Current
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">{opt.providerLabel}</p>
              </td>
              <td className="px-3.5 py-3 align-top">
                <span
                  className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ring-1 ${TIER_STYLES[opt.qualityTier] ?? ""}`}
                >
                  {opt.qualityTier}
                </span>
              </td>
              <td className="tabular-nums px-3.5 py-3 text-right align-top font-mono">
                <div className="font-semibold text-[var(--ink)]">
                  {formatUsd(opt.optimizedMonthlyCost)}
                </div>
                <div className="text-[10px] text-[var(--ink-muted)]">
                  List: {formatUsd(opt.baseMonthlyCost)}
                </div>
              </td>
              <td className="px-3.5 py-3 align-top text-[var(--ink-muted)]">{opt.tradeOff}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-[10px] text-[var(--ink-muted)]">
        *Est. / mo applies your repeated-prefix caching and 24h batch shares to each model individually (single-model comparison before routing).
      </p>
    </div>
  );
}
