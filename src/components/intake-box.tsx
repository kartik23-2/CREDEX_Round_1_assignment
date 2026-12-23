"use client";

import { AlertCircle, Loader2, Sparkles } from "lucide-react";
import { useState } from "react";

import {
  MAX_INTAKE_INPUT_CHARS,
  MIN_INTAKE_INPUT_CHARS,
  type IntakeExtractedLine,
} from "@/lib/schemas/intake";

export const EXAMPLE_INTAKE_PROMPT =
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

interface IntakeBoxProps {
  draft: string;
  onDraftChange: (value: string) => void;
  onExtracted: (payload: {
    lines: IntakeExtractedLine[];
    assumptionsNote: string;
    provider: string;
    model: string;
  }) => void;
  onFallbackToManual: () => void;
}

export function IntakeBox({
  draft,
  onDraftChange,
  onExtracted,
  onFallbackToManual,
}: IntakeBoxProps) {
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const trimmedLen = draft.trim().length;
  const remaining = MAX_INTAKE_INPUT_CHARS - draft.length;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (loading) return;

    if (trimmedLen < MIN_INTAKE_INPUT_CHARS) {
      setErrorMessage(
        `Write at least ${MIN_INTAKE_INPUT_CHARS} characters, or use the manual form below.`,
      );
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: draft }),
      });

      const data = (await response.json()) as {
        status?: string;
        message?: string;
        lines?: IntakeExtractedLine[];
        assumptionsNote?: string;
        provider?: string;
        model?: string;
      };

      if (!response.ok || data.status !== "ok" || !Array.isArray(data.lines)) {
        setErrorMessage(
          data.message ??
            "Could not parse that description right now. Please fill out the manual form below.",
        );
        return;
      }

      onExtracted({
        lines: data.lines,
        assumptionsNote: data.assumptionsNote ?? "",
        provider: data.provider ?? "ai",
        model: data.model ?? "",
      });
    } catch {
      setErrorMessage(
        "Network error reaching AI intake. No problem — fill out the manual form below instead.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-label="Plain-English workload intake"
      className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-5 shadow-sm"
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--ink)]">
            <Sparkles className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            Describe your workload in plain English
            <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-muted)] ring-1 ring-[var(--border)]">
              Optional AI helper
            </span>
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Extracts editable fields for your review — never calculates prices or picks models. All
            cost math runs deterministically in code.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            onDraftChange(EXAMPLE_INTAKE_PROMPT);
            setErrorMessage(null);
          }}
          className="text-xs font-medium text-[var(--accent)] transition hover:underline focus:outline-none focus:ring-2 focus:ring-[var(--accent)] rounded"
        >
          Use example
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label htmlFor="plain-english-intake" className="sr-only">
            Describe your LLM workload
          </label>
          <textarea
            id="plain-english-intake"
            rows={3}
            maxLength={MAX_INTAKE_INPUT_CHARS}
            value={draft}
            onChange={(e) => {
              onDraftChange(e.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
            placeholder={`e.g. "${EXAMPLE_INTAKE_PROMPT}"`}
            className="w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]/70 focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
          />
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
            <span>Do not paste API keys or confidential prompts.</span>
            <span className="tabular-nums font-mono">{remaining} chars left</span>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={onFallbackToManual}
              className="shrink-0 font-semibold text-amber-200 underline hover:text-white"
            >
              Jump to manual form
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onFallbackToManual}
            className="text-xs font-medium text-[var(--ink-muted)] transition hover:text-[var(--ink)]"
          >
            Skip AI &amp; edit form manually ↓
          </button>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--accent)]/60 bg-[var(--accent)]/15 px-4 py-2 text-xs font-semibold text-[var(--accent)] transition hover:bg-[var(--accent)]/25 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:cursor-wait disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Extracting fields…
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Extract into form
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
