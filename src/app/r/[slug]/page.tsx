import { ArrowRight, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ResultsDashboard } from "@/components/results-dashboard";
import { ShareBar } from "@/components/share-bar";
import { getPublicReportBySlug } from "@/lib/db/reports";
import { formatPercent, formatUsd } from "@/lib/format";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function resolveAbsoluteShareUrl(slug: string): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const base =
    configured && configured.startsWith("http")
      ? configured.replace(/\/$/, "")
      : "http://localhost:3000";
  return `${base}/r/${slug}`;
}

export async function generateMetadata(context: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await context.params;
  if (!slug || !/^[A-Za-z0-9_-]{6,32}$/.test(slug)) {
    return { title: "Report not found — TokenTrim by Meterline" };
  }

  const report = await getPublicReportBySlug(slug);
  if (!report) {
    return { title: "Report not found — TokenTrim by Meterline" };
  }

  const { results } = report;
  const isLow = results.savingsBand === "low";
  const annual = formatUsd(results.totalAnnualSavings);
  const current = formatUsd(results.currentMonthlyCost);
  const optimized = formatUsd(results.optimizedMonthlyCost);
  const shareUrl = resolveAbsoluteShareUrl(slug);

  const title = isLow
    ? `Already lean stack (${current}/mo) — TokenTrim Audit`
    : `Save ${annual}/yr on LLM APIs (${current} → ${optimized}/mo) — TokenTrim`;

  const description = isLow
    ? `This ${report.workloadLines.length}-line LLM workload has minimal untapped savings. Run your own free cost audit with zero login.`
    : `Cut monthly LLM spend by ${formatPercent(results.savingsPercent, 0)} using model downgrade, routing, caching, and batching. Email and company stripped.`;

  const ogImageUrl = `${shareUrl}/opengraph-image`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      url: shareUrl,
      siteName: "TokenTrim by Meterline",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function PublicReportPage(context: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await context.params;
  if (!slug || !/^[A-Za-z0-9_-]{6,32}$/.test(slug)) {
    notFound();
  }

  const report = await getPublicReportBySlug(slug);
  if (!report) {
    notFound();
  }

  const shareUrl = resolveAbsoluteShareUrl(slug);

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="mb-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)] hover:underline"
          >
            TokenTrim by Meterline
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-elevated)] px-3 py-1 text-[11px] font-medium text-[var(--ink-muted)] ring-1 ring-[var(--border)]">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            Public report · email &amp; company stripped
          </span>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl">
              Shared LLM Cost Audit
            </h1>
            <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
              {report.workloadLines.length} workload line
              {report.workloadLines.length === 1 ? "" : "s"} · Snapshot generated{" "}
              {new Date(report.createdAt).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </p>
          </div>

          <ShareBar shareUrl={shareUrl} annualSavings={report.results.totalAnnualSavings} />
        </div>
      </header>

      <ResultsDashboard
        report={report.results}
        lines={report.workloadLines}
        isPublicView
        existingShareUrl={shareUrl}
      />

      {/* Growth-loop CTA */}
      <section
        aria-label="Run your own audit"
        className="mt-10 rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 text-center sm:p-8"
      >
        <h2 className="text-xl font-bold text-[var(--ink)] sm:text-2xl">
          How much is your team leaving on the table?
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-[var(--ink-muted)]">
          Describe your LLM workload in plain English or enter token volumes manually. Free, instant
          breakdown across 6 providers, zero login required.
        </p>
        <div className="mt-5">
          <Link
            href="/?ref=share"
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-[var(--accent-ink)] shadow-sm transition hover:opacity-90"
          >
            Run your own free audit
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  );
}
