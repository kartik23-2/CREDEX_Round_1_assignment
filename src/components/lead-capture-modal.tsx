"use client";

import { CheckCircle2, Loader2, Mail, X } from "lucide-react";
import { useState } from "react";

import { SPEND_BANDS, USER_ROLES } from "@/lib/schemas/lead";
import type { WorkloadLine } from "@/lib/schemas/workload";

interface LeadCaptureModalProps {
  open: boolean;
  source: "report_save" | "meterline_call";
  lines: WorkloadLine[];
  annualSavingsLabel: string;
  onClose: () => void;
  onSaved: (payload: { shareUrl: string; emailSent: boolean; emailNote?: string }) => void;
}

export function LeadCaptureModal({
  open,
  source,
  lines,
  annualSavingsLabel,
  onClose,
  onSaved,
}: LeadCaptureModalProps) {
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{
    shareUrl: string;
    emailSent: boolean;
    emailNote?: string;
  } | null>(null);

  if (!open) return null;

  const isCall = source === "meterline_call";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines,
          lead: {
            email,
            companyName,
            role: role || undefined,
            spendBand: spendBand || undefined,
            source,
            website,
          },
        }),
      });

      const data = (await response.json()) as {
        status?: string;
        message?: string;
        shareUrl?: string;
        emailSent?: boolean;
        emailNote?: string;
      };

      if (!response.ok || data.status !== "ok" || !data.shareUrl) {
        setError(data.message ?? "Could not save report right now. Please try again.");
        return;
      }

      const info = {
        shareUrl: data.shareUrl,
        emailSent: Boolean(data.emailSent),
        emailNote: data.emailNote,
      };
      setSuccessInfo(info);
      onSaved(info);
    } catch {
      setError("Network error while saving report. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-md p-1 text-[var(--ink-muted)] transition hover:bg-[var(--surface)] hover:text-[var(--ink)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {successInfo ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[var(--accent)]">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <h2 id="lead-modal-title" className="text-lg font-semibold text-[var(--ink)]">
                Report saved &amp; link ready
              </h2>
            </div>
            <p className="text-sm text-[var(--ink-muted)]">
              {successInfo.emailSent
                ? "We emailed you a direct link to this report. "
                : `${successInfo.emailNote ?? "Email delivery is pending."} `}
              Your email and company name are automatically stripped from the public URL.
            </p>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
              <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--ink-muted)]">
                Public shareable URL
              </p>
              <a
                href={successInfo.shareUrl}
                className="mt-1 block break-all font-mono text-xs text-[var(--accent)] underline"
              >
                {successInfo.shareUrl}
              </a>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-ink)]"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="mb-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--accent)]">
                {isCall ? "Meterline Committed Capacity" : "Save & Share Report"}
              </p>
              <h2 id="lead-modal-title" className="mt-1 text-xl font-bold text-[var(--ink)]">
                {isCall
                  ? `Lock in extra savings on ${annualSavingsLabel}/yr`
                  : "Email your permanent report link"}
              </h2>
              <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                {isCall
                  ? "We'll send your shareable report right away and reach out to review routing & 20% committed capacity terms."
                  : "Generates a unique public URL with a dynamic Open Graph savings card. Your email and company name are stripped from the public page."}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* Hidden honeypot field */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="lead-website">Website</label>
                <input
                  id="lead-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="lead-email" className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                  Work or personal email <span className="text-red-400">*</span>
                </label>
                <input
                  id="lead-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                />
              </div>

              <div>
                <label htmlFor="lead-company" className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                  Company name <span className="opacity-60">(optional, never public)</span>
                </label>
                <input
                  id="lead-company"
                  type="text"
                  maxLength={120}
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Acme Inc."
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="lead-role" className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                    Role <span className="opacity-60">(optional)</span>
                  </label>
                  <select
                    id="lead-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                  >
                    <option value="">Select…</option>
                    {USER_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="lead-spend" className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                    Monthly LLM spend
                  </label>
                  <select
                    id="lead-spend"
                    value={spendBand}
                    onChange={(e) => setSpendBand(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                  >
                    <option value="">Select…</option>
                    {SPEND_BANDS.map((band) => (
                      <option key={band} value={band}>
                        {band}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {error && (
                <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition hover:opacity-90 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Saving report…
                  </>
                ) : (
                  <>
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    {isCall ? "Send report & request call" : "Email me my report link"}
                  </>
                )}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
