"use client";

import { Bell, CheckCircle2, Loader2 } from "lucide-react";
import { useState } from "react";

import { formatUsd } from "@/lib/format";
import type { WorkloadLine } from "@/lib/schemas/workload";

interface PriceAlertCardProps {
  lines: WorkloadLine[];
  monthlySavings: number;
}

export function PriceAlertCard({ lines, monthlySavings }: PriceAlertCardProps) {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [loading, setLoading] = useState(false);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, lines, website }),
      });

      const data = (await response.json()) as { status?: string; message?: string };
      if (!response.ok || data.status !== "ok") {
        setError(data.message ?? "Could not save price alert right now.");
        return;
      }

      setDoneMessage(data.message ?? "Subscribed to price-drop alerts for your stack.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-label="Already efficient stack notice"
      className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-6"
    >
      <div className="flex items-start gap-3">
        <Bell className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
        <div className="w-full space-y-3">
          <div>
            <h3 className="text-lg font-semibold text-[var(--ink)]">
              You&apos;re already running a lean stack
            </h3>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              We found {monthlySavings > 0 ? `only ${formatUsd(monthlySavings)}/month` : "no meaningful gap"} to
              trim without lowering quality — and we won&apos;t invent fake savings. Leave your email
              and we&apos;ll ping you when providers drop prices for the models in your stack.
            </p>
          </div>

          {doneMessage ? (
            <p className="inline-flex items-center gap-2 rounded-lg bg-[var(--surface-elevated)] px-3.5 py-2 text-sm font-medium text-[var(--accent)] ring-1 ring-[var(--accent)]/40">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {doneMessage}
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2.5">
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="alert-website">Website</label>
                <input
                  id="alert-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>
              <label htmlFor="price-alert-email" className="sr-only">
                Email for price drop alerts
              </label>
              <input
                id="price-alert-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="min-w-[220px] flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
              />
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-ink)] transition hover:opacity-90 disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Tell me when prices drop
              </button>
            </form>
          )}

          {error && (
            <p role="alert" className="text-xs text-red-300">
              {error}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
