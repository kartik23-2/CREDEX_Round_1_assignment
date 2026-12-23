import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function ReportNotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
        TokenTrim by Meterline
      </p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-[var(--ink)]">
        Report not found
      </h1>
      <p className="mt-3 text-sm text-[var(--ink-muted)]">
        This shareable report link may be invalid, expired, or from a database that hasn&apos;t
        saved this snapshot.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition hover:opacity-90"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Run a new free audit
      </Link>
    </main>
  );
}
