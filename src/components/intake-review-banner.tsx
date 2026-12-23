"use client";

import { CheckCircle2, Sparkles, X } from "lucide-react";

interface IntakeReviewBannerProps {
  assumptionsNote: string;
  reasons: string[];
  providerLabel: string;
  inferredCount: number;
  onDismiss: () => void;
}

export function IntakeReviewBanner({
  assumptionsNote,
  reasons,
  providerLabel,
  inferredCount,
  onDismiss,
}: IntakeReviewBannerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-4 text-sm text-[var(--ink)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5">
          <p className="flex flex-wrap items-center gap-2 font-semibold text-amber-200">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Fields extracted — review &amp; edit before calculating
            {inferredCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-medium text-amber-200 ring-1 ring-amber-400/40">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {inferredCount} inferred field{inferredCount === 1 ? "" : "s"}
              </span>
            )}
          </p>
          <p className="text-xs text-[var(--ink-muted)]">
            Parsed via <span className="font-mono text-[var(--ink)]">{providerLabel}</span>. No cost
            has been calculated yet — adjust any amber-badged field below, then click{" "}
            <strong className="text-[var(--ink)]">Calculate savings</strong>.
          </p>
          {assumptionsNote && (
            <p className="text-xs text-amber-100/90">{assumptionsNote}</p>
          )}
          {reasons.length > 0 && (
            <ul className="list-inside list-disc space-y-0.5 pt-1 text-xs text-[var(--ink-muted)]">
              {reasons.map((reason, idx) => (
                <li key={idx}>{reason}</li>
              ))}
            </ul>
          )}
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss review banner"
          className="rounded-md p-1 text-[var(--ink-muted)] transition hover:bg-amber-500/20 hover:text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-amber-300"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
