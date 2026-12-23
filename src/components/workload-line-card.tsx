"use client";

import { Copy, Sparkles, Trash2 } from "lucide-react";

import { MODELS, PROVIDERS } from "@/data/models";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "@/data/model-tiers";
import type { InferredFieldKey } from "@/lib/schemas/intake";
import type { WorkloadLine } from "@/lib/schemas/workload";

interface WorkloadLineCardProps {
  index: number;
  line: WorkloadLine;
  canDelete: boolean;
  inferredFields?: ReadonlyArray<InferredFieldKey>;
  onChange: (updated: WorkloadLine) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

function InferredBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300 ring-1 ring-amber-400/30"
      title="Estimated by AI intake — please verify before calculating"
    >
      <Sparkles className="h-3 w-3" aria-hidden="true" />
      Inferred
    </span>
  );
}

function parsePositiveInt(raw: string, fallback: number): number {
  const cleaned = raw.replaceAll(",", "").trim();
  const parsed = Number.parseInt(cleaned, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return parsed;
}

export function WorkloadLineCard({
  index,
  line,
  canDelete,
  inferredFields = [],
  onChange,
  onDuplicate,
  onDelete,
}: WorkloadLineCardProps) {
  const isInferred = (field: InferredFieldKey) => inferredFields.includes(field);
  const idPrefix = `line-${line.id}`;

  const update = <K extends keyof WorkloadLine>(key: K, value: WorkloadLine[K]) => {
    onChange({ ...line, [key]: value });
  };

  return (
    <section
      aria-label={`Workload line ${index + 1}: ${line.label}`}
      className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-5 shadow-sm"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent)]/15 font-mono text-xs font-semibold text-[var(--accent)]">
            {index + 1}
          </span>
          <label htmlFor={`${idPrefix}-label`} className="sr-only">
            Workload name
          </label>
          <input
            id={`${idPrefix}-label`}
            type="text"
            value={line.label}
            maxLength={80}
            onChange={(e) => update("label", e.target.value)}
            placeholder="e.g., Support chatbot"
            className="w-full max-w-xs rounded-md border border-transparent bg-transparent px-2 py-1 text-base font-semibold text-[var(--ink)] transition hover:border-[var(--border)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onDuplicate}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-muted)] transition hover:border-[var(--ink-muted)] hover:text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            aria-label={`Duplicate ${line.label}`}
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Duplicate
          </button>
          <button
            type="button"
            onClick={onDelete}
            disabled={!canDelete}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-muted)] transition hover:border-red-500/60 hover:text-red-400 focus:outline-none focus:ring-2 focus:ring-red-400 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label={`Remove ${line.label}`}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Remove
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* Field 1: Provider & Model */}
        <div className="sm:col-span-2 lg:col-span-1">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor={`${idPrefix}-model`} className="text-xs font-medium text-[var(--ink-muted)]">
              Current provider &amp; model
            </label>
            <InferredBadge show={isInferred("modelId")} />
          </div>
          <select
            id={`${idPrefix}-model`}
            value={line.modelId}
            onChange={(e) => update("modelId", e.target.value)}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
          >
            {PROVIDERS.map((provider) => (
              <optgroup key={provider.id} label={provider.label}>
                {MODELS.filter((m) => m.provider === provider.id).map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.name} (${model.inputPerM}/${model.outputPerM} per 1M)
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        {/* Field 2: Task Type */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor={`${idPrefix}-task`} className="text-xs font-medium text-[var(--ink-muted)]">
              Task type
            </label>
            <InferredBadge show={isInferred("taskType")} />
          </div>
          <select
            id={`${idPrefix}-task`}
            value={line.taskType}
            onChange={(e) => update("taskType", e.target.value as WorkloadLine["taskType"])}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
          >
            {TASK_TYPES.map((task) => (
              <option key={task} value={task}>
                {task}
              </option>
            ))}
          </select>
        </div>

        {/* Field 3: Quality Requirement */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor={`${idPrefix}-quality`} className="text-xs font-medium text-[var(--ink-muted)]">
              Quality requirement
            </label>
            <InferredBadge show={isInferred("qualityRequirement")} />
          </div>
          <select
            id={`${idPrefix}-quality`}
            value={line.qualityRequirement}
            onChange={(e) =>
              update("qualityRequirement", e.target.value as WorkloadLine["qualityRequirement"])
            }
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
          >
            {QUALITY_REQUIREMENTS.map((req) => (
              <option key={req} value={req}>
                {req}
              </option>
            ))}
          </select>
        </div>

        {/* Field 4: Requests / month */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor={`${idPrefix}-requests`} className="text-xs font-medium text-[var(--ink-muted)]">
              Requests / month
            </label>
            <InferredBadge show={isInferred("requestsPerMonth")} />
          </div>
          <input
            id={`${idPrefix}-requests`}
            type="number"
            min={1}
            max={1_000_000_000}
            step={1}
            value={line.requestsPerMonth}
            onChange={(e) => update("requestsPerMonth", parsePositiveInt(e.target.value, 1))}
            className="tabular-nums w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
          />
        </div>

        {/* Field 5: Avg input tokens */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor={`${idPrefix}-input-tok`} className="text-xs font-medium text-[var(--ink-muted)]">
              Avg input tokens / req
            </label>
            <InferredBadge show={isInferred("avgInputTokens")} />
          </div>
          <input
            id={`${idPrefix}-input-tok`}
            type="number"
            min={1}
            max={1_000_000}
            step={1}
            value={line.avgInputTokens}
            onChange={(e) => update("avgInputTokens", parsePositiveInt(e.target.value, 1))}
            className="tabular-nums w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
          />
        </div>

        {/* Field 6: Avg output tokens */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor={`${idPrefix}-output-tok`} className="text-xs font-medium text-[var(--ink-muted)]">
              Avg output tokens / req
            </label>
            <InferredBadge show={isInferred("avgOutputTokens")} />
          </div>
          <input
            id={`${idPrefix}-output-tok`}
            type="number"
            min={1}
            max={400_000}
            step={1}
            value={line.avgOutputTokens}
            onChange={(e) => update("avgOutputTokens", parsePositiveInt(e.target.value, 1))}
            className="tabular-nums w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-mono text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
          />
        </div>
      </div>

      {/* Sliders row: Repeated prefix (caching) & Batch share */}
      <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-4 sm:grid-cols-2">
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor={`${idPrefix}-prefix`} className="text-xs font-medium text-[var(--ink-muted)]">
              Repeated input prefix (caching)
            </label>
            <div className="flex items-center gap-2">
              <InferredBadge show={isInferred("repeatedPrefixShare")} />
              <span className="tabular-nums font-mono text-xs font-semibold text-[var(--ink)]">
                {Math.round(line.repeatedPrefixShare * 100)}%
              </span>
            </div>
          </div>
          <input
            id={`${idPrefix}-prefix`}
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(line.repeatedPrefixShare * 100)}
            onChange={(e) => update("repeatedPrefixShare", Number(e.target.value) / 100)}
            className="h-2 w-full cursor-pointer accent-[var(--accent)]"
          />
          <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
            Share of input that is a shared system prompt, tools, or context (~
            {Math.round(line.avgInputTokens * line.repeatedPrefixShare).toLocaleString()} tokens/req).
          </p>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor={`${idPrefix}-batch`} className="text-xs font-medium text-[var(--ink-muted)]">
              Can wait up to 24h (batch pricing)
            </label>
            <div className="flex items-center gap-2">
              <InferredBadge show={isInferred("batchShare")} />
              <span className="tabular-nums font-mono text-xs font-semibold text-[var(--ink)]">
                {Math.round(line.batchShare * 100)}%
              </span>
            </div>
          </div>
          <input
            id={`${idPrefix}-batch`}
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(line.batchShare * 100)}
            onChange={(e) => update("batchShare", Number(e.target.value) / 100)}
            className="h-2 w-full cursor-pointer accent-[var(--accent)]"
          />
          <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
            Async jobs, evals, or nightly pipelines eligible for 24-hour Batch API discounts.
          </p>
        </div>
      </div>
    </section>
  );
}
