"use client";

import { Check, Copy, Share2 } from "lucide-react";
import { useState } from "react";

import { formatUsd } from "@/lib/format";

interface ShareBarProps {
  shareUrl: string;
  annualSavings: number;
}

export function ShareBar({ shareUrl, annualSavings }: ShareBarProps) {
  const [copied, setCopied] = useState(false);

  const tweetText =
    annualSavings >= 600
      ? `Just audited our LLM API bill with TokenTrim by Meterline — we could save ${formatUsd(annualSavings)}/yr without lowering quality.`
      : "Just ran our LLM stack through TokenTrim by Meterline — surprisingly clean cost breakdown.";

  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}&url=${encodeURIComponent(shareUrl)}`;
  const linkedInHref = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored cleanly
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            Copied link
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy public link
          </>
        )}
      </button>

      <a
        href={xHref}
        target="_blank"
        rel="noreferrer noopener"
        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition hover:border-[var(--ink-muted)]"
      >
        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
        Share on X
      </a>

      <a
        href={linkedInHref}
        target="_blank"
        rel="noreferrer noopener"
        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition hover:border-[var(--ink-muted)]"
      >
        LinkedIn
      </a>
    </div>
  );
}
