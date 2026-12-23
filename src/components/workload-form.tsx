"use client";

import { ArrowRight, Plus, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";

import { WorkloadLineCard } from "@/components/workload-line-card";
import { DEFAULT_WORKLOAD_LINES, WORKLOAD_PRESETS } from "@/data/presets";
import { calculateWorkloadReport, type WorkloadCostReport } from "@/lib/cost-engine";
import { createClientId, formatUsd } from "@/lib/format";
import type { InferredFieldKey } from "@/lib/schemas/intake";
import { workloadLinesSchema, type WorkloadLine } from "@/lib/schemas/workload";
import { loadWorkloadState, saveWorkloadState } from "@/lib/storage";

export function WorkloadForm() {
  const [lines, setLines] = useState<WorkloadLine[]>(DEFAULT_WORKLOAD_LINES);
  const [inferredMap, setInferredMap] = useState<Record<string, InferredFieldKey[]>>({});
  const [hydrated, setHydrated] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [report, setReport] = useState<WorkloadCostReport | null>(null);

  // Restore saved form state after hydration to avoid SSR/client mismatch
  useEffect(() => {
    const saved = loadWorkloadState();
    if (saved) {
      setLines(saved.lines);
      setInferredMap(saved.inferredMap);
    }
    setHydrated(true);
  }, []);

  // Persist every edit cleanly across page reloads
  useEffect(() => {
    if (!hydrated) return;
    saveWorkloadState({
      lines,
      intakeDraft: "",
      inferredMap,
    });
  }, [hydrated, lines, inferredMap]);

  const handleUpdateLine = (id: string, updated: WorkloadLine) => {
    setLines((prev) => prev.map((item) => (item.id === id ? updated : item)));
    setValidationError(null);
  };

  const handleDuplicateLine = (source: WorkloadLine) => {
    if (lines.length >= 15) return;
    const copy: WorkloadLine = {
      ...source,
      id: createClientId(),
      label: `${source.label} (copy)`.slice(0, 80),
    };
    setLines((prev) => [...prev, copy]);
  };

  const handleDeleteLine = (id: string) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((item) => item.id !== id));
    setInferredMap((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleAddLine = () => {
    if (lines.length >= 15) return;
    const nextLine: WorkloadLine = {
      id: createClientId(),
      label: `Workload ${lines.length + 1}`,
      modelId: "gpt-6.2-sol",
      requestsPerMonth: 25_000,
      avgInputTokens: 1_500,
      avgOutputTokens: 300,
      taskType: "chat",
      qualityRequirement: "good enough is fine",
      repeatedPrefixShare: 0.25,
      batchShare: 0,
    };
    setLines((prev) => [...prev, nextLine]);
  };

  const handleApplyPreset = (presetLines: WorkloadLine[]) => {
    setLines(presetLines.map((l) => ({ ...l, id: createClientId() })));
    setInferredMap({});
    setReport(null);
    setValidationError(null);
  };

  const handleCalculate = () => {
    const parsed = workloadLinesSchema.safeParse(lines);
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? "Please check your workload inputs.");
      return;
    }
    setValidationError(null);
    setReport(calculateWorkloadReport(parsed.data));
  };

  return (
    <div className="space-y-6">
      {/* Sample presets */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[var(--ink-muted)]">Try a preset:</span>
          {WORKLOAD_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleApplyPreset(preset.lines)}
              className="rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1 text-xs font-medium text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            >
              {preset.name}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => handleApplyPreset(DEFAULT_WORKLOAD_LINES)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)] transition hover:text-[var(--ink)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset defaults
        </button>
      </div>

      {/* Workload lines */}
      <div className="space-y-4">
        {lines.map((line, idx) => (
          <WorkloadLineCard
            key={line.id}
            index={idx}
            line={line}
            canDelete={lines.length > 1}
            inferredFields={inferredMap[line.id]}
            onChange={(updated) => handleUpdateLine(line.id, updated)}
            onDuplicate={() => handleDuplicateLine(line)}
            onDelete={() => handleDeleteLine(line.id)}
          />
        ))}
      </div>

      {validationError && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          {validationError}
        </div>
      )}

      {/* Action bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <button
          type="button"
          onClick={handleAddLine}
          disabled={lines.length >= 15}
          className="inline-flex items-center gap-2 rounded-lg border border-dashed border-[var(--border)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-40"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add workload line ({lines.length}/15)
        </button>

        <button
          type="button"
          onClick={handleCalculate}
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-ink)] shadow-sm transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 focus:ring-offset-[var(--surface)]"
        >
          Calculate savings
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Interim Day 2 calculation preview — replaced by full ResultsDashboard on Day 4 */}
      {report && (
        <div
          role="region"
          aria-label="Cost breakdown preview"
          className="rounded-xl border border-[var(--accent)]/40 bg-[var(--surface-elevated)] p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--ink-muted)]">
                Current / month
              </p>
              <p className="tabular-nums mt-1 font-mono text-2xl font-bold text-[var(--ink)]">
                {formatUsd(report.currentMonthlyCost)}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--ink-muted)]">
                Optimised / month
              </p>
              <p className="tabular-nums mt-1 font-mono text-2xl font-bold text-[var(--accent)]">
                {formatUsd(report.optimizedMonthlyCost)}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--ink-muted)]">
                Annual savings
              </p>
              <p className="tabular-nums mt-1 font-mono text-2xl font-bold text-[var(--accent)]">
                {formatUsd(report.totalAnnualSavings)}
              </p>
            </div>
          </div>
          <p className="mt-4 text-xs text-[var(--ink-muted)]">
            Deterministic engine preview (verified prices as of {report.pricingLastVerified}). Full
            per-line breakdown, lever waterfall chart, and top-3 model comparison arrive on Day 4.
          </p>
        </div>
      )}
    </div>
  );
}
