"use client";

import { ArrowRight, Plus, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { IntakeBox } from "@/components/intake-box";
import { IntakeReviewBanner } from "@/components/intake-review-banner";
import { WorkloadLineCard } from "@/components/workload-line-card";
import { DEFAULT_WORKLOAD_LINES, WORKLOAD_PRESETS } from "@/data/presets";
import { calculateWorkloadReport, type WorkloadCostReport } from "@/lib/cost-engine";
import { createClientId, formatUsd } from "@/lib/format";
import type { InferredFieldKey, IntakeExtractedLine } from "@/lib/schemas/intake";
import { workloadLinesSchema, type WorkloadLine } from "@/lib/schemas/workload";
import { loadWorkloadState, saveWorkloadState } from "@/lib/storage";

interface ReviewSummary {
  assumptionsNote: string;
  reasons: string[];
  providerLabel: string;
}

export function WorkloadForm() {
  const [lines, setLines] = useState<WorkloadLine[]>(DEFAULT_WORKLOAD_LINES);
  const [intakeDraft, setIntakeDraft] = useState("");
  const [inferredMap, setInferredMap] = useState<Record<string, InferredFieldKey[]>>({});
  const [reviewSummary, setReviewSummary] = useState<ReviewSummary | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [report, setReport] = useState<WorkloadCostReport | null>(null);

  const manualSectionRef = useRef<HTMLDivElement | null>(null);

  // Restore saved form state after hydration to avoid SSR/client mismatch
  useEffect(() => {
    const saved = loadWorkloadState();
    if (saved) {
      setLines(saved.lines);
      setIntakeDraft(saved.intakeDraft);
      setInferredMap(saved.inferredMap);
    }
    setHydrated(true);
  }, []);

  // Persist every edit cleanly across page reloads
  useEffect(() => {
    if (!hydrated) return;
    saveWorkloadState({
      lines,
      intakeDraft,
      inferredMap,
    });
  }, [hydrated, lines, intakeDraft, inferredMap]);

  const scrollToManualForm = () => {
    manualSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleExtracted = (payload: {
    lines: IntakeExtractedLine[];
    assumptionsNote: string;
    provider: string;
    model: string;
  }) => {
    const nextInferred: Record<string, InferredFieldKey[]> = {};
    const nextReasons: string[] = [];

    const nextLines: WorkloadLine[] = payload.lines.map((extracted) => {
      const id = createClientId();
      if (extracted.inferredFields.length > 0) {
        nextInferred[id] = extracted.inferredFields;
      }
      if (extracted.inferredReason) {
        nextReasons.push(`${extracted.label}: ${extracted.inferredReason}`);
      }
      return {
        id,
        label: extracted.label,
        modelId: extracted.modelId,
        requestsPerMonth: extracted.requestsPerMonth,
        avgInputTokens: extracted.avgInputTokens,
        avgOutputTokens: extracted.avgOutputTokens,
        taskType: extracted.taskType,
        qualityRequirement: extracted.qualityRequirement,
        repeatedPrefixShare: extracted.repeatedPrefixShare,
        batchShare: extracted.batchShare,
      };
    });

    setLines(nextLines);
    setInferredMap(nextInferred);
    setReviewSummary({
      assumptionsNote: payload.assumptionsNote,
      reasons: nextReasons,
      providerLabel: payload.model ? `${payload.provider} (${payload.model})` : payload.provider,
    });
    // Mandatory gate: NEVER auto-calculate after AI extraction.
    setReport(null);
    setValidationError(null);
    scrollToManualForm();
  };

  const handleUpdateLine = (id: string, updated: WorkloadLine) => {
    setLines((prev) => prev.map((item) => (item.id === id ? updated : item)));
    // Once a user manually edits a field, clear its inferred badge
    const original = lines.find((item) => item.id === id);
    if (original && inferredMap[id]?.length) {
      const remaining = inferredMap[id].filter(
        (key) => original[key] === updated[key],
      );
      setInferredMap((prev) => ({ ...prev, [id]: remaining }));
    }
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
    setReviewSummary(null);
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

  const totalInferredCount = Object.values(inferredMap).reduce(
    (sum, fields) => sum + fields.length,
    0,
  );

  return (
    <div className="space-y-6">
      <IntakeBox
        draft={intakeDraft}
        onDraftChange={setIntakeDraft}
        onExtracted={handleExtracted}
        onFallbackToManual={scrollToManualForm}
      />

      <div ref={manualSectionRef} className="space-y-5 scroll-mt-6">
        {reviewSummary && (
          <IntakeReviewBanner
            assumptionsNote={reviewSummary.assumptionsNote}
            reasons={reviewSummary.reasons}
            providerLabel={reviewSummary.providerLabel}
            inferredCount={totalInferredCount}
            onDismiss={() => setReviewSummary(null)}
          />
        )}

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
      </div>

      {/* Interim preview — replaced by full ResultsDashboard in the next sprint */}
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
            per-line breakdown, lever waterfall chart, and top-3 model comparison arrive next.
          </p>
        </div>
      )}
    </div>
  );
}
